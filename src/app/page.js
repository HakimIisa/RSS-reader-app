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
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [maxCards, setMaxCards] = useState(30);
  
  // Phase 2 state
  const [articleTags, setArticleTags] = useState({});
  const [selectedTags, setSelectedTags] = useState([]);
  const [reportContent, setReportContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Phase 3 state
  const { activeView, readArticles, savedArticles } = useStore();

  useEffect(() => {
    const initialFeeds = StorageControl.getFeeds();
    const initialMax = StorageControl.getMaxCards();
    setMaxCards(initialMax);
    fetchFeeds(initialFeeds);
  }, []);

  const fetchFeeds = async (feedUrls) => {
    setIsLoading(true);
    if (!feedUrls || feedUrls.length === 0) {
      setStories([]);
      setIsLoading(false);
      return;
    }
    
    try {
      const res = await fetch("/api/feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feeds: feedUrls }),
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
    const storedTags = StorageControl.getStoredTags();
    setArticleTags(storedTags);
    
    const unTagged = fetchedStories.filter(s => !storedTags[s.link]);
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
        const updatedTags = { ...storedTags, ...data.tagsMapping };
        setArticleTags(updatedTags);
        StorageControl.saveStoredTags(updatedTags);
      }
    } catch (e) {}
  };

  const generateReport = async () => {
    setIsGenerating(true);
    setReportContent("");
    
    const reportArticles = viewFilteredStories.slice(0, 10);
    
    try {
      const res = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          articles: reportArticles,
          tags: selectedTags 
        }),
      });
      const data = await res.json();
      if (data.report) {
         setReportContent(data.report);
      }
    } catch(e) {
       setReportContent("Ollama proxy failed. Falling back to mock UI.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSettingsChange = (newFeeds, newMax) => {
    setMaxCards(newMax);
    fetchFeeds(newFeeds);
  };
  
  const handleToggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const availableTags = useMemo(() => {
    const tagSet = new Set();
    stories.forEach(s => {
      const tags = articleTags[s.link] || [];
      tags.forEach(t => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [stories, articleTags]);

  const displayedStories = stories.slice(0, maxCards);
  
  // Phase 3 View Filtering
  const viewFilteredStories = displayedStories.filter(s => {
    if (activeView === 'Unread') return !readArticles.includes(s.link);
    if (activeView === 'Saved') return savedArticles.includes(s.link);
    if (activeView === 'Today') {
      const d = new Date(s.pubDate);
      const today = new Date();
      return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    }
    if (activeView === 'Week') {
      const d = new Date(s.pubDate);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return d >= weekAgo;
    }
    return true; // 'All'
  }).filter(s => {
    if (selectedTags.length === 0) return true;
    const itemTags = articleTags[s.link] || [];
    return selectedTags.some(t => itemTags.includes(t));
  });

  const unreadCount = stories.filter(s => !readArticles.includes(s.link)).length;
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
          <FeedManager onSettingsChange={handleSettingsChange} />
        </aside>
      </div>
    </div>
  );
}
