import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger, Lenis };

/**
 * Initializes Lenis smooth scrolling synchronized with GSAP ScrollTrigger.
 * Automatically pauses when body scroll is locked by modals/bottom sheets
 * and respects prefers-reduced-motion.
 */
export function useLenisMotion() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      autoRaf: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const syncLockState = () => {
      if (document.body.style.overflow === 'hidden') {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    syncLockState();
    const observer = new MutationObserver(syncLockState);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['style'],
    });

    return () => {
      observer.disconnect();
      lenis.destroy();
    };
  }, []);
}
