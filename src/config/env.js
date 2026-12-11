import { isLocalRuntimeHost, targetsLoopback, normalizeUrl, rewriteLoopbackUrlForLanRuntime } from '../utils/network'

function ensureSecureForPage(urlValue) {
  if (typeof window === 'undefined') return urlValue
  if (window.location.protocol !== 'https:') return urlValue
  if (typeof urlValue !== 'string' || !urlValue.startsWith('http://')) return urlValue
  if (targetsLoopback(urlValue)) return urlValue
  return urlValue.replace(/^http:/i, 'https:')
}

/**
 * Resolve the backend HTTP/WebSocket origin.
 * In local dev, uses same-origin so Vite's proxy handles /api and /socket.io.
 */
export function resolveBackendUrl({ preferSocketEnv = false } = {}) {
  if (typeof window !== 'undefined' && isLocalRuntimeHost(window.location.hostname)) {
    return window.location.origin
  }

  const rawEnv = preferSocketEnv
    ? (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL)
    : import.meta.env.VITE_API_URL

  if (rawEnv && rawEnv.trim()) {
    const candidate = ensureSecureForPage(normalizeUrl(rawEnv))
    if (typeof window !== 'undefined') {
      const rewrittenLanUrl = rewriteLoopbackUrlForLanRuntime(candidate)
      if (rewrittenLanUrl) return rewrittenLanUrl
    }
    return candidate
  }

  if (typeof window !== 'undefined') {
    return window.location.origin
  }

  return ''
}
