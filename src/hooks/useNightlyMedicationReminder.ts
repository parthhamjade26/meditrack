import { useEffect } from 'react';
import type { Medication } from '@/types';

export function useNightlyMedicationReminder(medications: Medication[]) {
  useEffect(() => {
    if (!medications.length || !('Notification' in window) || Notification.permission !== 'granted') return;

    const sendReminder = () => {
      const now = new Date();
      if (now.getHours() !== 23 || now.getMinutes() > 5) return;

      const date = now.toISOString().slice(0, 10);
      const key = `meditrack-nightly-reminder-${date}`;
      if (localStorage.getItem(key)) return;

      localStorage.setItem(key, 'sent');
      new Notification('MediTrack', {
        body: 'Did you take your pills?',
        tag: 'nightly-medication-reminder',
      });
    };

    sendReminder();
    const timer = window.setInterval(sendReminder, 30_000);
    return () => window.clearInterval(timer);
  }, [medications.length]);
}
