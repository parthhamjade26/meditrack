import { describe, expect, it } from 'vitest';
import { parsePrescriptionMedications } from '@/lib/prescriptionOcr';

describe('prescription medication extraction', () => {
  it('recognizes common medicine strengths, frequencies, and time of day', () => {
    const medicines = parsePrescriptionMedications([
      '1. Tab Metformin 500 mg 1-0-1 after food',
      'Amlodipine 5mg at bedtime',
      'Cetirizine 10 mg SOS as needed',
    ].join('\n'));

    expect(medicines).toHaveLength(3);
    expect(medicines[0]).toMatchObject({
      name: 'Metformin',
      dosage: '500 mg',
      frequency: 'Twice daily',
      timeOfDay: 'day',
    });
    expect(medicines[1]).toMatchObject({ name: 'Amlodipine', dosage: '5mg', timeOfDay: 'night' });
    expect(medicines[2]).toMatchObject({ name: 'Cetirizine', frequency: 'As needed' });
  });

  it('ignores instructions without a medicine strength and deduplicates repeated lines', () => {
    const medicines = parsePrescriptionMedications([
      'Take after meals',
      '1. Tab Metformin 500 mg once daily',
      '1. Tab Metformin 500 mg once daily',
    ].join('\n'));

    expect(medicines).toHaveLength(1);
    expect(medicines[0].name).toBe('Metformin');
  });
});
