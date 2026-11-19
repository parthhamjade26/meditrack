import { useState, useEffect, useCallback } from 'react';
import { AppData, emptyData } from '@/types';

const STORAGE_KEY = 'meditrack_data_v1';

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData;
    const parsed = JSON.parse(raw);
    // merge to ensure all keys exist
    return { ...emptyData, ...parsed };
  } catch {
    return emptyData;
  }
}

export function useAppData() {
  const [data, setData] = useState<AppData>(loadData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or unavailable
    }
  }, [data]);

  const update = useCallback((partial: Partial<AppData>) => {
    setData((prev) => ({ ...prev, ...partial }));
  }, []);

  return { data, setData, update };
}
