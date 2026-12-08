import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, emptyData, emptyProfile, Medication } from '@/types';
import { processStockDeductions } from '@/lib/stock';
import { supabase } from '@/lib/supabase';

const STORAGE_KEY = 'meditrack_data_v1';
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

function normalizeData(value: unknown): AppData {
  if (!value || typeof value !== 'object') {
    throw new Error('The saved health data has an invalid format.');
  }

  const parsed = value as Partial<AppData>;
  if (
    !parsed.profile ||
    typeof parsed.profile !== 'object' ||
    !Array.isArray(parsed.vitals) ||
    !Array.isArray(parsed.medications) ||
    !Array.isArray(parsed.doseLogs) ||
    !Array.isArray(parsed.symptoms) ||
    !Array.isArray(parsed.visits) ||
    (parsed.operations !== undefined && !Array.isArray(parsed.operations))
  ) {
    throw new Error('The saved health data is incomplete or invalid.');
  }

  const medications: Medication[] = parsed.medications.map((medication) => {
    if (!medication || typeof medication !== 'object') {
      throw new Error('A saved medication has an invalid format.');
    }

    const savedMedication = { ...medication };
    delete (savedMedication as Medication & { time?: string }).time;
    const timeOfDay: Medication['timeOfDay'] = savedMedication.timeOfDay === 'night' ? 'night' : 'day';
    return {
      ...savedMedication,
      timeOfDay,
    };
  });

  return {
    ...emptyData,
    ...parsed,
    profile: { ...emptyProfile, ...parsed.profile },
    medications,
    operations: parsed.operations ?? [],
  };
}

function readLegacyData(): AppData | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? normalizeData(JSON.parse(raw)) : null;
}

export function useAppData(userId: string) {
  const [data, setData] = useState<AppData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [reloadKey, setReloadKey] = useState(0);
  const saveVersion = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const saveToCloud = useCallback((nextData: AppData) => {
    const client = supabase;
    if (!client) return Promise.reject(new Error('Supabase is not configured.'));

    const saveTask = saveQueue.current.then(async () => {
      const { error: writeError } = await client
        .from('health_records')
        .upsert({ user_id: userId, data: nextData, updated_at: new Date().toISOString() });
      if (writeError) throw writeError;
    });
    saveQueue.current = saveTask.catch(() => undefined);
    return saveTask;
  }, [userId]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!supabase) {
        setLoadError('Supabase is not configured.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError('');

      try {
        const { data: record, error: loadError } = await supabase
          .from('health_records')
          .select('data')
          .eq('user_id', userId)
          .maybeSingle();

        if (loadError) throw loadError;

        let loadedData: AppData;
        if (record) {
          loadedData = normalizeData(record.data);
        } else {
          loadedData = readLegacyData() ?? emptyData;
          if (localStorage.getItem(STORAGE_KEY)) {
            const { error: migrationError } = await supabase
              .from('health_records')
              .upsert({ user_id: userId, data: loadedData });
            if (migrationError) throw migrationError;
          }
        }

        if (!active) return;
        if (localStorage.getItem(STORAGE_KEY)) localStorage.removeItem(STORAGE_KEY);
        setData({
          ...loadedData,
          medications: processStockDeductions(loadedData.medications),
        });
        setLoading(false);
      } catch (loadError) {
        if (!active) return;
        setLoadError(loadError instanceof Error ? loadError.message : 'Could not load health data.');
        setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  useEffect(() => {
    if (loading || loadError || !supabase) return;

    const version = ++saveVersion.current;
    setSaveStatus('saving');
    setSaveError('');
    const timer = window.setTimeout(async () => {
      if (version !== saveVersion.current) return;
      try {
        await saveToCloud(data);
        if (version === saveVersion.current) setSaveStatus('saved');
      } catch (writeError) {
        if (version !== saveVersion.current) return;
        setSaveStatus('error');
        setSaveError(
          `Could not save your health data: ${
            writeError instanceof Error ? writeError.message : 'Unknown database error.'
          }`,
        );
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [data, loadError, loading, saveToCloud]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setData((previous) => {
        const medications = processStockDeductions(previous.medications);
        return medications === previous.medications ? previous : { ...previous, medications };
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const saveNow = useCallback(async (nextData: AppData = data) => {
    if (loading || loadError) {
      throw new Error(loadError || 'Health data is still loading.');
    }

    const version = ++saveVersion.current;
    setSaveStatus('saving');
    setSaveError('');
    try {
      await saveToCloud(nextData);
      if (version === saveVersion.current) setSaveStatus('saved');
    } catch (writeError) {
      const message = writeError instanceof Error ? writeError.message : 'Unknown database error.';
      setSaveStatus('error');
      setSaveError(`Could not save your health data: ${message}`);
      throw writeError;
    }
  }, [data, loadError, loading, saveToCloud]);

  const retry = useCallback(() => {
    setLoading(true);
    setLoadError('');
    setReloadKey((key) => key + 1);
  }, []);

  return { data, setData, loading, error: loadError, saveError, saveStatus, retry, saveNow };
}
