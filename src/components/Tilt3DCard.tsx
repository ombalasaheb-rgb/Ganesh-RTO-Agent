import React, { useRef, useState } from 'react';
import { MapPin, MessageCircle, Phone, RotateCw } from 'lucide-react';
import { computeTiltAngles } from '../three/rtoSceneLogic.ts';

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  maxDeg?: number;
}

/**
 * Hardware-accelerated CSS 3D perspective tilt wrapper with dynamic champagne specular glare.
 * Mutates CSS custom properties directly on the DOM node for 60fps zero-re-render smoothness.
 */
export const Tilt3DCard: React.FC<Tilt3DCardProps> = ({
  children,
  className = '',
  maxDeg = 6,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    const { rotateX, rotateY, glareX, glareY } = computeTiltAngles(nx, ny, maxDeg);
    el.style.setProperty('--tilt-rx', `${rotateX}deg`);
    el.style.setProperty('--tilt-ry', `${rotateY}deg`);
    el.style.setProperty('--glare-x', `${glareX}%`);
    el.style.setProperty('--glare-y', `${glareY}%`);
    el.style.setProperty('--glare-opacity', '0.32');
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-rx', '0deg');
    el.style.setProperty('--tilt-ry', '0deg');
    el.style.setProperty('--glare-opacity', '0');
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`tilt-3d-card relative ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        className="tilt-3d-glare pointer-events-none absolute inset-0 rounded-[inherit]"
      />
    </div>
  );
};

interface Flip3DVisitingCardProps {
  imageSrc: string;
  imageAlt: string;
  caption: string;
  flipLabel: string;
  flipBackLabel: string;
  brandTitle: string;
  agentName: string;
  phonePrimary: string;
  phoneSecondary: string;
  addressText: string;
  mapUrl: string;
  callNowLabel: string;
  whatsappLabel: string;
  openMapLabel: string;
}

/**
 * Interactive 3D Flippable Official Visiting Card (real upright photo on front, Obsidian & Champagne digital card on back).
 */
export const Flip3DVisitingCard: React.FC<Flip3DVisitingCardProps> = ({
  imageSrc,
  imageAlt,
  caption,
  flipLabel,
  flipBackLabel,
  brandTitle,
  agentName,
  phonePrimary,
  phoneSecondary,
  addressText,
  mapUrl,
  callNowLabel,
  whatsappLabel,
  openMapLabel,
}) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="space-y-3.5">
      <div className="perspective-1000 w-full">
        <div
          data-testid="visiting-card-3d"
          data-flipped={flipped ? 'true' : 'false'}
          className={`relative w-full aspect-[1200/738] preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front Face: Real Official Visiting Card Photo */}
          <div className="absolute inset-0 backface-hidden rounded-2xl overflow-hidden shadow-2xl border border-[#C7CBD1]/16 bg-[#0B0D10]">
            <img
              src={imageSrc}
              alt={imageAlt}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover block"
            />
          </div>

          {/* Back Face: Luxury Obsidian & Champagne Gold Digital Contact Card */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl overflow-hidden shadow-2xl border border-[#C6A878]/55 bg-gradient-to-br from-[#0B0D10] via-[#111827] to-[#0B0D10] text-[#F8FAFC] p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 border-b border-[#C7CBD1]/12 pb-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#C6A878] font-mono-data">
                  MH-13 SOLAPUR · RTO AGENT
                </p>
                <p className="text-base sm:text-lg font-bold leading-tight mt-0.5 text-[#F8FAFC]">
                  {brandTitle}
                </p>
                <p className="text-xs text-[#A9C7E8] font-medium mt-0.5">{agentName}</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#242830] border border-[#C6A878]/50 text-[#C6A878] text-[11px] font-bold font-mono-data shrink-0">
                MH-13
              </span>
            </div>

            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-mono-data font-bold text-[#F8FAFC]">
                {phonePrimary} / {phoneSecondary}
              </p>
              <p className="text-[#C7CBD1] text-xs leading-snug line-clamp-2">{addressText}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <a
                href={`tel:+91${phonePrimary}`}
                className="mac-btn min-h-[38px] px-2 py-1.5 rounded-xl bg-[#242830] hover:bg-[#2F3540] border border-[#C7CBD1]/14 text-[#F8FAFC] text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Phone className="w-3.5 h-3.5 text-[#C6A878] shrink-0" />
                <span className="truncate">{callNowLabel}</span>
              </a>
              <a
                href={`https://wa.me/91${phonePrimary}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mac-btn min-h-[38px] px-2 py-1.5 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-xs font-bold flex items-center justify-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{whatsappLabel}</span>
              </a>
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mac-btn min-h-[38px] px-2 py-1.5 rounded-xl bg-[#C6A878] hover:bg-[#D5B98A] text-[#0B0D10] text-xs font-bold flex items-center justify-center gap-1"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{openMapLabel}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs font-medium text-[#8B93A1]">{caption}</p>
        <button
          type="button"
          data-testid="flip-visiting-card-btn"
          onClick={() => setFlipped((f) => !f)}
          className="mac-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#242830] hover:bg-[#2F3540] border border-[#C6A878]/35 text-[#C6A878] text-xs font-semibold cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{flipped ? flipBackLabel : flipLabel}</span>
        </button>
      </div>
    </div>
  );
};
