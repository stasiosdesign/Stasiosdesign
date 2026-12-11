/* Visual editing in the Studio's Visual editor (Sanity's Presentation tool).

   Loaded only when a page is open in a frame (Layout.astro), so visitors
   never download it. With the Studio as the parent it:
   - connects the click-to-edit outlines (enableVisualEditing);
   - asks the Studio for each document on the page in live mode
     (enableLiveMode): the Studio runs the queries with the editor's own
     login, drafts included, and sends every change as it is typed, so no
     token reaches the browser and the site can stay fully static;
   - writes those drafts into the elements that show them.

   What it reads from the page (content.ts): each element naming a field
   (data-page-field="hero.line1", in data-page-format: format.ts) inside an
   element naming its document (data-page-doc, data-page-type). A field a
   draft leaves empty keeps the page's own words. The same approach as
   Tomrow Studios' src/sanity/live-preview.ts. */
import { createClient } from '@sanity/client';
import { createQueryStore } from '@sanity/core-loader';
import { createDataAttribute, enableVisualEditing } from '@sanity/visual-editing-standalone';
import { apiVersion, projectId, STUDIO_DATASET } from './client';
import { valueAt, type Doc } from './content';
import { render, type Format } from './format';

type Path = Parameters<typeof createDataAttribute>[0]['path'];
type Ref = { id: string; type: string };

// The Studio's own dataset: the drafts being edited are there
const client = createClient({ projectId, dataset: STUDIO_DATASET, apiVersion, useCdn: false, perspective: 'drafts', stega: false });

// The Studio framing this page; its outlines open documents there. The
// frame's referrer names it only sometimes (Sanity loads the page through
// a redirect, and a reload has none), so otherwise this site's own Studio:
// the local one in development, as for the comment layer (Layout.astro)
const studioUrl = (() => {
  try {
    const origin = new URL(document.referrer).origin;
    if (origin !== location.origin) return origin;
  } catch {
    // no referrer
  }
  return import.meta.env.DEV ? 'http://localhost:3334' : 'https://stasiosdesign.sanity.studio';
})();

// A path into a document, with list positions as numbers ("problems.0")
const toPath = (field: string): Path => field.split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part)) as Path;

/* Every element naming a field is marked for the Studio (data-sanity) from
   the page's own markup, as soon as the page has loaded and whenever new
   ones appear, whether or not its drafts have arrived (2026-12-11: marked
   only once the drafts came, a page whose live query was late or lost
   after a quick change of page showed the Studio nothing to outline or
   choose, until a reload). A section's block carries the section's name
   with data-page-format="section": it is marked, never written. */
function mark(el: HTMLElement) {
  const holder = el.closest<HTMLElement>('[data-page-doc]');
  const id = holder?.dataset.pageDoc;
  const path = el.dataset.pageField;
  if (!id || !path) return;
  const value = createDataAttribute({ baseUrl: studioUrl, id, type: holder.dataset.pageType || id, path: toPath(path) }).toString();
  if (el.dataset.sanity !== value) el.dataset.sanity = value;
}
// A CMS item's block on a page listing its collection (a project's card on Work): data-page-item beside its
// data-page-doc marks the block as the item itself (an empty path), so the page editor chooses it whole
function markItem(el: HTMLElement) {
  const id = el.dataset.pageDoc;
  if (!id) return;
  const value = createDataAttribute({ baseUrl: studioUrl, id, type: el.dataset.pageType || id, path: toPath('_') })
    .toString()
    .replace(/(^|;)path=[^;]*/, '$1path=');
  if (el.dataset.sanity !== value) el.dataset.sanity = value;
}
const markAll = () => {
  document.querySelectorAll<HTMLElement>('[data-page-field]').forEach(mark);
  document.querySelectorAll<HTMLElement>('[data-page-item]').forEach(markItem);
};

function renderDoc(ref: Ref, doc: Doc) {
  document.querySelectorAll<HTMLElement>('[data-page-field]').forEach((el) => {
    const holder = el.closest<HTMLElement>('[data-page-doc]');
    if (holder?.dataset.pageDoc !== ref.id || !el.dataset.pageField) return;
    mark(el);
    // Words being typed on the page itself (the canvas layer): left as they are
    if (el.closest('[data-cms-editing]')) return;
    const path = el.dataset.pageField;
    if (el.dataset.pageFormat === 'section') return;
    const format = (el.dataset.pageFormat ?? 'text') as Format;
    const classes = (el.dataset.pageClasses ?? '').split(' ').filter(Boolean);
    const value = valueAt(doc, path);
    if (format === 'text') {
      if (typeof value === 'string' && value.trim() !== '' && el.textContent !== value) el.textContent = value;
      return;
    }
    const html = render(value, format, classes);
    if (html != null && el.innerHTML !== html) el.innerHTML = html;
  });
}

// One live query per document, made the first time a page shows it; its
// latest draft is drawn in as it arrives
const { createFetcherStore, enableLiveMode } = createQueryStore({ client, ssr: false });
const live = new Map<string, { ref: Ref; latest?: Doc }>();

function update() {
  const refs = new Map<string, Ref>();
  document.querySelectorAll<HTMLElement>('[data-page-doc]').forEach((el) => {
    const id = el.dataset.pageDoc;
    if (id) refs.set(id, { id, type: el.dataset.pageType || id });
  });
  refs.forEach((ref, id) => {
    const known = live.get(id);
    if (known) {
      if (known.latest) renderDoc(ref, known.latest);
      return;
    }
    const entry: { ref: Ref; latest?: Doc } = { ref };
    live.set(id, entry);
    createFetcherStore<Doc | null>('*[_id == $id][0]', { id }).subscribe(({ data }) => {
      if (!data) return;
      entry.latest = data;
      renderDoc(ref, data);
    });
  });
}

// The Studio's address bar follows the page: each page reports itself as it
// loads, and a page the Studio asks for is loaded like any link (with the
// site's page transition). Same-page moves are ignored.
const samePage = (url: string) => new URL(url, location.href).pathname === location.pathname;
enableVisualEditing({
  zIndex: 10000, // above the site's own layers
  history: {
    subscribe: (navigate) => {
      const report = () => navigate({ type: 'replace', url: `${location.pathname}${location.search}${location.hash}` });
      report();
      window.addEventListener('popstate', report);
      return () => window.removeEventListener('popstate', report);
    },
    update: (change) => {
      if (change.type === 'pop') return history.back();
      if (samePage(change.url)) return;
      location.assign(change.url);
    },
  },
});
enableLiveMode({ client });
markAll();
update();
// Elements the site adds later (its loader, carousels) are marked too
let marking = 0;
new MutationObserver(() => {
  if (marking) return;
  marking = requestAnimationFrame(() => {
    marking = 0;
    markAll();
  });
}).observe(document.body, { childList: true, subtree: true });

// The page editor's canvas layer (@stasiosdesign/sanity-cms, served by the
// Studio framing this page): its outlines, and typing words on the page.
// It reads the data-sanity marks above, and the line above keeps
// renderDoc away from the words being typed.
document.head.append(Object.assign(document.createElement('script'), { src: `${studioUrl}/static/cms-canvas.js` }));

// Choosing a section or a field in the Studio (its layers, or a section
// opened in its side panel) scrolls the page to it: the Studio posts the
// section's field name and, for a field, its path (SHOW_SECTION_MESSAGE in
// @stasiosdesign/sanity-cms/protocol). The first element on show for that
// field (hero.line1, or any of tabletLines.0, .1...) is brought to the
// upper third of the window; for a section, or a field this layout doesn't
// show, the smallest element holding all the section's elements on show
// (its card, where it is one card among others) is brought near the top.
// Either is outlined for a moment, so what was chosen is plain to see,
// unless the Studio's canvas layer (below) is drawing it already.
const SHOW_SECTION = new Set(['sanity-cms/show-section', 'tomrow/show-section']);
type Lenis = { scrollTo: (target: Element, options?: { offset?: number }) => void };

/** The elements on show for a field's path, or for anything inside it */
function shownParts(path: string): HTMLElement[] {
  const name = CSS.escape(path);
  return [...document.querySelectorAll<HTMLElement>(`[data-page-field="${name}"], [data-page-field^="${name}."]`)].filter(
    (el) => el.offsetParent !== null,
  );
}

/** The smallest element holding them all */
function around(parts: HTMLElement[]): HTMLElement {
  let box: HTMLElement = parts[0]!;
  while (box.parentElement && box !== document.body && !parts.every((part) => box.contains(part))) box = box.parentElement;
  return box;
}

/** Scrolls to an element, through Lenis when the site scrolls smoothly, and outlines it for a moment */
function showPart(target: Element, { offset, inset, always = false }: { offset: number; inset: boolean; always?: boolean }) {
  const lenis = (window as unknown as { lenis?: Lenis }).lenis;
  if (lenis) lenis.scrollTo(target, { offset });
  else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: 'smooth' });
  if (!always && document.documentElement.hasAttribute('data-cms-canvas')) return;
  const ring = inset ? '-3px' : '4px';
  target.animate(
    [
      { outline: '3px solid rgb(76 141 255)', outlineOffset: ring },
      { outline: '3px solid rgb(76 141 255)', outlineOffset: ring, offset: 0.6 },
      { outline: '3px solid rgb(76 141 255 / 0)', outlineOffset: ring },
    ],
    { duration: 2200, delay: 350, easing: 'ease-in' },
  );
}

window.addEventListener('message', (event) => {
  if (event.source !== window.parent || !SHOW_SECTION.has(event.data?.type) || typeof event.data.section !== 'string') return;
  const field = typeof event.data.field === 'string' ? shownParts(event.data.field)[0] : undefined;
  if (field) {
    showPart(field, { offset: -window.innerHeight / 3, inset: false });
    return;
  }
  const parts = shownParts(event.data.section);
  if (parts.length === 0) return;
  showPart(around(parts), { offset: -window.innerHeight / 10, inset: true });
});

// Shift + G opens and closes the Studio's editing panel, also while the
// keyboard is in the page: the Studio can't hear keys pressed in its frame,
// so the page passes it on (TOGGLE_EDITOR_MESSAGE in
// @stasiosdesign/sanity-cms/protocol). Not while typing in a field.
window.addEventListener('keydown', (event) => {
  if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== 'g') return;
  const el = event.target;
  if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
  event.preventDefault();
  window.parent.postMessage({ type: 'sanity-cms/toggle-editor' }, '*');
});

// The Studio's Assets tab lists the page's pictures (IMAGES_MESSAGE in
// @stasiosdesign/sanity-cms/protocol): sent when the page has loaded and
// whenever the Studio asks (LIST_IMAGES_MESSAGE), img elements and CSS
// background pictures alike, each with its file's size as it loaded, how
// wide it is shown and the field it is, where it is one (the details the
// tab shows). A picture chosen there is scrolled to and outlined for a
// moment (SHOW_IMAGE_MESSAGE).
type PagePicture = { src: string; alt: string; width: number; height: number; element: Element };

function pagePictures(): PagePicture[] {
  const found: PagePicture[] = [];
  for (const img of Array.from(document.images)) {
    const src = img.currentSrc || img.src;
    if (src) found.push({ src, alt: img.alt, width: img.naturalWidth, height: img.naturalHeight, element: img });
  }
  for (const element of Array.from(document.body.querySelectorAll('*'))) {
    const background = getComputedStyle(element).backgroundImage;
    if (!background || background === 'none') continue;
    for (const match of background.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      found.push({ src: new URL(match[1], location.href).href, alt: '', width: 0, height: 0, element });
    }
  }
  return found;
}

// A picture's file size: as this page loaded it, else (a copy the browser kept, which it doesn't measure) as
// this site's server says; 0 where neither can say (another site's picture, without its permission)
async function bytesOf(src: string): Promise<number> {
  const entry = performance.getEntriesByName(src)[0] as PerformanceResourceTiming | undefined;
  const loaded = entry?.encodedBodySize || 0;
  if (loaded > 0 || new URL(src).origin !== location.origin) return loaded;
  try {
    const answer = await fetch(src, { method: 'HEAD' });
    return Number(answer.headers.get('content-length')) || 0;
  } catch {
    return 0;
  }
}

// The field a picture is, where the page marks one
function fieldOf(element: Element): { id: string; type: string; path: string } | undefined {
  const field = element.closest<HTMLElement>('[data-page-field]');
  const doc = field?.closest<HTMLElement>('[data-page-doc]');
  const path = field?.dataset.pageField;
  if (!field || !doc || !path || field.dataset.pageFormat === 'section') return undefined;
  return { id: doc.dataset.pageDoc!, type: doc.dataset.pageType || doc.dataset.pageDoc!, path };
}

const sendPictures = async () => {
  const pictures = pagePictures();
  const sizes = new Map<string, number>();
  await Promise.all([...new Set(pictures.map((picture) => picture.src))].map(async (src) => sizes.set(src, await bytesOf(src))));
  window.parent.postMessage(
    {
      type: 'sanity-cms/images',
      images: pictures.map(({ src, alt, width, height, element }) => ({
        src,
        alt,
        width,
        height,
        bytes: sizes.get(src) ?? 0,
        shownWidth: Math.round(element.getBoundingClientRect().width),
        field: fieldOf(element),
      })),
    },
    '*',
  );
};

if (document.readyState === 'complete') sendPictures();
else window.addEventListener('load', sendPictures, { once: true });

window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return;
  if (event.data?.type === 'sanity-cms/list-images') {
    sendPictures();
    return;
  }
  if (event.data?.type !== 'sanity-cms/show-image' || typeof event.data.src !== 'string') return;
  const picture = pagePictures().find((entry) => entry.src === event.data.src && (entry.element as HTMLElement).offsetParent !== null);
  if (!picture) return;
  showPart(picture.element, { offset: -window.innerHeight / 4, inset: false, always: true });
});
