/* ---------------------------------------------------------------------------
   FIRST-VISIT LOADER

   Page-to-page transitions are the browser's own now (site.css, "Page
   transitions"). What stays here is the site's loader: the Webflow Lottie
   wipe, played by clicking `.transition-trigger`. It plays once per visit,
   on the first page; every later page load skips it (the inline script in
   Layout.astro marks <html> as `intro-done` before the first paint, so the
   loader never shows).

   Once the wipe has played, the page is marked `intro-done` too, so the
   loader stays hidden for the rest of the visit: Webflow resets its
   interactions whenever the window crosses a breakpoint (a tablet turned,
   a window resized, the Studio's page editor switching Phone to Laptop),
   which put the loader back over the page, stuck (2026-12-10).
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

  markDoneWhenHidden();
}

// The moment Webflow hides the loader (its wipe ends with display: none,
// about 1.8 s in), the page is marked as past it; at the latest after
// INTRO_DONE_MS, should the wipe never end (a reset mid-wipe).
const INTRO_DONE_MS = 4000;

function markDoneWhenHidden() {
  const loader = document.querySelector('.transition');
  const root = document.documentElement;
  if (!loader) return;
  let timer;
  const done = () => {
    observer.disconnect();
    clearTimeout(timer);
    root.classList.add('intro-done');
  };
  const observer = new MutationObserver(() => {
    if (getComputedStyle(loader).display === 'none') done();
  });
  observer.observe(loader, { attributes: true, attributeFilter: ['style', 'class'] });
  timer = setTimeout(done, INTRO_DONE_MS);
}
