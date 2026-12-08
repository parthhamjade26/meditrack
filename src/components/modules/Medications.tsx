import { useRef, useState } from 'react';
import type { AppData, Attachment, DoctorVisit, Medication } from '@/types';
import { uid, todayStr } from '@/lib/utils';
import { dailyDoseCount, stockLevel } from '@/lib/stock';
import { Plus, Pill, Trash2, X, CheckCircle2, Sun, Moon, Pencil, Package, AlertTriangle, FileText, Upload } from 'lucide-react';
import type { PrescriptionMedicationDraft } from '@/lib/prescriptionOcr';

const emptyPrescriptionDraft = (): PrescriptionMedicationDraft => ({
  name: '',
  dosage: '',
  frequency: 'Once daily',
  timeOfDay: 'day',
  notes: '',
  sourceLine: '',
});

function readPrescriptionAttachment(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('Could not read the prescription file.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read the prescription file.'));
        return;
      }
      resolve({ id: uid(), name: file.name, type: file.type, dataUrl: reader.result });
    };
    reader.readAsDataURL(file);
  });
}

export default function Medications({ data, setData }: { data: AppData; setData: (updater: (prev: AppData) => AppData) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Medication | null>(null);
  const [form, setForm] = useState({ name: '', dosage: '', timeOfDay: 'day' as 'day' | 'night', frequency: 'Once daily', notes: '', stock: '' });
  const [showPrescriptionReview, setShowPrescriptionReview] = useState(false);
  const [isReadingPrescription, setIsReadingPrescription] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrError, setOcrError] = useState('');
  const [pageError, setPageError] = useState('');
  const [prescriptionDrafts, setPrescriptionDrafts] = useState<PrescriptionMedicationDraft[]>([]);
  const [prescriptionAttachment, setPrescriptionAttachment] = useState<Attachment | null>(null);
  const [visitDetails, setVisitDetails] = useState({ doctorName: '', date: todayStr(), diagnosis: '', notes: '' });
  const prescriptionFileRef = useRef<HTMLInputElement>(null);

  const readPrescription = async (file: File) => {
    setPageError('');
    if (file.size > 5 * 1024 * 1024) {
      setPageError('Prescription files must be 5 MB or smaller.');
      return;
    }

    setShowPrescriptionReview(true);
    setIsReadingPrescription(true);
    setOcrStatus('Preparing prescription');
    setOcrProgress(0);
    setOcrError('');
    setPrescriptionDrafts([emptyPrescriptionDraft()]);
    setPrescriptionAttachment(null);
    setVisitDetails({ doctorName: '', date: todayStr(), diagnosis: '', notes: '' });

    try {
      const attachment = await readPrescriptionAttachment(file);
      setPrescriptionAttachment(attachment);
      const { extractPrescriptionText, parsePrescriptionMedications } = await import('@/lib/prescriptionOcr');
      const text = await extractPrescriptionText(file, (status, progress) => {
        setOcrStatus(status);
        setOcrProgress(Number.isFinite(progress) ? progress : 0);
      });
      if (!text.trim()) {
        setOcrError('No text was found. You can still add the medicines manually below.');
        return;
      }

      const extracted = parsePrescriptionMedications(text);
      setPrescriptionDrafts(extracted.length > 0 ? extracted : [emptyPrescriptionDraft()]);
      if (extracted.length === 0) {
        setOcrError('No medicine rows could be identified. Add them manually and verify the details.');
      }
    } catch (error) {
      setOcrError(error instanceof Error ? error.message : 'Could not read this prescription.');
      setPrescriptionDrafts([emptyPrescriptionDraft()]);
    } finally {
      setIsReadingPrescription(false);
    }
  };

  const updatePrescriptionDraft = <K extends keyof PrescriptionMedicationDraft>(
    index: number,
    key: K,
    value: PrescriptionMedicationDraft[K],
  ) => {
    setPrescriptionDrafts((drafts) => drafts.map((draft, draftIndex) =>
      draftIndex === index ? { ...draft, [key]: value } : draft,
    ));
  };

  const addPrescriptionDraft = () => setPrescriptionDrafts((drafts) => [...drafts, emptyPrescriptionDraft()]);

  const savePrescription = () => {
    const medicines = prescriptionDrafts.filter((draft) => draft.name.trim());
    if (medicines.length === 0) {
      setOcrError('Add at least one medicine before saving.');
      return;
    }
    if (!visitDetails.date) {
      setOcrError('Enter the prescription date to save the Doctor Visit.');
      return;
    }
    if (!prescriptionAttachment) {
      setOcrError('The prescription could not be attached to the Doctor Visit. Please upload it again.');
      return;
    }

    const existingNames = new Set(data.medications.map((medication) => medication.name.trim().toLocaleLowerCase()));
    const duplicates = medicines.filter((medicine) => existingNames.has(medicine.name.trim().toLocaleLowerCase()));
    if (duplicates.length > 0 && !confirm(`These medicines are already on your list: ${duplicates.map((medicine) => medicine.name.trim()).join(', ')}. Add them as separate entries anyway?`)) {
      return;
    }

    const createdAt = Date.now();
    const newMedicines: Medication[] = medicines.map((medicine, index) => ({
      id: uid(),
      name: medicine.name.trim(),
      dosage: medicine.dosage.trim(),
      frequency: medicine.frequency,
      timeOfDay: medicine.timeOfDay,
      notes: medicine.notes.trim() || undefined,
      createdAt: createdAt + index,
    }));
    const visit: DoctorVisit = {
      id: uid(),
      doctorName: visitDetails.doctorName.trim() || 'Not specified',
      date: visitDetails.date,
      diagnosis: visitDetails.diagnosis.trim(),
      notes: visitDetails.notes.trim(),
      attachments: [prescriptionAttachment],
      createdAt,
    };

    setData((previous) => ({
      ...previous,
      medications: [...previous.medications, ...newMedicines],
      visits: [visit, ...previous.visits],
    }));
    setShowPrescriptionReview(false);
    setOcrError('');
    setPrescriptionAttachment(null);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', dosage: '', timeOfDay: 'day', frequency: 'Once daily', notes: '', stock: '' });
    setShowForm(true);
  };

  const openEdit = (m: Medication) => {
    setEditing(m);
    setForm({ name: m.name, dosage: m.dosage, timeOfDay: m.timeOfDay === 'night' ? 'night' : 'day', frequency: m.frequency, notes: m.notes || '', stock: m.stock != null ? String(m.stock) : '' });
    setShowForm(true);
  };

  const addToStock = (medId: string, tablets: number) => {
    setData((prev) => ({
      ...prev,
      medications: prev.medications.map((m) =>
        m.id === medId ? { ...m, stock: (m.stock ?? 0) + tablets, lastStockDate: undefined } : m
      ),
    }));
  };

  const removeStock = (medId: string) => {
    setData((prev) => ({
      ...prev,
      medications: prev.medications.map((m) =>
        m.id === medId ? { ...m, stock: undefined, lastStockDate: undefined } : m
      ),
    }));
  };

  const save = () => {
    if (!form.name.trim()) return;
    if (editing) {
      const stock = form.stock.trim() === '' ? undefined : Math.max(0, parseInt(form.stock, 10) || 0);
      setData((prev) => ({
        ...prev,
        medications: prev.medications.map((m) =>
          m.id === editing.id ? { ...m, ...form, stock } : m
        ),
      }));
    } else {
      const stock = form.stock.trim() === '' ? undefined : Math.max(0, parseInt(form.stock, 10) || 0);
      const med: Medication = { id: uid(), createdAt: Date.now(), ...form, stock };
      setData((prev) => ({ ...prev, medications: [...prev.medications, med] }));
    }
    setShowForm(false);
  };

  const remove = (id: string) => {
    setData((prev) => ({
      ...prev,
      medications: prev.medications.filter((m) => m.id !== id),
      doseLogs: prev.doseLogs.filter((d) => d.medId !== id),
    }));
  };

  const today = todayStr();

  const getDose = (medId: string) => data.doseLogs.find((d) => d.medId === medId && d.date === today);

  const toggleDose = (medId: string) => {
    const existing = getDose(medId);
    if (existing) {
      setData((prev) => ({
        ...prev,
        doseLogs: prev.doseLogs.map((d) =>
          d.id === existing.id ? { ...d, taken: !d.taken, takenAt: !d.taken ? Date.now() : undefined } : d
        ),
      }));
    } else {
      setData((prev) => ({
        ...prev,
        doseLogs: [...prev.doseLogs, { id: medId + '_' + today, medId, date: today, taken: true, takenAt: Date.now() }],
      }));
    }
  };

  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  const sortedMeds = data.medications.slice().sort((a, b) => a.timeOfDay.localeCompare(b.timeOfDay));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Medications</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your medicine reminders and track doses.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={prescriptionFileRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void readPrescription(file);
            }}
          />
          <button type="button" onClick={() => prescriptionFileRef.current?.click()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition">
            <Upload className="w-4 h-4" /> Import Prescription
          </button>
          <button onClick={openAdd} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95 shadow-md shadow-teal-500/30">
            <Plus className="w-4 h-4" /> Add Medicine
          </button>
        </div>
      </div>
      {pageError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{pageError}</p>}

      {data.medications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          <Pill className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No medications added yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedMeds.map((m) => {
            const dose = getDose(m.id);
            const taken = dose?.taken;
            const level = stockLevel(m.stock);
            const perDay = dailyDoseCount(m.frequency);
            const daysLeft = m.stock != null && perDay > 0 ? Math.floor(m.stock / perDay) : null;
            return (
              <div key={m.id} className={`bg-white rounded-2xl border p-5 transition ${taken ? 'border-emerald-200 bg-emerald-50/30' : level === 'out' ? 'border-rose-200 bg-rose-50/30' : 'border-slate-100'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${taken ? 'bg-emerald-100 text-emerald-600' : level === 'out' ? 'bg-rose-100 text-rose-600' : 'bg-teal-100 text-teal-600'}`}>
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800">{m.name}</div>
                      <div className="text-xs text-slate-400">{m.dosage} · {m.frequency}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(m)} className="text-slate-300 hover:text-teal-500 transition p-1">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove(m.id)} className="text-slate-300 hover:text-rose-500 transition p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    {m.timeOfDay === 'night' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    <span className="font-medium">{m.timeOfDay === 'night' ? 'Night' : 'Day'}</span>
                    {m.notes && <span className="text-xs text-slate-400">· {m.notes}</span>}
                  </div>
                  <button
                    onClick={() => toggleDose(m.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition active:scale-95 ${
                      taken
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {taken ? 'Taken' : 'Mark Taken'}
                  </button>
                </div>
                <div className={`mt-3 pt-3 border-t ${level === 'out' ? 'border-rose-100' : 'border-slate-100'} flex items-center justify-between gap-2`}>
                  {m.stock == null ? (
                    <button
                      onClick={() => openEdit(m)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-600 font-medium transition"
                    >
                      <Package className="w-3.5 h-3.5" /> Track stock for this medicine
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <Package className={`w-3.5 h-3.5 ${level === 'out' ? 'text-rose-500' : level === 'low' ? 'text-amber-500' : 'text-teal-600'}`} />
                        <span className={`text-xs font-semibold ${level === 'out' ? 'text-rose-600' : level === 'low' ? 'text-amber-600' : 'text-slate-600'}`}>
                          {m.stock} {m.stock === 1 ? 'tablet' : 'tablets'} left
                        </span>
                      </div>
                      {daysLeft != null && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                          level === 'out' ? 'bg-rose-100 text-rose-600' : level === 'low' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {level === 'out' ? 'Refill now' : `~${daysLeft} day${daysLeft === 1 ? '' : 's'} supply`}
                        </span>
                      )}
                    </div>
                  )}
                  {m.stock != null && (
                    <div className="flex items-center gap-1">
                      <button onClick={() => addToStock(m.id, 10)} className="px-2 py-1 rounded-lg bg-teal-50 text-teal-600 text-[11px] font-semibold hover:bg-teal-100 transition active:scale-95">
                        +10
                      </button>
                      <button onClick={() => addToStock(m.id, 30)} className="px-2 py-1 rounded-lg bg-teal-50 text-teal-600 text-[11px] font-semibold hover:bg-teal-100 transition active:scale-95">
                        +30
                      </button>
                      <button
                        onClick={() => removeStock(m.id)}
                        title="Stop tracking stock"
                        className="px-1.5 py-1 rounded-lg text-slate-300 hover:text-rose-500 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
                {level === 'out' && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-rose-600">
                    <AlertTriangle className="w-3 h-3" /> Stock finished — refill as soon as possible
                  </div>
                )}
                {level === 'low' && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-amber-600">
                    <AlertTriangle className="w-3 h-3" /> Low stock — {m.stock} left, order a refill soon
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showPrescriptionReview && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => { if (!isReadingPrescription) setShowPrescriptionReview(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto" onClick={(event) => event.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-100 bg-white rounded-t-2xl">
              <div>
                <h2 className="font-semibold text-slate-800">Review Prescription</h2>
                <p className="text-xs text-slate-500 mt-1">OCR runs in your browser. Verify all details before saving.</p>
              </div>
              <button type="button" aria-label="Close prescription review" disabled={isReadingPrescription} onClick={() => setShowPrescriptionReview(false)} className="text-slate-400 hover:text-slate-600 disabled:opacity-50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
                <div className="flex items-start gap-2">
                  <FileText className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                  <p className="text-sm text-teal-700">
                    The uploaded file will be saved as an attachment to a Doctor Visit. Medicines are added only after you confirm this review.
                  </p>
                </div>
                {isReadingPrescription && (
                  <div className="mt-3" role="status" aria-live="polite">
                    <div className="flex justify-between gap-3 text-xs text-teal-700">
                      <span>{ocrStatus || 'Reading prescription…'}</span>
                      <span>{Math.round(ocrProgress * 100)}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/70">
                      <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${Math.min(100, Math.max(0, ocrProgress * 100))}%` }} />
                    </div>
                  </div>
                )}
              </div>

              {ocrError && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{ocrError}</p>}
              {prescriptionAttachment && <p className="text-xs text-slate-500">Attached: {prescriptionAttachment.name}</p>}

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">Doctor Visit details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Doctor / clinic (optional)</label>
                    <input className={inputCls} placeholder="Not specified" value={visitDetails.doctorName} onChange={(event) => setVisitDetails({ ...visitDetails, doctorName: event.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 mb-1 block">Prescription date</label>
                    <input type="date" className={inputCls} value={visitDetails.date} onChange={(event) => setVisitDetails({ ...visitDetails, date: event.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Diagnosis (optional)</label>
                  <input className={inputCls} placeholder="Diagnosis or reason for visit" value={visitDetails.diagnosis} onChange={(event) => setVisitDetails({ ...visitDetails, diagnosis: event.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Visit notes (optional)</label>
                  <textarea className={`${inputCls} resize-none`} rows={2} value={visitDetails.notes} onChange={(event) => setVisitDetails({ ...visitDetails, notes: event.target.value })} />
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-700">Medicines to add</h3>
                  <button type="button" onClick={addPrescriptionDraft} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700">
                    <Plus className="w-3.5 h-3.5" /> Add row
                  </button>
                </div>
                {prescriptionDrafts.map((draft, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Medicine {index + 1}</span>
                      <button type="button" aria-label={`Remove medicine ${index + 1}`} onClick={() => setPrescriptionDrafts((drafts) => drafts.filter((_, draftIndex) => draftIndex !== index))} className="text-slate-400 hover:text-rose-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {draft.sourceLine && <p className="text-xs text-slate-500">Recognized text: {draft.sourceLine}</p>}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Medicine name *</label>
                        <input className={inputCls} value={draft.name} onChange={(event) => updatePrescriptionDraft(index, 'name', event.target.value)} />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Dose / strength</label>
                        <input className={inputCls} placeholder="e.g. 500 mg" value={draft.dosage} onChange={(event) => updatePrescriptionDraft(index, 'dosage', event.target.value)} />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Frequency</label>
                        <select className={inputCls} value={draft.frequency} onChange={(event) => updatePrescriptionDraft(index, 'frequency', event.target.value)}>
                          <option>Once daily</option>
                          <option>Twice daily</option>
                          <option>Every half-day (12 hours)</option>
                          <option>Three times daily</option>
                          <option>As needed</option>
                          <option>Weekly</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Day or night</label>
                        <select className={inputCls} value={draft.timeOfDay} onChange={(event) => updatePrescriptionDraft(index, 'timeOfDay', event.target.value as 'day' | 'night')}>
                          <option value="day">Day</option>
                          <option value="night">Night</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Notes</label>
                        <input className={inputCls} placeholder="Optional instructions" value={draft.notes} onChange={(event) => updatePrescriptionDraft(index, 'notes', event.target.value)} />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              <div className="flex justify-end gap-3 pt-1">
                <button type="button" disabled={isReadingPrescription} onClick={() => setShowPrescriptionReview(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="button" disabled={isReadingPrescription || !prescriptionAttachment} onClick={savePrescription} className="px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 disabled:opacity-50">
                  Save Visit & Add Medicines
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">{editing ? 'Edit Medicine' : 'Add Medicine'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Medicine Name</label>
                <input className={inputCls} placeholder="Metformin" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Dosage</label>
                  <input className={inputCls} placeholder="500mg" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} />
                </div>
                <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Day or night</label>
                <select className={inputCls} value={form.timeOfDay} onChange={(e) => setForm({ ...form, timeOfDay: e.target.value as 'day' | 'night' })}>
                  <option value="day">Day</option>
                  <option value="night">Night</option>
                </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Tablets in stock (optional)</label>
                <input
                  type="number"
                  min="0"
                  className={inputCls}
                  placeholder="e.g. 30"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  {form.frequency === 'As needed'
                    ? 'Leave empty, or set a count to track it manually.'
                    : `Leave empty to skip stock tracking. Otherwise, tablets are deducted automatically at the end of each day (${form.frequency === 'Weekly' ? '1 tablet per week' : `${dailyDoseCount(form.frequency)} tablets per day`}).`}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Frequency</label>
                <select className={inputCls} value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                  <option>Once daily</option>
                  <option>Twice daily</option>
                  <option>Every half-day (12 hours)</option>
                  <option>Three times daily</option>
                  <option>As needed</option>
                  <option>Weekly</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Notes (optional)</label>
                <input className={inputCls} placeholder="Take with food" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <button onClick={save} className="w-full py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-[0.98]">
                {editing ? 'Update' : 'Add'} Medicine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
