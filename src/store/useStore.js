import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useStore = create(
  persist(
    (set) => ({
      readArticles: [], // Array of URLs
      savedArticles: [], // Array of URLs
      activeView: 'All', // 'All', 'Today', 'Week', 'Unread', 'Saved'

      markAsRead: (url) => set((state) => {
        if (!state.readArticles.includes(url)) {
          return { readArticles: [...state.readArticles, url] };
        }
        return state;
      }),

      toggleSaved: (url) => set((state) => {
        if (state.savedArticles.includes(url)) {
          return { savedArticles: state.savedArticles.filter(u => u !== url) };
        } else {
          return { savedArticles: [...state.savedArticles, url] };
        }
      }),

      setActiveView: (view) => set({ activeView: view }),
    }),
    {
      name: 'aura-global-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
