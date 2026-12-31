/* POST /api/form-notice: emails the studio that a client has submitted a
   form (@stasiosdesign/sanity-cms, `clientForms.notify` in
   studio/project.ts; the contract is in the CMS package's README, "What a
   website must provide").

   A Vercel Function beside the static site, like api/publish.ts, on the
   production deployment. The form's page asks for it, from the client's own
   Studio, once their answers are submitted:

     POST {id: "client-form.<form>.<user>"}, with their Studio session
       → {ok: true} | {ok: false, error}

   It holds no access of its own to any answer. It reads the response with
   the session it was sent, so Sanity decides whether they may, and reads
   only its heading (which form, who, when), never the answers. It then
   marks the response as told, before the email goes and only if nobody has
   meanwhile, so two open pages never send two; if the email is refused, the
   mark is taken off and the page asks again on the next visit.

   The email is a submission to a Formspark form of its own ("Client Sanity
   Forms", CLIENT_FORMS_ENDPOINT), which emails the studio. Never the Let's
   Talk form's: that one holds enquiries only, so without the variable no
   email is sent. Nothing is logged but a status. */

const API_VERSION = '2025-02-19';
const TIMEOUT_MS = 8_000;
const MAX_BODY = 1_000;
const ATTEMPTS = 3;
const SITE = 'https://www.stasiosdesign.com';

type Studio = { projectId: string; dataset: string; url: string };
const STASIOSDESIGN: Studio = { projectId: '9k36yeeg', dataset: 'staging', url: 'https://stasiosdesign.sanity.studio' };

/** The Studios with forms, by the address their pages ask from, and where each keeps the answers. A client's Studio is added here when it gets its first form. */
const STUDIOS: Record<string, Studio> = {
  'https://stasiosdesign.sanity.studio': STASIOSDESIGN,
  'http://localhost:3334': STASIOSDESIGN,
};
const studioAt = (origin: string | null): Studio | null => (origin && Object.hasOwn(STUDIOS, origin) ? STUDIOS[origin]! : null);

/** A response's document ID, as the package makes it (its responseId; studio/test/forms.test.ts checks the two agree) */
export const RESPONSE_ID = /^client-form\.([a-z0-9]+(?:-[a-z0-9]+)*)\.([A-Za-z0-9_-]{1,80})$/;

/** The email's first line: which form it was. (api/submissions.ts knows the first two, sent through the Let's Talk form, by it.) */
export const NOTICE_FIELD = 'Client-form';

export type Heading = { _rev: string; name?: string | null; email?: string | null; asked?: string | null; submittedAt?: string | null; notifiedAt?: string | null };

/** Words the client's side wrote (their name, the title kept with their answers) on one line and of a length for a subject: nothing in them can add a line of its own to the email */
const oneLine = (words: unknown, longest: number): string =>
  typeof words !== 'string'
    ? ''
    : [...words.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu, ' ').trim()].slice(0, longest).join('').trim();

/** The email's words: who and which form, and where to read it. Never an answer. */
/** id: the response's, checked by the route. The form and the person in the link are read from it, not from what the response says of itself; its end, not the user, is what the link opens, as someone can have filled in the same form twice (the package's `several`). */
export function noticeOf(heading: Heading, studio: Studio, id: string): Record<string, unknown> {
  const [, form = '', person = ''] = RESPONSE_ID.exec(id) ?? [];
  let title = form;
  try {
    title = oneLine((JSON.parse(heading.asked ?? '{}') as { title?: unknown } | null)?.title, 120) || title;
  } catch {
    // (its id says enough)
  }
  const who = oneLine(heading.name, 80) || oneLine(heading.email, 120) || 'A client';
  return {
    [NOTICE_FIELD]: title,
    Client: who,
    'Read-the-answers': `${studio.url}/structure/${encodeURIComponent(`collaboration,form=${form},person=${person}`)}`,
    _email: { subject: `${who} has submitted “${title}”`, from: 'Client forms' },
  };
}

const corsHeaders = (origin: string | null): Record<string, string> => ({
  ...(origin && studioAt(origin)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
    : {}),
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Origin',
});

const answer = (status: number, origin: string | null, error?: string) =>
  new Response(JSON.stringify(error ? { ok: false, error } : { ok: true }), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin) } });

/** Sanity, as whoever asked: its answer, or the status it refused with */
async function sanity<T>(studio: Studio, token: string, path: string, body: unknown): Promise<{ status: number; value: T | null }> {
  const response = await fetch(`https://${studio.projectId}.api.sanity.io/v${API_VERSION}/data/${path}/${studio.dataset}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { status: response.status, value: response.ok ? ((await response.json()) as T) : null };
}

async function sendEmail(notice: Record<string, unknown>): Promise<boolean> {
  const endpoint = process.env.CLIENT_FORMS_ENDPOINT;
  if (!endpoint) {
    console.warn('[form-notice] no email is sent: CLIENT_FORMS_ENDPOINT is not set');
    return false;
  }
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      // (Formspark takes submissions only from the site's own addresses)
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: SITE, Referer: `${SITE}/` },
      body: JSON.stringify(notice),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) console.error('[form-notice] the email was refused:', response.status);
    return response.ok;
  } catch (error) {
    console.error('[form-notice] the email could not be sent:', (error as Error)?.name ?? 'failed');
    return false;
  }
}

export const OPTIONS = (request: Request): Response => new Response(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });

export const POST = async (request: Request): Promise<Response> => {
  const origin = request.headers.get('origin');
  const studio = studioAt(origin);
  if (!studio) return answer(403, origin, 'This route only serves the Studios.');
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return answer(401, origin, 'Sign in again.');
  try {
    const text = await request.text();
    const id = text.length <= MAX_BODY ? (JSON.parse(text) as { id?: unknown } | null)?.id : undefined;
    if (typeof id !== 'string' || !RESPONSE_ID.test(id)) return answer(400, origin, 'That isn’t a form’s answers.');

    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      const read = await sanity<{ result: Heading | null }>(studio, token, 'query', {
        query: '*[_id == $id && _type == "cmsFormResponse"][0]{_rev, name, email, asked, submittedAt, notifiedAt}',
        params: { id },
      });
      if (read.status === 401) return answer(401, origin, 'Sign in again.');
      const heading = read.value?.result;
      if (!heading) return answer(read.status >= 500 ? 502 : 404, origin, 'Those answers couldn’t be read.');
      if (!heading.submittedAt) return answer(409, origin, 'That form isn’t submitted yet.');
      if (heading.notifiedAt) return answer(200, origin);

      const claimed = await sanity(studio, token, 'mutate', { mutations: [{ patch: { id, ifRevisionID: heading._rev, set: { notifiedAt: new Date().toISOString() } } }] });
      // Changed since it was read (another page asking, or the studio opening it): read again
      if (claimed.status === 409) continue;
      if (!claimed.value) return answer(claimed.status === 403 ? 403 : 502, origin, 'It couldn’t be marked as told.');
      if (await sendEmail(noticeOf(heading, studio, id))) return answer(200, origin);
      await sanity(studio, token, 'mutate', { mutations: [{ patch: { id, unset: ['notifiedAt'] } }] });
      return answer(502, origin, 'The email couldn’t be sent just now.');
    }
    return answer(409, origin, 'Those answers are changing just now. Try again in a moment.');
  } catch (error) {
    if (error instanceof SyntaxError) return answer(400, origin, 'That isn’t a form’s answers.');
    console.error('[form-notice]', (error as Error)?.name ?? 'failed');
    return answer(502, origin, 'It couldn’t be sent just now.');
  }
};
