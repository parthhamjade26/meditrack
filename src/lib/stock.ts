import { Medication } from '@/types';
import { todayStr } from '@/lib/utils';

export const LOW_STOCK_THRESHOLD = 5;

// How many tablets a medicine consumes per day, derived from its frequency.
// Weekly meds accrue one tablet per 7 days (1/7 per day).
export function dailyDoseCount(frequency: string): number {
  const f = frequency.toLowerCase();
  if (f.includes('as needed')) return 0;
  if (f.includes('half-day') || f.includes('half a day') || f.includes('12 hours')) return 2;
  if (f.includes('twice')) return 2;
  if (f.includes('three')) return 3;
  if (f.includes('week')) return 1 / 7;
  return 1;
}

function addDaysStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Deducts tablets for every full day that has passed since the last
// deduction. Safe to run any number of times: it only changes a medicine
// once per day, and catches up if the app was closed for days.
export function processStockDeductions(meds: Medication[]): Medication[] {
  const today = todayStr();
  let changed = false;

  const next = meds.map((m) => {
    if (m.stock == null) return m;
    if (dailyDoseCount(m.frequency) === 0) return m; // "As needed" deducts on take
    if (m.lastStockDate === today) return m;

    const perDay = dailyDoseCount(m.frequency);
    const last = m.lastStockDate || today;
    const days = Math.floor((Date.parse(today) - Date.parse(last)) / 86400000);
    if (days <= 0) return m;

    if (perDay >= 1) {
      const amount = Math.round(perDay * days);
      changed = true;
      return { ...m, stock: Math.max(0, m.stock - amount), lastStockDate: today };
    }

    // Weekly: deduct one tablet per completed week
    const weeks = Math.floor(days / 7);
    if (weeks > 0) {
      changed = true;
      return {
        ...m,
        stock: Math.max(0, m.stock - weeks),
        lastStockDate: addDaysStr(last, weeks * 7),
      };
    }
    return m;
  });

  return changed ? next : meds;
}

export type StockLevel = 'unset' | 'out' | 'low' | 'ok';

export function stockLevel(stock?: number): StockLevel {
  if (stock == null) return 'unset';
  if (stock === 0) return 'out';
  if (stock <= LOW_STOCK_THRESHOLD) return 'low';
  return 'ok';
}
