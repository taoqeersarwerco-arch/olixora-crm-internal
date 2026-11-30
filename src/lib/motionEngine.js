import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger, Lenis };

let sharedLenis = null;

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Synchronizes Lenis smooth scrolling with GSAP's ticker and ScrollTrigger.
 * Uses allowNestedScroll + ResizeObserver so modals, dropdowns, and dynamic
 * CRM tables never lose native scroll or get stale scroll limits.
 */
export function useLenisMotion() {
  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return undefined;

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      allowNestedScroll: true,
      autoRaf: false,
    });
    sharedLenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const syncLockState = () => {
      if (document.body.style.overflow === 'hidden') {
        lenis.stop();
      } else {
        lenis.start();
      }
    };
    syncLockState();

    const styleObserver = new MutationObserver(syncLockState);
    styleObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['style'],
    });

    let resizeTimer = 0;
    const resizeObserver = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        lenis.resize();
        ScrollTrigger.refresh();
      }, 120);
    });
    resizeObserver.observe(document.body);

    return () => {
      window.clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      styleObserver.disconnect();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      if (sharedLenis === lenis) sharedLenis = null;
    };
  }, []);
}

/**
 * Refreshes Lenis dimensions and GSAP ScrollTrigger whenever route or tab changes.
 */
export function useRouteMotionSync(dependency) {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const id = window.requestAnimationFrame(() => {
      sharedLenis?.resize();
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [dependency]);
}

/**
 * Smooth GSAP entrance for tab panel transitions (fade + micro-lift).
 */
export function useTabMotion(panelRef, activeKey) {
  useEffect(() => {
    const el = panelRef?.current;
    if (!el || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );
    }, el);

    return () => {
      ctx.revert();
      if (el) {
        el.style.opacity = '';
        el.style.transform = '';
      }
    };
  }, [panelRef, activeKey]);
}

/**
 * Bi-directional ("to and fro") ScrollTrigger reveal for [data-motion-card] children.
 */
export function useScrollRevealGroup(containerRef, dependency) {
  useEffect(() => {
    const container = containerRef?.current;
    if (!container || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const cards = container.querySelectorAll('[data-motion-card]');
      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          { opacity: 0.85, y: 14, scale: 0.99 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.45,
            delay: Math.min(index * 0.04, 0.16),
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: card,
              start: 'top 94%',
              end: 'bottom 8%',
              toggleActions: 'play reverse play reverse',
            },
          }
        );
      });
    }, container);

    return () => ctx.revert();
  }, [containerRef, dependency]);
}
