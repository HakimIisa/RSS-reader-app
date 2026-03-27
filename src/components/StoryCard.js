"use client";
import { getTagColor, getTagBgColor } from "@/utils/colors";
import { Star } from "lucide-react";
import { useStore } from "@/store/useStore";

export default function StoryCard({ title, link, pubDate, contentSnippet, source, tags = [] }) {
  const { readArticles, savedArticles, markAsRead, toggleSaved } = useStore();

  const isRead = readArticles.includes(link);
  const isSaved = savedArticles.includes(link);

  const dateObj = new Date(pubDate);
  const formattedDate = !isNaN(dateObj) 
    ? dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";
    
  const primaryTag = tags[0];
  const accentColor = getTagColor(primaryTag);
  const cardStyle = { '--card-accent': accentColor, '--sc-source-color': accentColor };

  const handleCardClick = (e) => {
    if (e.target.closest('.sc-save-btn')) {
      e.preventDefault();
      toggleSaved(link);
    } else {
      markAsRead(link);
    }
  };

  return (
    <a href={link} onClick={handleCardClick} target="_blank" rel="noopener noreferrer" className={`story-card has-accent ${isRead ? 'is-read' : ''}`} style={cardStyle}>
      <div className="sc-header">
        <span className="sc-source" style={{ color: 'var(--sc-source-color)' }}>{source}</span>
        <span className="sc-date">{formattedDate}</span>
      </div>
      
      <button className={`sc-save-btn ${isSaved ? 'saved' : ''}`} aria-label="Save Article">
         <Star size={18} fill={isSaved ? "currentColor" : "none"} />
      </button>

      <h3 className="sc-title">{title}</h3>
      <p className="sc-excerpt">{contentSnippet}</p>
      
      <div className="sc-footer">
        <div className="sc-tags">
          {tags.map((t, idx) => (
            <span key={idx} className="sc-tag" style={{ color: getTagColor(t), backgroundColor: getTagBgColor(t, 0.14) }}>
              {t}
            </span>
          ))}
        </div>
      </div>
    </a>
  );
}
