// Regenerates the "rewrites" block of vercel.json from src/content/pages.js.
// Run after adding a page: node scripts/sync-vercel-rewrites.mjs
// App routes rewrite to /app (dist/app.html, the noindex SPA shell from
// generate-seo). With cleanUrls on, Vercel ignores rewrite destinations that
// end in .html (they 308 to the clean URL), so the old "/index.html" rewrite
// fell through to 404.html and every app route answered HTTP 404.
// Content pages need no rewrite: cleanUrls serves /join from join.html.
// verify-seo fails the build if vercel.json is out of date.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vercelPath = path.join(root, 'vercel.json')

export const APP_ROUTES = ['/sender/:code', '/g/:code', '/s/:code', '/download/:code', '/expired', '/admin', '/admin/:path*']

export function expectedRewrites() {
  return APP_ROUTES.map((source) => ({ source, destination: '/app' }))
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const config = JSON.parse(fs.readFileSync(vercelPath, 'utf8'))
  config.rewrites = expectedRewrites()
  const out = JSON.stringify(config, null, 2).replace(/\{\n\s+"source": ("[^"]+"),\n\s+"destination": ("[^"]+")\n\s+\}/g, '{ "source": $1, "destination": $2 }')
  fs.writeFileSync(vercelPath, `${out}\n`)
  console.log(`vercel.json: ${config.rewrites.length} rewrites`)
}
