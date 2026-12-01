/* How Vercel builds and serves the site: vercel.json's settings, as code that
   runs at the start of each build, so a setting can depend on the deployment.
   (Vercel reads this or a vercel.json, never both.)

   The same for production and staging: the Astro build, clean URLs (Vercel
   serves dist/work.html at /work), the two /index redirects, Webflow's old
   sitemap address and its old contact addresses. Production is
   `main` (VERCEL_ENV "production"); every other deployment, staging included,
   is "preview". */
import type { VercelConfig } from '@vercel/config/v1';

const staging = process.env.VERCEL_ENV === 'preview';

export const config: VercelConfig = {
  framework: 'astro',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  // No build is skipped: both sites are static, so a publish reaches either
  // only through the rebuild its deploy hook asks for, a build of a commit
  // that hasn't changed. (From 10 to 25 Oct 2026 a rule here skipped builds
  // of commits that changed nothing the site is built from; it skipped those
  // rebuilds too, and publishes never reached the sites.)
  cleanUrls: true,
  trailingSlash: false,
  redirects: [
    { source: '/index.html', destination: '/', permanent: true },
    { source: '/index', destination: '/', permanent: true },
    // Webflow's sitemap address, which Search Console may still read
    { source: '/sitemap.xml', destination: '/sitemap-index.xml', permanent: true },
    // Contact addresses from the Webflow days (its /contact redirected to
    // /contact-me, which no longer existed): both now reach Let's Talk
    { source: '/contact', destination: '/lets-talk', permanent: true },
    { source: '/contact-me', destination: '/lets-talk', permanent: true },
  ],
  headers: [
    // The build stamp (astro.config.mjs): read by the Studio, on another
    // origin, and never from a cache, so it always says when the site was
    // last built
    {
      source: '/build.json',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
        { key: 'Cache-Control', value: 'no-store' },
      ],
    },
    // Staging is never indexed: every response says so, files and images
    // too, on any domain. The pages say it again themselves (Layout.astro).
    ...(staging ? [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] : []),
  ],
};
