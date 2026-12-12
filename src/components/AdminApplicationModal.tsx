import React, { useEffect, useState } from 'react';
import {
  Download,
  Eye,
  FileUp,
  IndianRupee,
  MessageCircle,
  Phone,
  Save,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import {
  STATUS_FLOW,
  buildWhatsAppDeepLink,
  type ApplicationStatus,
  type AutomationRulesConfig,
  type Language,
} from '../shared/rtoLogic.ts';
import type { Translations } from '../shared/i18n.ts';
import type { AdminApplicationDetail } from '../types/app.ts';
import { downloadReceiptPdf } from '../utils/exportTools.ts';

interface AdminApplicationModalProps {
  applicationId: number;
  settings: AutomationRulesConfig;
  t: Translations;
  onClose: () => void;
  onUpdated: () => void;
}

export const AdminApplicationModal: React.FC<AdminApplicationModalProps> = ({
  applicationId,
  settings,
  t,
  onClose,
  onUpdated,
}) => {
  const [detail, setDetail] = useState<AdminApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Editable fields
  const [status, setStatus] = useState<ApplicationStatus>('received');
  const [notes, setNotes] = useState('');
  const [language, setLanguage] = useState<Language>('mr');
  const [totalFee, setTotalFee] = useState(0);
  const [llIssueDate, setLlIssueDate] = useState('');
  const [drivingTestDate, setDrivingTestDate] = useState('');
  const [drivingTestPassed, setDrivingTestPassed] = useState(false);
  const [lmvLicenceDate, setLmvLicenceDate] = useState('');
  const [licenceExpiryDate, setLicenceExpiryDate] = useState('');
  const [rcExpiryDate, setRcExpiryDate] = useState('');
  const [fitnessExpiryDate, setFitnessExpiryDate] = useState('');
  const [insuranceExpiryDate, setInsuranceExpiryDate] = useState('');

  // Payment entry
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('cash');
  const [payRef, setPayRef] = useState('');
  const [payRemarks, setPayRemarks] = useState('');
  const [recordingPay, setRecordingPay] = useState(false);

  // Secure inline document preview
  const [previewDoc, setPreviewDoc] = useState<{
    name: string;
    mimeType: string;
    blobUrl: string;
  } | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await authFetch(`/api/admin/applications/${applicationId}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not load customer details.');
      setDetail(data);
      const a = data.application;
      setStatus(a.status);
      setNotes(a.notes || '');
      setLanguage(a.language || 'mr');
      setTotalFee(a.totalFee || 0);
      setLlIssueDate(a.llIssueDate || '');
      setDrivingTestDate(a.drivingTestDate || '');
      setDrivingTestPassed(Boolean(a.drivingTestPassed));
      setLmvLicenceDate(a.lmvLicenceDate || '');
      setLicenceExpiryDate(a.licenceExpiryDate || '');
      setRcExpiryDate(a.rcExpiryDate || '');
      setFitnessExpiryDate(a.fitnessExpiryDate || '');
      setInsuranceExpiryDate(a.insuranceExpiryDate || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
    return () => {
      if (previewDoc?.blobUrl) URL.revokeObjectURL(previewDoc.blobUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const resp = await authFetch(`/api/admin/applications/${applicationId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          notes,
          language,
          totalFee: Number(totalFee) || 0,
          llIssueDate: llIssueDate || null,
          drivingTestDate: drivingTestDate || null,
          drivingTestPassed,
          lmvLicenceDate: lmvLicenceDate || null,
          licenceExpiryDate: licenceExpiryDate || null,
          rcExpiryDate: rcExpiryDate || null,
          fitnessExpiryDate: fitnessExpiryDate || null,
          insuranceExpiryDate: insuranceExpiryDate || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Update failed.');
      setFeedback('Customer record updated.');
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid fee amount.');
      return;
    }
    setRecordingPay(true);
    setError('');
    try {
      const resp = await authFetch(`/api/admin/applications/${applicationId}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount: amt,
          mode: payMode,
          referenceNo: payRef,
          remarks: payRemarks,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not record payment.');
      setPayAmount('');
      setPayRef('');
      setPayRemarks('');
      setFeedback(`Payment ₹${amt} recorded (${data.payment.receiptNo}).`);
      await loadDetail();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment error.');
    } finally {
      setRecordingPay(false);
    }
  };

  const handleViewDocument = async (docId: number, originalName: string, mimeType: string) => {
    setError('');
    try {
      const resp = await authFetch(`/api/admin/documents/${docId}`);
      if (!resp.ok) throw new Error('Unable to open document.');
      const blob = await resp.blob();
      if (previewDoc?.blobUrl) URL.revokeObjectURL(previewDoc.blobUrl);
      const blobUrl = URL.createObjectURL(blob);
      setPreviewDoc({ name: originalName, mimeType, blobUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document preview failed.');
    }
  };

  const handleAdminUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingDoc(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('docType', 'office_scan');
      const resp = await authFetch(`/api/admin/applications/${applicationId}/documents`, {
        method: 'POST',
        body: fd,
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Upload failed.');
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const closePreview = () => {
    if (previewDoc?.blobUrl) URL.revokeObjectURL(previewDoc.blobUrl);
    setPreviewDoc(null);
  };

  const app = detail?.application;
  const balance = app ? Math.max(0, app.totalFee - app.paidAmount) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Application Details"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#111827] border border-white/12 shadow-2xl">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-[#0B0D10]/95 border-b border-white/10 px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold font-mono-data text-[#C6A878]">
              {app?.trackingId || '...'}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#F8FAFC]">
              {app?.customerName || 'Loading...'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {loading && <p className="text-sm text-[#C7CBD1]">Loading customer details...</p>}

          {error && (
            <div role="alert" className="rounded-xl bg-red-950/60 border border-red-400/30 p-3 text-sm font-semibold text-red-200">
              {error}
            </div>
          )}

          {feedback && (
            <div role="status" className="rounded-xl bg-[#648CFF]/15 border border-[#648CFF]/35 p-3 text-sm font-semibold text-[#A9C7E8]">
              {feedback}
            </div>
          )}

          {app && detail && (
            <>
              {/* Quick Customer Summary + Direct Contact */}
              <div className="rounded-xl bg-[#0B0D10] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-[#F8FAFC]">
                    {detail.service.nameEn} <span aria-hidden="true">·</span> {app.vehicleType}
                  </p>
                  <p className="text-[#C7CBD1]">
                    Mobile: <strong className="font-mono-data text-[#F8FAFC]">{app.mobile}</strong>{' '}
                    <span aria-hidden="true">·</span> Aadhaar:{' '}
                    <strong className="font-mono-data text-[#F8FAFC]">{app.aadhaarMasked}</strong>{' '}
                    <span aria-hidden="true">·</span> DOB:{' '}
                    <span className="font-mono-data">{app.dob}</span>
                  </p>
                  <p className="text-[#C7CBD1]">Address: {app.address}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:+91${app.mobile}`}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#242830] border border-white/10 text-[#F8FAFC] text-xs font-bold hover:bg-[#2F3540]"
                  >
                    <Phone className="w-4 h-4 text-[#C6A878]" />
                    <span>Call</span>
                  </a>
                  <a
                    href={buildWhatsAppDeepLink(
                      app.mobile,
                      `Namaskar ${app.customerName}, update for ${app.trackingId}: Status is ${t.statuses[app.status]}. - Viraj Online Services, Solapur (9309177810)`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#648CFF] text-[#0B0D10] text-xs font-bold hover:bg-[#7A9EFF]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Status, Notes & Reminder Milestone Dates Form */}
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="adm-status" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                      Application Status
                    </label>
                    <select
                      id="adm-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm font-semibold text-[#F8FAFC] focus:border-[#648CFF]"
                    >
                      {STATUS_FLOW.map((st) => (
                        <option key={st} value={st}>
                          {t.statuses[st]} ({st})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="adm-lang" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                      Customer Language
                    </label>
                    <select
                      id="adm-lang"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as Language)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm font-semibold text-[#F8FAFC] focus:border-[#648CFF]"
                    >
                      <option value="mr">Marathi (मराठी)</option>
                      <option value="hi">Hindi (हिंदी)</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="adm-total-fee" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                      Total Fee (₹)
                    </label>
                    <input
                      id="adm-total-fee"
                      type="number"
                      min={0}
                      value={totalFee}
                      onChange={(e) => setTotalFee(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm font-mono-data font-bold text-[#F8FAFC] focus:border-[#648CFF]"
                    />
                  </div>
                </div>

                {/* Milestone Dates for Automatic Reminders */}
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <h3 className="text-sm font-extrabold text-[#F8FAFC]">
                    Reminder Dates (Automatic WhatsApp &amp; SMS Triggers)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label htmlFor="dt-ll" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        LL Issue Date (+{settings.llWaitingDays}d rule)
                      </label>
                      <input
                        id="dt-ll"
                        type="date"
                        value={llIssueDate}
                        onChange={(e) => setLlIssueDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                    <div>
                      <label htmlFor="dt-test" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        Driving Test Date (-{settings.drivingTestReminderDays}d alert)
                      </label>
                      <input
                        id="dt-test"
                        type="date"
                        value={drivingTestDate}
                        onChange={(e) => setDrivingTestDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                    <div>
                      <label htmlFor="dt-lmv" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        LMV Licence Date (+{settings.heavyVehicleYears}yr heavy)
                      </label>
                      <input
                        id="dt-lmv"
                        type="date"
                        value={lmvLicenceDate}
                        onChange={(e) => setLmvLicenceDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-[#F8FAFC] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={drivingTestPassed}
                          onChange={(e) => setDrivingTestPassed(e.target.checked)}
                          className="w-4 h-4 rounded border-white/20 accent-[#648CFF]"
                        />
                        <span>Driving Test Passed</span>
                      </label>
                    </div>
                    <div>
                      <label htmlFor="dt-lic-exp" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        Licence Expiry
                      </label>
                      <input
                        id="dt-lic-exp"
                        type="date"
                        value={licenceExpiryDate}
                        onChange={(e) => setLicenceExpiryDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                    <div>
                      <label htmlFor="dt-rc-exp" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        RC Expiry
                      </label>
                      <input
                        id="dt-rc-exp"
                        type="date"
                        value={rcExpiryDate}
                        onChange={(e) => setRcExpiryDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                    <div>
                      <label htmlFor="dt-fit-exp" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        Fitness Expiry
                      </label>
                      <input
                        id="dt-fit-exp"
                        type="date"
                        value={fitnessExpiryDate}
                        onChange={(e) => setFitnessExpiryDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                    <div>
                      <label htmlFor="dt-ins-exp" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                        Insurance Expiry
                      </label>
                      <input
                        id="dt-ins-exp"
                        type="date"
                        value={insuranceExpiryDate}
                        onChange={(e) => setInsuranceExpiryDate(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#0B0D10] border border-white/12 text-xs text-[#F8FAFC] focus:border-[#648CFF]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="adm-notes" className="block text-xs font-bold text-[#C7CBD1] mb-1">
                    Admin Internal Notes (Never visible to customer)
                  </label>
                  <textarea
                    id="adm-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Application number, slot time, pending document note..."
                    className="w-full p-3 rounded-xl bg-[#0B0D10] border border-white/12 text-sm text-[#F8FAFC] placeholder:text-[#C7CBD1]/45 focus:border-[#648CFF]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl bg-[#648CFF] text-[#0B0D10] text-sm font-bold hover:bg-[#7A9EFF] disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>

              {/* Private Documents Section */}
              <div className="pt-4 border-t border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#F8FAFC]">
                    Uploaded Documents (Admin Only — {detail.documents.length})
                  </h3>
                  <label className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-white/12 bg-[#242830] text-xs font-bold text-[#F8FAFC] hover:bg-[#2F3540] cursor-pointer">
                    <FileUp className="w-4 h-4 text-[#C6A878]" />
                    <span>{uploadingDoc ? 'Uploading...' : 'Add Document'}</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="sr-only"
                      onChange={(e) => handleAdminUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>

                {detail.documents.length === 0 ? (
                  <p className="text-xs text-[#C7CBD1]/70">No documents uploaded yet.</p>
                ) : (
                  <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-[#0B0D10]">
                    {detail.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#F8FAFC] truncate">{doc.originalName}</p>
                          <p className="text-xs text-[#C7CBD1]/75">
                            {doc.docType} <span aria-hidden="true">·</span>{' '}
                            {Math.round(doc.sizeBytes / 1024)} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewDocument(doc.id, doc.originalName, doc.mimeType)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#242830] border border-white/10 text-[#F8FAFC] text-xs font-bold hover:bg-[#2F3540] shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#A9C7E8]" />
                          <span>View</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fee Recording & PDF Receipts */}
              <div className="pt-4 border-t border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#F8FAFC]">
                    Fees &amp; PDF Receipts
                  </h3>
                  <p className="text-xs font-mono-data font-bold text-[#C7CBD1]">
                    Total: ₹{app.totalFee} · Paid: ₹{app.paidAmount} ·{' '}
                    <span className={balance > 0 ? 'text-[#C6A878]' : 'text-[#A9C7E8]'}>
                      Balance: ₹{balance}
                    </span>
                  </p>
                </div>

                <form
                  onSubmit={handleRecordPayment}
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 bg-[#0B0D10] p-3.5 rounded-xl border border-white/10"
                >
                  <input
                    type="number"
                    min={1}
                    placeholder="Amount ₹"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="min-h-[42px] px-3 rounded-lg border border-white/12 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#C7CBD1]/45 font-mono-data"
                    aria-label="Fee amount"
                  />
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value)}
                    className="min-h-[42px] px-3 rounded-lg border border-white/12 bg-[#111827] text-sm text-[#F8FAFC]"
                    aria-label="Payment mode"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI / PhonePe / GPay</option>
                    <option value="card">Card</option>
                    <option value="online">Bank Transfer</option>
                  </select>
                  <input
                    type="text"
                    placeholder="UTR / Ref (opt)"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    className="min-h-[42px] px-3 rounded-lg border border-white/12 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#C7CBD1]/45"
                    aria-label="Payment reference"
                  />
                  <input
                    type="text"
                    placeholder="Remarks (opt)"
                    value={payRemarks}
                    onChange={(e) => setPayRemarks(e.target.value)}
                    className="min-h-[42px] px-3 rounded-lg border border-white/12 bg-[#111827] text-sm text-[#F8FAFC] placeholder:text-[#C7CBD1]/45"
                    aria-label="Payment remarks"
                  />
                  <button
                    type="submit"
                    disabled={recordingPay}
                    className="col-span-2 sm:col-span-1 min-h-[42px] px-3 rounded-lg bg-[#648CFF] text-[#0B0D10] text-xs font-bold hover:bg-[#7A9EFF] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>{recordingPay ? 'Saving...' : 'Add Fee'}</span>
                  </button>
                </form>

                {detail.payments.length > 0 && (
                  <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-[#0B0D10]">
                    {detail.payments.map((pay) => (
                      <div
                        key={pay.id}
                        className="p-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-bold text-[#F8FAFC] font-mono-data">
                            {pay.receiptNo} · ₹{pay.amount.toLocaleString('en-IN')}{' '}
                            <span className="font-sans text-xs font-normal text-[#C7CBD1]/75">
                              ({pay.mode.toUpperCase()})
                            </span>
                          </p>
                          <p className="text-xs text-[#C7CBD1]/70">
                            {new Date(pay.receivedAt).toLocaleDateString('en-IN')} ·{' '}
                            {pay.remarks || 'Fee received'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadReceiptPdf(app, pay, settings)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#C6A878] text-[#0B0D10] text-xs font-bold hover:bg-[#D4BA8E] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Receipt PDF</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Secure Inline Document Preview Overlay */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={previewDoc.name}
        >
          <div className="w-full max-w-3xl max-h-[88vh] bg-[#111827] border border-white/12 rounded-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3 bg-[#0B0D10]">
              <p className="text-sm font-bold text-[#F8FAFC] truncate">{previewDoc.name}</p>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Close preview"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-[#0B0D10] flex items-center justify-center">
              {previewDoc.mimeType.startsWith('image/') ? (
                <img
                  src={previewDoc.blobUrl}
                  alt={previewDoc.name}
                  className="max-w-full max-h-[72vh] object-contain rounded-lg"
                />
              ) : (
                <iframe
                  src={previewDoc.blobUrl}
                  title={previewDoc.name}
                  className="w-full h-[72vh] rounded-lg bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
