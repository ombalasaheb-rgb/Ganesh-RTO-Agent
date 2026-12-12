import React, { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { validateIndianMobile, type Language } from '../shared/rtoLogic.ts';
import type { RtoService } from '../types/app.ts';

interface AdminWalkInModalProps {
  services: RtoService[];
  onClose: () => void;
  onCreated: () => void;
}

export const AdminWalkInModal: React.FC<AdminWalkInModalProps> = ({
  services,
  onClose,
  onCreated,
}) => {
  const firstSvc = services[0];
  const [serviceId, setServiceId] = useState<number>(firstSvc?.id || 0);
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [language, setLanguage] = useState<Language>('mr');
  const [dob, setDob] = useState('1995-01-01');
  const [address, setAddress] = useState('Solapur');
  const [vehicleType, setVehicleType] = useState(firstSvc?.vehicleOptions[0] || 'LMV');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [totalFee, setTotalFee] = useState(firstSvc?.estimatedFee || 0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [llIssueDate, setLlIssueDate] = useState('');
  const [lmvLicenceDate, setLmvLicenceDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleServiceChange = (newId: number) => {
    setServiceId(newId);
    const svc = services.find((s) => s.id === newId);
    if (svc) {
      setVehicleType(svc.vehicleOptions[0] || 'LMV');
      setTotalFee(svc.estimatedFee);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (customerName.trim().length < 2) {
      setError('Customer name is required.');
      return;
    }
    if (!validateIndianMobile(mobile)) {
      setError('Valid 10-digit mobile number is required.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await authFetch('/api/admin/applications', {
        method: 'POST',
        body: JSON.stringify({
          serviceId,
          customerName,
          mobile,
          language,
          dob,
          address,
          vehicleType,
          aadhaarLast4,
          totalFee,
          paidAmount,
          paymentMode,
          llIssueDate: llIssueDate || null,
          lmvLicenceDate: lmvLicenceDate || null,
          notes,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not add walk-in customer.');
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save walk-in customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeSvc = services.find((s) => s.id === serviceId);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Add Walk-in Customer"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111827] border border-white/12 shadow-2xl">
        <div className="px-5 py-4 bg-[#0B0D10]/95 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#C6A878]" />
            <h2 className="text-lg font-extrabold text-[#F8FAFC]">Add Walk-in (Offline) Customer</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close walk-in form"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div role="alert" className="rounded-xl bg-red-950/60 border border-red-400/30 p-3 text-sm font-semibold text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="wi-svc" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                RTO Service
              </label>
              <select
                id="wi-svc"
                value={serviceId}
                onChange={(e) => handleServiceChange(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm font-semibold text-[#F8FAFC] focus:border-[#648CFF]"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn} ({s.nameMr})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wi-name" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Customer Name *
              </label>
              <input
                id="wi-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>

            <div>
              <label htmlFor="wi-mobile" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Mobile / WhatsApp (10 digits) *
              </label>
              <input
                id="wi-mobile"
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] font-mono-data focus:border-[#648CFF]"
              />
            </div>

            <div>
              <label htmlFor="wi-veh" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Vehicle Type
              </label>
              <select
                id="wi-veh"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              >
                {(activeSvc?.vehicleOptions || ['LMV', 'MCWG', 'HMV']).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wi-lang" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Message Language
              </label>
              <select
                id="wi-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              >
                <option value="mr">Marathi</option>
                <option value="hi">Hindi</option>
                <option value="en">English</option>
              </select>
            </div>

            <div>
              <label htmlFor="wi-dob" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Date of Birth
              </label>
              <input
                id="wi-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>

            <div>
              <label htmlFor="wi-aadhaar" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Aadhaar Last 4 Digits Only
              </label>
              <input
                id="wi-aadhaar"
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="1234"
                value={aadhaarLast4}
                onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] placeholder:text-[#C7CBD1]/45 font-mono-data focus:border-[#648CFF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="wi-addr" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Address
              </label>
              <input
                id="wi-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>

            <div>
              <label htmlFor="wi-fee" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Total Fee (₹)
              </label>
              <input
                id="wi-fee"
                type="number"
                min={0}
                value={totalFee}
                onChange={(e) => setTotalFee(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] font-mono-data focus:border-[#648CFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="wi-paid" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                  Advance Paid (₹)
                </label>
                <input
                  id="wi-paid"
                  type="number"
                  min={0}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] font-mono-data focus:border-[#648CFF]"
                />
              </div>
              <div>
                <label htmlFor="wi-mode" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                  Mode
                </label>
                <select
                  id="wi-mode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full min-h-[44px] px-2 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="wi-ll" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                LL Issue Date (Optional)
              </label>
              <input
                id="wi-ll"
                type="date"
                value={llIssueDate}
                onChange={(e) => setLlIssueDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>

            <div>
              <label htmlFor="wi-lmv" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                LMV Licence Date (For Heavy)
              </label>
              <input
                id="wi-lmv"
                type="date"
                value={lmvLicenceDate}
                onChange={(e) => setLmvLicenceDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] focus:border-[#648CFF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="wi-notes" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                Notes
              </label>
              <input
                id="wi-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Walk-in counter receipt, pending documents..."
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] placeholder:text-[#C7CBD1]/45 focus:border-[#648CFF]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-xl bg-[#242830] border border-white/10 text-sm font-bold text-[#F8FAFC] hover:bg-[#2F3540] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="mac-btn min-h-[44px] px-6 rounded-xl bg-[#648CFF] text-[#0B0D10] text-sm font-bold hover:bg-[#7A9EFF] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Walk-in Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
