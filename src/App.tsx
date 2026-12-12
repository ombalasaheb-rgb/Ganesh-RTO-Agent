import React, { useEffect, useState } from 'react';
import { Menu, MessageCircle, Phone, X } from 'lucide-react';
import type { Language } from './shared/rtoLogic.ts';
import { SHOP_INFO, TRANSLATIONS } from './shared/i18n.ts';
import type { ShowcaseModelId } from './three/rtoSceneLogic.ts';
import type { RtoService, ShopPublicConfig } from './types/app.ts';
import { CustomerHome } from './components/CustomerHome.tsx';
import { ServiceWizard } from './components/ServiceWizard.tsx';
import { TrackStatusView } from './components/TrackStatusView.tsx';
import { PrivacyView } from './components/PrivacyView.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { CinematicBackdrop3D } from './components/CinematicBackdrop3D.tsx';
import { CinematicOverlayChrome } from './components/CinematicOverlayChrome.tsx';

const AdminPanel = React.lazy(() =>
  import('./components/AdminPanel.tsx').then((m) => ({ default: m.AdminPanel })),
);

type ViewMode = 'home' | 'apply' | 'track' | 'privacy' | 'admin';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('viraj_lang');
      if (saved === 'mr' || saved === 'hi' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'mr'; // Marathi default
  });

  const [view, setView] = useState<ViewMode>('home');
  const [active3DModel, setActive3DModel] = useState<ShowcaseModelId>('car');
  const [services, setServices] = useState<RtoService[]>([]);
  const [shop, setShop] = useState<ShopPublicConfig | null>(null);
  const [loadingServices, setLoadingServices] = useState(true);
  const [selectedService, setSelectedService] = useState<RtoService | null>(null);
  const [trackQuery, setTrackQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = TRANSLATIONS[lang];

  const handleLangChange = (nextLang: Language) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem('viraj_lang', nextLang);
    } catch {
      // ignore
    }
    document.documentElement.lang = nextLang;
  };

  const fetchServices = async () => {
    setLoadingServices(true);
    try {
      const resp = await fetch('/api/services');
      const data = await resp.json();
      if (resp.ok && Array.isArray(data.services)) {
        setServices(data.services);
        setShop(data.shop || null);
      }
    } catch (err) {
      console.error('Failed to fetch services:', err);
    } finally {
      setLoadingServices(false);
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    fetchServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigateTo = (nextView: ViewMode) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (svc: RtoService) => {
    setSelectedService(svc);
    navigateTo('apply');
  };

  const handleQuickTrack = (q: string) => {
    setTrackQuery(q);
    navigateTo('track');
  };

  const phonePrimary = shop?.phonePrimary || SHOP_INFO.phonePrimary;
  const phoneSecondary = shop?.phoneSecondary || SHOP_INFO.phoneSecondary;

  return (
    <div className="min-h-screen flex flex-col luxury-atmosphere text-[#fff6ed] relative">
      {/* Unified Fixed Full-Viewport Three.js Molten Bronze -> Deep Sapphire Stage */}
      <CinematicBackdrop3D
        activeModel={active3DModel}
        showSculpture={view === 'home'}
      />

      {/* Architectural 5-Line Editorial Grid, Drifting Dots, Stories Rail & Custom Cursor */}
      <CinematicOverlayChrome
        showStoriesRail={view === 'home'}
        enableCustomCursor={view === 'home'}
      />

      <OfflineIndicator text={t.offlineBanner} />

      {/* Minimalist 70px Fixed Editorial Header Aligned with Horizontal Grid Rule */}
      <header className="fixed top-0 left-0 right-0 z-30 h-[70px] bg-black/78 transition-colors">
        <div className="h-full w-full px-4 sm:px-10 lg:px-[60px] flex items-center justify-between gap-4">
          {/* Left: Wide-tracked uppercase brand wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-[#fff6ed] hover:text-[#d49b63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brand}
          </button>

          {/* Center: Minimalist Nav Links with Signature 3px Dot Dividers */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-4 lg:gap-5 text-xs uppercase tracking-[0.12em] font-medium text-[#fff6ed]/75"
          >
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home'
                  ? 'text-[#fff6ed] font-semibold'
                  : 'hover:text-[#fff6ed]'
              }`}
            >
              {t.navHome}
            </button>
            <span className="w-[3px] h-[3px] rounded-full bg-white/40 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                navigateTo('home');
                setTimeout(() => {
                  document.getElementById('services-list')?.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }}
              className="py-1 hover:text-[#fff6ed] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navServices}
            </button>
            <span className="w-[3px] h-[3px] rounded-full bg-white/40 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => navigateTo('track')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'track'
                  ? 'text-[#fff6ed] font-semibold'
                  : 'hover:text-[#fff6ed]'
              }`}
            >
              {t.navTrack}
            </button>
            <span className="w-[3px] h-[3px] rounded-full bg-white/40 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => navigateTo('privacy')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'privacy'
                  ? 'text-[#fff6ed] font-semibold'
                  : 'hover:text-[#fff6ed]'
              }`}
            >
              {t.navPrivacy}
            </button>
            <span className="w-[3px] h-[3px] rounded-full bg-white/40 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'admin'
                  ? 'text-[#fff6ed] font-semibold'
                  : 'hover:text-[#fff6ed]'
              }`}
            >
              {t.navAdmin}
            </button>
          </nav>

          {/* Right: Compact Language Switcher + Signature Ivory Pill Contact CTA */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div
              className="inline-flex items-center rounded-full bg-black/75 border border-[#fff6ed]/16 p-0.5"
              role="group"
              aria-label="Language selector"
            >
              {(
                [
                  { code: 'mr', label: 'मराठी' },
                  { code: 'hi', label: 'हिंदी' },
                  { code: 'en', label: 'EN' },
                ] as const
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleLangChange(item.code)}
                  aria-pressed={lang === item.code}
                  className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    lang === item.code
                      ? 'bg-[#fff6ed] text-black'
                      : 'text-[#fff6ed]/70 hover:text-[#fff6ed]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <a
              href={`tel:+91${phonePrimary}`}
              className="mac-btn hidden sm:inline-flex items-center justify-center gap-2 px-4 lg:px-5 py-2 rounded-[20px] bg-[#fff6ed] hover:bg-[#e9d5be] text-black text-[11px] font-semibold uppercase tracking-[0.09em] whitespace-nowrap shrink-0"
            >
              <span>{t.callNow}</span>
              <span
                className="w-[6px] h-[6px] rounded-full border-[1.5px] border-black shrink-0"
                aria-hidden="true"
              />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full border border-[#fff6ed]/16 bg-black/75 text-[#fff6ed] hover:border-[#d49b63] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#fff6ed]/12 bg-[#06070a]/98 px-4 py-3 flex flex-col gap-1 shadow-2xl"
          >
            {(
              [
                { id: 'home', label: t.navHome },
                { id: 'track', label: t.navTrack },
                { id: 'privacy', label: t.navPrivacy },
                { id: 'admin', label: t.navAdmin },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`min-h-[44px] px-3 rounded-xl text-left text-base font-semibold transition-colors cursor-pointer ${
                  view === item.id
                    ? 'bg-[#fff6ed]/12 text-[#d49b63]'
                    : 'text-[#d1d5db] hover:bg-white/5 hover:text-[#fff6ed]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content Layered Cleanly Above the Fixed WebGL Stage */}
      <main className={`relative z-10 flex-1 ${view === 'home' ? '' : 'pt-[86px]'}`}>
        <div key={`${view}-${selectedService?.id ?? 'none'}`} className="animate-mac-view">
          {view === 'home' && (
            <CustomerHome
              lang={lang}
              t={t}
              services={services}
              loadingServices={loadingServices}
              shop={shop}
              active3DModel={active3DModel}
              onChange3DModel={setActive3DModel}
              onSelectService={handleSelectService}
              onQuickTrack={handleQuickTrack}
            />
          )}

          {view === 'apply' && selectedService && (
            <ServiceWizard
              service={selectedService}
              lang={lang}
              t={t}
              onCancel={() => navigateTo('home')}
              onOpenPrivacy={() => navigateTo('privacy')}
              onTrackCreated={(tid) => handleQuickTrack(tid)}
            />
          )}

          {view === 'track' && (
            <TrackStatusView lang={lang} t={t} initialQuery={trackQuery} />
          )}

          {view === 'privacy' && (
            <PrivacyView t={t} onBack={() => navigateTo('home')} />
          )}

          {view === 'admin' && (
            <React.Suspense
              fallback={
                <div className="max-w-md mx-auto px-4 py-16 text-center text-sm font-medium text-[#d1d5db]">
                  Loading Admin Panel...
                </div>
              }
            >
              <AdminPanel t={t} onServicesChanged={fetchServices} />
            </React.Suspense>
          )}
        </div>
      </main>

      {/* Mandatory Disclaimer Footer */}
      <footer className="relative z-10 bg-[#050608]/95 text-[#d1d5db] border-t border-[#fff6ed]/12 pb-20 md:pb-14">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-base font-bold text-[#fff6ed]">
                {SHOP_INFO.brandName} ({SHOP_INFO.altName}) · {SHOP_INFO.subtitleEn}
              </p>
              <p className="text-sm text-[#94a3b8] mt-1">
                {SHOP_INFO.agentName} · {SHOP_INFO.addressEn} ·{' '}
                <span className="tabular-nums text-[#d1d5db]">
                  {phonePrimary} / {phoneSecondary}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-sm font-medium">
              <button
                type="button"
                onClick={() => navigateTo('privacy')}
                className="text-[#d1d5db] hover:text-[#d49b63] transition-colors cursor-pointer"
              >
                {t.footerPrivacyLink}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="text-[#d1d5db] hover:text-[#d49b63] transition-colors cursor-pointer"
              >
                {t.footerAdminLink}
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#fff6ed]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <p className="font-semibold text-[#d49b63]">{t.footerDisclaimer}</p>
            <p className="text-[#94a3b8]">
              {lang === 'en'
                ? 'Solapur RTO Online & Offline Assistance'
                : 'Private agent service, not a government office.'}
            </p>
          </div>
        </div>
      </footer>

      {/* Always-visible Call & WhatsApp Bar on Customer Screens */}
      {view !== 'admin' && (
        <>
          <div
            aria-label="Quick contact bar"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#050608]/96 border-t border-[#fff6ed]/12 grid grid-cols-2 divide-x divide-[#fff6ed]/12 shadow-2xl"
          >
            <a
              href={`tel:+91${phonePrimary}`}
              className="flex items-center justify-center gap-2 bg-[#0c1018] text-[#fff6ed] text-sm font-semibold active:bg-[#1a202c]"
            >
              <Phone className="w-4 h-4 text-[#d49b63] shrink-0" />
              <span>{t.callNow}</span>
            </a>
            <a
              href={`https://wa.me/91${phonePrimary}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 bg-[#fff6ed] text-black text-sm font-bold active:bg-[#e9d5be]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{t.whatsappNow}</span>
            </a>
          </div>

          <div className="hidden md:flex fixed bottom-5 right-5 z-40">
            <a
              href={`https://wa.me/91${phonePrimary}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t.whatsappNow} ${phonePrimary}`}
              className="mac-btn inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full bg-[#090d16]/94 hover:bg-[#141c2d] border border-[#d49b63]/45 text-[#fff6ed] text-xs font-semibold shadow-[0_14px_36px_rgba(0,0,0,0.72)]"
            >
              <MessageCircle className="w-4 h-4 text-[#d49b63]" />
              <span>{t.whatsappNow}</span>
            </a>
          </div>
        </>
      )}
    </div>
  );
}
