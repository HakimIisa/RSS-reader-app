"use client";

import { useEffect, useState, useMemo } from "react";
import FeedManager from "@/components/FeedManager";
import StoryCard from "@/components/StoryCard";
import TagFilter from "@/components/TagFilter";
import DailyReport from "@/components/DailyReport";
import { StorageControl } from "@/lib/storage";

export default function Home() {
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [maxCards, setMaxCards] = useState(30);
  
  // Local AI & Tags State
  const [articleTags, setArticleTags] = useState({});
  const [selectedTags, setSelectedTags] = useState([]);
  const [reportContent, setReportContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Synchronize base configuration from Storage layout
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
    
    // Process stories that don't have tags yet securely
    const unTagged = fetchedStories.filter(s => !storedTags[s.link]);
    if (unTagged.length === 0) return;
    
    // Batch processing (limit 10 per load to optimize local LLM latency)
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
    } catch (e) {
      console.error("Tag extraction error:", e);
    }
  };

  const generateReport = async () => {
    setIsGenerating(true);
    setReportContent("");
    
    // Extract top 10 articles from whatever filters are active
    const reportArticles = filteredStories.slice(0, 10);
    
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
       console.error(e);
       setReportContent("Ollama instance failed to connect. Ensure your local LLM is running and accessible on port 11434.");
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

  // Derive available tags dynamically from all stories loaded in memory
  const availableTags = useMemo(() => {
    const tagSet = new Set();
    stories.forEach(s => {
      const tags = articleTags[s.link] || [];
      tags.forEach(t => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [stories, articleTags]);

  const displayedStories = stories.slice(0, maxCards);
  
  const filteredStories = displayedStories.filter(s => {
    if (selectedTags.length === 0) return true;
    const itemTags = articleTags[s.link] || [];
    return selectedTags.some(t => itemTags.includes(t));
  });

  return (
    <div className="layout">
      <aside className="sidebar">
        <FeedManager onSettingsChange={handleSettingsChange} />
      </aside>
      
      <main className="main-content">
        <header className="header">
          <h1>Your Daily Feed</h1>
          <p className="subtitle">Curated news, natively enhanced with AI.</p>
        </header>
        
        {/* Generative UI Components */}
        {stories.length > 0 && !isLoading && (
          <DailyReport 
             isGenerating={isGenerating} 
             reportContent={reportContent} 
             onGenerate={generateReport} 
          />
        )}
        
        <TagFilter 
           availableTags={availableTags} 
           selectedTags={selectedTags} 
           onToggleTag={handleToggleTag} 
        />
        
        <div className="stories-grid">
          {isLoading ? (
            Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="story-card skeleton"></div>
            ))
          ) : filteredStories.length > 0 ? (
            filteredStories.map((story, i) => (
              <StoryCard 
                 key={i} 
                 {...story} 
                 tags={articleTags[story.link]} 
              />
            ))
          ) : (
            <div className="empty-state">
              <p>No stories found for the selected configurations and tags.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
