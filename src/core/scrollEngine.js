/**
 * Smooth Scroll (Lenis) + GSAP ScrollTrigger Coordinator
 * Respects prefers-reduced-motion and supports deterministic scrollTo/chapter jumps.
 */

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function createScrollEngine({ onActChange, onScroll }) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;
  let rafCallback = null;

  if (!reducedMotion) {
    lenis = new Lenis({
      duration: 0.9,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.25,
    });

    lenis.on('scroll', (e) => {
      ScrollTrigger.update();
      if (onScroll) onScroll(e.scroll);
    });

    rafCallback = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafCallback);
    gsap.ticker.lagSmoothing(0);
  } else {
    window.addEventListener(
      'scroll',
      () => {
        if (onScroll) onScroll(window.scrollY);
      },
      { passive: true }
    );
  }

  function registerActTriggers(actSections) {
    actSections.forEach((item, index) => {
      if (!item.section) return;
      ScrollTrigger.create({
        trigger: item.section,
        start: 'top 52%',
        end: 'bottom 48%',
        onEnter: () => onActChange?.(item.id, index),
        onEnterBack: () => onActChange?.(item.id, index),
      });
    });
  }

  function scrollToY(y, immediate = false) {
    if (lenis) {
      lenis.scrollTo(y, { immediate });
    } else {
      window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
    }
    ScrollTrigger.update();
  }

  function scrollToElement(el, immediate = false) {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top, immediate);
  }

  function refresh() {
    ScrollTrigger.refresh();
  }

  function destroy() {
    if (rafCallback) gsap.ticker.remove(rafCallback);
    if (lenis) lenis.destroy();
    ScrollTrigger.getAll().forEach((st) => st.kill());
  }

  return {
    lenis,
    registerActTriggers,
    scrollToY,
    scrollToElement,
    refresh,
    destroy,
  };
}
