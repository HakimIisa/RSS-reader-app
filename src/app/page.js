"use client";

import { useEffect, useState, useMemo } from "react";
import FeedManager from "@/components/FeedManager";
import StoryCard from "@/components/StoryCard";
import TagFilter from "@/components/TagFilter";
import DailyReport from "@/components/DailyReport";
import Header from "@/components/Header";
import { StorageControl } from "@/lib/storage";
import { useStore } from "@/store/useStore";

export default function Home() {
  const [feedUrls, setFeedUrls] = useState([]); // server-authoritative feed list
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [maxCards, setMaxCards] = useState(30);

  const [articleTags, setArticleTags] = useState({});
  const [selectedTags, setSelectedTags] = useState([]);
  const [reportContent, setReportContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const { activeView, readArticles, savedArticles, hydrateSaved, toggleSaved } = useStore();

  // ── On mount: load feeds + saved articles from server, migrate localStorage ──
  useEffect(() => {
    const initialMax = StorageControl.getMaxCards();
    setMaxCards(initialMax);

    async function init() {
      // 1. Migrate savedArticles from localStorage to DB (first login only)
      await migrateSavedArticles();

      // 2. Load user's feeds from server
      const feedRes = await fetch('/api/user/feeds');
      const feedData = feedRes.ok ? await feedRes.json() : { feeds: [] };
      const serverFeeds = feedData.feeds || [];
      setFeedUrls(serverFeeds);

      // 3. Hydrate saved articles into Zustand from server
      const savedRes = await fetch('/api/user/saved');
      const savedData = savedRes.ok ? await savedRes.json() : { saved: [] };
      const serverSavedUrls = (savedData.saved || []).map((a) => a.articleUrl);
      hydrateSaved(serverSavedUrls);

      // 4. Fetch RSS stories
      if (serverFeeds.length > 0) {
        await fetchFeeds(serverFeeds);
      } else {
        setIsLoading(false);
      }
    }

    init();
  }, []);

  // ── Migrate savedArticles from localStorage to DB (runs once on first login) ──
  async function migrateSavedArticles() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('aura-global-storage');
      if (!stored) return;
      const parsed = JSON.parse(stored);
      const localSaved = parsed?.state?.savedArticles;
      if (!localSaved || localSaved.length === 0) return;

      // Bulk-POST to server
      await fetch('/api/user/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articles: localSaved.map((url) => ({ articleUrl: url })),
        }),
      });

      // Clear only savedArticles from the persisted state
      parsed.state.savedArticles = [];
      localStorage.setItem('aura-global-storage', JSON.stringify(parsed));
    } catch {
      // Non-critical: migration failure is silent
    }
  }

  const fetchFeeds = async (urls) => {
    setIsLoading(true);
    if (!urls || urls.length === 0) {
      setStories([]);
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeds: urls }),
      });
      const data = await res.json();
      if (data.items) {
        setStories(data.items);
        analyzeTags(data.items);
      }
    } catch (err) {
      console.error("Failed to fetch feeds:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeTags = async (fetchedStories) => {
    const unTagged = fetchedStories.filter((s) => !articleTags[s.link]);
    if (unTagged.length === 0) return;

    const toAnalyze = unTagged.slice(0, 10);
    try {
      const res = await fetch("/api/analyze-tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: toAnalyze }),
      });
      const data = await res.json();
      if (data.tagsMapping) {
        setArticleTags((prev) => ({ ...prev, ...data.tagsMapping }));
      }
    } catch {
      // Non-critical
    }
  };

  const generateReport = async () => {
    setIsGenerating(true);
    setReportContent("");
    const reportArticles = viewFilteredStories.slice(0, 10);
    try {
      const res = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: reportArticles, tags: selectedTags }),
      });
      const data = await res.json();
      if (data.report) setReportContent(data.report);
    } catch {
      setReportContent("Ollama proxy failed. Falling back to mock UI.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSettingsChange = (newFeeds, newMax) => {
    setMaxCards(newMax);
    setFeedUrls(newFeeds);
    fetchFeeds(newFeeds);
  };

  // Optimistic saved toggle: update Zustand immediately, sync to server in background
  const handleToggleSaved = (story) => {
    toggleSaved(story.link);
    fetch('/api/user/saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        articleUrl: story.link,
        articleTitle: story.title,
        articleSource: story.source,
      }),
    }).catch(() => {
      // If server sync fails, revert the optimistic update
      toggleSaved(story.link);
    });
  };

  const handleToggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const availableTags = useMemo(() => {
    const tagSet = new Set();
    stories.forEach((s) => {
      const tags = articleTags[s.link] || [];
      tags.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [stories, articleTags]);

  const displayedStories = stories.slice(0, maxCards);

  const viewFilteredStories = displayedStories
    .filter((s) => {
      if (activeView === 'Unread') return !readArticles.includes(s.link);
      if (activeView === 'Saved') return savedArticles.includes(s.link);
      if (activeView === 'Today') {
        const d = new Date(s.pubDate);
        const today = new Date();
        return (
          d.getDate() === today.getDate() &&
          d.getMonth() === today.getMonth() &&
          d.getFullYear() === today.getFullYear()
        );
      }
      if (activeView === 'Week') {
        const d = new Date(s.pubDate);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return d >= weekAgo;
      }
      return true;
    })
    .filter((s) => {
      if (selectedTags.length === 0) return true;
      const itemTags = articleTags[s.link] || [];
      return selectedTags.some((t) => itemTags.includes(t));
    });

  const unreadCount = stories.filter((s) => !readArticles.includes(s.link)).length;
  const savedCount = savedArticles.length;

  return (
    <div className="app-wrapper">
      <Header
        totalCount={stories.length}
        unreadCount={unreadCount}
        savedCount={savedCount}
        onGenerateReport={generateReport}
      />
      <div className="layout">
        <main className="main-content">
          <TagFilter
            availableTags={availableTags}
            selectedTags={selectedTags}
            onToggleTag={handleToggleTag}
          />

          {isGenerating || reportContent ? (
            <DailyReport
              isGenerating={isGenerating}
              reportContent={reportContent}
              onGenerate={generateReport}
            />
          ) : null}

          <div className="stories-grid">
            {isLoading ? (
              Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="story-card skeleton"></div>
              ))
            ) : viewFilteredStories.length > 0 ? (
              viewFilteredStories.map((story, i) => (
                <StoryCard
                  key={i}
                  {...story}
                  tags={articleTags[story.link]}
                  onToggleSaved={() => handleToggleSaved(story)}
                />
              ))
            ) : (
              <div className="empty-state">
                <p>No stories found for the current view and tags.</p>
              </div>
            )}
          </div>
        </main>
        <aside className="sidebar">
          <FeedManager
            initialFeeds={feedUrls}
            onSettingsChange={handleSettingsChange}
          />
        </aside>
      </div>
    </div>
  );
}
