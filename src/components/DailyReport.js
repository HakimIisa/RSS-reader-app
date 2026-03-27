export default function DailyReport({ isGenerating, reportContent, onGenerate }) {
  return (
    <div className="daily-report-panel">
      <div className="dr-header">
        <div className="dr-title">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
          <h2>Aura AI Briefing</h2>
        </div>
        {!reportContent && !isGenerating && (
          <button className="dr-btn" onClick={onGenerate}>Generate Daily Summary</button>
        )}
      </div>

      {isGenerating && (
        <div className="dr-generating">
          <div className="spinner"></div>
          <span>Analyzing articles securely with local Ollama...</span>
        </div>
      )}

      {reportContent && !isGenerating && (
        <div className="dr-content">
          {reportContent.split('\n').filter(p => p.trim()).map((paragraph, idx) => (
             <p key={idx}>{paragraph}</p>
          ))}
        </div>
      )}
      
      {reportContent && !isGenerating && (
        <div className="dr-footer">
          <button className="dr-btn outline" onClick={onGenerate}>Regenerate</button>
        </div>
      )}
    </div>
  );
}
