/* Search and sharing: each page's description, Open Graph image, whether it
   is indexed, and its structured data (schema.org JSON-LD). Layout.astro
   reads the entry for the page's path and writes the tags into <head>.

   The Open Graph images are 1200 x 630 cards in public/assets/images
   (og-<name>.jpg), drawn by scripts/og-images (its render.mjs says how to
   redraw them). */

export const SITE_NAME = 'Stasios Design';

const PERSON = 'Anastasios Anastasiou';
const EMAIL = 'stas@stasiosdesign.com';
const PHONE = '+447468493102';
const SOCIALS = [
  'https://www.instagram.com/stasiosdesign/',
  'https://www.linkedin.com/in/stas-anastasiou-32a1a5195/',
  'https://www.behance.net/anastaianastas',
];

type Node = Record<string, unknown>;

export interface PageSeo {
  description: string;
  /** Open Graph image, under /assets/images */
  image: string;
  imageAlt: string;
  /** Kept out of search results and the sitemap (placeholders, duplicates). */
  noindex?: boolean;
  /** The page a duplicate stands in for, as its canonical address. */
  canonical?: string;
  /** schema.org type of the page itself */
  pageType?: string;
  /** Its trail under Home, for the breadcrumb list: [name, path][] */
  trail?: [string, string][];
  /** Further structured data about what the page shows (ids made absolute in graph()). */
  about?: (origin: string) => Node[];
}

const caseStudy = (name: string, client: string, description: string, image: string, year: string) => (origin: string): Node[] => [{
  '@type': 'CreativeWork',
  '@id': '#work',
  name,
  description,
  image: `${origin}/assets/images/${image}`,
  dateCreated: year,
  genre: 'Website design',
  creator: { '@id': `${origin}/#person` },
  about: { '@type': 'Organization', name: client },
}];

const PAGES: Record<string, PageSeo> = {
  '/': {
    description: 'Stasios Design creates bespoke, high-end websites that sharpen brand positioning and turn visitors into clients. Website design and development by Stas.',
    image: 'og-home.jpg',
    imageAlt: 'Stasios Design: creative website designer. Standout websites that turn visitors into clients.',
  },
  '/work': {
    description: 'Selected website design and development by Stasios Design, including concept redesigns for London architecture practices Caruso St John and Mikhail Riches.',
    image: 'og-work.jpg',
    imageAlt: 'My work: website design projects by Stasios Design.',
    pageType: 'CollectionPage',
    trail: [['Work', '/work']],
    about: (origin) => [{
      '@type': 'ItemList',
      '@id': '#projects',
      itemListElement: [
        ['Mikhail Riches', '/mikhail-riches'],
        ['CSJ Architects', '/work-csj-architects'],
        ['Architectural Works', '/work-architectural-works'],
      ].map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, url: `${origin}${path}` })),
    }],
  },
  '/lets-talk': {
    description: 'Get a free quote and an audit of your current website, or book a 30-minute call with Stas at Stasios Design to talk about your project.',
    image: 'og-lets-talk.jpg',
    imageAlt: 'Let’s talk: a free quote and website audit from Stasios Design.',
    pageType: 'ContactPage',
    trail: [['Let’s Talk', '/lets-talk']],
  },
  '/about': {
    description: 'About Stas, the website designer behind Stasios Design, who started in architecture and now builds bespoke websites.',
    image: 'og-home.jpg',
    imageAlt: 'Stasios Design: creative website designer.',
    pageType: 'AboutPage',
    trail: [['About', '/about']],
    // "Page coming soon" for now: kept out of search until it has content.
    noindex: true,
  },
  '/work-csj-architects': {
    description: 'A concept redesign of the Caruso St John Architects website: a bold visual identity, a clearer structure and copy that reflect the studio’s ethos.',
    image: 'og-csj-architects.jpg',
    imageAlt: 'CSJ Architects: a concept website redesign by Stasios Design.',
    trail: [['Work', '/work'], ['CSJ Architects', '/work-csj-architects']],
    about: caseStudy('CSJ Architects website redesign', 'Caruso St John Architects', 'A concept redesign that mirrors the studio’s ethos, integrating brand and layout into a cohesive digital presence.', 'CSJ-Hero-Desktop_1.avif', '2025'),
  },
  '/mikhail-riches': {
    description: 'Refining the Mikhail Riches website to reflect sustainability and environmental design, with a clearer hierarchy, user journey and brand alignment.',
    image: 'og-mikhail-riches.jpg',
    imageAlt: 'Mikhail Riches: a website redesign by Stasios Design.',
    trail: [['Work', '/work'], ['Mikhail Riches', '/mikhail-riches']],
    about: caseStudy('Mikhail Riches website redesign', 'Mikhail Riches', 'Refining a digital presence to reflect sustainability and environmental design.', 'Mikhail_Riches-Hero-Desktop_1.avif', '2025'),
  },
  '/work-architectural-works': {
    description: 'A selection of architectural projects from Stas’s university and professional work: plans, sections, axonometrics, a dissertation and a thesis.',
    image: 'og-architectural-works.jpg',
    imageAlt: 'Architectural Works: university and professional architecture projects.',
    trail: [['Work', '/work'], ['Architectural Works', '/work-architectural-works']],
    about: caseStudy('Architectural Works', 'University and professional practice', 'Architectural projects from university and professional work, and the approach to design they share with digital work.', 'TOD-Isometric-mid_res_1.avif', '2020'),
  },
  // Published but unlinked copies of two case studies (README): their
  // originals are the pages search engines should show.
  '/hawkstone-developments': {
    description: 'A concept redesign of the Caruso St John Architects website by Stasios Design.',
    image: 'og-csj-architects.jpg',
    imageAlt: 'CSJ Architects: a concept website redesign by Stasios Design.',
    noindex: true,
    canonical: '/work-csj-architects',
  },
  '/mikhail-riches-copy': {
    description: 'Refining the Mikhail Riches website to reflect sustainability and environmental design.',
    image: 'og-mikhail-riches.jpg',
    imageAlt: 'Mikhail Riches: a website redesign by Stasios Design.',
    noindex: true,
    canonical: '/mikhail-riches',
  },
};

export const NOT_FOUND: PageSeo = {
  description: 'This page doesn’t exist or has moved.',
  image: 'og-home.jpg',
  imageAlt: 'Stasios Design: creative website designer.',
  noindex: true,
};

/** Pages kept out of the sitemap (astro.config.mjs) */
export const UNLISTED = [...Object.entries(PAGES).filter(([, page]) => page.noindex).map(([path]) => path), '/404'];

export function seoFor(pathname: string): PageSeo {
  const path = pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1') || '/';
  return PAGES[path] ?? NOT_FOUND;
}

/** The page's structured data, one @graph: the site and its owner, the page, its breadcrumbs and what it shows. */
export function graph(seo: PageSeo, origin: string, url: string, title: string): Node {
  const person = {
    '@type': 'Person',
    '@id': `${origin}/#person`,
    name: PERSON,
    alternateName: 'Stas',
    jobTitle: 'Website designer and developer',
    url: origin,
    image: `${origin}/assets/images/Profile-Pic-Budapest-Square-Low-Res_1.avif`,
    sameAs: SOCIALS,
  };
  const business = {
    '@type': 'ProfessionalService',
    '@id': `${origin}/#business`,
    name: SITE_NAME,
    url: origin,
    logo: `${origin}/assets/icons/webclip.png`,
    image: `${origin}/assets/images/og-home.jpg`,
    email: EMAIL,
    telephone: PHONE,
    founder: { '@id': `${origin}/#person` },
    sameAs: SOCIALS,
    knowsAbout: ['Website design', 'Website development', 'Copywriting', 'Search engine optimisation', 'Branding'],
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: SITE_NAME,
    url: origin,
    inLanguage: 'en-GB',
    publisher: { '@id': `${origin}/#business` },
  };
  const absolute = (node: Node): Node => (typeof node['@id'] === 'string' && node['@id'].startsWith('#') ? { ...node, '@id': `${url}${node['@id']}` } : node);
  const about = (seo.about?.(origin) ?? []).map(absolute);
  const page: Node = {
    '@type': seo.pageType ?? 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description: seo.description,
    inLanguage: 'en-GB',
    isPartOf: { '@id': `${origin}/#website` },
    primaryImageOfPage: { '@type': 'ImageObject', url: `${origin}/assets/images/${seo.image}`, width: 1200, height: 630 },
    ...(seo.trail ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : { about: { '@id': `${origin}/#business` } }),
    ...(about.length ? { mainEntity: { '@id': about[0]['@id'] } } : {}),
  };
  const breadcrumb = seo.trail && {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [['Home', '/'] as [string, string], ...seo.trail].map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: path === '/' ? origin : `${origin}${path}`,
    })),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [website, business, person, page, ...(breadcrumb ? [breadcrumb] : []), ...about],
  };
}
