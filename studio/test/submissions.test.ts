import assert from 'node:assert/strict'
import {describe, it} from 'node:test'
import {SUBMISSION_FIELD_KINDS} from '@stasiosdesign/sanity-cms/protocol'
import {GET, formIdOf, problemOf, toSubmission} from '../../api/submissions.ts'

/* The site's submissions route (api/submissions.ts): how a Formspark
   submission reaches the Studio's Form Submissions section, and that the
   route only ever reads. Run with `npm test`. Nothing here calls Formspark
   or Sanity: fetch is replaced. */

const item = {
  id: 'sub_1',
  formId: '4vJis0c9V',
  createdAt: '2026-12-11T09:30:00.000Z',
  data: {
    'Project-info-2': 'A new site for our practice.\nAbout ten pages.',
    Email: 'ana@example.com',
    'Full-Name': 'Ana Example',
    'Current-Website': 'example.com',
    Services: 'Design & Development',
    Pages: '10+',
    _honeypot: '',
    'How-did-you-hear': 'A friend',
  },
}

describe('a Formspark submission in the Studio', () => {
  const entry = toSubmission(item)

  it('lists the form’s fields in its order, with its labels, others after', () => {
    assert.deepEqual(
      entry.fields.map((field) => field.label),
      ['Full name', 'Email', 'Current website', 'Services', 'Pages', 'Info about your project', 'How did you hear'],
    )
  })

  it('names who sent it, their address and a line of the message', () => {
    assert.equal(entry.from, 'Ana Example')
    assert.equal(entry.email, 'ana@example.com')
    assert.equal(entry.summary, 'A new site for our practice.')
    assert.equal(entry.form, '4vJis0c9V')
  })

  it('gives every field a kind the Studio knows, and links only real web addresses', () => {
    for (const field of entry.fields) assert.ok((SUBMISSION_FIELD_KINDS as readonly string[]).includes(field.kind), field.kind)
    assert.equal(entry.fields.find((field) => field.name === 'Current-Website')?.kind, 'text')
    assert.equal(toSubmission({...item, data: {'Current-Website': 'https://example.com'}}).fields[0]?.kind, 'url')
    assert.equal(entry.fields.find((field) => field.name === 'Project-info-2')?.kind, 'long')
  })

  it('falls back to the address when there is no name', () => {
    assert.equal(toSubmission({...item, data: {Email: 'b@example.com'}}).from, 'b@example.com')
  })
})

describe('the route', () => {
  it('reads the form from the address the site posts to', () => {
    assert.equal(formIdOf('https://submit-form.com/4vJis0c9V'), '4vJis0c9V')
    assert.equal(formIdOf('https://example.com/x'), '')
    assert.equal(formIdOf(undefined), '')
  })

  it('explains Formspark’s refusals', () => {
    assert.equal(problemOf(403, 'upgrade_required').code, 'needs-upgrade')
    assert.equal(problemOf(401, 'invalid_token').code, 'not-connected')
    assert.equal(problemOf(403, 'insufficient_scope').code, 'not-connected')
    assert.equal(problemOf(500, 'internal_error').code, 'upstream')
  })

  it('only answers the Studios, and only members of the project', async () => {
    const stranger = await GET(new Request('https://x/api/submissions', {headers: {origin: 'https://evil.example'}}))
    assert.equal(stranger.status, 403)
    const realFetch = globalThis.fetch
    globalThis.fetch = (async () => new Response('{}', {status: 401})) as typeof fetch
    try {
      const signedOut = await GET(new Request('https://x/api/submissions', {headers: {origin: 'http://localhost:3334', authorization: 'Bearer nope'}}))
      assert.equal(signedOut.status, 401)
    } finally {
      globalThis.fetch = realFetch
    }
  })

  it('reads one page from Formspark with GET only, and answers the Studio’s page', async () => {
    const realFetch = globalThis.fetch
    const sent: {url: string; method: string; auth: string}[] = []
    process.env.FORMSPARK_API_TOKEN = 'fsk_test_placeholder'
    process.env.PUBLIC_FORM_ENDPOINT = 'https://submit-form.com/4vJis0c9V'
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      sent.push({url, method: init?.method ?? 'GET', auth: new Headers(init?.headers).get('authorization') ?? ''})
      if (url.includes('api.sanity.io')) return Response.json({id: 'u1', role: 'administrator'})
      return Response.json({data: [item], hasMore: true, nextCursor: 'c2'})
    }) as typeof fetch
    try {
      const response = await GET(new Request('https://x/api/submissions?search=ana&cursor=c1', {headers: {origin: 'http://localhost:3334', authorization: 'Bearer session'}}))
      const page = await response.json()
      assert.equal(response.status, 200)
      assert.equal(page.ok, true)
      assert.equal(page.next, 'c2')
      assert.equal(page.source, 'Formspark')
      assert.deepEqual(page.forms, [{id: '4vJis0c9V', label: 'Let’s Talk'}])
      assert.equal(page.submissions[0].from, 'Ana Example')
      assert.equal(response.headers.get('cache-control'), 'no-store')
      const formspark = sent.find((call) => call.url.includes('formspark'))!
      assert.equal(formspark.method, 'GET')
      assert.match(formspark.url, /^https:\/\/api\.formspark\.io\/public\/v1\/forms\/4vJis0c9V\/submissions\?/)
      assert.match(formspark.url, /search=ana/)
      assert.match(formspark.url, /startingAfter=c1/)
      assert.equal(formspark.auth, 'Bearer fsk_test_placeholder')
      assert.ok(sent.every((call) => call.method === 'GET'))
    } finally {
      globalThis.fetch = realFetch
      delete process.env.FORMSPARK_API_TOKEN
      delete process.env.PUBLIC_FORM_ENDPOINT
    }
  })

  it('says Formspark isn’t connected while the key is missing', async () => {
    const realFetch = globalThis.fetch
    globalThis.fetch = (async () => Response.json({id: 'u1', role: 'editor'})) as typeof fetch
    try {
      const response = await GET(new Request('https://x/api/submissions', {headers: {origin: 'http://localhost:3334', authorization: 'Bearer session'}}))
      assert.equal(response.status, 503)
      assert.equal((await response.json()).code, 'not-connected')
    } finally {
      globalThis.fetch = realFetch
    }
  })
})
