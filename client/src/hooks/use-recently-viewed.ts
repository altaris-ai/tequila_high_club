import { useState, useEffect } from "react";

const STORAGE_KEY = "thc_recently_viewed";
const MAX_ITEMS = 10;

interface RecentItem {
  id: number;
  name: string;
  type: string;
  imageUrl: string;
  viewedAt: number;
}

export function useRecentlyViewed() {
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setItems(JSON.parse(stored));
    } catch {}
  }, []);

  const addItem = (item: Omit<RecentItem, "viewedAt">) => {
    setItems(prev => {
      const filtered = prev.filter(i => i.id !== item.id);
      const updated = [{ ...item, viewedAt: Date.now() }, ...filtered].slice(0, MAX_ITEMS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  return { recentItems: items, addRecentItem: addItem };
}
