/**
 * SwiftShare Privacy-Preserving Analytics Tracker
 *
 * - No third-party scripts, no cross-site cookies, no canvas/hardware fingerprinting.
 * - Respects Do Not Track (DNT) & Global Privacy Control (GPC).
 * - Excludes admin navigation and authenticated admin sessions.
 * - One view per person per page per 30 minutes, like video views.
 */

import { resolveBackendUrl } from '../config/env'

const API_BASE = resolveBackendUrl()

function getUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function getVisitorId() {
  try {
    let vid = localStorage.getItem('swiftshare_vid')
    if (!vid || !/^[0-9a-f-]{36}$/i.test(vid)) {
      vid = getUUID()
      localStorage.setItem('swiftshare_vid', vid)
    }
    return vid
  } catch {
    return ''
  }
}

function getSessionId() {
  try {
    let sid = sessionStorage.getItem('swiftshare_sid')
    if (!sid || !/^[0-9a-f-]{36}$/i.test(sid)) {
      sid = getUUID()
      sessionStorage.setItem('swiftshare_sid', sid)
    }
    return sid
  } catch {
    return ''
  }
}

const GEO_KEY = 'swiftshare_geo_country'

async function lookupCountry() {
  try {
    const cached = sessionStorage.getItem(GEO_KEY)
    if (cached !== null) return cached

    const res = await fetch('/api/geo', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (res.ok) {
      const data = await res.json()
      const country = typeof data?.country === 'string' ? data.country.trim().toUpperCase() : ''
      sessionStorage.setItem(GEO_KEY, country)
      return country
    }
  } catch {
    // No edge function in local dev; the view still counts without a country.
  }
  return ''
}

// The country is nice to have, never a reason to lose the view.
function getVisitorCountry(timeoutMs = 1500) {
  return Promise.race([
    lookupCountry(),
    new Promise((resolve) => setTimeout(() => resolve(''), timeoutMs)),
  ])
}

export function normalizeRoute(pathname) {
  if (!pathname || typeof pathname !== 'string') return '/'
  const clean = pathname.split('?')[0].split('#')[0].trim()
  if (!clean || clean === '/') return '/'

  if (/^\/g\/[A-Za-z0-9_-]+/i.test(clean)) return '/g/:code'
  if (/^\/download\/[A-Za-z0-9_-]+/i.test(clean)) return '/download/:code'
  if (/^\/sender\/[A-Za-z0-9_-]+/i.test(clean)) return '/sender/:code'

  return clean.replace(/\/+$/, '').toLowerCase()
}

export function shouldTrack() {
  // Check explicit opt-out
  try {
    if (localStorage.getItem('swiftshare_no_track') === '1') return false
    // Skip tracking if admin token exists in session
    if (sessionStorage.getItem('swiftshare_admin_token') || localStorage.getItem('swiftshare_admin_token')) {
      return false
    }
  } catch {}

  // Check browser privacy signals (DNT / GPC)
  if (typeof navigator !== 'undefined') {
    if (navigator.doNotTrack === '1' || navigator.doNotTrack === 'yes') return false
    if (navigator.globalPrivacyControl === true) return false
    if (window.doNotTrack === '1') return false
  }

  return true
}

// Views count the way video views do:
// - the page has to be on screen for a moment (2 s) or be used, so
//   prefetches, background tabs that are never opened and instant bounces
//   don't count;
// - the same browser on the same page counts once per 30 minutes, so
//   reloads don't inflate the numbers. The server applies the same rule.
const VIEW_AFTER_MS = 2000
const VIEW_WINDOW_MS = 30 * 60 * 1000
const SEEN_KEY = 'swiftshare_seen'

function readSeen() {
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}')
    return seen && typeof seen === 'object' ? seen : {}
  } catch {
    return {}
  }
}

function seenRecently(route, now) {
  const at = readSeen()[route]
  return typeof at === 'number' && now - at < VIEW_WINDOW_MS
}

function markSeen(route, now) {
  try {
    const seen = readSeen()
    for (const key of Object.keys(seen)) {
      if (now - seen[key] >= VIEW_WINDOW_MS) delete seen[key]
    }
    seen[route] = now
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen))
  } catch {}
}

let cancelPending = null

async function sendView(route) {
  const now = Date.now()
  if (seenRecently(route, now)) return
  markSeen(route, now)

  const country = await getVisitorCountry()
  const searchParams = new URLSearchParams(window.location.search)

  const payload = {
    route,
    ref: document.referrer || '',
    country,
    vid: getVisitorId(),
    sid: getSessionId(),
    utm_source: searchParams.get('utm_source') || '',
    utm_medium: searchParams.get('utm_medium') || '',
    utm_campaign: searchParams.get('utm_campaign') || '',
  }

  // A neutral path: ad blockers drop requests to anything named "analytics".
  const endpoint = `${API_BASE}/api/v`
  const jsonStr = JSON.stringify(payload)

  if (typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([jsonStr], { type: 'text/plain; charset=utf-8' })
    if (navigator.sendBeacon(endpoint, blob)) return
  }

  try {
    fetch(endpoint, {
      method: 'POST',
      body: jsonStr,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {})
  } catch {}
}

export function trackPageView(pathname) {
  if (typeof window === 'undefined' || !pathname) return
  if (pathname.startsWith('/admin')) return
  if (!shouldTrack()) return

  // A new page replaces a view that hasn't counted yet.
  if (cancelPending) cancelPending()

  const route = normalizeRoute(pathname)
  if (seenRecently(route, Date.now())) return

  let timer = null
  let done = false
  const interactions = ['pointerdown', 'keydown', 'scroll', 'touchstart']

  const cleanup = () => {
    done = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibility)
    interactions.forEach((type) => window.removeEventListener(type, count, true))
    if (cancelPending === cleanup) cancelPending = null
  }

  function count() {
    if (done) return
    cleanup()
    sendView(route)
  }

  function onVisibility() {
    clearTimeout(timer)
    if (document.visibilityState === 'visible') timer = setTimeout(count, VIEW_AFTER_MS)
  }

  cancelPending = cleanup
  document.addEventListener('visibilitychange', onVisibility)
  interactions.forEach((type) => window.addEventListener(type, count, { capture: true, passive: true }))
  onVisibility()
}
