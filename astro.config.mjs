// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { UNLISTED } from './src/lib/seo.ts';

/* One codebase, built two ways, both fully static. Which one comes from
   Vercel (VERCEL_ENV), never from a hostname, so a custom domain changes
   nothing here:

   production   `main` on Vercel, and `npm run build` on your machine: built
                from the production dataset, the one only Publish Live writes.
   staging      every other Vercel deployment, the `staging` branch above all:
                built from the staging dataset, the one the Studio edits and
                Publish Staging writes; never indexed (Layout.astro).
   (`npm run dev` is staging's behaviour, on your machine.) */
const { VERCEL_ENV, NODE_ENV } = process.env;
const deployment =
  VERCEL_ENV === 'production' ? 'production'
  : VERCEL_ENV === 'preview' ? 'staging'
  : VERCEL_ENV === 'development' || NODE_ENV === 'development' ? 'development'
  : 'production';

// A build stamp, dist/build.json, saying when the site was built and when its
// content was read: Sanity's own time as the build starts (contentFrom), so
// everything published before it is in this build. The Studio's publishing
// progress reads it (vercel.json lets it, across origins) to tell when a live
// publish has reached the site, the rebuild api/publish.ts asks for,
// comparing it with the publish's own time in Sanity. Without Sanity's
// answer, the stamp has builtAt alone.
/** @returns {import('astro').AstroIntegration} */
const buildStamp = () => {
  /** @type {string | undefined} */
  let contentFrom;
  return {
    name: 'stasiosdesign:build-stamp',
    hooks: {
      'astro:build:start': async () => {
        const dataset = process.env.PUBLIC_SANITY_DATASET || (deployment === 'production' ? 'production' : 'staging');
        try {
          const response = await fetch(`https://9k36yeeg.api.sanity.io/v2025-02-19/data/query/${dataset}?query=now()`);
          if (response.ok) contentFrom = (await response.json()).result;
        } catch {}
      },
      'astro:build:done': async ({ dir }) => {
        const { writeFile } = await import('node:fs/promises');
        const stamp = { builtAt: new Date().toISOString(), ...(contentFrom ? { contentFrom } : {}), deployment };
        await writeFile(new URL('build.json', dir), JSON.stringify(stamp));
      },
    },
  };
};

export default defineConfig({
  site: 'https://www.stasiosdesign.com',

  // The site has always lived at extensionless URLs (/work, /lets-talk). Emitting
  // `work.html` and never a trailing slash keeps them identical on Vercel, whose
  // `cleanUrls` setting in vercel.json maps /work to work.html.
  trailingSlash: 'never',
  build: {
    format: 'file',
    // Pages are built 8 at a time, not one by one: each waits mostly on
    // Sanity, and a live publish waits for this build (17 Nov 2026).
    concurrency: 8,
  },

  // The markup is rendered verbatim; whitespace between inline elements is part
  // of the layout, so it is not collapsed.
  compressHTML: false,

  // No Astro toolbar on the page while it runs locally (11 Dec 2026, the
  // user's ask): the Studio's page editor shows the dev server, and the
  // toolbar sat over the page there. Builds never had it.
  devToolbar: { enabled: false },

  integrations: [
    // Pages kept out of search (src/lib/seo.ts, noindex) are kept out of the sitemap too.
    sitemap({ filter: (page) => !UNLISTED.some((path) => page.replace(/\/$/, '').endsWith(path)) }),
    buildStamp(),
  ],

  vite: {
    // The deployment, fixed at build time (src/cms/env.d.ts): which dataset
    // the build reads (src/cms/client.ts), and staging's noindex (Layout.astro)
    define: { __DEPLOYMENT__: JSON.stringify(deployment) },
    // The Sanity Studio in studio/ is its own app: its rebuilds while it runs
    // beside the site must not reload the site's dev server (development only).
    server: { watch: { ignored: ['**/studio/**'] } },
  },
});
