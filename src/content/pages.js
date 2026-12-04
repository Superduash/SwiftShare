// Every indexable route: titles, descriptions, headings and dates. Used by
// useSeo (client), the prerender script, the sitemap and verify-seo.
import { SITE, LIMITS, expiryList } from './site.js'
import { GUIDES, GUIDE_SECTIONS, GUIDE_UPDATED, guidePath } from './guides.js'

const UPDATED = '2026-12-04'

// kind: 'home' | 'app' | 'content' | 'guide'
// schema: extra JSON-LD types to emit beyond BreadcrumbList.
export const CORE_PAGES = [
  {
    path: '/',
    file: 'index',
    kind: 'home',
    title: 'SwiftShare: online clipboard & file transfer, no sign-up',
    description: `Send files and text to any device with a 6-digit code or QR. No account, no app. Up to ${LIMITS.maxFiles} files, ${LIMITS.maxTotalMB} MB, deleted after ${expiryList()}.`,
    h1: 'Send files and text to any device with a 6-digit code',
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
    path: '/how-it-works',
    file: 'how-it-works',
    kind: 'content',
    title: 'How SwiftShare works: codes, QR, expiry and burn',
    description: 'What happens when you upload, how the 6-digit code and QR work, where files are stored and when they are deleted.',
    h1: 'How SwiftShare works',
    breadcrumb: 'How it works',
    updated: UPDATED,
  },
  {
    path: '/online-clipboard',
    file: 'online-clipboard',
    kind: 'content',
    title: 'Online clipboard: copy on one device, paste on another',
    description: `Paste text, links or code on one device and read it on another with a 6-digit code. Up to ${LIMITS.maxTextKB} KB, no account, deletes itself.`,
    h1: 'Online clipboard between your devices',
    breadcrumb: 'Online clipboard',
    updated: UPDATED,
  },
  {
    path: '/send-files-without-signup',
    file: 'send-files-without-signup',
    kind: 'content',
    title: 'Send files without signing up',
    description: `Share up to ${LIMITS.maxFiles} files (${LIMITS.maxTotalMB} MB) without an account, email address or app. Get a code, share it, files delete themselves.`,
    h1: 'Send files without signing up',
    breadcrumb: 'No sign-up',
    updated: UPDATED,
  },
  {
    path: '/share-files-with-qr-code',
    file: 'share-files-with-qr-code',
    kind: 'content',
    title: 'Share files with a QR code, phone to PC and back',
    description: 'Upload on one device and scan the QR code with the other device\'s camera to download. Works between any phone and computer.',
    h1: 'Share files with a QR code',
    breadcrumb: 'QR code sharing',
    updated: UPDATED,
  },
  {
    path: '/self-destructing-file-sharing',
    file: 'self-destructing-file-sharing',
    kind: 'content',
    title: 'Self-destructing files: timers and burn after download',
    description: `Files delete themselves after ${expiryList()}, or right after the first download with burn after download.`,
    h1: 'Self-destructing file sharing',
    breadcrumb: 'Self-destructing files',
    updated: UPDATED,
  },
  {
    path: '/password-protected-file-transfer',
    file: 'password-protected-file-transfer',
    kind: 'content',
    title: 'Password-protected file transfer, free and without an account',
    description: `Add a password to a transfer. File names stay hidden until it is entered, and ${LIMITS.passwordAttempts} wrong guesses lock it for ${LIMITS.passwordLockMinutes} minutes.`,
    h1: 'Password-protected file transfer',
    breadcrumb: 'Password protection',
    updated: UPDATED,
  },
  {
    path: '/share-text-and-code-snippets',
    file: 'share-text-and-code-snippets',
    kind: 'content',
    title: 'Share code snippets and text: a temporary pastebin',
    description: `Share commands, config files, JSON or notes as text up to ${LIMITS.maxTextKB} KB. Opens in the browser with a copy button and expires on a timer.`,
    h1: 'Share text and code snippets',
    breadcrumb: 'Text and code',
    updated: UPDATED,
  },
  {
    path: '/airdrop-alternative',
    file: 'airdrop-alternative',
    kind: 'content',
    title: 'AirDrop alternative for Windows, Android and Linux',
    description: 'Send files between iPhone, Android, Windows, Mac and Linux in the browser. A 6-digit code or QR instead of AirDrop. No app.',
    h1: 'An AirDrop alternative that works on every device',
    breadcrumb: 'AirDrop alternative',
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
  {
    path: '/guides',
    file: 'guides',
    kind: 'content',
    title: 'Guides: send files between any two devices | SwiftShare',
    description: 'Step-by-step guides for iPhone to Windows, Android to Mac, phone to phone, and when another tool is the better choice.',
    h1: 'Guides',
    breadcrumb: 'Guides',
    updated: GUIDE_UPDATED,
  },
]

export const GUIDE_PAGES = GUIDES.map((guide) => ({
  path: guidePath(guide),
  file: guidePath(guide).slice(1),
  kind: 'guide',
  title: guide.metaTitle,
  description: guide.description,
  h1: guide.title,
  breadcrumb: guide.title,
  section: GUIDE_SECTIONS[guide.section].label,
  updated: guide.checkedOn || GUIDE_UPDATED,
  guide,
}))

export const PAGES = [...CORE_PAGES, ...GUIDE_PAGES]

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
    if (page.kind === 'guide') {
      items.push({ '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE.url}/guides` })
    }
    items.push({ '@type': 'ListItem', position: items.length + 1, name: page.breadcrumb, item: url })
    graph.push({ '@type': 'BreadcrumbList', itemListElement: items })
  }
  if (page.kind === 'guide' && page.guide?.compare) {
    graph.push({
      '@type': 'Article',
      headline: page.h1,
      description: page.description,
      dateModified: page.updated,
      mainEntityOfPage: url,
      author: { '@type': 'Organization', name: SITE.name, url: `${SITE.url}/` },
    })
  }
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}
