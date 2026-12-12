import React from 'react';
import { ArrowLeft, Phone, ShieldCheck } from 'lucide-react';
import { SHOP_INFO, type Translations } from '../shared/i18n.ts';

interface PrivacyViewProps {
  t: Translations;
  onBack: () => void;
}

export const PrivacyView: React.FC<PrivacyViewProps> = ({ t, onBack }) => {
  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.back}</span>
      </button>

      <div className="mac-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#C6A878]/12 border border-[#C6A878]/30 flex items-center justify-center text-[#C6A878] shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC]">{t.privacyTitle}</h1>
            <p className="text-sm font-semibold text-[#C6A878] mt-0.5">{t.footerDisclaimer}</p>
          </div>
        </div>

        <p className="text-base text-[#C7CBD1] leading-relaxed">{t.privacyIntro}</p>

        <ul className="space-y-3 list-disc pl-5 text-sm sm:text-base text-[#F8FAFC]/90 leading-relaxed">
          {t.privacyPoints.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>

        <div className="pt-5 border-t border-[#C7CBD1]/12 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-[#C7CBD1]">
            <p className="font-bold text-[#F8FAFC]">
              {SHOP_INFO.brandName} ({SHOP_INFO.agentName})
            </p>
            <p className="text-[#8B93A1]">{SHOP_INFO.addressEn}</p>
          </div>
          <a
            href={`tel:+91${SHOP_INFO.phonePrimary}`}
            className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold"
          >
            <Phone className="w-4 h-4" />
            <span className="tabular-nums">{SHOP_INFO.phonePrimary}</span>
          </a>
        </div>
      </div>
    </section>
  );
};
