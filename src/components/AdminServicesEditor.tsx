import React, { useState } from 'react';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { ChecklistItem, RtoService } from '../types/app.ts';

interface AdminServicesEditorProps {
  services: RtoService[];
  onRefresh: () => void;
}

export const AdminServicesEditor: React.FC<AdminServicesEditorProps> = ({
  services,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<RtoService | null>(null);
  const [creating, setCreating] = useState(false);

  const [nameEn, setNameEn] = useState('');
  const [nameMr, setNameMr] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descMr, setDescMr] = useState('');
  const [descHi, setDescHi] = useState('');
  const [estimatedFee, setEstimatedFee] = useState(500);
  const [accentColor, setAccentColor] = useState('blue');
  const [vehicleText, setVehicleText] = useState('LMV, MCWG');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openEdit = (svc: RtoService) => {
    setCreating(false);
    setEditing(svc);
    setNameEn(svc.nameEn);
    setNameMr(svc.nameMr);
    setNameHi(svc.nameHi);
    setDescEn(svc.descEn);
    setDescMr(svc.descMr);
    setDescHi(svc.descHi);
    setEstimatedFee(svc.estimatedFee);
    setAccentColor(svc.accentColor);
    setVehicleText(svc.vehicleOptions.join(', '));
    setChecklist(svc.documentsChecklist.map((c) => ({ ...c })));
    setError('');
  };

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setNameEn('');
    setNameMr('');
    setNameHi('');
    setDescEn('');
    setDescMr('');
    setDescHi('');
    setEstimatedFee(500);
    setAccentColor('blue');
    setVehicleText('Two Wheeler (MCWG), Four Wheeler (LMV)');
    setChecklist([
      {
        id: 'aadhaar',
        labelMr: 'आधार कार्ड',
        labelHi: 'आधार कार्ड',
        labelEn: 'Aadhaar Card',
        required: true,
      },
    ]);
    setError('');
  };

  const addChecklistRow = () => {
    setChecklist((prev) => [
      ...prev,
      {
        id: `doc_${Date.now()}`,
        labelMr: '',
        labelHi: '',
        labelEn: '',
        required: true,
      },
    ]);
  };

  const updateChecklistRow = (idx: number, patch: Partial<ChecklistItem>) => {
    setChecklist((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeChecklistRow = (idx: number) => {
    setChecklist((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) {
      setError('English service title is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        nameEn: nameEn.trim(),
        nameMr: nameMr.trim() || nameEn.trim(),
        nameHi: nameHi.trim() || nameEn.trim(),
        descEn: descEn.trim(),
        descMr: descMr.trim() || descEn.trim(),
        descHi: descHi.trim() || descEn.trim(),
        estimatedFee: Number(estimatedFee) || 0,
        accentColor,
        vehicleOptions: vehicleText
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean),
        documentsChecklist: checklist
          .filter((c) => c.labelEn.trim() || c.labelMr.trim())
          .map((c) => ({
            id: c.id || `doc_${Date.now()}`,
            labelEn: c.labelEn.trim() || c.labelMr.trim(),
            labelMr: c.labelMr.trim() || c.labelEn.trim(),
            labelHi: c.labelHi.trim() || c.labelEn.trim(),
            required: c.required,
          })),
      };

      const url = editing ? `/api/admin/services/${editing.id}` : '/api/admin/services';
      const method = editing ? 'PATCH' : 'POST';
      const resp = await authFetch(url, { method, body: JSON.stringify(payload) });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not save service.');

      setEditing(null);
      setCreating(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (svc: RtoService) => {
    await authFetch(`/api/admin/services/${svc.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !svc.isActive }),
    });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#F8FAFC]">
            RTO Services &amp; Document Checklists
          </h2>
          <p className="text-sm text-[#C7CBD1]">
            Add new services or edit required documents shown on customer forms.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#648CFF] text-[#0B0D10] text-sm font-bold hover:bg-[#7A9EFF] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      {(editing || creating) && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-[#111827] border border-[#648CFF]/35 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#F8FAFC]">
              {editing ? `Edit: ${editing.nameEn}` : 'Create New RTO Service'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setCreating(false);
              }}
              aria-label="Close service editor"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-red-950/60 border border-red-400/30 p-3 text-sm font-semibold text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Name (English) *</label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Name (Marathi)</label>
              <input
                type="text"
                value={nameMr}
                onChange={(e) => setNameMr(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Name (Hindi)</label>
              <input
                type="text"
                value={nameHi}
                onChange={(e) => setNameHi(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Description (English)</label>
              <input
                type="text"
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Description (Marathi)</label>
              <input
                type="text"
                value={descMr}
                onChange={(e) => setDescMr(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Description (Hindi)</label>
              <input
                type="text"
                value={descHi}
                onChange={(e) => setDescHi(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Estimated Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={estimatedFee}
                onChange={(e) => setEstimatedFee(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] font-mono-data focus:border-[#648CFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">Card Color Accent</label>
              <select
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              >
                <option value="blue">Electric Blue</option>
                <option value="red">Champagne Gold</option>
                <option value="yellow">Ice Blue</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Vehicle Options (comma-separated)
              </label>
              <input
                type="text"
                value={vehicleText}
                onChange={(e) => setVehicleText(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>
          </div>

          {/* Checklist editor */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#F8FAFC]">Document Checklist</p>
              <button
                type="button"
                onClick={addChecklistRow}
                className="text-xs font-bold text-[#648CFF] hover:text-[#A9C7E8] hover:underline cursor-pointer"
              >
                + Add Document
              </button>
            </div>
            {checklist.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="English label"
                  value={item.labelEn}
                  onChange={(e) => updateChecklistRow(idx, { labelEn: e.target.value })}
                  className="sm:col-span-4 min-h-[38px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] placeholder:text-[#C7CBD1]/45"
                />
                <input
                  type="text"
                  placeholder="Marathi label"
                  value={item.labelMr}
                  onChange={(e) => updateChecklistRow(idx, { labelMr: e.target.value })}
                  className="sm:col-span-3 min-h-[38px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] placeholder:text-[#C7CBD1]/45"
                />
                <input
                  type="text"
                  placeholder="Hindi label"
                  value={item.labelHi}
                  onChange={(e) => updateChecklistRow(idx, { labelHi: e.target.value })}
                  className="sm:col-span-3 min-h-[38px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] placeholder:text-[#C7CBD1]/45"
                />
                <div className="sm:col-span-2 flex items-center justify-between gap-2">
                  <label className="text-xs text-[#C7CBD1] flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.required}
                      onChange={(e) => updateChecklistRow(idx, { required: e.target.checked })}
                      className="accent-[#648CFF]"
                    />
                    <span>Req</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeChecklistRow(idx)}
                    aria-label="Remove document item"
                    className="p-1.5 text-red-400 hover:bg-red-950/60 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#648CFF] text-[#0B0D10] text-sm font-bold hover:bg-[#7A9EFF] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Service'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map((svc) => (
          <div
            key={svc.id}
            className="mac-card rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">{svc.nameEn}</h3>
                  <p className="text-sm text-[#C7CBD1]">{svc.nameMr}</p>
                </div>
                <span className="font-mono-data text-sm font-bold text-[#C6A878]">
                  ₹{svc.estimatedFee}
                </span>
              </div>
              <p className="text-xs text-[#C7CBD1]/75 mt-2">
                Documents: {svc.documentsChecklist.map((d) => d.labelEn).join(' · ') || 'None'}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/8">
              <button
                type="button"
                onClick={() => toggleActive(svc)}
                className={`text-xs font-bold cursor-pointer ${
                  svc.isActive ? 'text-[#A9C7E8]' : 'text-[#C7CBD1]/45'
                }`}
              >
                {svc.isActive ? 'Visible to customers' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => openEdit(svc)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#242830] border border-white/10 text-xs font-bold text-[#F8FAFC] hover:bg-[#2F3540] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
