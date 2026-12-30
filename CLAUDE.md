# Stasios Design Website: instructions for Claude

stasiosdesign.com, the user's own company site. Astro 7, migrated from a Webflow export. Universal rules (naming, assets, git, safety): the workspace `CLAUDE.md`.
GitHub: `stasiosdesign/Stasiosdesign`. Two branches: `main` is **production** (every push deploys https://stasiosdesign.vercel.app) and `staging` is the permanent **staging** branch (every push deploys https://stasiosdesign-staging.vercel.app, built from the staging dataset, never indexed). Work locally, push to `staging` for an online preview, and merge `staging` into `main` only when the user approves a production deployment; never delete `staging`, never force-push. The README documents the architecture (page lifecycle and transitions, Webflow runtime, features, SEO): read it before touching scripts.

This repository is also **the development environment for the shared CMS**: its Studio (`studio/`) runs the shared package's local source, so CMS changes are made and previewed from here (see "The CMS" below).

## Commands

`npm run dev` (4321), `npm run build`, `npm run preview`, `npm run check` (types for `src/cms/` and `api/`; the Webflow markup isn't type-checked). Needs Node 22.12+. The Studio has its own `npm run check` and `npm test` in `studio/`.

## Layout

- `src/pages/` one `.astro` per URL; `src/layouts/Layout.astro` the shell; `src/components/`, `src/styles/`, `src/scripts/` (`app.js` owns the lifecycle; behaviours are modules in `scripts/features/`).
- `src/vendor/webflow-runtime.js`, `src/data/webflow-interactions.json`: Webflow's runtime and exported interactions. Vendor/exported: do not hand-edit.
- Libraries are pinned to the versions the site was built against (GSAP 3.12.2, Lenis 1.0.33, jQuery 3.5.1...); Barba is gone (Nov 2026): every navigation is a real page load. Do not upgrade casually.
- `studio/`: the Sanity Studio, its own app with its own `package.json` (below).

## Assets

- **Library: `public/assets/`**, served at `/assets/...`: `images/` (mockups, sketches, case-study imagery; Webflow's duplicate-looking `Name_1Name.avif` pairs are different renditions that pages reference, keep both), `logos/` (the Stasios mark), `icons/` (UI/social icons, `favicon.png`, `webclip.png`), `graphics/` (decorative SVGs). Reference them with absolute `/assets/...` paths; CSS in `src/styles/site.css` does too.
- **Exception:** `public/documents/Black-Wave-.json` (the loader's Lottie animation) stays in `documents/`.
- **New files: `source-assets/`** (git-ignored). Workspace rules describe what to do with them. Existing file names are kept (pages reference them); new ones follow the naming rule.
- After moving or renaming assets, build and confirm every referenced file exists in `dist/`.

## Deployment and environment

`vercel.ts` provides clean URLs, the `/index`, `/sitemap.xml` and old `/contact` redirects and staging’s `X-Robots-Tag: noindex` header. `PUBLIC_FORM_ENDPOINT` (contact form) lives in Vercel env vars (Production and Preview, set 1 Dec 2026) and, for local work, a git-ignored `.env`: it is the Formspark form "Stasios Design - Let's Talk", `https://submit-form.com/4vJis0c9V` (dashboard.formspark.io), which accepts submissions only from stasiosdesign.com, stasiosdesign.vercel.app, stasiosdesign-staging.vercel.app and localhost. It is read at build time: after changing it, redeploy. Fonts come from an Adobe Fonts kit tied to the production domain. Since 1 Dec 2026 the domain is served by Vercel (DNS at Porkbun): https://www.stasiosdesign.com is production, and stasiosdesign.com 308-redirects to it. The pre-move DNS records are in `../dns-rollback-stasiosdesign-2026-12-01.md`. The Webflow site no longer has the custom domains but still exists, on its Basic plan.

## The CMS

The Studio is the shared CMS package `@stasiosdesign/sanity-cms` (private, GitHub Packages) set up for this site.

```
1 - HQ/
  shared-sanity-cms/          @stasiosdesign/sanity-cms: the shared CMS (every Studio's layout,
                              navigation, editors, publishing UI, design). Its own CLAUDE.md.
  stasiosdesign-website/      this repository: this site and its Studio (studio/)
  stasiosdesign-dashboard/    a future project, not started
<Client>/<client>-website/    each client's site and Studio, on released versions
                              (beside 1 - HQ; the workspace CLAUDE.md lists them, under "Projects")
```

| Kind of change | Where |
| --- | --- |
| How every Studio looks or works: navigation, layout, the Content tool, the Visual editor's controls, editors, form components, publishing UI and logic, the theme, new general features | `../shared-sanity-cms/src/` |
| This site's content model: pages, sections, fields, collections, references | `studio/schemaTypes/` |
| This site's Studio setup: pages and collections listed, routes, brand, Visual editor locations, publishing | `studio/project.ts` |
| A bespoke editor only this site needs | `studio/components/`, used from its schema |
| A reusable editor (a map editor any site could use) | the component in `../shared-sanity-cms/src/` (exported from its `index.ts`); its use and data model here |
| A client site's content or setup | that client's own repository (`../../<Client>/<client>-website`, its own CLAUDE.md) |

Shared code never names a site or its types; if it needs to know something new about a site, it gets a typed option in `../shared-sanity-cms/src/config.ts` that this site's `project.ts` sets.

### Developing the shared CMS here

- `npm run dev` in `studio/` (port 3334) runs this Studio on `../shared-sanity-cms/src/` directly (`linkLocalCms` in `studio/sanity.cli.ts`): edits there show at once. The terminal says `@stasiosdesign/sanity-cms: LOCAL source`. Without that folder it falls back to the installed release, with a warning.
- `npm run dev:released` runs the installed release instead, to compare.
- Node on this computer: the workspace `CLAUDE.md`, "This computer". Start the dev servers from a Terminal tab.
- Nothing reaches any hosted Studio until a release, this one's included: builds and deploys never use the local source. A release then updates every Studio by itself ("Releasing and updating" below).
- Check shared changes in `../shared-sanity-cms`: `npm run check` and `npm run build`. Commit and push them there (its `main`), with a line under `## Unreleased` in its CHANGELOG.md. A change to this site's own Studio is committed here.
- A change that needs both (a new shared option this site uses): make the shared part in `../shared-sanity-cms`, use it here while developing; commit this repository's part only once a release with it exists and `studio/` depends on it, or `npm run check` here fails against the installed version.

### Releasing and updating

- Release only when the user asks: `npm run release -- patch|minor|major` in `../shared-sanity-cms` (its README.md, "Versions"). It tags; GitHub Actions publishes to GitHub Packages.
- A release updates this Studio by itself: `.github/workflows/studio-update.yml` (started by the package's release, or by hand from the Actions tab) installs the version on `main`, runs the checks, merges `main` into `staging`, deploys https://stasiosdesign.sanity.studio from `staging`, then pushes both. It needs the `SANITY_AUTH_TOKEN` secret (a Sanity deploy token, the user's to create). Dependabot stays as a fallback.
- To take a release here by hand: `npm install --save-exact @stasiosdesign/sanity-cms@<version>` in `studio/`, `npm run check`, commit.
- The hosted Studio (https://stasiosdesign.sanity.studio) is always the `staging` branch's Studio, as pushed to GitHub, on the latest release (workspace `CLAUDE.md`, "How changes reach the hosted Studios"). After a change to this site's schema or setup: commit, push `staging`, then `npm run deploy` in `studio/`. Its check (`studio/scripts/check-deploy.mjs`) refuses another branch, an out-of-date folder, uncommitted Studio changes or an old CMS. Never run `npx sanity deploy`. The local source is never deployed.

### Rules

- The Studio is not part of the Vercel deployment (`.vercelignore`).
- The site reads Sanity (README, "How the site reads it"):
  - `src/cms/content.ts` reads the dataset the deployment is for at build time: `production` on `main`, `staging` on every other branch (`__DEPLOYMENT__`, from Vercel's `VERCEL_ENV` in `astro.config.mjs`).
  - Every bound element falls back to its own words in `src/cms/defaults.ts`. Keep those exactly as the page text, typos included. They are also what `npm run seed` writes.
  - `src/cms/live-preview.ts` drives the Visual editor.
  - `api/publish.ts` publishes and triggers the rebuild.
  - `api/submissions.ts` reads the Let's Talk form's submissions from Formspark for the Studio's Form Submissions section (`submissions` in `studio/project.ts`, 11 Dec 2026). Read-only, always: GET to Formspark's list of one form's submissions, nothing else. It needs `FORMSPARK_API_TOKEN` (a Formspark API token with the `submissions:read` scope only, the user's to create) in Vercel's Production environment; it reads the form from `PUBLIC_FORM_ENDPOINT`. Like the publish route it answers only the Studios and members of the Sanity project, and is on the production deployment. `npm test` in `studio/` covers it.
- Clients' forms (Dec 2026; README, "Clients' forms"; how they work: `../shared-sanity-cms/README.md`, "Client forms"):
  - Made only when the user asks for one, for a named client, in **that client's own Studio** (`studio/forms/<id>.ts`, its `index.ts`, `clientForms` in `project.ts`), never here and never in the package. Never invite a client to this Sanity project.
  - Anything about how forms look, save, sign in or are shared is the package's. Only the questions and their words are a site's.
  - A shared form's `id` and question ids never change. Nothing confidential in a form's text: it is public.
  - The email is `api/form-notice.ts` here, for every client's Studio: add the Studio to its `STUDIOS`. It goes through its own Formspark form, "Stasios Design - Client Sanity Forms" (`CLIENT_FORMS_ENDPOINT` in Vercel, Production), never the Let's Talk one: that holds website enquiries only (the user's word, 30 Dec 2026). It runs on the live deployment, so a change needs `main`.
  - The answers are clients' own words and can be confidential: never print, log or copy them. Test with answers of your own and delete them afterwards, in the Studio. On the live site a submission emails the user.
- Binding a new element: give it `data-page-field` (plus `data-page-format` when it holds markup) inside a `data-page-doc` container. Add the field to the schema and its current text to `defaults.ts`. Then rebuild and confirm the page is unchanged.
- The publish route needs `SANITY_API_WRITE_TOKEN`, `VERCEL_DEPLOY_HOOK_URL` (the `main` deploy hook) and `VERCEL_STAGING_DEPLOY_HOOK_URL` (the `staging` deploy hook) in Vercel's Production environment: both sites are static, so a staging publish rebuilds staging and a live publish rebuilds production. Its allowed origins are the hosted Studio and `localhost:3334`. The route is self-contained (Vercel runs it as plain Node ESM, so no imports from `src/`). Its publish-log keys (`contentKey`, `logId`) must match the package's; `npm test` in `studio/` checks that.
- Never commit tokens. The package is private; `studio/.npmrc` names its registry only. Access: `../shared-sanity-cms/README.md`, "Access".
- The hosted Studio's Visual editor shows the staging site (`studio/.env.production`), which sits behind Vercel Authentication: the bypass secret is saved once in the Studio's Vercel Protection Bypass tool (`/vercel-protection-bypass`).
- Sanity project `9k36yeeg`: `staging` (the Studio edits it; the staging site builds from it), `production` (what the live site builds from; only publishing writes it). `npm run seed` in `studio/` writes the site's current words to `staging`, never over a document edited in the Studio. The user's Sanity login is GitHub.
- Sanity upgrades are deliberate and start here: `autoUpdates` is off.
