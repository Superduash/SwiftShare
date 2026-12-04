// Browsers (Chromium in particular) gate "automatic downloads": the first
// download from a click is allowed, every following one triggers a one-time
// "Allow multiple downloads?" prompt. If the user picks Block, the page is
// never asked again and there is no web API to query or re-request it, so
// the only recovery is a manual site-settings change. This module provides
// browser-specific instructions for that.

export function detectBrowser() {
  if (typeof navigator === 'undefined') return 'other'
  const ua = navigator.userAgent || ''
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  if (isIos) return 'ios'
  const isAndroid = /Android/i.test(ua)
  if (/SamsungBrowser/i.test(ua)) return 'samsung'
  if (/Firefox|FxiOS/i.test(ua)) return 'firefox'
  if (navigator.brave) return isAndroid ? 'chrome-android' : 'brave'
  if (/Edg\//.test(ua)) return 'edge'
  if (/OPR\//.test(ua)) return 'opera'
  if (/Chrome|CriOS/.test(ua)) return isAndroid ? 'chrome-android' : 'chrome'
  if (/Safari/.test(ua)) return 'safari'
  return 'other'
}

const chromiumDesktop = (name, scheme) => ({
  name,
  settingsUrl: `${scheme}://settings/content/automaticDownloads`,
  steps: [
    'Click the lock / tune icon on the left of the address bar, then open “Site settings”.',
    'Find “Automatic downloads” and set it to “Allow” (or press “Reset permissions” so the browser asks again next time).',
    'Reload this page and download again.',
  ],
  tip: 'Right after a blocked download, a crossed-out download icon also appears on the right of the address bar. Click it and pick “Always allow”.',
})

const GUIDES = {
  chrome: chromiumDesktop('Chrome', 'chrome'),
  edge: chromiumDesktop('Edge', 'edge'),
  brave: chromiumDesktop('Brave', 'brave'),
  opera: chromiumDesktop('Opera', 'opera'),
  'chrome-android': {
    name: 'Chrome (Android)',
    steps: [
      'Tap the tune / lock icon in the address bar, then “Permissions” or “Site settings”.',
      'Set “Automatic downloads” to Allow, or tap “Reset permissions” so Chrome asks again.',
      'Alternatively: ⋮ menu → Settings → Site settings → Automatic downloads → remove this site from “Blocked”.',
    ],
  },
  samsung: {
    name: 'Samsung Internet',
    steps: [
      'Open the menu (☰) → Settings → Sites and downloads.',
      'Turn on “Ask before downloading” or allow multiple downloads for this site.',
      'Reload this page and download again.',
    ],
  },
  firefox: {
    name: 'Firefox',
    steps: [
      'Firefox normally allows multiple downloads. If a bar asks, choose “Allow”.',
      'If Firefox asks where to save every file, turn off Settings → General → Files and Applications → “Always ask you where to save files”.',
    ],
  },
  safari: {
    name: 'Safari',
    steps: [
      'Open Safari → Settings → Websites → Downloads.',
      'Set this site to “Allow”, then reload the page.',
    ],
  },
  ios: {
    name: 'iPhone / iPad',
    steps: [
      'iOS asks to confirm each download, so one-at-a-time mode works best.',
      'If downloads are blocked: Settings → Apps → Safari → Downloads, and check Settings → Screen Time → Content & Privacy restrictions.',
    ],
  },
  other: {
    name: 'your browser',
    steps: [
      'Open this site’s settings (usually the lock icon in the address bar).',
      'Allow “Automatic downloads” or “Multiple downloads”, or reset the site’s permissions.',
      'Reload this page and download again.',
    ],
  },
}

export function getMultiDownloadGuide(browser = detectBrowser()) {
  return GUIDES[browser] || GUIDES.other
}
