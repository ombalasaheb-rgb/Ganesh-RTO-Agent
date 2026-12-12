import React, { useEffect, useRef, useState } from 'react';
import { computeMagneticOffset } from '../three/rtoSceneLogic.ts';

interface MagneticAnchorProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  strength?: number;
}

/**
 * Restrained Apple/Awwwards-style magnetic anchor using direct GPU transform mutations
 * (zero React re-renders on pointermove, mouse-only, respects prefers-reduced-motion).
 */
export const MagneticAnchor: React.FC<MagneticAnchorProps> = ({
  strength = 5,
  className = '',
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const ref = useRef<HTMLAnchorElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    onPointerMove?.(e);
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    const { tx, ty } = computeMagneticOffset(nx, ny, strength);
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  };

  const handleLeave = (e: React.PointerEvent<HTMLAnchorElement>) => {
    onPointerLeave?.(e);
    if (ref.current) {
      ref.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  return (
    <a
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={className}
      {...rest}
    >
      {children}
    </a>
  );
};

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  strength = 4,
  className = '',
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    const { tx, ty } = computeMagneticOffset(nx, ny, strength);
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    if (ref.current) {
      ref.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  return (
    <button
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={className}
      {...rest}
    >
      {children}
    </button>
  );
};

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Scroll-triggered compositor-only reveal wrapper.
 * Immediately reveals elements already in or above the viewport to guarantee zero-latency availability.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-section ${className}`}
    >
      {children}
    </div>
  );
};
