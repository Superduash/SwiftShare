import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAGES, canonicalUrl, ogImagePath } from '../src/content/pages.js'
import { expectedRewrites } from './sync-vercel-rewrites.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const rootDir = path.resolve(__dirname, '..')
const distDir = path.resolve(rootDir, 'dist')
const publicDir = path.resolve(rootDir, 'public')

const errors = []

console.log('====================================================')
console.log('  SwiftShare SEO & Discoverability Verification Audit')
console.log('====================================================\n')

// 1. Verify Sitemap XML
const sitemapPath = path.resolve(publicDir, 'sitemap.xml')
if (!fs.existsSync(sitemapPath)) {
  errors.push('sitemap.xml does not exist in public/')
} else {
  const sitemapContent = fs.readFileSync(sitemapPath, 'utf-8')
  if (!sitemapContent.startsWith('<?xml')) {
    errors.push('sitemap.xml does not begin with <?xml')
  }
  const forbidden = ['/g/', '/s/', '/sender/', '/download/', '/expired', '/admin']
  for (const f of forbidden) {
    if (sitemapContent.includes(f)) {
      errors.push(`sitemap.xml contains forbidden private route: ${f}`)
    }
  }
  if (sitemapContent.includes('swiftshare.app')) {
    errors.push('sitemap.xml contains stale foreign domain: swiftshare.app')
  }
  console.log('✓ Sitemap XML format & privacy exclusions verified')
}

// 2. Verify robots.txt, llms.txt, no _redirects
const robotsPath = path.resolve(publicDir, 'robots.txt')
if (!fs.existsSync(robotsPath)) {
  errors.push('robots.txt does not exist in public/')
} else {
  const robotsContent = fs.readFileSync(robotsPath, 'utf-8')
  if (!robotsContent.includes('Sitemap:')) {
    errors.push('robots.txt does not declare Sitemap URL')
  }
  if (robotsContent.includes('swiftshare.app')) {
    errors.push('robots.txt references foreign domain: swiftshare.app')
  }
  console.log('✓ robots.txt verified')
}

if (fs.existsSync(path.resolve(publicDir, '_redirects'))) {
  errors.push('Netlify-only public/_redirects should be deleted')
}
if (!fs.existsSync(path.resolve(publicDir, 'llms.txt')) || !fs.existsSync(path.resolve(publicDir, 'llms-full.txt'))) {
  errors.push('public/llms.txt or public/llms-full.txt is missing')
}

// 3. Verify vercel.json rewrites match pages.js
const vercelPath = path.resolve(rootDir, 'vercel.json')
if (fs.existsSync(vercelPath)) {
  const vercelCfg = JSON.parse(fs.readFileSync(vercelPath, 'utf-8'))
  const expected = expectedRewrites()
  if (JSON.stringify(vercelCfg.rewrites) !== JSON.stringify(expected)) {
    errors.push('vercel.json rewrites are out of sync with src/content/pages.js (run scripts/sync-vercel-rewrites.mjs)')
  } else {
    console.log('✓ vercel.json rewrites match pages.js')
  }
  // With cleanUrls, a rewrite to /index.html falls through to 404.html.
  if ((vercelCfg.rewrites || []).some((r) => r.destination === '/index.html')) {
    errors.push('vercel.json must not rewrite to /index.html (cleanUrls turns it into a 404)')
  }
  // Retired pages that Google indexed must keep forwarding to the home page.
  const legacy = ['/online-clipboard', '/how-it-works', '/airdrop-alternative', '/guides/:slug*']
  const redirectSources = new Set((vercelCfg.redirects || []).filter((r) => r.permanent).map((r) => r.source))
  const missing = legacy.filter((src) => !redirectSources.has(src))
  if (missing.length) {
    errors.push(`vercel.json is missing permanent redirects for: ${missing.join(', ')}`)
  } else {
    console.log('✓ legacy URLs redirect permanently')
  }
}

// 4. Verify dist/*.html static shells
if (!fs.existsSync(distDir)) {
  console.log('dist/ directory not built yet. Run `npm run build` before `test:seo`.')
  process.exit(0)
}

const titles = new Set()
const descriptions = new Set()

for (const page of PAGES) {
  const fileName = page.path === '/' ? 'index.html' : `${page.file}.html`
  const filePath = path.resolve(distDir, fileName)

  if (!fs.existsSync(filePath)) {
    errors.push(`Built HTML file missing: dist/${fileName}`)
    continue
  }

  const html = fs.readFileSync(filePath, 'utf-8')

  if (html.includes('swiftshare.app')) {
    errors.push(`File dist/${fileName} contains hardcoded foreign domain swiftshare.app`)
  }

  const expectedCanonical = canonicalUrl(page.path)
  if (!html.includes(`<link rel="canonical" href="${expectedCanonical}" />`)) {
    errors.push(`dist/${fileName} canonical mismatch. Expected: ${expectedCanonical}`)
  }

  const titleMatch = html.match(/<title>([^<]*)<\/title>/)
  if (!titleMatch || !titleMatch[1].trim()) {
    errors.push(`dist/${fileName} is missing <title>`)
  } else {
    const title = titleMatch[1].trim()
    if (titles.has(title)) {
      errors.push(`Duplicate <title> found: "${title}" in dist/${fileName}`)
    }
    titles.add(title)
  }

  const descMatch = html.match(/<meta name="description" content="([^"]*)" \/>/)
  if (!descMatch || !descMatch[1].trim()) {
    errors.push(`dist/${fileName} is missing meta description`)
  } else {
    const desc = descMatch[1].trim()
    if (descriptions.has(desc)) {
      errors.push(`Duplicate meta description found: "${desc}" in dist/${fileName}`)
    }
    descriptions.add(desc)
  }

  // Verify OG image file exists
  const ogRel = ogImagePath(page)
  const ogFile = path.resolve(distDir, ogRel.slice(1))
  if (!fs.existsSync(ogFile)) {
    errors.push(`dist/${fileName} og:image missing on disk: dist${ogRel}`)
  }

  // Extract #root body before <noscript> to verify prerendered content and single <h1>
  const rootMatch = html.match(/<div id="root">([\s\S]*?)(?=\s*<noscript>)/)
  const rootBody = rootMatch ? rootMatch[1] : ''
  if (rootBody.includes('initial-loading-container')) {
    errors.push(`dist/${fileName} still contains empty loading spinner instead of prerendered HTML`)
  }
  const h1Matches = rootBody.match(/<h1[^>]*>/gi) || []
  if (h1Matches.length === 0) {
    errors.push(`dist/${fileName} has 0 <h1> headings in prerendered body`)
  } else if (h1Matches.length > 1) {
    errors.push(`dist/${fileName} has multiple (${h1Matches.length}) <h1> headings in prerendered body`)
  }

  // Verify JSON-LD parses cleanly
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  if (!ldMatch) {
    errors.push(`dist/${fileName} is missing JSON-LD script`)
  } else {
    try {
      const ld = JSON.parse(ldMatch[1])
      if (!ld['@context'] || !Array.isArray(ld['@graph']) || ld['@graph'].length === 0) {
        errors.push(`dist/${fileName} JSON-LD missing @context or @graph`)
      }
    } catch (e) {
      errors.push(`dist/${fileName} has invalid JSON-LD: ${e.message}`)
    }
  }

  console.log(`✓ dist/${fileName} verified (prerendered <h1>, JSON-LD, OG image, canonical)`)
}

// 4b. Verify app.html (SPA shell for app routes)
const appShellPath = path.resolve(distDir, 'app.html')
if (!fs.existsSync(appShellPath)) {
  errors.push('dist/app.html was not generated')
} else {
  const appHtml = fs.readFileSync(appShellPath, 'utf-8')
  if (!appHtml.includes('noindex')) errors.push('dist/app.html is missing noindex')
  if (appHtml.includes('rel="canonical"')) errors.push('dist/app.html must not have a canonical link')
  if (!appHtml.includes('/assets/index-')) errors.push('dist/app.html does not load the app bundle')
  console.log('✓ dist/app.html verified (noindex SPA shell)')
}

// 5. Verify 404.html
const notFoundPath = path.resolve(distDir, '404.html')
if (!fs.existsSync(notFoundPath)) {
  errors.push('dist/404.html was not generated')
} else {
  const notFoundHtml = fs.readFileSync(notFoundPath, 'utf-8')
  if (!notFoundHtml.includes('noindex')) {
    errors.push('dist/404.html is missing noindex meta tag')
  }
  console.log('✓ dist/404.html verified with noindex')
}

console.log('\n----------------------------------------------------')
if (errors.length > 0) {
  console.error(`❌ SEO Verification Failed with ${errors.length} error(s):`)
  errors.forEach((e, idx) => console.error(`  ${idx + 1}. ${e}`))
  process.exit(1)
} else {
  console.log('✅ ALL SEO & DISCOVERABILITY VERIFICATION CHECKS PASSED!')
  console.log('----------------------------------------------------')
}
