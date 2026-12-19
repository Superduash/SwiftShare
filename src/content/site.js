// Single source of truth for product facts used in copy, SEO and build scripts.
// Plain ESM with no imports so React code and Node build scripts can both use it.
// If the backend limits change, change them here: every page reads from this file.

export const SITE = {
  name: 'SwiftShare',
  url: 'https://swiftsharegg.vercel.app',
  repo: 'https://github.com/Superduash/SwiftShare',
  // Short description used in titles, manifest and structured data.
  summary: 'Free online clipboard: copy text and send files between any devices with a 6-digit code. No sign-up, no app.',
  locale: 'en',
}

export const LIMITS = {
  maxFiles: 10,
  maxTotalMB: 100,
  maxTextKB: 256,
  codeLength: 6,
  passwordAttempts: 5,
  passwordLockMinutes: 15,
  ticketMinutes: 30,
}

export const EXPIRY_OPTIONS = [
  { value: 10, label: '10 min', long: '10 minutes', desc: 'Quick' },
  { value: 60, label: '1 hour', long: '1 hour', desc: 'Standard' },
  { value: 300, label: '5 hours', long: '5 hours', desc: 'Longest' },
]

export const DEFAULT_EXPIRY_MINUTES = 60

// "10 minutes, 1 hour or 5 hours"
export function expiryList(conjunction = 'or') {
  const items = EXPIRY_OPTIONS.map((o) => o.long)
  return `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`
}

export const LONGEST_EXPIRY = EXPIRY_OPTIONS[EXPIRY_OPTIONS.length - 1].long

// What the app stores and sends, in plain words. Used by the privacy page,
// the settings panel and the footer so the claims stay identical.
export const PRIVACY_FACTS = {
  short: 'No ads. No third-party trackers. Anonymous visit counts only.',
  analytics: [
    'The page you opened (transfer codes are replaced with ":code")',
    'The site that linked you here, if any (domain only)',
    'Your country, from our hosting provider\'s edge network',
    'Browser, operating system and device type, from your user agent',
    'Campaign tags in the link (utm_source, utm_medium, utm_campaign), if present',
    'A random visitor ID stored in your browser and a random ID for this tab',
    'A one-way hash of your IP address and browser that changes every day',
  ],
  analyticsRetentionDays: 400,
  optOut: 'Turn on "Don\'t count my visits" in Settings, or enable Do Not Track or Global Privacy Control in your browser.',
  transfers: 'Files and text are stored in Cloudflare R2 until they expire or are deleted, then removed. Transfer records (code, sizes, times, device names and IP addresses for the activity log) are kept until the transfer is cleaned up.',
  encryption: 'Encrypted in transit with TLS. Stored files are not end-to-end encrypted: our servers can technically read them.',
}

export function formatLimit() {
  return `${LIMITS.maxFiles} files, ${LIMITS.maxTotalMB} MB in total`
}
