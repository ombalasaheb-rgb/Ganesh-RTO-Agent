import React, { useEffect, useRef } from 'react';
import {
  computeGridDotTopPercent,
  computeSlideDashProgress,
} from '../three/rtoSceneLogic.ts';

interface CinematicOverlayChromeProps {
  /** Enables the 4-dash stories scroll rail & custom double-ring cursor on Home */
  showStoriesRail: boolean;
  enableCustomCursor: boolean;
}

/**
 * Renders the signature architectural 5-line editorial grid with 10 drifting luminous dots,
 * the horizontal 70px header rule, the stories-style 4-dash vertical scroll progress bar,
 * and the fine-pointer double-ring custom cursor — all driven with zero React re-renders.
 */
export const CinematicOverlayChrome: React.FC<CinematicOverlayChromeProps> = ({
  showStoriesRail,
  enableCustomCursor,
}) => {
  const dotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dashRefs = useRef<(HTMLDivElement | null)[]>([]);
  const innerCursorRef = useRef<HTMLDivElement | null>(null);
  const outerCursorRef = useRef<HTMLDivElement | null>(null);

  // Drive drifting grid dots + 4 stories progress dashes directly via scroll & lightweight rAF smoothing
  useEffect(() => {
    let rafId = 0;
    let smoothedScroll = 0;
    let disposed = false;

    const getScrollProgress = () => {
      const storyEl = document.getElementById('cinematic-story-track');
      if (storyEl && showStoriesRail) {
        const rect = storyEl.getBoundingClientRect();
        const span = Math.max(1, storyEl.offsetHeight - window.innerHeight);
        return Math.max(0, Math.min(1, -rect.top / span));
      }
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      return Math.max(0, Math.min(1, scrollTop / maxScroll));
    };

    const paint = (scrollVal: number) => {
      for (let i = 0; i < 10; i++) {
        const dot = dotRefs.current[i];
        if (dot) {
          dot.style.top = `${computeGridDotTopPercent(i, scrollVal)}%`;
        }
      }
      if (showStoriesRail) {
        for (let i = 0; i < 4; i++) {
          const fill = dashRefs.current[i];
          if (fill) {
            fill.style.height = `${computeSlideDashProgress(scrollVal, i)}%`;
          }
        }
      }
    };

    // Initial synchronous paint
    smoothedScroll = getScrollProgress();
    paint(smoothedScroll);

    const onScroll = () => {
      if (rafId || disposed) return;
      const step = () => {
        if (disposed) return;
        const target = getScrollProgress();
        smoothedScroll += (target - smoothedScroll) * 0.14;
        paint(smoothedScroll);
        if (Math.abs(target - smoothedScroll) > 0.001) {
          rafId = window.requestAnimationFrame(step);
        } else {
          smoothedScroll = target;
          paint(smoothedScroll);
          rafId = 0;
        }
      };
      rafId = window.requestAnimationFrame(step);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [showStoriesRail]);

  // Double-ring custom cursor on fine-pointer desktop devices only
  useEffect(() => {
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!enableCustomCursor || !isFinePointer || reducedMotion) {
      document.body.classList.remove('cinematic-cursor-active');
      return;
    }

    document.body.classList.add('cinematic-cursor-active');

    let cursorX = window.innerWidth / 2;
    let cursorY = window.innerHeight / 2;
    let outerX = cursorX;
    let outerY = cursorY;
    let visible = false;
    let rafId = 0;
    let disposed = false;

    const updateHoverState = (target: EventTarget | null) => {
      const outer = outerCursorRef.current;
      if (!outer || !(target instanceof Element)) return;
      const interactive = Boolean(target.closest('a, button, [role="button"], [role="tab"]'));
      outer.setAttribute('data-hover', interactive ? 'true' : 'false');
    };

    const onMove = (e: MouseEvent) => {
      cursorX = e.clientX;
      cursorY = e.clientY;
      if (!visible) {
        outerX = cursorX;
        outerY = cursorY;
        visible = true;
        if (innerCursorRef.current) innerCursorRef.current.style.opacity = '1';
        if (outerCursorRef.current) outerCursorRef.current.style.opacity = '1';
      }
      if (innerCursorRef.current) {
        innerCursorRef.current.style.left = `${cursorX}px`;
        innerCursorRef.current.style.top = `${cursorY}px`;
      }
      updateHoverState(e.target);
    };

    const onLeave = () => {
      visible = false;
      if (innerCursorRef.current) innerCursorRef.current.style.opacity = '0';
      if (outerCursorRef.current) outerCursorRef.current.style.opacity = '0';
    };

    const tick = () => {
      if (disposed) return;
      outerX += (cursorX - outerX) * 0.2;
      outerY += (cursorY - outerY) * 0.2;
      if (outerCursorRef.current) {
        outerCursorRef.current.style.left = `${outerX}px`;
        outerCursorRef.current.style.top = `${outerY}px`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      document.body.classList.remove('cinematic-cursor-active');
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enableCustomCursor]);

  return (
    <>
      {enableCustomCursor && (
        <>
          <div
            ref={innerCursorRef}
            className="cursor-inner hidden md:block"
            style={{ opacity: 0 }}
            aria-hidden="true"
          />
          <div
            ref={outerCursorRef}
            className="cursor-outer hidden md:block"
            style={{ opacity: 0 }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Horizontal 70px Architectural Divider */}
      <div className="grid-horizontal-line" aria-hidden="true" />

      {/* 5 Vertical Architectural Grid Lines + 10 Drifting Dots + Stories Progress Bar */}
      <div className="grid-lines" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((lineIdx) => (
          <div
            key={lineIdx}
            className={`grid-line ${lineIdx === 4 ? 'story-progress-container' : ''}`}
          >
            <div
              ref={(el) => {
                dotRefs.current[lineIdx * 2] = el;
              }}
              className="grid-dot"
            />
            <div
              ref={(el) => {
                dotRefs.current[lineIdx * 2 + 1] = el;
              }}
              className="grid-dot"
            />

            {lineIdx === 4 && showStoriesRail && (
              <div className="story-dashes">
                {[0, 1, 2, 3].map((dashIdx) => (
                  <div key={dashIdx} className="story-dash">
                    <div
                      ref={(el) => {
                        dashRefs.current[dashIdx] = el;
                      }}
                      className="story-dash-fill"
                      id={`dash-fill-${dashIdx + 1}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
};
