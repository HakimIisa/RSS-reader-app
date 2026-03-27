// Abstract storage layer. Currently uses localStorage.

export const StorageControl = {
  getFeeds: () => {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem("aura_feeds");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },
  
  saveFeeds: (feeds) => {
    if (typeof window === "undefined") return;
    localStorage.setItem("aura_feeds", JSON.stringify(feeds));
  },
  
  getMaxCards: () => {
    if (typeof window === "undefined") return 30; // default
    try {
      const stored = localStorage.getItem("aura_max_cards");
      return stored ? parseInt(stored) : 30;
    } catch {
      return 30;
    }
  },
  
  saveMaxCards: (max) => {
    if (typeof window === "undefined") return;
    localStorage.setItem("aura_max_cards", max.toString());
  },

  getStoredTags: () => {
    if (typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem("aura_tags");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  },
  
  saveStoredTags: (tags) => {
    if (typeof window === "undefined") return;
    localStorage.setItem("aura_tags", JSON.stringify(tags));
  }
};
