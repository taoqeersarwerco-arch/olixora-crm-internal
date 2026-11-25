import { useEffect, useState } from 'react';

/**
 * Tracks responsive breakpoint tier and mobile soft-keyboard state
 * using visualViewport when available so fixed bottom chrome can
 * yield cleanly while typing on phones.
 */
export function useViewportTier() {
  const readMetrics = () => {
    if (typeof window === 'undefined') {
      return { width: 1280, isKeyboardOpen: false };
    }
    const width = window.innerWidth;
    const vv = window.visualViewport;
    const keyboardLikelyOpen =
      width < 1024 &&
      vv &&
      window.innerHeight - vv.height > 150;

    return { width, isKeyboardOpen: Boolean(keyboardLikelyOpen) };
  };

  const [metrics, setMetrics] = useState(readMetrics);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const update = () => setMetrics(readMetrics());

    window.addEventListener('resize', update, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', update, { passive: true });
    }

    return () => {
      window.removeEventListener('resize', update);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', update);
      }
    };
  }, []);

  return {
    viewportWidth: metrics.width,
    isMobile: metrics.width < 640,
    isTablet: metrics.width >= 640 && metrics.width < 1024,
    isDesktop: metrics.width >= 1024,
    isKeyboardOpen: metrics.isKeyboardOpen,
  };
}

/**
 * Prevents background document scroll behind mobile drawers,
 * bottom sheets, and full-screen workbench modals.
 */
export function useBodyScrollLock(isLocked) {
  useEffect(() => {
    if (!isLocked || typeof document === 'undefined') return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isLocked]);
}

/**
 * Maps a pointer/touch clientX inside an SVG chart back to the nearest
 * plotted point index for smooth finger scrubbing on small viewports.
 */
export function getNearestPointIndex(clientX, svgRect, points, viewBoxWidth = 680) {
  if (!svgRect || !svgRect.width || !Array.isArray(points) || points.length === 0) {
    return null;
  }
  const relX = ((clientX - svgRect.left) / svgRect.width) * viewBoxWidth;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < points.length; i += 1) {
    const dist = Math.abs(points[i].x - relX);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}
