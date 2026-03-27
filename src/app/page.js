"use client";

import { useEffect, useState } from "react";
import FeedManager from "@/components/FeedManager";
import StoryCard from "@/components/StoryCard";
import { StorageControl } from "@/lib/storage";

export default function Home() {
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [maxCards, setMaxCards] = useState(30);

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
      }
    } catch (err) {
      console.error("Failed to fetch feeds:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const initialFeeds = StorageControl.getFeeds();
    const initialMax = StorageControl.getMaxCards();
    setMaxCards(initialMax);
    fetchFeeds(initialFeeds);
  }, []);

  const handleSettingsChange = (newFeeds, newMax) => {
    setMaxCards(newMax);
    fetchFeeds(newFeeds);
  };

  const displayedStories = stories.slice(0, maxCards);

  return (
    <div className="layout">
      <aside className="sidebar">
        <FeedManager onSettingsChange={handleSettingsChange} />
      </aside>
      
      <main className="main-content">
        <header className="header">
          <h1>Your Daily Feed</h1>
          <p className="subtitle">Curated news, perfectly minimal.</p>
        </header>
        
        <div className="stories-grid">
          {isLoading ? (
            Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="story-card skeleton"></div>
            ))
          ) : displayedStories.length > 0 ? (
            displayedStories.map((story, i) => (
              <StoryCard key={i} {...story} />
            ))
          ) : (
            <div className="empty-state">
              <p>No feeds active or no news fetched. Use the sidebar to add your favorite sources.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
