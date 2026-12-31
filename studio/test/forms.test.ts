import assert from 'node:assert/strict'
import {afterEach, beforeEach, describe, it} from 'node:test'
import {FORM_RESPONSE_TYPE, formResponseId, problemsInForm} from '@stasiosdesign/sanity-cms/protocol'
import {NOTICE_FIELD, noticeOf, OPTIONS, POST, RESPONSE_ID, type Heading} from '../../api/form-notice.ts'
import {contentAndAssets} from '../forms/content-and-assets.ts'
import {launchFeedback} from '../forms/launch-feedback.ts'
import {websiteBrief} from '../forms/website-brief.ts'

/* The site's client forms (forms/) as the package reads them, and the route
   that emails when one is submitted (api/form-notice.ts). Run with
   `npm test`. Nothing here calls Sanity or Formspark: fetch is replaced. */

describe('the forms', () => {
  const forms = [websiteBrief, contentAndAssets, launchFeedback]
  for (const form of forms) it(`"${form.title}" can be used`, () => assert.deepEqual(problemsInForm(form), []))
  it('each has an id of its own', () => assert.equal(new Set(forms.map((form) => form.id)).size, forms.length))
})

const STUDIO = 'https://stasiosdesign.sanity.studio'
const ID = formResponseId('website-brief', 'pAbc123')

const heading: Heading = {
  _rev: 'r1',
  name: 'Ana Example',
  asked: JSON.stringify({title: 'Website brief', sections: []}),
  submittedAt: '2026-12-30T10:00:00.000Z',
}

describe('the email', () => {
  const studio = {projectId: 'x', dataset: 'staging', url: STUDIO}
  it('says who and which form, and where to read it', () => {
    const notice = noticeOf(heading, studio, ID)
    assert.equal(notice[NOTICE_FIELD], 'Website brief')
    assert.equal(notice.Client, 'Ana Example')
    assert.equal(decodeURIComponent(String(notice['Read-the-answers'])), `${STUDIO}/structure/collaboration,form=website-brief,person=pAbc123`)
  })
  it('opens the right one of several from the same person', () => {
    const notice = noticeOf(heading, studio, `${ID}-2`)
    assert.match(decodeURIComponent(String(notice['Read-the-answers'])), /person=pAbc123-2$/)
  })
  it('falls back to the address, and to the form’s id', () => {
    const notice = noticeOf({...heading, name: null, email: 'ana@example.com', asked: 'not json'}, studio, ID)
    assert.equal(notice.Client, 'ana@example.com')
    assert.equal(notice[NOTICE_FIELD], 'website-brief')
    for (const asked of [null, 'null', '{"title":{"a":1}}', '{"title":"  "}']) assert.equal(noticeOf({...heading, asked}, studio, ID)[NOTICE_FIELD], 'website-brief')
  })
  it('keeps what they typed as their name to one short line', () => {
    const notice = noticeOf({...heading, name: `Ana\r\nBcc: someone@example.com\u2028\u202Ex${'y'.repeat(300)}`, asked: JSON.stringify({title: `Brief\n${'z'.repeat(300)}`})}, studio, ID)
    const {subject} = notice._email as {subject: string}
    for (const words of [String(notice.Client), String(notice[NOTICE_FIELD]), subject]) assert.ok(!/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(words), words)
    assert.ok(String(notice.Client).startsWith('Ana Bcc: someone@example.com') && String(notice.Client).length <= 80)
    assert.ok(String(notice[NOTICE_FIELD]).length <= 120)
  })
})

describe('the route', () => {
  const real = globalThis.fetch
  let calls: {url: string; body: Record<string, unknown>; token: string | null}[]
  let doc: Heading | null
  let conflicts: number
  let emailStatus: number

  beforeEach(() => {
    calls = []
    doc = {...heading}
    conflicts = 0
    emailStatus = 200
    process.env.CLIENT_FORMS_ENDPOINT = 'https://submit-form.com/client-forms'
    process.env.PUBLIC_FORM_ENDPOINT = 'https://submit-form.com/lets-talk'
    globalThis.fetch = async (input, init) => {
      const url = String(input)
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>
      calls.push({url, body, token: new Headers(init?.headers).get('authorization')})
      if (url.includes('/data/query/')) return Response.json({result: doc && {...doc}})
      if (url.includes('/data/mutate/')) {
        const {patch} = (body.mutations as {patch: {ifRevisionID?: string; set?: object; unset?: string[]}}[])[0]!
        if (conflicts > 0) {
          conflicts -= 1
          return Response.json({}, {status: 409})
        }
        if (patch.set) doc = {...doc!, ...patch.set}
        if (patch.unset) doc = {...doc!, notifiedAt: null}
        return Response.json({results: []})
      }
      return Response.json({}, {status: emailStatus})
    }
  })
  afterEach(() => {
    globalThis.fetch = real
    delete process.env.CLIENT_FORMS_ENDPOINT
    delete process.env.PUBLIC_FORM_ENDPOINT
  })

  const ask = (body: unknown = {id: ID}, headers: Record<string, string> = {}) =>
    POST(new Request('https://stasiosdesign.vercel.app/api/form-notice', {method: 'POST', headers: {origin: STUDIO, authorization: 'Bearer theirs', ...headers}, body: typeof body === 'string' ? body : JSON.stringify(body)}))
  const emails = () => calls.filter(({url}) => url.startsWith('https://submit-form.com'))

  it('knows the package’s response IDs', () => {
    assert.match(ID, RESPONSE_ID)
    assert.equal(FORM_RESPONSE_TYPE, 'cmsFormResponse')
  })

  it('sends one email, with the caller’s own session to Sanity and none to Formspark', async () => {
    assert.equal((await ask()).status, 200)
    assert.equal(emails().length, 1)
    assert.equal(emails()[0]?.token, null)
    assert.ok(calls.filter(({url}) => url.includes('sanity.io')).every(({token}) => token === 'Bearer theirs'))
    assert.ok(doc?.notifiedAt)
    // (asked again: nothing more is sent)
    assert.equal((await ask()).status, 200)
    assert.equal(emails().length, 1)
  })

  it('goes to the client forms’ own Formspark form, never the Let’s Talk one', async () => {
    await ask()
    assert.deepEqual(emails().map(({url}) => url), ['https://submit-form.com/client-forms'])
    // (not set: no email at all, and it is asked for again on the next visit)
    delete process.env.CLIENT_FORMS_ENDPOINT
    doc = {...heading}
    calls = []
    assert.equal((await ask()).status, 502)
    assert.equal(emails().length, 0)
    assert.equal(doc?.notifiedAt, null)
  })

  it('never reads an answer', async () => {
    await ask()
    assert.ok(!JSON.stringify(calls).includes('answers['))
    assert.ok(!String(calls[0]?.body.query).includes('answers'))
  })

  it('reads again when the response changed meanwhile, and gives up in the end', async () => {
    conflicts = 1
    assert.equal((await ask()).status, 200)
    assert.equal(emails().length, 1)
    doc = {...heading}
    conflicts = 9
    assert.equal((await ask()).status, 409)
    assert.equal(emails().length, 1)
  })

  it('takes its mark off when the email is refused, so the next visit asks again', async () => {
    emailStatus = 500
    assert.equal((await ask()).status, 502)
    assert.equal(doc?.notifiedAt, null)
  })

  it('sends nothing for one that isn’t submitted, isn’t theirs to read, or isn’t a response', async () => {
    doc = {...heading, submittedAt: null}
    assert.equal((await ask()).status, 409)
    doc = null
    assert.equal((await ask()).status, 404)
    calls = []
    assert.equal((await ask({id: 'drafts.homePage'})).status, 400)
    assert.equal((await ask('not json')).status, 400)
    assert.equal((await ask(`{"id":"${'x'.repeat(2000)}"}`)).status, 400)
    assert.equal(calls.length, 0)
  })

  it('answers only the Studios, and only someone signed in', async () => {
    const elsewhere = await ask(undefined, {origin: 'https://example.com'})
    assert.equal(elsewhere.status, 403)
    assert.equal(elsewhere.headers.get('access-control-allow-origin'), null)
    assert.equal((await ask(undefined, {authorization: ''})).status, 401)
    assert.equal(calls.length, 0)
    assert.equal(OPTIONS(new Request('https://x.test', {headers: {origin: STUDIO}})).headers.get('access-control-allow-origin'), STUDIO)
  })
})
