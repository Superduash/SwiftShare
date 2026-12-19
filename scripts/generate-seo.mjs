import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { SITE, LIMITS, EXPIRY_OPTIONS, PRIVACY_FACTS } from '../src/content/site.js'
import { PAGES, canonicalUrl, ogImagePath, structuredData } from '../src/content/pages.js'
import { FAQ_PAGE, faqsFor } from '../src/content/faq.js'
import { createPrerenderer } from './prerender.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const rootDir = path.resolve(__dirname, '..')
const publicDir = path.resolve(rootDir, 'public')
const distDir = path.resolve(rootDir, 'dist')

function getSiteUrl() {
  const envUrl = process.env.SITE_URL || process.env.VITE_SITE_URL
  if (envUrl && envUrl.trim() && !envUrl.includes('localhost')) {
    return envUrl.trim().replace(/\/+$/, '')
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(/\/+$/, '')
  }
  return SITE.url
}

const siteUrl = getSiteUrl()
// Sitemap lastmod: the day this build ran, so Google sees fresh dates after each deploy.
const BUILD_DATE = new Date().toISOString().slice(0, 10)

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function wrapText(text, maxChars = 42, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let current = ''
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim()
    } else {
      if (current) lines.push(current)
      current = word
      if (lines.length === maxLines - 1) break
    }
  }
  if (current && lines.length < maxLines) lines.push(current)
  return lines
}

async function generateOgImage(page, outPath) {
  const titleLines = wrapText(page.h1, 34, 2)
  const descLines = wrapText(page.description, 62, 2)

  const titleSvg = titleLines
    .map(
      (line, i) =>
        `<text x="80" y="${250 + i * 64}" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="800" fill="#FAFAFA">${escapeHtml(line)}</text>`
    )
    .join('\n')

  const descY = 250 + titleLines.length * 64 + 24
  const descSvg = descLines
    .map(
      (line, i) =>
        `<text x="80" y="${descY + i * 34}" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="400" fill="#A1A1AA">${escapeHtml(line)}</text>`
    )
    .join('\n')

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#09090B" />
      <stop offset="100%" stop-color="#18181B" />
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#EA580C" />
      <stop offset="100%" stop-color="#F97316" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)" />
  <rect x="80" y="76" width="12" height="44" rx="6" fill="url(#accent)" />
  <text x="108" y="109" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="#FAFAFA">${escapeHtml(SITE.name)}</text>
  ${titleSvg}
  ${descSvg}
  <rect x="80" y="520" width="1040" height="1" fill="#27272A" />
  <text x="80" y="562" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="500" fill="#71717A">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}  •  Up to ${LIMITS.maxFiles} files / ${LIMITS.maxTotalMB} MB  •  No sign-up</text>
</svg>`

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath)
}

function generateLlmsFiles() {
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.summary}`,
    '',
    `- URL: ${siteUrl}`,
    `- Limits: Up to ${LIMITS.maxFiles} files, ${LIMITS.maxTotalMB} MB total per transfer; ${LIMITS.maxTextKB} KB for text snippets`,
    `- Expiry options: ${EXPIRY_OPTIONS.map((o) => o.long).join(', ')}`,
    `- Privacy: ${PRIVACY_FACTS.short}`,
    `- Security: ${PRIVACY_FACTS.encryption}`,
    '',
    '## Pages',
    ...PAGES.map((p) => `- [${p.h1}](${canonicalUrl(p.path)}): ${p.description}`),
    '',
  ]
  fs.writeFileSync(path.join(publicDir, 'llms.txt'), lines.join('\n'), 'utf-8')

  const fullLines = [
    ...lines,
    '## Frequently Asked Questions',
    ...FAQ_PAGE.map((f) => `\n### ${f.q}\n${f.a}`),
    '',
  ]
  fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), fullLines.join('\n'), 'utf-8')
}

/**
 * Prebuild: Generates sitemap.xml, robots.txt, llms.txt, llms-full.txt in public/
 */
function runPrebuild() {
  console.log(`[SEO:Prebuild] Target Site URL: ${siteUrl}`)

  // Remove Netlify-only _redirects if present
  const redirectsPath = path.join(publicDir, '_redirects')
  if (fs.existsSync(redirectsPath)) {
    fs.unlinkSync(redirectsPath)
  }

  // 1. Generate robots.txt
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /download/
Disallow: /sender/
Disallow: /g/
Disallow: /s/
Disallow: /expired
Disallow: /admin
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml
`
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf-8')
  console.log('[SEO:Prebuild] ✓ Generated public/robots.txt')

  // 2. Generate sitemap.xml from content/pages.js
  const sitemapEntries = PAGES.map((p) => {
    const loc = canonicalUrl(p.path)
    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${BUILD_DATE}</lastmod>
  </url>`
  }).join('\n')

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>`

  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8')
  console.log(`[SEO:Prebuild] ✓ Generated public/sitemap.xml (${PAGES.length} URLs)`)

  // 3. Generate llms.txt and llms-full.txt
  generateLlmsFiles()
  console.log('[SEO:Prebuild] ✓ Generated public/llms.txt and public/llms-full.txt')
}

/**
 * Postbuild: Prerenders routes, generates per-route OG images, injects metadata and JSON-LD.
 */
async function runPostbuild() {
  const indexHtmlPath = path.resolve(distDir, 'index.html')
  if (!fs.existsSync(indexHtmlPath)) {
    console.error('[SEO:Postbuild] dist/index.html not found. Run `vite build` first.')
    process.exit(1)
  }

  const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8')
  const renderer = await createPrerenderer()

  console.log(`[SEO:Postbuild] Prerendering ${PAGES.length} routes + generating OG images...`)

  try {
    for (const page of PAGES) {
      let html = baseHtml
      const url = canonicalUrl(page.path)
      const ogRelPath = ogImagePath(page)
      const ogAbsUrl = `${siteUrl}${ogRelPath}`

      // Generate 1200x630 PNG OG image
      await generateOgImage(page, path.resolve(distDir, ogRelPath.slice(1)))

      // Prerender React tree into #root
      const rendered = renderer.render(page.path)
      if (rendered) {
        html = html.replace(
          /<div id="root">[\s\S]*?(?=\s*<noscript>)/,
          `<div id="root">${rendered}</div>\n  `
        )
      }

      // Head tags
      const safeTitle = escapeHtml(page.title)
      const safeDesc = escapeHtml(page.description)
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
      html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
      html = html.replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${safeDesc}" />`)
      html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${safeTitle}" />`)
      html = html.replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${safeDesc}" />`)
      html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
      html = html.replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${ogAbsUrl}" />`)
      html = html.replace(/<meta property="og:image:type" content="[^"]*" \/>/, `<meta property="og:image:type" content="image/png" />`)
      html = html.replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${safeTitle}" />`)
      html = html.replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${safeDesc}" />`)
      html = html.replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${ogAbsUrl}" />`)

      // JSON-LD
      const faqs = faqsFor(page.faq)
      const jsonLd = JSON.stringify(structuredData(page, { faqs }))
      html = html.replace(
        /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
        `<script type="application/ld+json">${jsonLd}</script>`
      )

      const fileName = page.path === '/' ? 'index.html' : `${page.file}.html`
      const outPath = path.resolve(distDir, fileName)
      fs.mkdirSync(path.dirname(outPath), { recursive: true })
      fs.writeFileSync(outPath, html, 'utf-8')
      console.log(`[SEO:Postbuild] ✓ ${page.path} → dist/${fileName}`)
    }
  } finally {
    renderer.cleanup()
  }

  // app.html: the plain SPA shell for app routes (/admin, /download/:code, ...).
  // No prerendered page content, no canonical, noindex. vercel.json rewrites
  // those routes here so they return 200 without showing the home page first.
  let appHtml = baseHtml
  appHtml = appHtml.replace(/<title>[^<]*<\/title>/, `<title>${SITE.name}</title>`)
  appHtml = appHtml.replace(/<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="noindex, nofollow, noarchive" />`)
  appHtml = appHtml.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, '')
  appHtml = appHtml.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  fs.writeFileSync(path.resolve(distDir, 'app.html'), appHtml, 'utf-8')
  console.log('[SEO:Postbuild] ✓ Generated dist/app.html (SPA shell, noindex)')

  // Branded 404.html with noindex
  let errorHtml = baseHtml
  errorHtml = errorHtml.replace(/<title>[^<]*<\/title>/, `<title>Page not found | ${SITE.name}</title>`)
  errorHtml = errorHtml.replace(
    /<meta name="robots" content="[^"]*" \/>/,
    `<meta name="robots" content="noindex, nofollow, noarchive" />`
  )
  errorHtml = errorHtml.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  errorHtml = errorHtml.replace(
    /<div id="root">[\s\S]*?(?=\s*<noscript>)/,
    `<div id="root">
      <div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif;text-align:center;background:#09090B;color:#FAFAFA">
        <h1 style="font-size:3rem;font-weight:800;color:#EA580C;margin-bottom:12px">404</h1>
        <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:8px">Page not found</h2>
        <p style="color:#A1A1AA;max-width:440px;margin-bottom:24px;line-height:1.5">
          This page does not exist or the transfer link has expired.
        </p>
        <a href="/" style="display:inline-block;padding:12px 24px;background:#EA580C;color:#FFFFFF;text-decoration:none;font-weight:600;border-radius:10px">
          Return to SwiftShare
        </a>
      </div>
    </div>\n  `
  )
  fs.writeFileSync(path.resolve(distDir, '404.html'), errorHtml, 'utf-8')
  console.log('[SEO:Postbuild] ✓ Generated dist/404.html (noindex)')
}

const mode = process.argv[2]
if (mode === '--prebuild') {
  runPrebuild()
} else if (mode === '--postbuild') {
  await runPostbuild()
} else {
  runPrebuild()
  await runPostbuild()
}
