/* ---------------------------------------------------------------------------
   FIRST-VISIT LOADER

   Page-to-page transitions are the browser's own now (site.css, "Page
   transitions"). What stays here is the site's loader: the Webflow Lottie
   wipe, played by clicking `.transition-trigger`. It plays once per visit,
   on the first page; every later page load skips it (the inline script in
   Layout.astro marks <html> as `intro-done` before the first paint, so the
   loader never shows).
--------------------------------------------------------------------------- */
import { gsap, CustomEase } from './lib/gsap.js';
import { webflow } from './webflow.js';

// Scroll lock while the loader plays, carried over from the original site.
const INTRO_LOCK_MS = 1600;
const INTRO_KEY = 'stasiosdesign:intro-played';

CustomEase.create('osmo', '0.625, 0.05, 0, 1');
gsap.defaults({ ease: 'osmo', duration: 0.6 });

export function intro() {
  const trigger = document.querySelector('.transition-trigger');
  if (!trigger || document.documentElement.classList.contains('intro-done')) return;
  try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) { /* private mode: plays every time */ }

  // The wipe is a Webflow interaction on the trigger's click.
  webflow.ready(() => trigger.click());

  document.body.classList.add('no-scroll-transition');
  setTimeout(() => document.body.classList.remove('no-scroll-transition'), INTRO_LOCK_MS);
}
