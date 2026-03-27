import { getTagColor, getTagBgColor } from "@/utils/colors";

export default function StoryCard({ title, link, pubDate, contentSnippet, source, tags = [] }) {
  const dateObj = new Date(pubDate);
  const formattedDate = !isNaN(dateObj) 
    ? dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "";
    
  const primaryTag = tags[0];
  const accentColor = getTagColor(primaryTag);
  const cardStyle = { '--card-accent': accentColor, '--sc-source-color': accentColor };

  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="story-card has-accent" style={cardStyle}>
      <div className="sc-header">
        <span className="sc-source" style={{ color: 'var(--sc-source-color)' }}>{source}</span>
        <span className="sc-date">{formattedDate}</span>
      </div>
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
