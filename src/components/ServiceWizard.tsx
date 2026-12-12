import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileUp,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  extractAadhaarLast4,
  validateIndianMobile,
  type Language,
} from '../shared/rtoLogic.ts';
import type { Translations } from '../shared/i18n.ts';
import type { RtoService } from '../types/app.ts';

interface ServiceWizardProps {
  service: RtoService;
  lang: Language;
  t: Translations;
  onCancel: () => void;
  onOpenPrivacy: () => void;
  onTrackCreated: (trackingId: string) => void;
}

interface SubmissionSuccess {
  trackingId: string;
  messageText: string;
  whatsappUrl: string;
}

const TOTAL_STEPS = 6;

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vos-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export const ServiceWizard: React.FC<ServiceWizardProps> = ({
  service,
  lang,
  t,
  onCancel,
  onOpenPrivacy,
  onTrackCreated,
}) => {
  const [step, setStep] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [vehicleType, setVehicleType] = useState(service.vehicleOptions[0] || '');
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [filesByDocId, setFilesByDocId] = useState<Record<string, File>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<SubmissionSuccess | null>(null);
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  useEffect(() => {
    idempotencyKeyRef.current = createIdempotencyKey();
    setVehicleType(service.vehicleOptions[0] || '');
  }, [service.id, service.vehicleOptions]);

  const serviceTitle =
    lang === 'mr' ? service.nameMr : lang === 'hi' ? service.nameHi : service.nameEn;

  const validateCurrentStep = (): boolean => {
    setError('');
    if (step === 1 && customerName.trim().length < 2) {
      setError(t.errName);
      return false;
    }
    if (step === 2 && !validateIndianMobile(mobile)) {
      setError(t.errMobile);
      return false;
    }
    if (step === 3 && !dob) {
      setError(t.errDob);
      return false;
    }
    if (step === 4 && address.trim().length < 4) {
      setError(t.errAddress);
      return false;
    }
    if (step === 5 && !vehicleType.trim()) {
      setError(t.errVehicle);
      return false;
    }
    if (step === 6) {
      const digits = aadhaarInput.replace(/\D/g, '');
      if (digits.length > 0 && digits.length < 4) {
        setError(t.errAadhaar);
        return false;
      }
      if (!consentAccepted) {
        setError(t.errConsent);
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFileChange = (docId: string, file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be under 5 MB.');
      return;
    }
    setError('');
    setFilesByDocId((prev) => ({ ...prev, [docId]: file }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;

    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('serviceId', String(service.id));
      formData.append('serviceSlug', service.slug);
      formData.append('customerName', customerName.trim());
      formData.append('mobile', mobile.replace(/\D/g, ''));
      formData.append('language', lang);
      formData.append('dob', dob);
      formData.append('address', address.trim());
      formData.append('vehicleType', vehicleType.trim());
      formData.append('aadhaarLast4', extractAadhaarLast4(aadhaarInput));
      formData.append('consentAccepted', 'true');
      formData.append('idempotencyKey', idempotencyKeyRef.current);

      const docTypes: string[] = [];
      for (const [docId, file] of Object.entries(filesByDocId)) {
        docTypes.push(docId);
        formData.append('documents', file);
      }
      formData.append('docTypes', JSON.stringify(docTypes));

      const resp = await fetch('/api/applications', {
        method: 'POST',
        headers: {
          'X-Idempotency-Key': idempotencyKeyRef.current,
        },
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not submit application.');
      }

      idempotencyKeyRef.current = createIdempotencyKey();
      setSuccess({
        trackingId: data.trackingId,
        messageText: data.messageText,
        whatsappUrl: data.whatsappUrl,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <section className="max-w-2xl mx-auto px-4 sm:px-6 py-10 pb-24">
        <div className="mac-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 text-[#C6A878]">
            <CheckCircle2 className="w-9 h-9 shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
              {t.successTitle}
            </h1>
          </div>

          <div className="rounded-2xl bg-[#0B0D10] border border-[#C6A878]/35 p-5 text-center space-y-1.5">
            <p className="text-xs font-semibold text-[#C6A878]">{t.successTrackingLabel}</p>
            <p
              data-testid="submitted-tracking-id"
              className="text-3xl sm:text-4xl font-bold font-mono-data text-[#F8FAFC] tracking-tight"
            >
              {success.trackingId}
            </p>
            <p className="text-sm text-[#C7CBD1] pt-1">{serviceTitle}</p>
          </div>

          <div className="rounded-2xl bg-[#0B0D10]/85 border border-[#C7CBD1]/12 p-4">
            <p className="text-xs font-semibold text-[#A9C7E8] mb-2">WhatsApp / SMS Confirmation:</p>
            <pre className="whitespace-pre-wrap font-sans text-sm text-[#C7CBD1] leading-relaxed">
              {success.messageText}
            </pre>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={success.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mac-btn min-h-[52px] px-5 py-3 rounded-2xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] font-bold text-base flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              <span>{t.successWhatsappBtn}</span>
            </a>

            <button
              type="button"
              onClick={() => onTrackCreated(success.trackingId)}
              className="mac-btn min-h-[52px] px-5 py-3 rounded-2xl bg-[#242830] hover:bg-[#2F3540] border border-[#C7CBD1]/16 text-[#F8FAFC] font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{t.successTrackBtn}</span>
              <ArrowRight className="w-5 h-5 text-[#C6A878]" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[44px] text-sm font-medium text-[#8B93A1] hover:text-[#F8FAFC] cursor-pointer"
          >
            {t.successHomeBtn}
          </button>
        </div>
      </section>
    );
  }

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-24">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={step === 1 ? onCancel : () => setStep(step - 1)}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.back}</span>
        </button>

        <div className="text-right">
          <p className="text-xs font-semibold text-[#C6A878] tabular-nums">
            {t.stepOf} {step} / {TOTAL_STEPS}
          </p>
          <p className="text-sm font-bold text-[#F8FAFC] truncate max-w-[220px] sm:max-w-xs">
            {serviceTitle}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-[#242830] rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#648CFF] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <form
        onSubmit={
          step === TOTAL_STEPS
            ? handleSubmit
            : (e) => {
                e.preventDefault();
                handleNext();
              }
        }
        className="mac-card rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div key={step} className="animate-mac-step">
          {step === 1 && (
            <div className="space-y-4">
              <label
                htmlFor="wiz-name"
                className="block text-xl sm:text-2xl font-bold text-[#F8FAFC]"
              >
                {t.qNameTitle}
              </label>
              <input
                id="wiz-name"
                type="text"
                autoFocus
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t.qNamePlaceholder}
                className="w-full min-h-[56px] px-4 rounded-2xl border border-[#C7CBD1]/18 bg-[#0B0D10] text-lg text-[#F8FAFC] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#648CFF] focus:ring-1 focus:ring-[#648CFF]"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <label
                htmlFor="wiz-mobile"
                className="block text-xl sm:text-2xl font-bold text-[#F8FAFC]"
              >
                {t.qMobileTitle}
              </label>
              <p className="text-sm text-[#C7CBD1]">{t.qMobileHelp}</p>
              <div className="flex items-center gap-2.5">
                <span className="min-h-[56px] px-4 rounded-2xl bg-[#242830] border border-[#C7CBD1]/16 flex items-center text-lg font-bold text-[#C6A878] tabular-nums">
                  +91
                </span>
                <input
                  id="wiz-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoFocus
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9309177810"
                  className="flex-1 min-h-[56px] px-4 rounded-2xl border border-[#C7CBD1]/18 bg-[#0B0D10] text-xl font-bold font-mono-data text-[#F8FAFC] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#648CFF] focus:ring-1 focus:ring-[#648CFF]"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <label
                htmlFor="wiz-dob"
                className="block text-xl sm:text-2xl font-bold text-[#F8FAFC]"
              >
                {t.qDobTitle}
              </label>
              <input
                id="wiz-dob"
                type="date"
                autoFocus
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full min-h-[56px] px-4 rounded-2xl border border-[#C7CBD1]/18 bg-[#0B0D10] text-lg text-[#F8FAFC] focus:outline-none focus:border-[#648CFF] focus:ring-1 focus:ring-[#648CFF]"
              />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <label
                htmlFor="wiz-address"
                className="block text-xl sm:text-2xl font-bold text-[#F8FAFC]"
              >
                {t.qAddressTitle}
              </label>
              <textarea
                id="wiz-address"
                rows={4}
                autoFocus
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.qAddressPlaceholder}
                className="w-full p-4 rounded-2xl border border-[#C7CBD1]/18 bg-[#0B0D10] text-base sm:text-lg text-[#F8FAFC] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#648CFF] focus:ring-1 focus:ring-[#648CFF]"
              />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">{t.qVehicleTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {service.vehicleOptions.map((option) => {
                  const selected = vehicleType === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setVehicleType(option)}
                      aria-pressed={selected}
                      className={`mac-btn min-h-[56px] px-4 py-3 rounded-2xl border text-left text-base font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#C6A878] bg-[#242830] text-[#F8FAFC]'
                          : 'border-[#C7CBD1]/14 bg-[#0B0D10] text-[#C7CBD1] hover:border-[#C7CBD1]/35 hover:text-[#F8FAFC]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#F8FAFC]">{t.qDocsTitle}</h2>
                <p className="text-sm text-[#C7CBD1] mt-1.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#C6A878] shrink-0" />
                  <span>{t.qDocsHelp}</span>
                </p>
              </div>

              {/* Per-service document checklist uploaders */}
              <div className="space-y-3">
                {service.documentsChecklist.map((doc) => {
                  const label =
                    lang === 'mr' ? doc.labelMr : lang === 'hi' ? doc.labelHi : doc.labelEn;
                  const picked = filesByDocId[doc.id];
                  return (
                    <div
                      key={doc.id}
                      className="rounded-2xl border border-[#C7CBD1]/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0B0D10]/80"
                    >
                      <div>
                        <p className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                          {label}{' '}
                          {doc.required && (
                            <span className="text-[#C6A878] text-xs font-semibold">*</span>
                          )}
                        </p>
                        {picked && (
                          <p className="text-xs font-medium text-[#A9C7E8] mt-1">
                            {t.fileSelected} {picked.name}
                          </p>
                        )}
                      </div>
                      <label className="mac-btn inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#242830] border border-[#C7CBD1]/16 text-sm font-semibold text-[#F8FAFC] hover:bg-[#2F3540] cursor-pointer shrink-0">
                        <FileUp className="w-4 h-4 text-[#C6A878]" />
                        <span>{t.uploadPhotoOrPdf}</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="sr-only"
                          onChange={(e) => handleFileChange(doc.id, e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>

              {/* Aadhaar last-4 only */}
              <div className="space-y-2 pt-3 border-t border-[#C7CBD1]/12">
                <label htmlFor="wiz-aadhaar" className="block text-sm font-semibold text-[#F8FAFC]">
                  {t.qAadhaarLabel}
                </label>
                <p className="text-xs text-[#8B93A1]">{t.qAadhaarHelp}</p>
                <div className="flex items-center gap-2">
                  <span className="min-h-[48px] px-3 rounded-xl bg-[#242830] border border-[#C7CBD1]/14 flex items-center text-sm font-mono-data text-[#C7CBD1]">
                    XXXX-XXXX-
                  </span>
                  <input
                    id="wiz-aadhaar"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={aadhaarInput}
                    onChange={(e) => setAadhaarInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234"
                    className="w-32 min-h-[48px] px-4 rounded-xl border border-[#C7CBD1]/18 bg-[#0B0D10] text-lg font-bold font-mono-data text-[#F8FAFC] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#648CFF]"
                  />
                </div>
              </div>

              {/* Consent Checkbox */}
              <div className="pt-3 border-t border-[#C7CBD1]/12">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="wiz-consent"
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded border-[#C7CBD1]/30 accent-[#648CFF] shrink-0"
                  />
                  <span className="text-sm text-[#C7CBD1] leading-relaxed">
                    {t.qConsentText}{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="font-semibold text-[#A9C7E8] underline hover:text-[#F8FAFC] cursor-pointer"
                    >
                      {t.qConsentPrivacy}
                    </button>
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-red-950/60 border border-red-500/35 px-4 py-3 text-sm font-semibold text-red-200"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep(step - 1);
              }}
              className="mac-btn min-h-[52px] px-5 rounded-2xl border border-[#C7CBD1]/16 bg-[#242830] text-[#F8FAFC] font-semibold text-base hover:bg-[#2F3540] cursor-pointer"
            >
              {t.back}
            </button>
          ) : (
            <div />
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="submit"
              className="mac-btn min-h-[52px] px-8 rounded-2xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.next}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="mac-btn min-h-[52px] px-8 rounded-2xl bg-[#C6A878] hover:bg-[#D5B98A] text-[#0B0D10] font-bold text-base flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? t.submitting : t.submitApp}</span>
            </button>
          )}
        </div>
      </form>
    </section>
  );
};
