"use client";
import { useState } from "react";

export default function TagFilter({ availableTags, selectedTags, onToggleTag }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  if (!availableTags || availableTags.length === 0) return null;

  const filtered = availableTags.filter(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
  
  const limit = 12;
  const visibleTags = expanded ? filtered : filtered.slice(0, limit);
  const hiddenCount = filtered.length - visibleTags.length;

  return (
    <div className="tag-filter-panel">
      <div className="tf-header">Filter by tags</div>
      <input 
        type="text" 
        className="tf-search" 
        placeholder="Search tags..." 
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
      <div className="tf-pills">
        {visibleTags.map(tag => {
          const isSelected = selectedTags.includes(tag);
          return (
            <button 
              key={tag}
              className={`tf-pill ${isSelected ? 'active' : ''}`}
              onClick={() => onToggleTag(tag)}
            >
              {tag}
            </button>
          );
        })}
      </div>
      {hiddenCount > 0 && !expanded && (
        <button className="tf-expand-btn" onClick={() => setExpanded(true)}>
          Show {hiddenCount} more tags
        </button>
      )}
      {expanded && hiddenCount < 0 && availableTags.length > limit && (
        <button className="tf-expand-btn" onClick={() => setExpanded(false)}>
          Collapse tags
        </button>
      )}
    </div>
  );
}
