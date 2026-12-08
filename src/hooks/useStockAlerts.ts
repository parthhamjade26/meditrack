import { useEffect, useRef } from 'react';
import { Medication } from '@/types';
import { stockLevel } from '@/lib/stock';

const NOTIFIED_KEY = 'meditrack_stock_notified_v1';

type NotifiedMap = Record<string, 'low' | 'out'>;

function loadNotified(): NotifiedMap {
  try {
    return JSON.parse(localStorage.getItem(NOTIFIED_KEY) || '{}');
  } catch {
    return {};
  }
}

// Fires a browser notification the first time a medicine drops to low or out,
// and clears the record once refilled so a future drop notifies again.
export function useStockAlerts(medications: Medication[]) {
  const notified = useRef<NotifiedMap>(loadNotified());

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const map = notified.current;
    let changed = false;

    for (const m of medications) {
      const level = stockLevel(m.stock);
      if (level === 'low' || level === 'out') {
        if (map[m.id] === level) continue;
        map[m.id] = level;
        changed = true;
        try {
          new Notification('MediTrack: Restock needed', {
            body:
              level === 'out'
                ? `${m.name} is finished. Buy a refill today.`
                : `${m.name} is running low — ${m.stock} tablet${m.stock === 1 ? '' : 's'} left.`,
            tag: `stock-${m.id}`,
          });
        } catch {
          // notification not supported on this browser
        }
      } else if (map[m.id]) {
        delete map[m.id];
        changed = true;
      }
    }

    if (changed) {
      try {
        localStorage.setItem(NOTIFIED_KEY, JSON.stringify(map));
      } catch {
        // storage unavailable
      }
    }
  }, [medications]);
}
