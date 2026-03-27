"use client";
import { useState, useEffect } from "react";
import { StorageControl } from "@/lib/storage";

export default function FeedManager({ onSettingsChange }) {
  const [feeds, setFeeds] = useState([]);
  const [maxCards, setMaxCards] = useState(30);
  const [newUrl, setNewUrl] = useState("");

  useEffect(() => {
    setFeeds(StorageControl.getFeeds());
    setMaxCards(StorageControl.getMaxCards());
  }, []);

  const handleAdd = (e) => {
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
    
    const updated = [...feeds, newUrl];
    setFeeds(updated);
    StorageControl.saveFeeds(updated);
    setNewUrl("");
    onSettingsChange(updated, maxCards);
  };

  const handleRemove = (url) => {
    const updated = feeds.filter(f => f !== url);
    setFeeds(updated);
    StorageControl.saveFeeds(updated);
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
