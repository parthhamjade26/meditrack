import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AppData } from '@/types';
import { emptyData } from '@/types';

const mocks = vi.hoisted(() => {
  const state = {
    record: null as unknown,
    saved: [] as unknown[],
    enablePush: vi.fn(async () => undefined),
    signIn: vi.fn(async () => ({ error: null as Error | null })),
    signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
  };
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn((column: string, value: string) => {
      void column;
      void value;
      return query;
    }),
    maybeSingle: vi.fn(async () => ({ data: { data: state.record }, error: null })),
    upsert: vi.fn(async (record: unknown) => {
      state.saved.push(record);
      return { error: null };
    }),
  };
  const session = {
    user: { id: 'test-user', email: 'test@example.invalid' },
    access_token: 'test-access-token',
    refresh_token: 'test-refresh-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: 4_102_444_800,
  };
  const supabase = {
    auth: {
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      getSession: vi.fn(async () => ({ data: { session }, error: null })),
      signInWithPassword: state.signIn,
      signUp: state.signUp,
      signOut: state.signOut,
    },
    from: vi.fn(() => query),
  };

  return Object.assign(state, { query, session, supabase });
});

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: mocks.supabase,
}));

vi.mock('@/hooks/usePushReminders', () => ({
  usePushReminders: () => ({ enabled: false, busy: false, error: '', enable: mocks.enablePush }),
}));

vi.mock('@/hooks/useNightlyMedicationReminder', () => ({ useNightlyMedicationReminder: vi.fn() }));
vi.mock('@/hooks/useStockAlerts', () => ({ useStockAlerts: vi.fn() }));

vi.mock('@/lib/prescriptionOcr', () => ({
  extractPrescriptionText: vi.fn(async (_file: File, progress: (status: string, value: number) => void) => {
    progress('Recognizing prescription', 1);
    return 'Metformin 500 mg 1-0-1 after food';
  }),
  parsePrescriptionMedications: vi.fn(() => [{
    name: 'Metformin',
    dosage: '500 mg',
    frequency: 'Every half-day (12 hours)',
    timeOfDay: 'day' as const,
    notes: 'After food',
    sourceLine: 'Metformin 500 mg 1-0-1 after food',
  }]),
}));

import App from '@/App';
import Auth from '@/components/Auth';
import Onboarding from '@/components/Onboarding';
import { parsePrescriptionMedications } from '@/lib/prescriptionOcr';

function makeData(): AppData {
  return {
    ...emptyData,
    profile: { ...emptyData.profile, name: 'Test Patient', age: '35', emergencyContact: '5550100' },
    vitals: [],
    medications: [],
    doseLogs: [],
    symptoms: [],
    visits: [],
    operations: [],
  };
}

async function openApp() {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('heading', { name: /Hello, Test Patient/ });
  return user;
}

async function openRoute(user: ReturnType<typeof userEvent.setup>, label: string, heading: string | RegExp) {
  await user.click(screen.getByRole('button', { name: label }));
  await screen.findAllByRole('heading', { name: heading });
}

beforeEach(() => {
  mocks.record = makeData();
  mocks.saved.length = 0;
  vi.clearAllMocks();
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('open', vi.fn());
});

describe('MediTrack app flows', () => {
  it('authenticates, validates onboarding, and reports auth failures', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onSignOut = vi.fn();
    const { rerender } = render(<Onboarding onSave={onSave} onSignOut={onSignOut} />);

    await user.click(screen.getByRole('button', { name: 'Get Started' }));
    expect(screen.getAllByText('Required')).toHaveLength(3);
    await user.type(screen.getByPlaceholderText('John Doe'), 'Test Patient');
    await user.type(screen.getByPlaceholderText('35'), '35');
    await user.type(screen.getByPlaceholderText('+1 555 0123'), '5550100');
    await user.click(screen.getByRole('button', { name: 'Get Started' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ name: 'Test Patient', age: '35' }));
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledOnce();

    rerender(<Auth />);
    await user.type(screen.getByLabelText('Email'), 'test@example.invalid');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    mocks.signIn.mockResolvedValueOnce({ error: new Error('Invalid login credentials') });
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials');

    await user.click(screen.getByRole('button', { name: 'Create an account' }));
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Check your email to confirm your account');
  });

  it('navigates every section and persists appearance/profile preferences', async () => {
    const user = await openApp();
    const routes = [
      ['Dashboard', /Hello, Test Patient/],
      ['Vitals', 'Vitals Tracker'],
      ['Medications', 'Medications'],
      ['Symptoms', 'Symptom Diary'],
      ['Doctor Visits', 'Doctor Visits'],
      ['Operations', 'Operations'],
      ['Wellness', 'Wellness Hub'],
      ['Settings', 'Settings'],
    ] as const;

    for (const [label, heading] of routes) {
      await openRoute(user, label, heading);
    }

    const themeSwitch = screen.getByRole('switch', { name: 'Dark mode' });
    await user.click(themeSwitch);
    expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'));

    const nameInput = screen.getByDisplayValue('Test Patient');
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Patient');
    await user.click(screen.getByRole('button', { name: 'Save Profile' }));
    expect(screen.getByRole('button', { name: 'Saved!' })).toBeInTheDocument();
    await waitFor(() => {
      expect(mocks.saved.some((entry) =>
        (entry as { data?: AppData }).data?.profile.name === 'Updated Patient',
      )).toBe(true);
    });

    await user.click(screen.getByRole('button', { name: 'Enable push reminders' }));
    expect(mocks.enablePush).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledOnce());
  });

  it('adds and logs a medication, records a vital, and tracks a symptom', async () => {
    const user = await openApp();
    await openRoute(user, 'Medications', 'Medications');

    await user.click(screen.getAllByRole('button', { name: /^Add Medicine$/ })[0]);
    const medicineDialog = screen.getByRole('heading', { name: 'Add Medicine' }).closest('[class*="rounded-2xl"]') as HTMLElement;
    await user.type(within(medicineDialog).getByPlaceholderText('Metformin'), 'Vitamin D');
    await user.type(within(medicineDialog).getByPlaceholderText('500mg'), '1000 IU');
    await user.type(within(medicineDialog).getByPlaceholderText('e.g. 30'), '30');
    const medicineSelects = within(medicineDialog).getAllByRole('combobox');
    await user.selectOptions(medicineSelects[0], 'night');
    await user.selectOptions(medicineSelects[1], 'Once daily');
    await user.click(within(medicineDialog).getByRole('button', { name: 'Add Medicine' }));
    expect(await screen.findByText('Vitamin D')).toBeInTheDocument();
    const medicineCard = screen.getByText('Vitamin D').closest('[class*="rounded-2xl"]') as HTMLElement;
    expect(within(medicineCard).getByText(/30 tablets left/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark Taken' }));
    expect(screen.getByRole('button', { name: 'Taken' })).toBeInTheDocument();
    await user.click(within(medicineCard).getByRole('button', { name: '+10' }));
    expect(within(medicineCard).getByText(/40 tablets left/)).toBeInTheDocument();
    await user.click(within(medicineCard).getAllByRole('button')[0]);
    const editMedicineDialog = screen.getByRole('heading', { name: 'Edit Medicine' }).closest('[class*="rounded-2xl"]') as HTMLElement;
    const dosageInput = within(editMedicineDialog).getByDisplayValue('1000 IU');
    await user.clear(dosageInput);
    await user.type(dosageInput, '2000 IU');
    await user.selectOptions(within(editMedicineDialog).getAllByRole('combobox')[1], 'Weekly');
    await user.click(within(editMedicineDialog).getByRole('button', { name: 'Update Medicine' }));
    expect(await screen.findByText('2000 IU · Weekly')).toBeInTheDocument();
    await user.click(within(medicineCard).getAllByRole('button')[1]);
    expect(screen.queryByText('Vitamin D')).not.toBeInTheDocument();

    await openRoute(user, 'Vitals', 'Vitals Tracker');
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));
    await user.type(screen.getByPlaceholderText('120'), '120');
    await user.type(screen.getByPlaceholderText('80'), '80');
    await user.click(screen.getByRole('button', { name: 'Save Reading' }));
    expect(await screen.findByText('120/80')).toBeInTheDocument();
    const vitalRow = screen.getByText('120/80').closest('tr') as HTMLElement;
    await user.click(within(vitalRow).getByRole('button'));
    expect(screen.queryByText('120/80')).not.toBeInTheDocument();

    await openRoute(user, 'Symptoms', 'Symptom Diary');
    await user.click(screen.getByRole('button', { name: 'Log Symptom' }));
    await user.type(screen.getByPlaceholderText('Headache, fatigue, etc.'), 'Headache');
    await user.type(screen.getByPlaceholderText('Felt dizzy after standing up'), 'After exercise');
    fireEvent.change(screen.getByRole('slider'), { target: { value: '7' } });
    await user.click(screen.getByRole('button', { name: 'Save Entry' }));
    expect(await screen.findByText('Headache')).toBeInTheDocument();
    expect(screen.getByText('After exercise', { exact: false })).toBeInTheDocument();
    const symptomItem = screen.getByText('Headache').parentElement?.parentElement as HTMLElement;
    await user.click(within(symptomItem).getByRole('button'));
    expect(screen.queryByText('Headache')).not.toBeInTheDocument();
  });

  it('imports a prescription into medications and links its source to a visit', async () => {
    const user = await openApp();
    await openRoute(user, 'Medications', 'Medications');
    await user.click(screen.getByRole('button', { name: 'Import Prescription' }));

    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    await user.upload(fileInput!, new File(['sample prescription'], 'prescription.png', { type: 'image/png' }));

    expect(await screen.findByText('Recognized text: Metformin 500 mg 1-0-1 after food')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Visit & Add Medicines' }));
    expect(await screen.findByText('Metformin')).toBeInTheDocument();

    await openRoute(user, 'Doctor Visits', 'Doctor Visits');
    expect(await screen.findByText('prescription.png')).toBeInTheDocument();
    expect(screen.getByText('Not specified')).toBeInTheDocument();
    expect(parsePrescriptionMedications).toHaveBeenCalledOnce();
  });

  it('creates, edits, and deletes operation history entries', async () => {
    const legacyData = { ...makeData() } as Partial<AppData>;
    delete legacyData.operations;
    mocks.record = legacyData;

    const user = await openApp();
    await openRoute(user, 'Operations', 'Operations');
    await user.click(screen.getByRole('button', { name: 'Add Operation' }));

    await user.type(screen.getByPlaceholderText('e.g. Appendectomy'), 'Appendectomy');
    await user.type(screen.getByPlaceholderText('Hospital or clinic name'), 'City Hospital');
    await user.type(screen.getByPlaceholderText('Recovery details or other notes'), 'Recovery went well');
    await user.click(screen.getByRole('button', { name: 'Save Operation' }));

    expect(await screen.findByText('Appendectomy')).toBeInTheDocument();
    expect(screen.getByText('City Hospital')).toBeInTheDocument();
    expect(screen.getByText('Recovery went well')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit Appendectomy' }));
    const facilityInput = screen.getByDisplayValue('City Hospital');
    await user.clear(facilityInput);
    await user.type(facilityInput, 'General Hospital');
    await user.click(screen.getByRole('button', { name: 'Update Operation' }));
    expect(await screen.findByText('General Hospital')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Appendectomy' }));
    expect(screen.queryByText('Appendectomy')).not.toBeInTheDocument();
  });

  it('records doctor visits with dates and attached prescription files', async () => {
    const user = await openApp();
    await openRoute(user, 'Doctor Visits', 'Doctor Visits');
    await user.click(screen.getByRole('button', { name: 'Log Visit' }));
    const dialog = screen.getByRole('heading', { name: 'Log Doctor Visit' }).closest('[class*="rounded-2xl"]') as HTMLElement;
    await user.type(within(dialog).getByPlaceholderText('Dr. Smith'), 'Dr. Test');
    await user.type(within(dialog).getByPlaceholderText('Hypertension'), 'Follow-up');
    await user.type(within(dialog).getByPlaceholderText('Prescribed Lisinopril 10mg...'), 'Continue treatment');

    const fileInput = dialog.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    await user.upload(fileInput!, new File(['scan'], 'visit-note.png', { type: 'image/png' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save Visit' }));

    expect(await screen.findByText('Dr. Test')).toBeInTheDocument();
    expect(screen.getAllByText('Follow-up')).toHaveLength(2);
    expect(screen.getByText('Continue treatment')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'visit-note.png' }));
    expect(screen.getByRole('img', { name: 'visit-note.png' })).toBeInTheDocument();
  });

  it('starts, pauses, and resets the wellness breathing exercise', async () => {
    const user = await openApp();
    await openRoute(user, 'Wellness', 'Wellness Hub');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText('Breathe In')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByText('Ready?')).toBeInTheDocument();
  });

  it('restores a backup and defaults fields absent from older backups', async () => {
    const user = await openApp();
    await openRoute(user, 'Settings', 'Settings');
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    const backup = {
      profile: { ...emptyData.profile, name: 'Backup Patient' },
      vitals: [],
      medications: [],
      doseLogs: [],
      symptoms: [],
      visits: [],
    };

    await user.upload(fileInput!, new File([JSON.stringify(backup)], 'meditrack-backup.json', { type: 'application/json' }));
    expect(await screen.findByDisplayValue('Backup Patient')).toBeInTheDocument();
    await openRoute(user, 'Operations', 'Operations');
    expect(screen.getByText('No operations recorded yet.')).toBeInTheDocument();
  });

  it('confirms a full data reset and returns to the empty dashboard', async () => {
    const initialData = makeData();
    initialData.medications.push({
      id: 'existing-med',
      name: 'Existing medicine',
      dosage: '1 tablet',
      timeOfDay: 'day',
      frequency: 'Once daily',
      createdAt: 0,
    });
    mocks.record = initialData;

    const user = await openApp();
    await openRoute(user, 'Settings', 'Settings');
    await user.click(screen.getByRole('button', { name: 'Reset All Data' }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(await screen.findByRole('heading', { name: 'Welcome to MediTrack' })).toBeInTheDocument();
    await waitFor(() => {
      expect(mocks.saved.some((entry) =>
        (entry as { data?: AppData }).data?.medications.length === 0,
      )).toBe(true);
    });
  });
});
