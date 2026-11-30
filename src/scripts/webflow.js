/* ---------------------------------------------------------------------------
   WEBFLOW ADAPTER

   Webflow is treated as one component with two halves.

   The runtime (src/vendor/webflow-runtime.js) is document-scoped vendor code:
   links, forms, Lottie, touch and focus handling, bound once at DOM ready and
   never touched again. Its trailing `Webflow.require("ix2").init({...})` call
   was removed so that the second half can be driven from here.

   The IX2 interaction engine is page-scoped: element targets are
   "<pageId>|<elementId>", resolved against <html data-wf-page> (Layout.astro
   sets it). It is initialised once per page load from the export in
   src/data/webflow-interactions.json, as Webflow's own runtime did at the
   end of a page load.
--------------------------------------------------------------------------- */
import './lib/jquery-global.js';
import '../vendor/webflow-runtime.js';
import ix2Data from '../data/webflow-interactions.json';

const Webflow = window.Webflow;
const ix2 = Webflow && Webflow.require && Webflow.require('ix2');

// Page-load entrance animations, switched off so every page's content is
// visible the moment the page is (Nov 2026). The export stays as Webflow
// wrote it; their events are left out of what IX2 is given, so it never
// applies their hidden starting states either. Scroll, hover and click
// interactions, the loader and the page transition are untouched.
const ENTRANCE_ACTION_LISTS = new Set([
  'a-61',  // Home: hero slides in, behind a black cover that fades out
  'a-132', // Home (tablet and mobile): hero fades and rises in
  'a-107', // Case studies: hero heading and details rise in
  'a-63',  // Let's Talk: heading rises in
  'a-30',  // Every page: the menu button fades in (hamburger-auto-hide.js owns it)
]);

const ix2Site = {
  ...ix2Data,
  events: Object.fromEntries(
    Object.entries(ix2Data.events).filter(([, event]) => {
      const config = event.action && event.action.config;
      return !(config && ENTRANCE_ACTION_LISTS.has(config.actionListId));
    }),
  ),
};

export const webflow = {
  mount() {
    if (ix2) ix2.init(ix2Site);
  },

  // IX2 evaluates its page-load (PAGE_START / PAGE_FINISH) and scroll-driven
  // events on readystatechange and on this event, for a page whose script ran
  // after the document had finished loading.
  pageUpdate() {
    document.dispatchEvent(new CustomEvent('IX2_PAGE_UPDATE'));
  },

  // Runs fn once the runtime's document-level modules are bound.
  ready(fn) {
    if (Webflow && typeof Webflow.push === 'function') Webflow.push(fn);
    else fn();
  },
};
