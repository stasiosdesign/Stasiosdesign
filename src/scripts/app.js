/* ---------------------------------------------------------------------------
   APP

   Every page is a real page load (Nov 2026). The site used to swap pages with
   Barba, which replaced only the page's container: anything that runs on a
   page load (Webflow's runtime, its forms and Lottie, each page's own CSS,
   the title and meta tags) never ran for the page that came in, and one
   error during a swap left Barba busy, so no link worked after it. Now the
   browser loads each page in full and animates the change itself with a
   cross-document View Transition (site.css, "Page transitions"), the same
   overlapping parallax the Barba transition played.

   So this runs once per page, in two steps:

     boot    Lenis, the shell features (menu, cursor, scroll lock), Webflow's
             interactions for this page, every page feature's mount(), and
             the first-visit loader.
     ready   straight after, once the page is in normal flow: work that needs
             real layout (scroll triggers), then Webflow's page-load
             interactions.
--------------------------------------------------------------------------- */
import Lenis from '@studio-freight/lenis';
import { gsap, ScrollTrigger } from './lib/gsap.js';
import { webflow } from './webflow.js';
import { intro } from './transition.js';
import { shellFeatures, pageFeatures } from './features/index.js';

function createPage(container) {
  let isReady = false;
  const readyFns = [];
  return {
    container,
    // Layout-dependent work: runs once the page has settled.
    onReady(fn) {
      if (isReady) fn();
      else readyFns.push(fn);
    },
    ready() {
      isReady = true;
      readyFns.splice(0).forEach(run);
    },
  };
}

// One feature failing never stops the others (or the page) from working.
function run(fn) {
  try {
    return fn();
  } catch (error) {
    console.error('[app]', error);
    return undefined;
  }
}

export function boot() {
  // The site's original Lenis settings.
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);
  // The Visual editor scrolls to a section through it (src/cms/live-preview.ts).
  window.lenis = lenis;

  shellFeatures.forEach((feature) => run(() => feature.mount()));

  // IX2 evaluates page-load events on readystatechange; a page whose script
  // runs after the document has finished loading is told directly.
  const loadedAlready = document.readyState === 'complete';
  run(() => webflow.mount());

  const container = document.querySelector('[data-page-root]') || document.body;
  const page = createPage(container);
  pageFeatures.forEach((feature) => run(() => feature.mount(container, page)));

  run(intro);

  page.ready();
  ScrollTrigger.refresh();
  if (loadedAlready) webflow.pageUpdate();

  // A page brought back from the back/forward cache keeps its state, but its
  // scroll triggers measure again.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) ScrollTrigger.refresh();
  });
}
