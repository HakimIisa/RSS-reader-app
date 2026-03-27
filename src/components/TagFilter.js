export default function TagFilter({ availableTags, selectedTags, onToggleTag }) {
  if (!availableTags || availableTags.length === 0) return null;
  
  return (
    <div className="tag-filter-container">
      <span className="tf-label">Filter:</span>
      <div className="tf-pills">
        {availableTags.map(tag => {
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
    </div>
  );
}
