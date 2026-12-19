// Regenerates the "rewrites" block of vercel.json from src/content/pages.js.
// Run after adding a page: node scripts/sync-vercel-rewrites.mjs
// App routes rewrite to /app.html (the noindex SPA shell from generate-seo),
// never /index.html: with cleanUrls Vercel redirects /index.html to / and the
// rewrite fell through to 404.html, so every app route answered HTTP 404.
// verify-seo fails the build if vercel.json is out of date.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAGES } from '../src/content/pages.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vercelPath = path.join(root, 'vercel.json')

export const APP_ROUTES = ['/sender/:code', '/g/:code', '/s/:code', '/download/:code', '/expired', '/admin', '/admin/:path*']

export function expectedRewrites() {
  const pages = PAGES.filter((p) => p.path !== '/').map((p) => ({ source: p.path, destination: `/${p.file}.html` }))
  const app = APP_ROUTES.map((source) => ({ source, destination: '/app.html' }))
  return [...pages, ...app]
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const config = JSON.parse(fs.readFileSync(vercelPath, 'utf8'))
  config.rewrites = expectedRewrites()
  const out = JSON.stringify(config, null, 2).replace(/\{\n\s+"source": ("[^"]+"),\n\s+"destination": ("[^"]+")\n\s+\}/g, '{ "source": $1, "destination": $2 }')
  fs.writeFileSync(vercelPath, `${out}\n`)
  console.log(`vercel.json: ${config.rewrites.length} rewrites`)
}
