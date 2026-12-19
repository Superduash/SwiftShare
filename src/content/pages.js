// Every indexable route: titles, descriptions, headings and dates. Used by
// useSeo (client), the prerender script, the sitemap and verify-seo.
import { SITE, LIMITS, expiryList } from './site.js'

const UPDATED = '2026-12-19'

// kind: 'home' | 'app' | 'content'
// schema: extra JSON-LD types to emit beyond BreadcrumbList.
export const CORE_PAGES = [
  {
    path: '/',
    file: 'index',
    kind: 'home',
    title: 'Online clipboard: copy text & send files between devices | SwiftShare',
    description: `Free online clipboard. Copy text and send files between phone and PC with a 6-digit code or QR. No sign-up, no app. Up to ${LIMITS.maxFiles} files, ${LIMITS.maxTotalMB} MB, auto-deleted after ${expiryList()}.`,
    h1: 'Online clipboard & instant file transfer',
    breadcrumb: 'Home',
    updated: UPDATED,
    faq: 'home',
  },
  {
    path: '/join',
    file: 'join',
    kind: 'app',
    title: 'Receive files: enter a 6-digit code | SwiftShare',
    description: 'Type the 6-digit code or scan the QR code you were given to open shared files or text. Nothing to install.',
    h1: 'Receive files',
    breadcrumb: 'Receive',
    updated: UPDATED,
  },
  {
    path: '/security',
    file: 'security',
    kind: 'content',
    title: 'Security: what SwiftShare protects and what it does not',
    description: 'Encryption in transit, password hashing and lockouts, one-time access, automatic deletion, and the limits: files are not end-to-end encrypted.',
    h1: 'Security at SwiftShare',
    breadcrumb: 'Security',
    updated: UPDATED,
  },
  {
    path: '/faq',
    file: 'faq',
    kind: 'content',
    title: 'SwiftShare FAQ: limits, expiry, privacy and devices',
    description: `Answers on size limits (${LIMITS.maxTotalMB} MB), timers, passwords, burn after download, privacy and supported devices.`,
    h1: 'Frequently asked questions',
    breadcrumb: 'FAQ',
    updated: UPDATED,
    faq: 'faq',
  },
  {
    path: '/privacy',
    file: 'privacy',
    kind: 'content',
    title: 'Privacy policy | SwiftShare',
    description: 'Exactly what SwiftShare stores about transfers and visits, how long, and how to turn visit counting off.',
    h1: 'Privacy policy',
    breadcrumb: 'Privacy',
    updated: UPDATED,
  },
  {
    path: '/terms',
    file: 'terms',
    kind: 'content',
    title: 'Terms of service | SwiftShare',
    description: 'Rules for using SwiftShare: what you may share, what is not allowed, and what we can and cannot promise.',
    h1: 'Terms of service',
    breadcrumb: 'Terms',
    updated: UPDATED,
  },
  {
    path: '/report-abuse',
    file: 'report-abuse',
    kind: 'content',
    title: 'Report abuse or copyright content | SwiftShare',
    description: 'Report malware, phishing, illegal or copyrighted content shared on SwiftShare. Reports go straight to the admin.',
    h1: 'Report abuse',
    breadcrumb: 'Report abuse',
    updated: UPDATED,
  },
  {
    path: '/changelog',
    file: 'changelog',
    kind: 'content',
    title: 'Changelog: what changed in each SwiftShare release',
    description: 'Release notes for every SwiftShare version, newest first.',
    h1: 'Changelog',
    breadcrumb: 'Changelog',
    updated: UPDATED,
  },
]

export const PAGES = [...CORE_PAGES]

export function pageFor(pathname) {
  const clean = String(pathname || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  return PAGES.find((p) => p.path === clean) || null
}

export function canonicalUrl(path) {
  return path === '/' ? `${SITE.url}/` : `${SITE.url}${path}`
}

export function ogImagePath(page) {
  return `/og/${page.file === 'index' ? 'home' : page.file.replace(/\//g, '-')}.png`
}

// JSON-LD for a page. Home gets WebSite + WebApplication + Organization,
// everything else a BreadcrumbList; FAQPage only where FAQs are shown.
export function structuredData(page, { faqs = [] } = {}) {
  const url = canonicalUrl(page.path)
  const graph = []
  if (page.kind === 'home') {
    graph.push(
      { '@type': 'WebSite', '@id': `${SITE.url}/#website`, url: `${SITE.url}/`, name: SITE.name, description: SITE.summary, inLanguage: SITE.locale },
      {
        '@type': 'WebApplication',
        '@id': `${SITE.url}/#app`,
        name: SITE.name,
        url: `${SITE.url}/`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript',
        description: page.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      { '@type': 'Organization', '@id': `${SITE.url}/#org`, name: SITE.name, url: `${SITE.url}/`, logo: `${SITE.url}/icon-512.png`, sameAs: [SITE.repo] },
    )
  } else {
    const items = [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` }]
    items.push({ '@type': 'ListItem', position: items.length + 1, name: page.breadcrumb, item: url })
    graph.push({ '@type': 'BreadcrumbList', itemListElement: items })
  }
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}
