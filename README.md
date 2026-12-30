# Stasiosdesign

The source of <https://www.stasiosdesign.com/>, built with [Astro](https://astro.build). It began
life as a Webflow export; the design, content, interactions and URLs are the live site's, and the
code underneath is now a native Astro project.

```
src/
  pages/            one .astro file per URL: index, work, lets-talk, about, the case studies, 404
  layouts/Layout.astro   <head>, fonts, global CSS, the shell, the content wrapper, SEO tags, the client script
  components/       TabletNav, SideMenu, GlobalElements (loader + cursor labels), Footer
  styles/           normalize.css, webflow.css, site.css - the site's stylesheet, unchanged
  scripts/          the client code, as ES modules (see "How a page comes to life")
  data/webflow-interactions.json   the site's Webflow interactions (IX2), as exported
  vendor/webflow-runtime.js        Webflow's runtime (IX2 engine, Lottie, links, forms)
  lib/current-page.ts   the route helper the nav components use to mark the current page
public/
  assets/ documents/    assets/{images,logos,icons,graphics}, served as-is at /assets/...; documents/ holds the loader animation
  robots.txt
astro.config.mjs    file-based output (/work -> work.html), no trailing slashes, sitemap
vercel.ts           clean URLs, the two /index redirects, staging’s noindex header
```

## Working on it

Requires Node 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # production build into dist/
npm run preview    # serve dist/ locally
```

Push to GitHub and Vercel builds it. Vercel detects Astro from `package.json` (build command
`astro build`, output `dist`), and `vercel.ts` keeps the clean URLs the site has always used (and sends `X-Robots-Tag: noindex` on staging).
Two branches, two deployments, both fully static:

|            | URL                                                          | From      | Built from the dataset |
| ---------- | ------------------------------------------------------------ | --------- | ---------------------- |
| Production | https://stasiosdesign.vercel.app                             | `main`    | `production`           |
| Staging    | https://stasiosdesign-staging.vercel.app   | `staging` | `staging`              |

Which is which comes from Vercel itself (`VERCEL_ENV`, read in `astro.config.mjs`), never
from a hostname. Staging is never indexed (`noindex` on every page) and sits behind Vercel
Authentication. Work locally, push to `staging` for an online preview, and promote to
production with `git switch main`, `git merge --ff-only staging`, `git push`.

### The contact form

`src/scripts/features/forms.js` handles the Let's Talk form. Set `PUBLIC_FORM_ENDPOINT` (see
`.env.example`; in production, in the Vercel project's environment variables) to any backend that
accepts a POST - Formspree, Basin, Formcarry, Getform, your own handler. Left unset, the form opens
the visitor's email client with the answers prefilled and addressed to `stas@stasiosdesign.com`.
The success and error states are the ones Webflow showed.

### Clients' forms

Questionnaires for a client during their project (a brief, content and files, feedback). They have
nothing to do with the contact form above: a client opens one by its link, signs in with their Sanity
account, and fills it in on a page of the Studio. How they work, for every Studio, is the CMS
package's (its README, "Client forms"). What is this project's:

- `studio/forms/`: each form is a file, listed in `index.ts`. The Studio makes none: a new one is
  written here, checked by `npm test` in `studio/`, and goes online with the Studio. Its `id` and its
  questions' ids never change once it has been shared, as the answers are kept under them. Never put
  anything confidential in one: they are served with the Studio, which anyone can download.
- `clientForms` in `studio/project.ts`: those forms, who asks them (`team`: Stas, by user ID) and the
  route below.
- `api/form-notice.ts`: emails that a form was submitted, through the Let's Talk form's Formspark form
  (`PUBLIC_FORM_ENDPOINT`; no other variable is needed): who and which form, never an answer. It has no
  access of its own: it reads that response's heading with the session of whoever submitted it. A
  client's Studio is added to its `STUDIOS` when it gets its first form. `api/submissions.ts` leaves
  these emails out of the Studio's Form Submissions.
- The answers are documents of the `staging` dataset, `client-form.<form>.<user>`, which Sanity shows
  only to people signed in to the project.

A form for a client belongs in that client's own Studio, in its repository. The three here are this
Studio's own, to try the system with and to copy the wording from. Clients are never invited to this
Sanity project: anyone in it could read everything in it.

### Fonts

The site is set in `urbane`, with `mixta-pro` italic for its accent words ("*website*"), both from the Adobe Fonts kit
`https://use.typekit.net/vhm2hbv.js`, which serves them per domain: the production domain must be
listed in that web project. The kit marks `<html>` as `wf-loading` until the faces are in, and the
stylesheet hides text until then. (Montserrat, Arial and the never-loaded "Groteskly Yours Okta Neue", which showed as Times,
were replaced by urbane in Nov 2026.)

## How a page comes to life

Every navigation is a real page load (Nov 2026). The site used to swap pages with Barba, which
replaced only the page's container: Webflow's runtime (forms, Lottie, link states), each page's own
CSS and the title and meta tags never ran for the page that came in, and one error during a swap
left every link dead. Now the browser loads each page in full and animates the change itself with
a cross-document View Transition (`site.css`, "Page transitions"): the same overlapping parallax
as before, the incoming page sliding up over the outgoing one as it moves up a quarter and darkens,
over 0.7s. A page is prefetched as soon as the pointer reaches a link to it
(`features/prefetch.js`), so the transition usually starts at once. Chrome, Edge and Safari 18 animate it; Firefox changes page without it. Reduced motion
turns it off. `<link rel="expect" href="#page-end" blocking="render">` in the layout makes the
transition wait for the page's content, so the page sliding in is never half-drawn.

`src/scripts/app.js` boots each page once: Lenis, the shell features (the menu, the magnetic
cursor, the menu button's show/hide, prefetching), Webflow's interactions, every page feature, then the work that needs
real layout (scroll triggers). One feature failing never stops the others.

The site's behaviours are **features** in `src/scripts/features/` with a `mount(container, page)`
contract: they look inside the page's content and register layout-dependent work with
`page.onReady()`. Shell features mount once per page with `mount()`. Timelines give both ends of
every animation (`fromTo`): a page can start while the fonts are still loading, when text is
hidden, and an end state read from the page would leave it invisible.

`src/scripts/webflow.js` treats Webflow as a component with two halves. The runtime
(`src/vendor/webflow-runtime.js`) is vendor code that binds its handlers at DOM ready. Its
interaction engine, IX2, is page-scoped - element targets are `<pageId>|<elementId>`, resolved
against `<html data-wf-page>` - and is initialised once per page from the exported data, as
Webflow's own runtime did. The per-page pre-states IX2 needs before it starts are the
`<style is:global>` block at the bottom of each page.

`src/scripts/transition.js` plays the loader (the Lottie wipe) on the first page of a visit only:
an inline script in the layout marks every later page `intro-done` before its first paint, so the
loader never shows there.

## Search and sharing

`src/lib/seo.ts` holds each page's description, Open Graph image and whether it is indexed, and
builds its structured data (schema.org JSON-LD: the site, Stasios Design as a professional service,
Stas, the page, its breadcrumbs and what it shows). `Layout.astro` writes them into `<head>` with
the canonical address (the site's domain, `site` in `astro.config.mjs`), Open Graph and Twitter
tags. The About placeholder and the two duplicate case studies are `noindex` (the duplicates name
their originals as canonical) and stay out of the sitemap.

The Open Graph images (`public/assets/images/og-*.jpg`, 1200 x 630) are drawn by
`scripts/og-images`: change a card in `template.html`, then, with `npm run dev` running, run
`node scripts/og-images/render.mjs` (it uses an installed Edge or Chrome). Shared images are
absolute and on the site's domain (`https://www.stasiosdesign.com/assets/images/...`), like the
canonical address. Vercel's own variable for the production address would name the bare
`stasiosdesign.com`, which only redirects to www.

## Things to know

- The libraries are pinned to the versions the site was built against: GSAP 3.12.2, Lenis 1.0.33
  (`@studio-freight/lenis`), SplitType 0.3.4, jQuery 3.5.1 (for the Webflow runtime).
- `about`, `hawkstone-developments` and `mikhail-riches-copy` are published but unlinked, as on
  the live site. `about` is a "Page coming soon" placeholder, which is why the menu's About item
  points at `/work`; the other two are duplicates of the CSJ Architects and Mikhail Riches case
  studies. `mikhail-riches-copy.astro` renders `mikhail-riches.astro` under its own Webflow page
  id rather than duplicating the markup.
- Pages have no entrance animations: content is visible as soon as the page is (Nov 2026).
  Webflow's page-load entrances (the Home and tablet heroes, the case-study heroes, the Let's
  Talk heading, the menu button's fade-in) are left out of what IX2 is given
  (`ENTRANCE_ACTION_LISTS` in `src/scripts/webflow.js`), and their hidden starting states are
  gone from the markup. The loader, the page transition and every scroll, hover and click
  interaction are unchanged.
- The menu (`features/menu.js`): Webflow's interactions open and close it; the feature pauses
  Lenis while it is open (the page never moves, so sticky elements stay put) and closes it on a
  click outside it or Escape.
- No scrollbar shows anywhere (`site.css`); scrolling works as before.
- The 404 page has the nav, a short message and a link home, in the About placeholder's layout.

## The Studio (`studio/`)

A Sanity Studio for the site's content, hosted at https://stasiosdesign.sanity.studio (project `9k36yeeg`, dataset
`staging`), built on the shared CMS package `@stasiosdesign/sanity-cms`
(private, GitHub Packages; the `sanity-cms` repository). It models the
site's pages (Home, Work, Let's Talk, About) and its case studies.

### How the site reads it (`src/cms/`)

- **Build time.** Each page reads its document from the deployment's dataset
  (`src/cms/content.ts`): `production` on `main`, `staging` on the `staging`
  branch. Every bound element keeps its own words as a fallback
  (`src/cms/defaults.ts`, the exact text the pages had), so an empty or missing
  field changes nothing. The site stays fully static.
- **Visual editor.** In the Studio's iframe only, `Layout.astro` loads
  `src/cms/live-preview.ts`. The hosted Studio shows the staging site; the
  script reads the `staging` drafts through the Studio's own login (live
  mode, no token in the browser) and writes them into the elements marked
  `data-page-doc` / `data-page-field`, with click-to-edit overlays. Staging
  sits behind Vercel Authentication: the Studio gets through with the
  *Protection Bypass for Automation* secret saved in its Vercel Protection
  Bypass tool (`/vercel-protection-bypass`).
- **Publishing.** The Studio's publishing control calls `api/publish.ts`, a
  Vercel Function on the production deployment. **Publish** (the button;
  **Publish Site** on the static pages) publishes the document in `staging`,
  copies it to `production` and calls both deploy hooks, so both sites are
  rebuilt; **Publish to Staging** (in the button's menu) publishes it in
  `staging` only and calls the `staging` branch's deploy hook. The Studio watches `/build.json` (the build stamp, whose `contentFrom`
  says when the build read its content) to tell when the live rebuild is
  done, and shows one that doesn't come as failed, with Try again. Those
  rebuilds are of a commit that hasn't changed, so no build is ever skipped
  (`vercel.ts`; from 10 to 25 Oct 2026 an ignore rule skipped them, and
  publishes never reached either site). The route needs three Production environment
  variables in Vercel: `SANITY_API_WRITE_TOKEN` (a Sanity token with the
  Editor role), `VERCEL_DEPLOY_HOOK_URL` (the `main` hook) and
  `VERCEL_STAGING_DEPLOY_HOOK_URL` (the `staging` hook).
- `npm run check` type-checks `src/cms/` and `api/`.

It is also where the shared CMS is developed: `npm run dev` in `studio/`
(http://localhost:3334) runs the package's local source from
`../shared-sanity-cms`, so CMS changes show immediately; `npm run dev:released`
runs the installed release. See CLAUDE.md, "The CMS".

First time on a machine: give npm read access to GitHub Packages (see the
sanity-cms README, "Access"), then `npm install` in `studio/`.
