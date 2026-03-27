export default function StoryCard({ title, link, pubDate, contentSnippet, source }) {
  const dateObj = new Date(pubDate);
  const formattedDate = !isNaN(dateObj) 
    ? dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "";

  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="story-card">
      <div className="sc-header">
        <span className="sc-source">{source}</span>
        <span className="sc-date">{formattedDate}</span>
      </div>
      <h3 className="sc-title">{title}</h3>
      <p className="sc-excerpt">{contentSnippet}</p>
      <div className="sc-footer">
        <span className="sc-read">Read More →</span>
      </div>
    </a>
  );
}
