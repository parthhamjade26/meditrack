import { useState, useRef } from 'react';
import { AppData, DoctorVisit, Attachment } from '@/types';
import { uid, formatDate } from '@/lib/utils';
import { Plus, Stethoscope, Trash2, X, Pencil, FileText, Image as ImageIcon, Upload, Calendar } from 'lucide-react';

export default function DoctorVisits({ data, setData }: { data: AppData; setData: (updater: (prev: AppData) => AppData) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<DoctorVisit | null>(null);
  const [form, setForm] = useState({ doctorName: '', date: new Date().toISOString().slice(0, 10), diagnosis: '', notes: '', followUpDate: '' });
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [previewAtt, setPreviewAtt] = useState<Attachment | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const openAdd = () => {
    setEditing(null);
    setForm({ doctorName: '', date: new Date().toISOString().slice(0, 10), diagnosis: '', notes: '', followUpDate: '' });
    setAttachments([]);
    setShowForm(true);
  };

  const openEdit = (v: DoctorVisit) => {
    setEditing(v);
    setForm({ doctorName: v.doctorName, date: v.date, diagnosis: v.diagnosis, notes: v.notes, followUpDate: v.followUpDate || '' });
    setAttachments(v.attachments);
    setShowForm(true);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (file.size > 5 * 1024 * 1024) return; // skip >5MB
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [...prev, { id: uid(), name: file.name, type: file.type, dataUrl: reader.result as string }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const save = () => {
    if (!form.doctorName.trim()) return;
    if (editing) {
      setData((prev) => ({
        ...prev,
        visits: prev.visits.map((v) => (v.id === editing.id ? { ...v, ...form, followUpDate: form.followUpDate || undefined, attachments } : v)),
      }));
    } else {
      const visit: DoctorVisit = { id: uid(), createdAt: Date.now(), ...form, followUpDate: form.followUpDate || undefined, attachments };
      setData((prev) => ({ ...prev, visits: [visit, ...prev.visits] }));
    }
    setShowForm(false);
  };

  const remove = (id: string) => {
    setData((prev) => ({ ...prev, visits: prev.visits.filter((v) => v.id !== id) }));
  };

  const sorted = data.visits.slice().sort((a, b) => b.createdAt - a.createdAt);
  const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Doctor Visits</h1>
          <p className="text-slate-500 text-sm mt-1">Log appointments, prescriptions, and follow-ups.</p>
        </div>
        <button onClick={openAdd} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-95 shadow-md shadow-teal-500/30">
          <Plus className="w-4 h-4" /> Log Visit
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          <Stethoscope className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No doctor visits logged yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((v) => (
            <div key={v.id} className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">{v.doctorName}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" /> {formatDate(new Date(`${v.date}T12:00:00`).getTime())}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(v)} className="text-slate-300 hover:text-teal-500 transition p-1">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(v.id)} className="text-slate-300 hover:text-rose-500 transition p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-0.5">Diagnosis</div>
                  <div className="text-sm text-slate-700">{v.diagnosis || '—'}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-0.5">Follow-up</div>
                  <div className="text-sm text-slate-700">{v.followUpDate ? formatDate(new Date(`${v.followUpDate}T12:00:00`).getTime()) : '—'}</div>
                </div>
              </div>
              {v.notes && (
                <div className="mb-3">
                  <div className="text-xs font-medium text-slate-400 mb-0.5">Notes</div>
                  <div className="text-sm text-slate-600">{v.notes}</div>
                </div>
              )}
              {v.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-50">
                  {v.attachments.map((a) => (
                    <button key={a.id} onClick={() => setPreviewAtt(a)} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 transition text-xs text-slate-600">
                      {a.type.startsWith('image/') ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                      <span className="max-w-[120px] truncate">{a.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl">
              <h3 className="font-semibold text-slate-800">{editing ? 'Edit Visit' : 'Log Doctor Visit'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Doctor Name</label>
                  <input className={inputCls} placeholder="Dr. Smith" value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-1.5 block">Visit Date</label>
                  <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Diagnosis</label>
                <input className={inputCls} placeholder="Hypertension" value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Notes / Prescription</label>
                <textarea className={inputCls + ' resize-none'} rows={3} placeholder="Prescribed Lisinopril 10mg..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Follow-up Date</label>
                <input type="date" className={inputCls} value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Attachments (Prescription images/PDFs)</label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center cursor-pointer hover:border-teal-400 transition"
                >
                  <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                  <p className="text-xs text-slate-500">Click to upload images or PDFs (max 5MB each)</p>
                  <input ref={fileRef} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
                </div>
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {attachments.map((a) => (
                      <div key={a.id} className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs text-slate-600">
                        {a.type.startsWith('image/') ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                        <span className="max-w-[100px] truncate">{a.name}</span>
                        <button onClick={() => removeAttachment(a.id)} className="text-slate-400 hover:text-rose-500">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={save} className="w-full py-2.5 rounded-xl bg-teal-500 text-white text-sm font-semibold hover:bg-teal-600 transition active:scale-[0.98]">
                {editing ? 'Update' : 'Save'} Visit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attachment preview modal */}
      {previewAtt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4" onClick={() => setPreviewAtt(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <span className="text-sm font-medium text-slate-700 truncate">{previewAtt.name}</span>
              <button onClick={() => setPreviewAtt(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-auto max-h-[80vh] flex items-center justify-center">
              {previewAtt.type.startsWith('image/') ? (
                <img src={previewAtt.dataUrl} alt={previewAtt.name} className="max-w-full max-h-[70vh] rounded-lg" />
              ) : (
                <iframe src={previewAtt.dataUrl} title={previewAtt.name} className="w-full h-[70vh] rounded-lg" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
