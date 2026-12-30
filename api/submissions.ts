/* GET /api/submissions: the Let's Talk form's submissions, for the Studio's
   Form Submissions section (@stasiosdesign/sanity-cms, `submissions` in
   studio/project.ts; the contract is in the CMS package's README, "What a
   website must provide", and its SubmissionsPage type).

   A Vercel Function beside the static site, like api/publish.ts, on the
   production deployment (so the hosted and the local Studio reach the same
   one, with no Vercel Authentication in the way). Read-only, always: it only
   ever sends GET to Formspark's list of one form's submissions, and never
   writes, deletes or sends anything there.

     GET ?form=<the form's id>&search=<words>&cursor=<the last answer's next>
       → {ok: true, forms, submissions, next, source, at}
       | {ok: false, code, error}

   Who may read: a member of the Sanity project, checked with Sanity itself
   from the Studio session the section sends, and only from the Studios
   (ALLOWED_ORIGINS). The Formspark key stays here (FORMSPARK_API_TOKEN, a
   token with the submissions:read scope only, in Vercel's environment
   variables); the form is the one the site posts to (PUBLIC_FORM_ENDPOINT,
   https://submit-form.com/<id>), or FORMSPARK_FORM_ID. Formspark reads
   submissions through its API only for a workspace on a paid plan; on a free
   one the section says so (needs-upgrade).

   Submissions hold people's names, addresses and messages: nothing is
   logged or kept here, and every answer is no-store. */

const FORMSPARK_API = 'https://api.formspark.io/public/v1';
const projectId = '9k36yeeg';
const API_VERSION = '2025-02-19';
const PAGE_SIZE = 25;
const SEARCH_MAX = 256;
const TIMEOUT_MS = 20_000;

/** The Studios that may call this route */
const ALLOWED_ORIGINS = new Set(['https://stasiosdesign.sanity.studio', 'http://localhost:3334']);

// The answer's shape: SubmissionsPage and SubmissionsError in
// @stasiosdesign/sanity-cms/protocol (the site doesn't install the package;
// studio/test/submissions.test.ts checks the two agree)
type FieldKind = 'text' | 'long' | 'email' | 'phone' | 'url' | 'page' | 'yes-no';
export type Field = { name: string; label: string; value: string; kind: FieldKind };
export type Submission = { id: string; form: string; at: string; from: string; email?: string; summary?: string; fields: Field[] };
type ErrorCode = 'not-connected' | 'needs-upgrade' | 'unauthorised' | 'upstream' | 'invalid';

/** One of Formspark's submissions, as its API lists them */
export type FormsparkSubmission = { id: string; formId: string; data: Record<string, unknown>; createdAt: string };

/** The Let's Talk form's fields (src/pages/lets-talk.astro), in its order, with the words its labels use */
const FIELDS: Record<string, { label: string; kind: FieldKind }> = {
  'Full-Name': { label: 'Full name', kind: 'text' },
  Email: { label: 'Email', kind: 'email' },
  'Current-Website': { label: 'Current website', kind: 'url' },
  Services: { label: 'Services', kind: 'text' },
  Pages: { label: 'Pages', kind: 'text' },
  'Project-info-2': { label: 'Info about your project', kind: 'long' },
};
const ORDER = Object.keys(FIELDS);

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const isEmail = (value: string) => value.length <= 254 && EMAIL.test(value);
const isWebAddress = (value: string) => /^https?:\/\/[^\s]+$/i.test(value);

/** An email about a form a client submitted (api/form-notice.ts, NOTICE_FIELD): not an enquiry. They have a Formspark form of their own; the first two, tests of 30 Dec 2026, came through this one */
const isNotice = (item: FormsparkSubmission) => !!item.data && typeof item.data === 'object' && 'Client-form' in item.data;

/** The form's id in the address the site posts to (https://submit-form.com/<id>) */
export function formIdOf(endpoint: string | undefined): string {
  if (!endpoint) return '';
  try {
    const url = new URL(endpoint);
    return url.hostname === 'submit-form.com' ? url.pathname.split('/').filter(Boolean)[0] ?? '' : '';
  } catch {
    return '';
  }
}

const asText = (value: unknown): string =>
  (Array.isArray(value) ? value.map(asText).filter(Boolean).join(', ') : typeof value === 'string' ? value : value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)).trim();

/** A field of another name (one the form gains later): its name as words, its kind from its value */
function fieldOf(name: string, raw: unknown): Field {
  const value = asText(raw).slice(0, 20_000);
  const known = FIELDS[name];
  if (known) {
    // a website typed without https:// is shown as words, not a broken link
    const kind = known.kind === 'url' && !isWebAddress(value) ? 'text' : known.kind === 'email' && !isEmail(value) ? 'text' : known.kind;
    return { name, label: known.label, value, kind };
  }
  const label = name.replace(/[-_]+/g, ' ').replace(/\s+\d+$/, '').trim().replace(/^./, (first) => first.toUpperCase()) || name;
  const kind: FieldKind = isEmail(value) ? 'email' : isWebAddress(value) ? 'url' : value.includes('\n') || value.length > 140 ? 'long' : 'text';
  return { name, label, value, kind };
}

/** A Formspark submission as the Studio lists it: the form's fields in order, empty ones left out */
export function toSubmission(item: FormsparkSubmission): Submission {
  const data = item.data && typeof item.data === 'object' ? item.data : {};
  const names = Object.keys(data)
    // Formspark's own settings (_redirect, _email.subject…) and honeypots aren't answers
    .filter((name) => !name.startsWith('_'))
    .sort((a, b) => (ORDER.includes(a) ? ORDER.indexOf(a) : ORDER.length) - (ORDER.includes(b) ? ORDER.indexOf(b) : ORDER.length));
  const fields = names.map((name) => fieldOf(name, data[name])).filter((field) => field.value !== '');
  const value = (name: string) => fields.find((field) => field.name === name)?.value ?? '';
  const email = fields.find((field) => field.kind === 'email')?.value;
  const message = value('Project-info-2') || fields.find((field) => field.kind === 'long')?.value || '';
  const summary = message.split('\n').find((line) => line.trim())?.trim().slice(0, 140);
  return {
    id: String(item.id),
    form: String(item.formId),
    at: item.createdAt,
    from: value('Full-Name') || email || '',
    ...(email ? { email } : {}),
    ...(summary ? { summary } : {}),
    fields,
  };
}

/** What Formspark's refusal means for the section */
export function problemOf(status: number, code: string | undefined): { code: ErrorCode; error: string } {
  if (code === 'upgrade_required') {
    return { code: 'needs-upgrade', error: 'Formspark lets other apps read submissions only on a paid plan. Upgrade the workspace in Formspark, or read them in Formspark’s dashboard.' };
  }
  if (status === 401 || code === 'invalid_token') {
    return { code: 'not-connected', error: 'Formspark refused the key: it may have expired or been revoked. Make a new one in Formspark (API tokens) and update FORMSPARK_API_TOKEN in Vercel.' };
  }
  if (code === 'insufficient_scope') {
    return { code: 'not-connected', error: 'The Formspark key can’t read submissions. Make one with the submissions:read scope and update FORMSPARK_API_TOKEN in Vercel.' };
  }
  if (status === 404) return { code: 'not-connected', error: 'Formspark doesn’t know the form this route reads, or the key belongs to another account.' };
  if (status === 429) return { code: 'upstream', error: 'Formspark is busy. Try again in a minute.' };
  return { code: 'upstream', error: 'Formspark couldn’t be read just now. Try again in a minute.' };
}

const corsHeaders = (origin: string | null): Record<string, string> => ({
  ...(origin && ALLOWED_ORIGINS.has(origin)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'accept, authorization', 'Access-Control-Allow-Methods': 'GET, OPTIONS' }
    : {}),
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Origin',
});

const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin) } });

const refuse = (status: number, code: ErrorCode, error: string, origin: string | null) => json({ ok: false, code, error }, status, origin);

/** Whether the caller is a member of the Sanity project, asked of Sanity itself */
async function isMember(header: string | null): Promise<boolean> {
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return false;
  const response = await fetch(`https://${projectId}.api.sanity.io/v${API_VERSION}/users/me`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) return false;
  const me = (await response.json().catch(() => ({}))) as { id?: string; role?: string | null; roles?: { name: string }[] };
  return !!me.id && (!!me.role || (me.roles ?? []).length > 0);
}

export const OPTIONS = (request: Request): Response => new Response(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });

export const GET = async (request: Request): Promise<Response> => {
  const origin = request.headers.get('origin');
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return refuse(403, 'unauthorised', 'This route only serves the Studio.', origin);
  try {
    if (!(await isMember(request.headers.get('authorization')))) {
      return refuse(401, 'unauthorised', 'Your Studio session is not valid. Sign in again.', origin);
    }

    const token = process.env.FORMSPARK_API_TOKEN;
    const formId = process.env.FORMSPARK_FORM_ID || formIdOf(process.env.PUBLIC_FORM_ENDPOINT);
    if (!token || !formId) {
      return refuse(503, 'not-connected', 'Formspark isn’t connected yet: the site needs FORMSPARK_API_TOKEN (a Formspark API token that can read submissions) in the Vercel project’s environment variables.', origin);
    }

    const query = new URL(request.url).searchParams;
    const form = query.get('form');
    const search = (query.get('search') ?? '').trim();
    const cursor = query.get('cursor') ?? '';
    if ((form && form !== formId) || search.length > SEARCH_MAX || cursor.length > 512) {
      return refuse(400, 'invalid', 'That isn’t something this route can look for.', origin);
    }

    const url = new URL(`${FORMSPARK_API}/forms/${encodeURIComponent(formId)}/submissions`);
    url.searchParams.set('limit', String(PAGE_SIZE));
    if (search) url.searchParams.set('search', search);
    if (cursor) url.searchParams.set('startingAfter', cursor);
    const response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await response.json().catch(() => null)) as { data?: FormsparkSubmission[]; hasMore?: boolean; nextCursor?: string | null; code?: string } | null;
    if (!response.ok || !body || !Array.isArray(body.data)) {
      const problem = problemOf(response.status, body?.code);
      // the status and Formspark's code only: never a submission
      console.warn('[submissions] Formspark answered', response.status, body?.code ?? '');
      return refuse(problem.code === 'not-connected' ? 503 : problem.code === 'needs-upgrade' ? 402 : 502, problem.code, problem.error, origin);
    }

    return json(
      {
        ok: true,
        forms: [{ id: formId, label: 'Let’s Talk' }],
        submissions: body.data.filter((item) => !isNotice(item)).map(toSubmission),
        next: body.hasMore && body.nextCursor ? body.nextCursor : null,
        source: 'Formspark',
        at: new Date().toISOString(),
      },
      200,
      origin,
    );
  } catch (error) {
    const timedOut = (error as { name?: string })?.name === 'TimeoutError';
    if (!timedOut) console.error('[submissions]', (error as Error)?.message ?? 'failed');
    return refuse(502, 'upstream', timedOut ? 'Formspark took too long to answer. Try again in a minute.' : 'Formspark couldn’t be read just now. Try again in a minute.', origin);
  }
};
