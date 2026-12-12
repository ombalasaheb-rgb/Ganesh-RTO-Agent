import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Car,
  CreditCard,
  FileText,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import type { Language } from '../shared/rtoLogic.ts';
import { SHOP_INFO, type Translations } from '../shared/i18n.ts';
import {
  getActiveCinematicChapter,
  splitEditorialTokens,
  type ShowcaseModelId,
} from '../three/rtoSceneLogic.ts';
import type { RtoService, ShopPublicConfig } from '../types/app.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';
import { Flip3DVisitingCard, Tilt3DCard } from './Tilt3DCard.tsx';
import { MagneticAnchor, RevealOnScroll } from './PremiumMotion.tsx';

// Real shop, team, Solapur RTO entrance, and official visiting card photos
const REAL_PHOTOS = {
  shopfront: '/assets/aistudio/IMG_20261210_172908_cc3f4f58.jpg',
  counterLaptop: '/assets/aistudio/IMG_20261210_172934_74dbeccd.jpg',
  documentDesk: '/assets/aistudio/IMG_20261210_172939_cad7a78a.jpg',
  solapurRtoGate: '/assets/aistudio/IMG_20261210_172955_d6f557d9.jpg',
  visitingCard: '/assets/aistudio/IMG_20261210_173050_2d3b6f65.jpg',
} as const;

interface CustomerHomeProps {
  lang: Language;
  t: Translations;
  services: RtoService[];
  loadingServices: boolean;
  shop: ShopPublicConfig | null;
  active3DModel: ShowcaseModelId;
  onChange3DModel: (model: ShowcaseModelId) => void;
  onSelectService: (service: RtoService) => void;
  onQuickTrack: (query: string) => void;
}

function getServiceName(s: RtoService, lang: Language): string {
  if (lang === 'mr') return s.nameMr;
  if (lang === 'hi') return s.nameHi;
  return s.nameEn;
}

function getServiceDesc(s: RtoService, lang: Language): string {
  if (lang === 'mr') return s.descMr;
  if (lang === 'hi') return s.descHi;
  return s.descEn;
}

function getDocLabel(
  doc: RtoService['documentsChecklist'][number],
  lang: Language,
): string {
  if (lang === 'mr') return doc.labelMr;
  if (lang === 'hi') return doc.labelHi;
  return doc.labelEn;
}

function ServiceIcon({ icon, accent }: { icon: string; accent: string }) {
  const colorClass =
    accent === 'red'
      ? 'bg-[#d49b63]/12 text-[#d49b63] border-[#d49b63]/30'
      : accent === 'yellow'
        ? 'bg-[#a9c7e8]/12 text-[#a9c7e8] border-[#a9c7e8]/30'
        : 'bg-[#648cff]/12 text-[#648cff] border-[#648cff]/30';

  const IconComp =
    icon === 'id-card'
      ? CreditCard
      : icon === 'car'
        ? Car
        : icon === 'refresh'
          ? RefreshCw
          : icon === 'truck'
            ? Truck
            : icon === 'indian-rupee'
              ? IndianRupee
              : FileText;

  return (
    <div
      className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${colorClass}`}
      aria-hidden="true"
    >
      <IconComp className="w-5 h-5" />
    </div>
  );
}

/**
 * Splits Latin lines per character and Devanagari lines per word (preserving ligatures/matras)
 * for the signature blur-up staggered reveal (0.035s per token).
 */
function EditorialHeading({
  lines,
  as = 'h2',
  className = '',
}: {
  lines: string[];
  as?: 'h1' | 'h2';
  className?: string;
}) {
  let tokenIndex = 0;
  const Tag = as;
  return (
    <Tag
      className={`cinematic-title font-editorial text-[#fff6ed] font-normal tracking-[0.015em] leading-[1.02] drop-shadow-[0_12px_34px_rgba(0,0,0,0.72)] ${className}`}
    >
      {lines.map((line, lineIdx) => {
        const tokens = splitEditorialTokens(line);
        return (
          <span key={lineIdx} className="block">
            {tokens.map((tok, tokIdx) => {
              const delay = tokenIndex * 0.035;
              tokenIndex += 1;
              return (
                <span
                  key={`${lineIdx}-${tokIdx}`}
                  className="char"
                  style={{ transitionDelay: `${delay.toFixed(3)}s` }}
                >
                  {tok === ' ' ? '\u00A0' : tok}
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}

interface ChapterCopy {
  eyebrow: string;
  lines: string[];
  col1: string;
  col2: string;
}

function getChaptersCopy(lang: Language, agentName: string, addressText: string): ChapterCopy[] {
  if (lang === 'mr') {
    return [
      {
        eyebrow: `MH-13 सोलापूर · ${agentName}`,
        lines: ['विराज ऑनलाईन', 'सर्व्हिसेस् सोलापूर'],
        col1: 'न्यु आरटीओ ऑफिस, गेट नं. १ समोर, विजापूर रोड, सोलापूर — लर्निंग व पर्मनंट लायसन्स, वाहन ट्रान्सफर, हेवी परमिट आणि सर्व आरटीओ कामकाज.',
        col2: 'एका क्लिकवर अर्ज करा, प्रत्येक टप्प्याचे थेट स्टेटस पहा आणि ३० दिवसांचे ऑटो व्हाट्सअ‍ॅप रिमाइंडर मिळवा.',
      },
      {
        eyebrow: 'प्रत्यक्ष अधिकृत काउंटर · गेट नं. १ समोर',
        lines: ['न्यु आरटीओ ऑफिस', 'विजापूर रोड, सोलापूर'],
        col1: `${addressText}. थेट गणेश कांबळे यांच्या मार्गदर्शनाखाली अचूक कागदपत्रे तपासणी व त्वरित ऑनलाइन नोंदणी.`,
        col2: 'कोणतीही चुकीची माहिती नाही — प्रत्येक कामाची पावती व अधिकृत ट्रॅकिंग आयडी थेट मोबाईलवर.',
      },
      {
        eyebrow: 'हेवी लायसन्स · ऑटो रिमाइंडर प्रणाली',
        lines: ['ट्रक, टेम्पो व', 'हेवी वाहन सेवा'],
        col1: 'ट्रक, पिकअप, टेम्पो व आयशर हेवी लायसन्स, फिटनेस, परमिट, एनओसी व आरसी ट्रान्सफरची संपूर्ण सोय.',
        col2: 'लर्निंगनंतर ३० दिवसांनी टेस्ट रिमाइंडर, २ वर्षांनी हेवी अपडेट व मुदत संपण्यापूर्वी ३० दिवस आधी नूतनीकरण संदेश.',
      },
      {
        eyebrow: 'डिजिटल ई-पेमेंट · झटपट आरटीओ प्रक्रिया',
        lines: ['डिजिटल ई-पेमेंट', 'सोपी ऑनलाइन सेवा'],
        col1: 'वाहन टॅक्स, चलन, फी भरणा आणि कागदपत्रे अपलोड आता घरबसल्या सुरक्षितपणे करा.',
        col2: 'खालील ६ सेवांमधून तुमची सेवा निवडा आणि २ मिनिटांत अर्ज पूर्ण करा.',
      },
    ];
  }

  if (lang === 'hi') {
    return [
      {
        eyebrow: `MH-13 सोलापुर · ${agentName}`,
        lines: ['विराज ऑनलाइन', 'सर्विसेज सोलापुर'],
        col1: 'न्यू आरटीओ ऑफिस, गेट नं. 1 के सामने, विजापुर रोड, सोलापुर — लर्निंग व पक्का लाइसेंस, वाहन ट्रांसफर, हेवी परमिट और सभी आरटीओ सेवाएं.',
        col2: 'सरल स्टेप-बाय-स्टेप फॉर्म भरें, लाइव स्टेटस ट्रैक करें और 30 दिन का ऑटो व्हाट्सएप रिमाइंडर पाएं.',
      },
      {
        eyebrow: 'विश्वसनीय काउंटर · गेट नं. 1 के सामने',
        lines: ['न्यू आरटीओ ऑफिस', 'विजापुर रोड, सोलापुर'],
        col1: `${addressText}. गणेश कांबले के प्रत्यक्ष मार्गदर्शन में सटीक दस्तावेज जांच और त्वरित ऑनलाइन आवेदन.`,
        col2: 'पारदर्शी प्रक्रिया — हर आवेदन की पक्की रसीद और ट्रैकिंग आईडी सीधे आपके मोबाइल पर.',
      },
      {
        eyebrow: 'हेवी लाइसेंस · ऑटो रिमाइंडर सिस्टम',
        lines: ['ट्रक, टेम्पो व', 'हेवी वाहन सेवा'],
        col1: 'ट्रक, पिकअप, टेम्पो व आयशर हेवी लाइसेंस, फिटनेस, परमिट, एनओसी और वाहन स्वामित्व ट्रांसफर.',
        col2: 'लर्निंग के 30 दिन बाद टेस्ट संदेश, 2 साल बाद हेवी अपग्रेड और एक्सपायरी से 30 दिन पहले रिन्यूअल अलर्ट.',
      },
      {
        eyebrow: 'डिजिटल ई-पेमेंट · तेज आरटीओ प्रोसेसिंग',
        lines: ['डिजिटल ई-पेमेंट', 'सरल ऑनलाइन सेवा'],
        col1: 'वाहन टैक्स, चालान, ऑनलाइन फीस भुगतान और दस्तावेज अपलोड अब घर बैठे सुरक्षित रूप से करें.',
        col2: 'नीचे दी गई 6 सेवाओं में से चुनें और 2 मिनट में आवेदन पूरा करें.',
      },
    ];
  }

  return [
    {
      eyebrow: `MH-13 Solapur · ${agentName}`,
      lines: ['Viraj Online', 'Services Solapur'],
      col1: 'New RTO Office, opposite Gate No. 1, Vijapur Road, Solapur — Learning & Permanent Licences, RC transfer, Heavy Vehicle permits, and e-payments.',
      col2: 'Simple one-question-per-screen filing, live status tracking, and automatic 30-day WhatsApp & SMS alerts.',
    },
    {
      eyebrow: 'Verified Physical Counter · Gate No. 1 Front',
      lines: ['New RTO Office', 'Vijapur Road, Solapur'],
      col1: `${addressText}. Direct hands-on verification and instant portal submission guided by Ganesh Kamble.`,
      col2: 'Transparent document checklists, official fee receipts, and real-time tracking IDs sent directly to your phone.',
    },
    {
      eyebrow: 'Heavy Commercial · Automated Milestones',
      lines: ['Heavy Vehicle &', 'Smart Reminders'],
      col1: 'Truck, pickup, tempo, and Eicher heavy badges, fitness certificates, national permits, NOC, and hypothecation.',
      col2: 'Automatic 30-day Learning test alerts, 2-year Heavy upgrade triggers, and 30-day pre-expiry renewal reminders.',
    },
    {
      eyebrow: 'Digital E-Payment · Instant Filing',
      lines: ['Digital E-Payment', 'Effortless Filing'],
      col1: 'Road tax, e-challan clearance, and encrypted Aadhaar-masked document uploads built for fast 4G networks.',
      col2: 'Choose any of the 6 RTO services below to start your application in under two minutes.',
    },
  ];
}

export const CustomerHome: React.FC<CustomerHomeProps> = ({
  lang,
  t,
  services,
  loadingServices,
  shop,
  active3DModel,
  onChange3DModel,
  onSelectService,
  onQuickTrack,
}) => {
  const [trackInput, setTrackInput] = useState('');
  const [activeChapter, setActiveChapter] = useState<0 | 1 | 2 | 3>(0);
  const [hasMounted, setHasMounted] = useState(false);
  const manualModelOverrideRef = useRef(false);

  const phonePrimary = shop?.phonePrimary || SHOP_INFO.phonePrimary;
  const phoneSecondary = shop?.phoneSecondary || SHOP_INFO.phoneSecondary;
  const agentName = shop?.agentName || SHOP_INFO.agentName;
  const addressText =
    lang === 'mr'
      ? SHOP_INFO.addressMr
      : lang === 'hi'
        ? SHOP_INFO.addressHi
        : shop?.shopAddress || SHOP_INFO.addressEn;

  const chapters = getChaptersCopy(lang, agentName, addressText);

  // Trigger initial blur-up reveal smoothly after first frame
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setHasMounted(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Track which of the 4 cinematic chapters is active (re-renders ONLY on integer chapter transitions)
  useEffect(() => {
    let lastChapter: 0 | 1 | 2 | 3 = 0;

    const updateChapter = () => {
      const trackEl = document.getElementById('cinematic-story-track');
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const span = Math.max(1, trackEl.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / span));
      const nextChapter = getActiveCinematicChapter(progress);

      if (nextChapter !== lastChapter) {
        lastChapter = nextChapter;
        setActiveChapter(nextChapter);

        if (!manualModelOverrideRef.current) {
          if (nextChapter === 0 || nextChapter === 1) {
            onChange3DModel('car');
          } else if (nextChapter === 2) {
            onChange3DModel('truck');
          } else {
            onChange3DModel('bike');
          }
        }
      }
    };

    updateChapter();
    window.addEventListener('scroll', updateChapter, { passive: true });
    window.addEventListener('resize', updateChapter, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateChapter);
      window.removeEventListener('resize', updateChapter);
    };
  }, [onChange3DModel]);

  const handleManualModelSelect = (id: ShowcaseModelId) => {
    manualModelOverrideRef.current = true;
    onChange3DModel(id);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackInput.trim().length >= 4) {
      onQuickTrack(trackInput.trim());
    }
  };

  const scrollToServices = () => {
    document.getElementById('services-list')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative">
      {/* ========================================================================
          PART 1: 4-CHAPTER SCROLL-DRIVEN CINEMATIC WEBGL STORYTELLING STAGE
          (Molten Bronze -> Deep Sapphire waves + 360° Satin-Bronze 3D Orbit)
          ======================================================================== */}
      <section
        id="cinematic-story-track"
        aria-label="Viraj Online Services Cinematic Showcase"
        className="relative h-[340vh]"
      >
        <div className="sticky top-0 h-screen overflow-hidden">
          {/* Subtle lower-edge dark atmospheric scrim guaranteeing razor-sharp ivory text legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] bg-gradient-to-t from-black/82 via-black/32 to-transparent z-[1]"
          />

          {/* Compact Top-Right 3D Sculpture Preset Selector (below 70px rule, zero overlap with text/rail) */}
          <div
            className="absolute top-[84px] right-4 sm:right-[60px] z-20 flex items-center gap-1 rounded-full bg-black/75 border border-[#fff6ed]/16 p-1"
            role="group"
            aria-label="3D Vehicle Showcase Selector"
          >
            {(
              [
                { id: 'car', label: lang === 'en' ? '4-Wheeler' : 'फोर व्हीलर' },
                { id: 'truck', label: lang === 'en' ? 'Heavy Truck' : 'हेवी ट्रक' },
                { id: 'bike', label: lang === 'en' ? '2-Wheeler' : 'टु व्हीलर' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-preset={preset.id}
                aria-pressed={active3DModel === preset.id}
                onClick={() => handleManualModelSelect(preset.id)}
                className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active3DModel === preset.id
                    ? 'bg-[#d49b63] text-black font-semibold'
                    : 'text-[#fff6ed]/75 hover:text-[#fff6ed]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* CHAPTER 0: MOLTEN BRONZE HERO (Bottom-left monumental Italiana title + 2-column description) */}
          <div
            data-testid="cinematic-slide-0"
            data-active={hasMounted && activeChapter === 0 ? 'true' : 'false'}
            className="cinematic-slide absolute inset-0 z-10 flex flex-col justify-end px-5 sm:px-12 lg:px-[60px] pb-20 sm:pb-14 pt-[128px]"
          >
            <div className="max-w-5xl space-y-5 sm:space-y-6">
              <p className="cinematic-desc text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#d49b63]">
                {chapters[0].eyebrow}
              </p>

              <EditorialHeading
                as="h1"
                lines={chapters[0].lines}
                className="text-[clamp(2.3rem,6.4vw,5.8rem)]"
              />

              {/* Signature 2-Column Editorial Description Row */}
              <div className="cinematic-desc grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 pt-2 items-end">
                <p className="md:col-span-5 text-sm sm:text-[15px] text-[#fff6ed]/85 leading-relaxed max-w-md">
                  {chapters[0].col1}
                </p>

                <div className="md:col-span-7 space-y-4">
                  <p className="text-xs sm:text-sm text-[#fff6ed]/70 leading-relaxed max-w-md">
                    {chapters[0].col2}
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <MagneticAnchor
                      href="#services-list"
                      strength={4}
                      className="mac-btn inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#fff6ed] hover:bg-[#e9d5be] text-black text-xs sm:text-sm font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0"
                    >
                      <span>{t.heroCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </MagneticAnchor>

                    <a
                      href={`tel:+91${phonePrimary}`}
                      className="mac-btn inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-black/75 hover:bg-black border border-[#fff6ed]/25 text-[#fff6ed] text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#d49b63]" />
                      <span>{phonePrimary}</span>
                    </a>

                    <PWAInstallButton t={t} compact />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* CHAPTER 1: VERIFIED SHOPFRONT TOP-TO-BOTTOM CLIP-PATH PHOTO WIPE + OFFSET HEADLINE */}
          <div
            data-testid="cinematic-slide-1"
            data-active={hasMounted && activeChapter === 1 ? 'true' : 'false'}
            className="cinematic-slide absolute inset-0 z-10 flex flex-col justify-end px-5 sm:px-12 lg:px-[60px] pb-20 sm:pb-14 pt-[92px]"
          >
            {/* Top-left Architectural Image Mask (Wipes top-to-bottom on Chapter 1) */}
            <div
              data-testid="editorial-shopfront-mask"
              data-active={hasMounted && activeChapter === 1 ? 'true' : 'false'}
              className="editorial-image-mask absolute top-[92px] left-5 sm:left-[60px] w-[176px] sm:w-[22vw] max-w-[290px] aspect-[4/3] sm:aspect-square overflow-hidden border border-[#fff6ed]/18 bg-black shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
            >
              <img
                src={REAL_PHOTOS.shopfront}
                alt="Viraj Online Centre real shopfront opposite New RTO Office Gate No. 1, Vijapur Road, Solapur"
                className="w-full h-full object-cover object-[50%_26%]"
              />
            </div>

            <div className="max-w-2xl space-y-4 sm:space-y-5">
              <p className="cinematic-desc text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#d49b63]">
                {chapters[1].eyebrow}
              </p>

              <EditorialHeading
                lines={chapters[1].lines}
                className="text-[clamp(2.1rem,5.4vw,4.9rem)]"
              />

              <div className="cinematic-desc grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-1">
                <p className="text-sm text-[#fff6ed]/85 leading-relaxed">
                  {chapters[1].col1}
                </p>
                <p className="text-xs sm:text-sm text-[#fff6ed]/70 leading-relaxed">
                  {chapters[1].col2}
                </p>
              </div>
            </div>
          </div>

          {/* CHAPTER 2: HEAVY VEHICLE & AUTOMATED REMINDERS (BRONZE -> SAPPHIRE TRANSITION) */}
          <div
            data-testid="cinematic-slide-2"
            data-active={hasMounted && activeChapter === 2 ? 'true' : 'false'}
            className="cinematic-slide absolute inset-0 z-10 flex flex-col justify-end lg:items-end px-5 sm:px-12 lg:px-[76px] pb-20 sm:pb-14 pt-[128px]"
          >
            <div className="max-w-2xl lg:text-right space-y-4 sm:space-y-5">
              <p className="cinematic-desc text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#a9c7e8]">
                {chapters[2].eyebrow}
              </p>

              <EditorialHeading
                lines={chapters[2].lines}
                className="text-[clamp(2.1rem,5.4vw,4.9rem)]"
              />

              <div className="cinematic-desc grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-1 lg:text-left">
                <p className="text-sm text-[#fff6ed]/85 leading-relaxed">
                  {chapters[2].col1}
                </p>
                <p className="text-xs sm:text-sm text-[#fff6ed]/70 leading-relaxed">
                  {chapters[2].col2}
                </p>
              </div>
            </div>
          </div>

          {/* CHAPTER 3: DIGITAL E-PAYMENT OVER DEEP SAPPHIRE WAVES */}
          <div
            data-testid="cinematic-slide-3"
            data-active={hasMounted && activeChapter === 3 ? 'true' : 'false'}
            className="cinematic-slide absolute inset-0 z-10 flex flex-col justify-end px-5 sm:px-12 lg:px-[60px] pb-20 sm:pb-14 pt-[128px]"
          >
            <div className="max-w-4xl space-y-5">
              <p className="cinematic-desc text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#648cff]">
                {chapters[3].eyebrow}
              </p>

              <EditorialHeading
                lines={chapters[3].lines}
                className="text-[clamp(2.15rem,5.6vw,5.1rem)]"
              />

              <div className="cinematic-desc flex flex-col md:flex-row md:items-end justify-between gap-6 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-2xl">
                  <p className="text-sm text-[#fff6ed]/85 leading-relaxed">
                    {chapters[3].col1}
                  </p>
                  <p className="text-xs sm:text-sm text-[#fff6ed]/70 leading-relaxed">
                    {chapters[3].col2}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={scrollToServices}
                  className="mac-btn inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-[#fff6ed] hover:bg-[#a9c7e8] text-black text-xs sm:text-sm font-bold uppercase tracking-[0.08em] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.servicesTitle}</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================
          PART 2: FULL INTERACTIVE VIRAJ ONLINE SERVICES HUB
          (Quick Track, All 6 RTO Services, 3D Flippable Card, Real Solapur Gallery)
          ======================================================================== */}
      <div className="relative z-10 bg-gradient-to-b from-black/65 via-[#050812]/90 to-[#04060b]/96 border-t border-[#fff6ed]/12 pt-16 pb-24 space-y-16">
        {/* Quick Track Strip */}
        <RevealOnScroll>
          <section className="max-w-6xl mx-auto px-5 sm:px-8">
            <form
              onSubmit={handleTrackSubmit}
              className="mac-card rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row items-stretch md:items-center gap-5"
            >
              <div className="md:w-1/3">
                <h2 className="text-base sm:text-lg font-bold text-[#fff6ed]">
                  {t.trackBoxTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[#94a3b8] font-mono-data mt-1">
                  VOS-2026-1001 <span aria-hidden="true">/</span> 9823011223
                </p>
              </div>
              <div className="flex-1 flex flex-col sm:flex-row gap-3">
                <label htmlFor="quick-track-input" className="sr-only">
                  {t.trackBoxPlaceholder}
                </label>
                <input
                  id="quick-track-input"
                  type="text"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder={t.trackBoxPlaceholder}
                  className="flex-1 min-h-[52px] px-4 rounded-2xl border border-[#fff6ed]/18 bg-black/80 text-base text-[#fff6ed] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#d49b63] focus:ring-1 focus:ring-[#d49b63] transition-colors"
                />
                <button
                  type="submit"
                  className="mac-btn inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-2xl bg-[#fff6ed] hover:bg-[#e9d5be] text-black text-sm sm:text-base font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>{t.trackBoxButton}</span>
                </button>
              </div>
            </form>
          </section>
        </RevealOnScroll>

        {/* All 6 RTO Service Cards */}
        <section
          id="services-list"
          className="scroll-mt-[92px] max-w-6xl mx-auto px-5 sm:px-8 space-y-8"
        >
          <RevealOnScroll>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#fff6ed]/12">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d49b63]">
                  MH-13 Solapur · Online &amp; Offline Services
                </p>
                <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#fff6ed] tracking-wide mt-2">
                  {t.servicesTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#d1d5db] mt-2">{t.servicesSub}</p>
              </div>
            </div>
          </RevealOnScroll>

          {loadingServices ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-3xl bg-[#0c1220]/70 border border-[#fff6ed]/10 p-6 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service, index) => (
                <RevealOnScroll key={service.id} delayMs={index * 50}>
                  <Tilt3DCard maxDeg={5} className="rounded-3xl h-full">
                    <article className="mac-card mac-card-interactive h-full flex flex-col justify-between rounded-3xl p-6 sm:p-7">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <ServiceIcon icon={service.icon} accent={service.accentColor} />
                          <span className="text-xs font-semibold text-[#94a3b8] font-mono-data pt-1">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg sm:text-xl font-bold text-[#fff6ed] leading-snug">
                            {getServiceName(service, lang)}
                          </h3>
                          <p className="text-sm text-[#d1d5db] mt-2 leading-relaxed">
                            {getServiceDesc(service, lang)}
                          </p>
                        </div>

                        {service.documentsChecklist.length > 0 && (
                          <div className="pt-4 border-t border-[#fff6ed]/10 space-y-1.5">
                            <p className="text-xs font-semibold text-[#d49b63]">{t.docsNeeded}:</p>
                            <p className="text-xs text-[#94a3b8] leading-relaxed">
                              {service.documentsChecklist
                                .map((d) => getDocLabel(d, lang))
                                .join(' · ')}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="pt-6 space-y-3">
                        <p className="text-xs font-medium text-[#94a3b8]">
                          {t.feeConfirmAtCounter}
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectService(service)}
                          className="mac-btn w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#181f2c] hover:bg-[#fff6ed] text-[#fff6ed] hover:text-black border border-[#fff6ed]/14 hover:border-[#fff6ed] text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>{t.applyButton}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  </Tilt3DCard>
                </RevealOnScroll>
              ))}
            </div>
          )}
        </section>

        {/* Authentic Solapur Office, Team, Opposite RTO Gate & 3D Flippable Official Visiting Card */}
        <RevealOnScroll>
          <section className="max-w-6xl mx-auto px-5 sm:px-8 space-y-8">
            <div className="space-y-1.5 pb-4 border-b border-[#fff6ed]/12">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d49b63]">
                Verified Physical Office · Vijapur Road, Solapur
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal text-[#fff6ed] tracking-wide">
                {t.shopSectionTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#d1d5db]">{t.shopSectionSub}</p>
            </div>

            {/* Official 3D Flippable Visiting Card + Verified Contact Details */}
            <div className="mac-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 bg-[#070a10] p-5 sm:p-7 flex flex-col justify-center border-b lg:border-b-0 lg:border-r border-[#fff6ed]/10">
                <Flip3DVisitingCard
                  imageSrc={REAL_PHOTOS.visitingCard}
                  imageAlt="Official visiting card of Viraj Online Services, Digital E-Payment, Mo 9309177810, 7775077050, New RTO Office Gate No. 1, Vijapur Road, Solapur"
                  caption={t.galleryCardCaption}
                  flipLabel={t.flipCard3dBtn}
                  flipBackLabel={t.flipCardFrontBtn}
                  brandTitle={t.brand}
                  agentName={agentName}
                  phonePrimary={phonePrimary}
                  phoneSecondary={phoneSecondary}
                  addressText={addressText}
                  mapUrl={SHOP_INFO.mapUrl}
                  callNowLabel={t.callNow}
                  whatsappLabel={t.whatsappNow}
                  openMapLabel={t.openMap}
                />
              </div>

              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-[#94a3b8]">{t.shopAgentLabel}</dt>
                    <dd className="text-lg font-bold text-[#fff6ed] mt-1">{agentName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#94a3b8]">{t.shopPhoneLabel}</dt>
                    <dd className="text-base font-bold text-[#a9c7e8] mt-1 tabular-nums">
                      <a href={`tel:+91${phonePrimary}`} className="hover:text-[#fff6ed]">
                        {phonePrimary}
                      </a>
                      <span className="text-[#fff6ed]/30 mx-1.5">/</span>
                      <a href={`tel:+91${phoneSecondary}`} className="hover:text-[#fff6ed]">
                        {phoneSecondary}
                      </a>
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-[#94a3b8]">{t.shopAddressLabel}</dt>
                    <dd className="text-base font-semibold text-[#fff6ed] mt-1 leading-snug">
                      {addressText}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-[#94a3b8]">{t.shopTimingsLabel}</dt>
                    <dd className="text-sm font-medium text-[#d1d5db] mt-1">
                      {t.shopTimingsValue}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-[#fff6ed]/10">
                  <a
                    href={SHOP_INFO.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mac-btn inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#d49b63] hover:bg-[#e1ae79] text-black text-sm font-bold whitespace-nowrap shrink-0"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{t.openMap}</span>
                  </a>

                  <a
                    href={`tel:+91${phonePrimary}`}
                    className="mac-btn inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#181f2c] hover:bg-[#232d40] border border-[#fff6ed]/18 text-[#fff6ed] text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    <Phone className="w-4 h-4 text-[#d49b63]" />
                    <span>{t.callNow}</span>
                  </a>

                  <a
                    href={`https://wa.me/91${phonePrimary}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mac-btn inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#fff6ed] hover:bg-[#a9c7e8] text-black text-sm font-bold whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t.whatsappNow}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Real 4-Photo Editorial Gallery: Shopfront, Processing Desk, Verification Counter, Opposite Solapur RTO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <Tilt3DCard maxDeg={4} className="rounded-3xl">
                <figure className="mac-card rounded-3xl overflow-hidden flex flex-col h-full">
                  <div className="aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={REAL_PHOTOS.shopfront}
                      alt="Viraj Online Centre real shopfront in front of New RTO Office Gate No. 1, Vijapur Road, Solapur"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-[50%_26%]"
                    />
                  </div>
                  <figcaption className="px-4 py-3.5 text-xs sm:text-sm font-semibold text-[#fff6ed]">
                    {t.galleryShopCaption}
                  </figcaption>
                </figure>
              </Tilt3DCard>

              <Tilt3DCard maxDeg={4} className="rounded-3xl">
                <figure className="mac-card rounded-3xl overflow-hidden flex flex-col h-full">
                  <div className="aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={REAL_PHOTOS.counterLaptop}
                      alt="Online RTO form submission and licence processing desk at Viraj Online Services"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-[50%_58%]"
                    />
                  </div>
                  <figcaption className="px-4 py-3.5 text-xs sm:text-sm font-semibold text-[#fff6ed]">
                    {t.galleryCounterCaption}
                  </figcaption>
                </figure>
              </Tilt3DCard>

              <Tilt3DCard maxDeg={4} className="rounded-3xl">
                <figure className="mac-card rounded-3xl overflow-hidden flex flex-col h-full">
                  <div className="aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={REAL_PHOTOS.documentDesk}
                      alt="Document verification and customer guidance desk at Viraj Online Services"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-[50%_52%]"
                    />
                  </div>
                  <figcaption className="px-4 py-3.5 text-xs sm:text-sm font-semibold text-[#fff6ed]">
                    {t.galleryDeskCaption}
                  </figcaption>
                </figure>
              </Tilt3DCard>

              <Tilt3DCard maxDeg={4} className="rounded-3xl">
                <figure className="mac-card rounded-3xl overflow-hidden flex flex-col h-full">
                  <div className="aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={REAL_PHOTOS.solapurRtoGate}
                      alt="Sub-Regional Transport Office Solapur main entrance located opposite Viraj Online Services"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-[50%_76%]"
                    />
                  </div>
                  <figcaption className="px-4 py-3.5 text-xs sm:text-sm font-semibold text-[#fff6ed]">
                    {t.galleryRtoCaption}
                  </figcaption>
                </figure>
              </Tilt3DCard>
            </div>
          </section>
        </RevealOnScroll>
      </div>
    </div>
  );
};
