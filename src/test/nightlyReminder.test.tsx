import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { Medication } from '@/types';
import { useNightlyMedicationReminder } from '@/hooks/useNightlyMedicationReminder';

const medication: Medication = {
  id: 'med-1',
  name: 'Test medicine',
  dosage: '1 tablet',
  timeOfDay: 'night',
  frequency: 'Once daily',
  createdAt: 0,
};

function installNotification(permission: NotificationPermission) {
  const notify = vi.fn();
  class TestNotification {
    static permission = permission;
    constructor(title: string, options?: NotificationOptions) {
      notify(title, options);
    }
  }
  vi.stubGlobal('Notification', TestNotification);
  return notify;
}

describe('11 PM medication reminders', () => {
  it('sends one prompt in the 11 PM window and does not send duplicates that day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 23, 0, 0));
    const notify = installNotification('granted');

    const { unmount } = renderHook(() => useNightlyMedicationReminder([medication]));
    expect(notify).toHaveBeenCalledOnce();
    expect(notify).toHaveBeenCalledWith('MediTrack', expect.objectContaining({
      body: 'Did you take your pills?',
      tag: 'nightly-medication-reminder',
    }));

    vi.advanceTimersByTime(60_000);
    expect(notify).toHaveBeenCalledOnce();
    expect(Object.keys(localStorage)).toContain(`meditrack-nightly-reminder-${new Date().toISOString().slice(0, 10)}`);
    unmount();
  });

  it('does not send when notifications are denied or there are no medications', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 23, 0, 0));
    const deniedNotify = installNotification('denied');
    const denied = renderHook(() => useNightlyMedicationReminder([medication]));
    expect(deniedNotify).not.toHaveBeenCalled();
    denied.unmount();

    const grantedNotify = installNotification('granted');
    const empty = renderHook(() => useNightlyMedicationReminder([]));
    expect(grantedNotify).not.toHaveBeenCalled();
    empty.unmount();
  });
});
