// PREFETCH ON INTENT - shell feature
// A page is fetched as soon as the pointer reaches a link to it, or a finger
// touches one, so it is usually in the cache before the click lands and the
// page transition starts at once. Same-site pages only, each once.

export const prefetch = {
  name: 'prefetch',
  mount() {
    const done = new Set([location.pathname]);

    function warm(event) {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || done.has(url.pathname) || url.pathname.startsWith('/api/')) return;
      done.add(url.pathname);
      document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: url.pathname }));
    }

    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('touchstart', warm, { passive: true });
  },
};
