"use client";
import { useState, useEffect } from "react";
import { StorageControl } from "@/lib/storage";

export default function FeedManager({ onSettingsChange, initialFeeds = [] }) {
  const [feeds, setFeeds] = useState(initialFeeds);
  const [maxCards, setMaxCards] = useState(30);
  const [newUrl, setNewUrl] = useState("");

  useEffect(() => {
    setMaxCards(StorageControl.getMaxCards());
  }, []);

  // Sync if parent reloads feed list from server
  useEffect(() => {
    setFeeds(initialFeeds);
  }, [initialFeeds]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newUrl) return;

    try {
      new URL(newUrl);
    } catch {
      alert("Please enter a valid URL (starting with http:// or https://)");
      return;
    }

    if (feeds.includes(newUrl)) {
      setNewUrl("");
      return;
    }

    const res = await fetch('/api/user/feeds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedUrl: newUrl }),
    });

    if (res.ok) {
      const updated = [...feeds, newUrl];
      setFeeds(updated);
      setNewUrl("");
      onSettingsChange(updated, maxCards);
    } else {
      const err = await res.json();
      alert(err.error || "Failed to add feed.");
    }
  };

  const handleRemove = async (url) => {
    await fetch('/api/user/feeds', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedUrl: url }),
    });
    const updated = feeds.filter((f) => f !== url);
    setFeeds(updated);
    onSettingsChange(updated, maxCards);
  };

  const handleMaxCardsChange = (e) => {
    const val = parseInt(e.target.value) || 10;
    setMaxCards(val);
    StorageControl.saveMaxCards(val);
    onSettingsChange(feeds, val);
  };

  return (
    <div className="feed-manager">
      <div className="fm-header">
        <h2>Settings</h2>
        <p>Configure your news sources.</p>
      </div>

      <div className="fm-section">
        <h3>Sources</h3>
        <form onSubmit={handleAdd} className="fm-form">
          <input
            type="url"
            placeholder="https://test.com/rss"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            className="fm-input"
            required
          />
          <button type="submit" className="fm-btn">Add</button>
        </form>

        <ul className="fm-list">
          {feeds.length === 0 && <li className="fm-empty">No sources added.</li>}
          {feeds.map((feed, idx) => (
            <li key={idx} className="fm-list-item">
              <span className="fm-link" title={feed}>{feed.replace(/^https?:\/\//, '')}</span>
              <button className="fm-remove-btn" onClick={() => handleRemove(feed)}>×</button>
            </li>
          ))}
        </ul>
      </div>

      <div className="fm-section">
        <h3>Display Limit</h3>
        <div className="fm-slider-container">
          <input
            type="range"
            min="10"
            max="100"
            step="10"
            value={maxCards}
            onChange={handleMaxCardsChange}
            className="fm-slider"
          />
          <span className="fm-slider-val">{maxCards} cards</span>
        </div>
      </div>
    </div>
  );
}
