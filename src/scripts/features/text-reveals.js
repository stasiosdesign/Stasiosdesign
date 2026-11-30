// TEXT SCROLL ANIMATIONS  (SplitType + GSAP ScrollTrigger) - page feature
import SplitType from 'split-type';
import { gsap, ScrollTrigger } from '../lib/gsap.js';

// Scroll-triggered reveals, keyed by the attribute Webflow put on the element.
// Each entry animates .char or .word from one state to another once the
// element scrolls into view, and rewinds when it leaves past the bottom.
// Both ends are explicit: the page can start while the fonts are still
// loading, when the stylesheet hides all text (.wf-loading), and an end state
// read from the page then would leave letters invisible.
// Only the presets the pages use are kept (Nov 2026); the Webflow template
// shipped six more that no element ever had.
const REVEALS = [
  ['words-slide-up',          '.char', { opacity: 0, yPercent: 100 }, { opacity: 1, yPercent: 0, duration: 0.4, ease: 'back.out(2)', stagger: { amount: 0.35 } }],
];

// Reveals tied directly to scroll position rather than played on entry.
const SCRUBS = [
  ['scrub-each-word-slower', '.char', { opacity: 0.1 }, { opacity: 1, duration: 15, ease: 'power2.out', stagger: { each: 1.2 } }, { start: 'top 80%', end: 'top 30%', scrub: 1.5 }],
];

export const textReveals = {
  name: 'textReveals',
  mount(root, page) {
    const targets = root.querySelectorAll('[text-split]');
    if (!targets.length) return;

    const split = new SplitType(targets, { types: 'words, chars', tagName: 'span' });
    const reveals = [];   // [element, paused timeline]
    const scrubs = [];    // [element, paused timeline, trigger config]

    // The timelines are built now so the text sits in its pre-animation
    // state from the moment the page is visible (fromTo() renders at once).
    REVEALS.forEach(([attr, target, from, to]) => {
      root.querySelectorAll(`[${attr}]`).forEach((el) => {
        const parts = el.querySelectorAll(target);
        if (!parts.length) return;
        reveals.push([el, gsap.timeline({ paused: true }).fromTo(parts, from, to)]);
      });
    });

    SCRUBS.forEach(([attr, target, from, to, trigger]) => {
      root.querySelectorAll(`[${attr}]`).forEach((el) => {
        const parts = el.querySelectorAll(target);
        if (!parts.length) return;
        scrubs.push([el, gsap.timeline({ paused: true }).fromTo(parts, from, to), trigger]);
      });
    });

    // Avoid flash of unstyled content: the stylesheet hides [text-split]
    // until the split has happened.
    gsap.set(targets, { opacity: 1 });

    // Triggers are created once the page is in normal flow, so their start
    // positions are measured against the real layout.
    page.onReady(() => {
      reveals.forEach(([el, tl]) => {
        // Play on enter, rewind once scrolled back past the bottom of the screen.
        ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          onLeaveBack: () => { tl.progress(0); tl.pause(); },
        });
        ScrollTrigger.create({
          trigger: el,
          start: 'top 80%',
          onEnter: () => { tl.play(); },
        });
      });

      scrubs.forEach(([el, tl, trigger]) => {
        ScrollTrigger.create({
          trigger: el,
          start: trigger.start,
          end: trigger.end,
          scrub: trigger.scrub,
          animation: tl,
        });
      });
    });

    return () => { split.revert(); };
  },
};
