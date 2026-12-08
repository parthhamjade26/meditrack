import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOverallStatus, getVitalStatus } from '@/lib/health';
import { dailyDoseCount, processStockDeductions, stockLevel } from '@/lib/stock';
import type { Medication, VitalRecord } from '@/types';

describe('health readings and medication stock calculations', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T12:00:00.000Z'));
  });

  it('classifies vital readings and derives an overall status from the latest reading per type', () => {
    const readings: VitalRecord[] = [
      { id: 'old-bp', type: 'bp', systolic: 150, diastolic: 95, timestamp: 100 },
      { id: 'new-bp', type: 'bp', systolic: 120, diastolic: 80, timestamp: 200 },
      { id: 'sugar', type: 'sugar', sugar: 210, timestamp: 300 },
    ];

    expect(getVitalStatus(readings[0]).status).toBe('critical');
    expect(getVitalStatus(readings[1]).status).toBe('warning');
    expect(getVitalStatus({ id: 'warning', type: 'bp', systolic: 130, diastolic: 80, timestamp: 0 }).status).toBe('warning');
    expect(getOverallStatus(readings)).toBe('critical');
    expect(getOverallStatus([readings[0], readings[1]])).toBe('warning');
  });

  it('maps frequencies to daily dose counts and stock warning levels', () => {
    expect(dailyDoseCount('Once daily')).toBe(1);
    expect(dailyDoseCount('Twice daily')).toBe(2);
    expect(dailyDoseCount('Every half-day (12 hours)')).toBe(2);
    expect(dailyDoseCount('Three times daily')).toBe(3);
    expect(dailyDoseCount('As needed')).toBe(0);
    expect(dailyDoseCount('Weekly')).toBe(1 / 7);
    expect(stockLevel()).toBe('unset');
    expect(stockLevel(0)).toBe('out');
    expect(stockLevel(5)).toBe('low');
    expect(stockLevel(6)).toBe('ok');
  });

  it('deducts elapsed doses once, catches up daily medication, and preserves weekly remainders', () => {
    const medicines: Medication[] = [
      { id: 'daily', name: 'Daily', dosage: '1', timeOfDay: 'day', frequency: 'Every half-day (12 hours)', stock: 10, lastStockDate: '2026-12-05', createdAt: 0 },
      { id: 'weekly', name: 'Weekly', dosage: '1', timeOfDay: 'day', frequency: 'Weekly', stock: 4, lastStockDate: '2026-11-27', createdAt: 0 },
      { id: 'prn', name: 'As needed', dosage: '1', timeOfDay: 'day', frequency: 'As needed', stock: 3, lastStockDate: '2026-12-05', createdAt: 0 },
    ];

    const updated = processStockDeductions(medicines);
    expect(updated[0]).toMatchObject({ stock: 6, lastStockDate: '2026-12-07' });
    expect(updated[1]).toMatchObject({ stock: 3, lastStockDate: '2026-12-04' });
    expect(updated[2]).toBe(medicines[2]);
    expect(processStockDeductions(updated)).toBe(updated);
  });
});
