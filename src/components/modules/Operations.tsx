import { useState } from 'react';
import type { AppData, OperationRecord } from '@/types';
import { uid, formatDate } from '@/lib/utils';
import { Calendar, MapPin, Pencil, Plus, Scissors, Trash2, X } from 'lucide-react';

type OperationForm = Omit<OperationRecord, 'id' | 'createdAt'>;

const emptyForm = (): OperationForm => ({
  procedure: '',
  date: new Date().toISOString().slice(0, 10),
  facility: '',
  surgeon: '',
  reason: '',
  notes: '',
});

export default function Operations({
  data,
  setData,
}: {
  data: AppData;
  setData: (updater: (prev: AppData) => AppData) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<OperationRecord | null>(null);
  const [form, setForm] = useState<OperationForm>(emptyForm);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const openEdit = (operation: OperationRecord) => {
    setEditing(operation);
    setForm({
      procedure: operation.procedure,
      date: operation.date,
      facility: operation.facility,
      surgeon: operation.surgeon || '',
      reason: operation.reason || '',
      notes: operation.notes || '',
    });
    setShowForm(true);
  };

  const save = () => {
    if (!form.procedure.trim() || !form.facility.trim()) return;

    if (editing) {
      setData((prev) => ({
        ...prev,
        operations: prev.operations.map((operation) =>
          operation.id === editing.id ? { ...operation, ...form } : operation,
        ),
      }));
    } else {
      const operation: OperationRecord = {
        id: uid(),
        createdAt: Date.now(),
        ...form,
      };
      setData((prev) => ({ ...prev, operations: [operation, ...prev.operations] }));
    }

    setShowForm(false);
  };

  const remove = (id: string) => {
    setData((prev) => ({
      ...prev,
      operations: prev.operations.filter((operation) => operation.id !== id),
    }));
  };

  const sorted = data.operations.slice().sort((a, b) => b.date.localeCompare(a.date));
  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Operations</h1>
          <p className="text-slate-500 text-sm mt-1">Keep a history of procedures and where they were performed.</p>
        </div>
        <button onClick={openAdd} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95">
          <Plus className="w-4 h-4" /> Add Operation
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          <Scissors className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No operations recorded yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((operation) => (
            <article key={operation.id} className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                    <Scissors className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-slate-800">{operation.procedure}</h2>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" />
                        {formatDate(new Date(`${operation.date}T12:00:00`).getTime())}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3 h-3" />
                        {operation.facility}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`Edit ${operation.procedure}`} onClick={() => openEdit(operation)} className="text-slate-400 hover:text-teal-500 transition p-1">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" aria-label={`Delete ${operation.procedure}`} onClick={() => remove(operation.id)} className="text-slate-400 hover:text-rose-500 transition p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {(operation.surgeon || operation.reason || operation.notes) && (
                <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {operation.surgeon && (
                    <div>
                      <dt className="text-xs font-medium text-slate-400 mb-0.5">Surgeon / doctor</dt>
                      <dd className="text-sm text-slate-700">{operation.surgeon}</dd>
                    </div>
                  )}
                  {operation.reason && (
                    <div>
                      <dt className="text-xs font-medium text-slate-400 mb-0.5">Reason / diagnosis</dt>
                      <dd className="text-sm text-slate-700">{operation.reason}</dd>
                    </div>
                  )}
                  {operation.notes && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium text-slate-400 mb-0.5">Notes</dt>
                      <dd className="text-sm text-slate-600 whitespace-pre-wrap">{operation.notes}</dd>
                    </div>
                  )}
                </dl>
              )}
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl">
              <h3 className="font-semibold text-slate-800">{editing ? 'Edit Operation' : 'Add Operation'}</h3>
              <button type="button" aria-label="Close" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Operation / procedure *</label>
                  <input className={inputCls} placeholder="e.g. Appendectomy" value={form.procedure} onChange={(event) => setForm({ ...form, procedure: event.target.value })} />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Date *</label>
                  <input type="date" className={inputCls} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Hospital / location *</label>
                <input className={inputCls} placeholder="Hospital or clinic name" value={form.facility} onChange={(event) => setForm({ ...form, facility: event.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Surgeon / doctor</label>
                <input className={inputCls} placeholder="Optional" value={form.surgeon} onChange={(event) => setForm({ ...form, surgeon: event.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Reason / diagnosis</label>
                <input className={inputCls} placeholder="Optional" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Notes</label>
                <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Recovery details or other notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
              </div>
              <button onClick={save} disabled={!form.procedure.trim() || !form.facility.trim()} className="w-full py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 disabled:opacity-50 transition">
                {editing ? 'Update Operation' : 'Save Operation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
