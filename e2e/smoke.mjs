// End-to-end smoke test for SwiftShare. Not part of the app bundle.
//
// Needs the backend (port 3001) and the frontend (dev on 5173 or preview) running:
//   node e2e/smoke.mjs                      # http://localhost:5173 + http://localhost:3001
//   BASE_URL=... API_URL=... node e2e/smoke.mjs
// Uses the installed Microsoft Edge (playwright-core, no browser download).
import { chromium } from 'playwright-core'
import { randomUUID } from 'node:crypto'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
const API = process.env.API_URL || 'http://localhost:3001'
const HEADED = process.env.HEADED === '1'

let failures = 0
const results = []
async function step(name, fn) {
  const started = Date.now()
  try {
    await fn()
    results.push(`  ok    ${name} (${Date.now() - started} ms)`)
  } catch (error) {
    failures += 1
    results.push(`  FAIL  ${name}\n        ${String(error?.message || error).split('\n')[0]}`)
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try { json = await res.json() } catch { /* empty body */ }
  return { status: res.status, json, data: json?.data ?? json }
}

async function shareText(options) {
  const res = await api('/api/text/share', { method: 'POST', body: { expiryMinutes: 10, ...options } })
  assert(res.status === 200, `text share failed: ${res.status} ${JSON.stringify(res.json)}`)
  return res.data
}

// ── API contract ─────────────────────────────────────────────
await step('backend /api/ping reports a version', async () => {
  const res = await api('/api/ping')
  assert(res.status === 200 && res.json?.version, `ping: ${res.status} ${JSON.stringify(res.json)}`)
})

await step('text share: metadata inlines the text', async () => {
  const share = await shareText({ content: 'hello from smoke', title: 'smoke' })
  const meta = await api(`/api/file/${share.code}`)
  assert(meta.data?.text?.content === 'hello from smoke', 'text not inlined')
})

await step('password: names hidden, wrong guesses counted, ticket unlocks', async () => {
  const share = await shareText({ content: 'secret body', title: 'secret-title', passwordProtected: true, password: 'correct horse' })
  const locked = await api(`/api/file/${share.code}`)
  assert(locked.data?.filesHidden === true, 'filesHidden should be true')
  assert(!JSON.stringify(locked.json).includes('secret-title'), 'title leaked before unlock')
  assert(!locked.data?.text, 'text leaked before unlock')

  const wrong = await api(`/api/transfer/${share.code}/verify-password`, { method: 'POST', body: { password: 'nope' } })
  assert(wrong.status === 401 && /attempts? left/.test(wrong.json?.error?.message || ''), `wrong password: ${wrong.status} ${JSON.stringify(wrong.json)}`)

  const right = await api(`/api/transfer/${share.code}/verify-password`, { method: 'POST', body: { password: 'correct horse' } })
  assert(right.data?.verified && right.data?.ticket, 'no ticket returned')

  const unlocked = await api(`/api/file/${share.code}`, { headers: { 'X-Download-Ticket': right.data.ticket } })
  assert(unlocked.data?.filesHidden === false && unlocked.data?.text?.content === 'secret body', 'ticket did not unlock')

  const preview = await fetch(`${API}/api/download/${share.code}/single/0?ticket=${encodeURIComponent(right.data.ticket)}`)
  assert(preview.status === 200 && (await preview.text()) === 'secret body', `download with ticket: ${preview.status}`)
})

await step('password: 5 wrong guesses lock for 15 minutes', async () => {
  const share = await shareText({ content: 'x', passwordProtected: true, password: 'pw-123456' })
  let last
  for (let i = 0; i < 5; i += 1) {
    last = await api(`/api/transfer/${share.code}/verify-password`, { method: 'POST', body: { password: `bad-${i}` } })
  }
  assert(last.status === 429, `expected 429 after 5 tries, got ${last.status}`)
  const right = await api(`/api/transfer/${share.code}/verify-password`, { method: 'POST', body: { password: 'pw-123456' } })
  assert(right.status === 429, 'lock should hold even for the right password')
})

await step('burn text: only the first receiver gets it', async () => {
  const share = await shareText({ content: 'read once', burnAfterDownload: true })
  const anonymous = await api(`/api/file/${share.code}`)
  assert(!anonymous.data?.text, 'burn text shown without a claim')
  const first = await api(`/api/file/${share.code}`, { headers: { 'X-Claimant-Token': randomUUID() } })
  assert(first.data?.text?.content === 'read once', 'claimant did not get the text')
  const second = await api(`/api/file/${share.code}`, { headers: { 'X-Claimant-Token': randomUUID() } })
  assert(second.status === 423, `second receiver should be blocked, got ${second.status}`)
})

await step('upload/complete rejects keys it did not issue', async () => {
  const res = await api('/api/upload/complete', { method: 'POST', body: { code: '123456', files: [{ key: 'transfers/123456/forged' }] } })
  assert(res.status === 400, `expected 400, got ${res.status}`)
})

// ── Browser flows ────────────────────────────────────────────
const browser = await chromium.launch({ channel: 'msedge', headless: !HEADED })
const consoleErrors = []
function watch(page, label) {
  page.on('pageerror', (error) => consoleErrors.push(`${label}: ${error.message}`))
  return page
}

try {
  await step('upload two files and download them as a zip', async () => {
    const sender = watch(await (await browser.newContext()).newPage(), 'sender')
    await sender.goto(BASE, { waitUntil: 'networkidle' })
    await sender.locator('input[type=file]').first().setInputFiles([
      { name: 'alpha.txt', mimeType: 'text/plain', buffer: Buffer.from('alpha\n') },
      { name: 'bravo.txt', mimeType: 'text/plain', buffer: Buffer.from('bravo\n') },
    ])
    await sender.locator('button.btn-primary.w-full').last().click()
    await sender.waitForURL(/\/sender\/[A-Z0-9]+/i, { timeout: 60000 })
    const code = sender.url().split('/sender/')[1].split(/[?#]/)[0]

    const context = await browser.newContext({ acceptDownloads: true })
    const receiver = watch(await context.newPage(), 'receiver')
    await receiver.goto(`${BASE}/download/${code}`, { waitUntil: 'networkidle' })
    await receiver.getByText('alpha.txt').first().waitFor({ timeout: 15000 })
    const downloadPromise = receiver.waitForEvent('download', { timeout: 30000 })
    await receiver.getByRole('button', { name: /download/i }).first().click()
    const zipChoice = receiver.getByText(/zip/i).first()
    if (await zipChoice.isVisible().catch(() => false)) await zipChoice.click()
    const download = await downloadPromise
    assert(/\.zip$|\.txt$/.test(download.suggestedFilename()), `unexpected download ${download.suggestedFilename()}`)
    await context.close()
  })

  await step('password text share unlocks in the browser', async () => {
    const share = await shareText({ content: 'browser secret', title: 'ui-secret', passwordProtected: true, password: 'open-sesame' })
    const page = watch(await (await browser.newContext()).newPage(), 'password')
    await page.goto(`${BASE}/download/${share.code}`, { waitUntil: 'networkidle' })
    const input = page.locator('input[type=password]').first()
    await input.fill('wrong-one')
    await input.press('Enter')
    await page.getByText(/attempts? left|wrong password|incorrect/i).first().waitFor({ timeout: 10000 })
    await input.fill('open-sesame')
    await input.press('Enter')
    await page.getByText('browser secret').first().waitFor({ timeout: 15000 })
    const html = await page.content()
    assert(!html.includes('open-sesame'), 'password visible in the page')
  })

  await step('public pages render a heading', async () => {
    const page = watch(await (await browser.newContext()).newPage(), 'pages')
    const routes = ['/', '/how-it-works', '/faq', '/privacy', '/terms', '/security', '/online-clipboard',
      '/airdrop-alternative', '/send-files-without-signup', '/share-files-with-qr-code',
      '/self-destructing-file-sharing', '/password-protected-file-transfer', '/share-text-and-code-snippets',
      '/report-abuse', '/changelog', '/join', '/admin', '/this-page-does-not-exist']
    for (const route of routes) {
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
      const headings = await page.locator('h1').count()
      assert(headings >= 1, `${route} has no h1`)
    }
  })
} finally {
  await browser.close()
}

await step('no uncaught page errors', async () => {
  assert(consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '))
})

console.log(`SwiftShare smoke: ${BASE} (api ${API})`)
console.log(results.join('\n'))
console.log(failures ? `\n${failures} failed` : '\nall passed')
process.exit(failures ? 1 : 0)
