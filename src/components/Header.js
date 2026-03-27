"use client";

import { useStore } from "@/store/useStore";
import { Calendar, Circle, Star, LayoutGrid, List, Sparkles, FileText, Settings, Rss } from "lucide-react";
import AuthButton from "@/components/AuthButton.js";

export default function Header({ totalCount, unreadCount, savedCount, onGenerateReport }) {
  const { activeView, setActiveView } = useStore();

  const views = [
    { id: 'All', icon: null, count: totalCount },
    { id: 'Today', icon: <Calendar size={14} />, count: null },
    { id: 'Week', icon: <Calendar size={14} />, count: null },
    { id: 'Unread', icon: <Circle size={14} className="icon-unread" />, count: unreadCount },
    { id: 'Saved', icon: <Star size={14} className="icon-saved" fill={activeView === 'Saved' ? "currentColor" : "none"} />, count: savedCount },
  ];

  return (
    <header className="top-nav">
      <div className="nav-brand">
        <Rss size={20} />
        <span>RSS Reader</span>
      </div>

      <div className="nav-filters">
        {views.map(view => (
          <button 
            key={view.id} 
            className={`nav-pill ${activeView === view.id ? 'active' : ''} ${view.id.toLowerCase()}`}
            onClick={() => setActiveView(view.id)}
          >
            {view.icon && <span className="nav-icon">{view.icon}</span>}
            {view.id}
            {view.count != null && <span className="nav-badge">{view.count}</span>}
          </button>
        ))}
      </div>

      <div className="nav-actions">
        <div className="view-toggles">
           <button className="view-btn icon-btn"><List size={16} /></button>
           <button className="view-btn icon-btn active"><LayoutGrid size={16} /></button>
        </div>
        <button className="nav-btn outline">
          <Sparkles size={14} /> Analyze
        </button>
        <button className="nav-btn" onClick={onGenerateReport}>
          <FileText size={14} /> Briefing
        </button>
        <button className="icon-btn">
          <Settings size={18} />
        </button>
        <AuthButton />
      </div>
    </header>
  );
}
