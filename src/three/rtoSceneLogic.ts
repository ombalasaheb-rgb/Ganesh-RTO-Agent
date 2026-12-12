export type ShowcaseModelId = 'car' | 'truck' | 'bike';

export interface ShowcasePreset {
  id: ShowcaseModelId;
  serviceSlug: string;
  labelMr: string;
  labelHi: string;
  labelEn: string;
  shortLabelMr: string;
  shortLabelHi: string;
  shortLabelEn: string;
  badgeText: string;
  accentHex: string;
  cameraRadius: number;
  cameraHeight: number;
}

export const SHOWCASE_PRESETS: ShowcasePreset[] = [
  {
    id: 'car',
    serviceSlug: 'driving-licence',
    labelMr: 'फोर व्हीलर व लायसन्स',
    labelHi: 'फोर व्हीलर व लाइसेंस',
    labelEn: '4-Wheeler & DL',
    shortLabelMr: 'फोर व्हीलर',
    shortLabelHi: 'फोर व्हीलर',
    shortLabelEn: '4-Wheeler',
    badgeText: 'MH-13 · LMV + SMART DL',
    accentHex: '#648CFF',
    cameraRadius: 5.75,
    cameraHeight: 2.1,
  },
  {
    id: 'truck',
    serviceSlug: 'heavy-vehicle-licence',
    labelMr: 'हेवी वाहन (ट्रक / आयशर)',
    labelHi: 'हेवी वाहन (ट्रक / आयशर)',
    labelEn: 'Heavy Truck / Eicher',
    shortLabelMr: 'हेवी ट्रक',
    shortLabelHi: 'हेवी ट्रक',
    shortLabelEn: 'Heavy Truck',
    badgeText: 'MH-13 · HMV TRANSPORT',
    accentHex: '#C6A878',
    cameraRadius: 6.45,
    cameraHeight: 2.4,
  },
  {
    id: 'bike',
    serviceSlug: 'learning-licence',
    labelMr: 'टू व्हीलर (MCWG)',
    labelHi: 'टू व्हीलर (MCWG)',
    labelEn: '2-Wheeler (MCWG)',
    shortLabelMr: 'टू व्हीलर',
    shortLabelHi: 'टू व्हीलर',
    shortLabelEn: '2-Wheeler',
    badgeText: 'MH-13 · TWO WHEELER',
    accentHex: '#A9C7E8',
    cameraRadius: 5.25,
    cameraHeight: 1.92,
  },
];

export function getShowcasePreset(id: ShowcaseModelId): ShowcasePreset {
  return SHOWCASE_PRESETS.find((p) => p.id === id) ?? SHOWCASE_PRESETS[0];
}

/**
 * Frame-rate-independent exponential damping (identical to THREE.MathUtils.damp).
 */
export function expDamp(current: number, target: number, lambda: number, dt: number): number {
  const safeDt = Math.max(0, Math.min(dt, 0.1));
  return current + (target - current) * (1 - Math.exp(-lambda * safeDt));
}

/**
 * Maps normalized pointer coordinates (-1..1) into subtle 3D card tilt angles in degrees.
 */
export function computeTiltAngles(
  normX: number,
  normY: number,
  maxDeg = 8,
): { rotateX: number; rotateY: number; glareX: number; glareY: number } {
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    rotateX: Number((-cy * maxDeg).toFixed(2)),
    rotateY: Number((cx * maxDeg).toFixed(2)),
    glareX: Number((((cx + 1) / 2) * 100).toFixed(1)),
    glareY: Number((((cy + 1) / 2) * 100).toFixed(1)),
  };
}

/**
 * Computes restrained magnetic button translation offsets in pixels from normalized pointer coordinates (-1..1).
 */
export function computeMagneticOffset(
  normX: number,
  normY: number,
  maxPx = 6,
): { tx: number; ty: number } {
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    tx: Number((cx * maxPx).toFixed(2)),
    ty: Number((cy * maxPx).toFixed(2)),
  };
}

/**
 * Maps normalized vertical scroll progress (0..1) through the hero into subtle cinematic camera offsets.
 */
export function computeScrollCameraOffset(scrollProgress: number): {
  yawDelta: number;
  heightDelta: number;
} {
  const p = Math.max(0, Math.min(1, scrollProgress));
  return {
    yawDelta: Number((p * 0.42).toFixed(3)),
    heightDelta: Number((p * 0.36).toFixed(3)),
  };
}

/**
 * Computes the 360-degree scroll-driven cinematic camera orbit around the hero 3D sculpture.
 * Shifts lookAt left during Chapter 1 (0..0.28) so the sculpture frames dramatically on the right
 * beside the two editorial columns, then centers smoothly as the user scrolls.
 */
export function computeCinematicOrbit(
  scrollProgress: number,
  aspect = 1.6,
): {
  x: number;
  y: number;
  z: number;
  lookAtX: number;
  lookAtY: number;
  phi: number;
} {
  const s = Math.max(0, Math.min(1, scrollProgress));
  const phi = s * Math.PI * 2.0 + 0.58;
  const isPortrait = aspect < 1;
  const baseRadius = isPortrait ? 8.8 : 6.65;
  const radius = baseRadius - Math.sin(s * Math.PI) * 0.45;
  const y = (isPortrait ? 1.45 : 1.28) + Math.sin(s * Math.PI) * 0.42;
  const x = radius * Math.sin(phi);
  const z = radius * Math.cos(phi);

  const transitionProgress = Math.min(1.0, s / 0.28);
  const easeFactor = (Math.cos(transitionProgress * Math.PI) + 1.0) * 0.5;
  const rawLookAtX = isPortrait ? 0 : -1.05 * easeFactor;
  const lookAtX = rawLookAtX === 0 ? 0 : rawLookAtX;
  const lookAtY = isPortrait ? -0.92 : 0.55;

  return { x, y, z, lookAtX, lookAtY, phi };
}

/**
 * Computes the fill percentage (0..100) for each of the 4 vertical stories-style progress dashes.
 */
export function computeSlideDashProgress(scrollProgress: number, dashIndex: number): number {
  const s = Math.max(0, Math.min(1, scrollProgress));
  const start = dashIndex * 0.25;
  const end = (dashIndex + 1) * 0.25;
  const raw = (s - start) / (end - start);
  return Math.round(Math.max(0, Math.min(1, raw)) * 1000) / 10;
}

/**
 * Computes the vertical percentage (0..100) for each drifting architectural grid dot.
 */
export function computeGridDotTopPercent(dotIndex: number, scrollProgress: number): number {
  const startY = ((dotIndex * 17) % 80) + 10;
  let speed = 90 + ((dotIndex * 55) % 180);
  if (dotIndex % 2 === 0) speed = -speed;
  const raw = startY + scrollProgress * speed;
  return Number(((((raw % 100) + 100) % 100)).toFixed(2));
}

/**
 * Maps normalized story scroll (0..1) to the active cinematic chapter (0..3).
 */
export function getActiveCinematicChapter(storyProgress: number): 0 | 1 | 2 | 3 {
  const s = Math.max(0, Math.min(1, storyProgress));
  if (s < 0.24) return 0;
  if (s < 0.50) return 1;
  if (s < 0.75) return 2;
  return 3;
}

/**
 * Splits a display headline into animated blur-up tokens:
 * - Latin text splits per character for fine luxury letter choreography.
 * - Devanagari (Marathi/Hindi) splits by word so ligatures/matras stay intact and legible.
 */
export function splitEditorialTokens(line: string): string[] {
  const hasDevanagari = /[\u0900-\u097F]/.test(line);
  if (hasDevanagari) {
    return line.split(/(\s+)/).filter((part) => part.length > 0);
  }
  return Array.from(line);
}

