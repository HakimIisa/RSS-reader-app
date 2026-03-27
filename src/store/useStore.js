import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useStore = create(
  persist(
    (set) => ({
      readArticles: [], // Array of article URLs — stays in localStorage
      savedArticles: [], // Array of article URLs — hydrated from server on load
      activeView: 'All', // 'All', 'Today', 'Week', 'Unread', 'Saved'

      markAsRead: (url) =>
        set((state) => {
          if (!state.readArticles.includes(url)) {
            return { readArticles: [...state.readArticles, url] };
          }
          return state;
        }),

      // Optimistic toggle: update local state immediately, caller handles server sync
      toggleSaved: (url) =>
        set((state) => {
          if (state.savedArticles.includes(url)) {
            return { savedArticles: state.savedArticles.filter((u) => u !== url) };
          } else {
            return { savedArticles: [...state.savedArticles, url] };
          }
        }),

      // Called on app load to hydrate saved articles from the server
      hydrateSaved: (urls) => set({ savedArticles: urls }),

      setActiveView: (view) => set({ activeView: view }),
    }),
    {
      name: 'aura-global-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist readArticles and activeView — savedArticles is server-authoritative
      partialize: (state) => ({
        readArticles: state.readArticles,
        activeView: state.activeView,
      }),
    }
  )
);
