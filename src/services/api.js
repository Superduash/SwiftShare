import axios from 'axios'
import { getBackendErrorMessage } from '../utils/errorMessages'
import { isLocalRuntimeHost, targetsLoopback, normalizeUrl, rewriteLoopbackUrlForLanRuntime } from '../utils/network'

// ═══════════════════════════════════════════════════════════════════════════
// ENVIRONMENT-AWARE API URL RESOLUTION (PRODUCTION SAFE)
// ═══════════════════════════════════════════════════════════════════════════

// If the page is HTTPS but the backend URL is HTTP (and not loopback),
// rewrite to HTTPS to avoid mixed-content blocks.  Browsers silently block
// HTTP fetches (especially media) from HTTPS pages, which produces a "no
// supported source" error in <video>/<audio> with no console output.
function ensureSecureForPage(urlValue) {
  if (typeof window === 'undefined') return urlValue
  if (window.location.protocol !== 'https:') return urlValue
  if (typeof urlValue !== 'string' || !urlValue.startsWith('http://')) return urlValue
  if (targetsLoopback(urlValue)) return urlValue
  return urlValue.replace(/^http:/i, 'https:')
}

function getApiBaseUrl() {
  // Priority 1: In local development, use same-origin (Vite proxy handles routing)
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname

    // Local development - use Vite proxy
    if (isLocalRuntimeHost(hostname)) {
      if (import.meta.env.DEV) console.log('[API] Using same-origin for local dev (Vite proxy):', window.location.origin)
      return window.location.origin
    }
  }

  // Priority 2: Explicit VITE_API_URL from environment (production)
  const envApiUrl = import.meta.env.VITE_API_URL
  if (envApiUrl && envApiUrl.trim()) {
    const candidate = ensureSecureForPage(normalizeUrl(envApiUrl))

    if (typeof window !== 'undefined') {
      const rewrittenLanUrl = rewriteLoopbackUrlForLanRuntime(candidate)
      if (rewrittenLanUrl) {
        if (import.meta.env.DEV) console.log('[API] Using LAN-rewritten URL:', rewrittenLanUrl)
        return rewrittenLanUrl
      }
    }
    
    if (import.meta.env.DEV) console.log('[API] Using env URL:', candidate)
    return candidate
  }
  
  // Priority 3: Same-origin fallback for production
  if (typeof window !== 'undefined') {
    if (import.meta.env.DEV) console.log('[API] Using same-origin fallback:', window.location.origin)
    return window.location.origin
  }

  // Fallback
  return ''
}

const baseURL = getApiBaseUrl()

const API = axios.create({
  baseURL,
  timeout: 60000,
  withCredentials: false, // Set to true if using cookies
})

// ── Download tickets ────────────────────────
// After a correct password the backend returns a short-lived signed ticket.
// It goes in URLs and headers instead of the password, so the password never
// lands in browser history or server logs. Kept per code for this tab only.
const TICKET_STORAGE_KEY = 'swiftshare_download_tickets'
const ticketStore = new Map()

function loadTicketStore() {
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(TICKET_STORAGE_KEY) : null
    const parsed = raw ? JSON.parse(raw) : {}
    for (const [code, entry] of Object.entries(parsed || {})) {
      if (entry && typeof entry.ticket === 'string' && Number(entry.expiresAt) > Date.now()) {
        ticketStore.set(code, entry)
      }
    }
  } catch {
    // sessionStorage unavailable or corrupt: start empty.
  }
}
loadTicketStore()

function persistTicketStore() {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.setItem(TICKET_STORAGE_KEY, JSON.stringify(Object.fromEntries(ticketStore)))
  } catch {
    // Ignore quota or privacy-mode errors.
  }
}

export function rememberDownloadTicket(code, ticket, ttlMs) {
  const key = String(code || '').trim().toUpperCase()
  if (!key || typeof ticket !== 'string' || !ticket) return
  const lifetime = Number(ttlMs) > 0 ? Number(ttlMs) : 10 * 60 * 1000
  // Expire locally a minute early so a ticket is never used at its edge.
  ticketStore.set(key, { ticket, expiresAt: Date.now() + Math.max(0, lifetime - 60 * 1000) })
  persistTicketStore()
}

export function getDownloadTicket(code) {
  const key = String(code || '').trim().toUpperCase()
  const entry = ticketStore.get(key)
  if (!entry) return ''
  if (Number(entry.expiresAt) <= Date.now()) {
    ticketStore.delete(key)
    persistTicketStore()
    return ''
  }
  return entry.ticket
}

const TICKET_URL_PATTERN = /\/api\/(?:file|download|transfer)\/([A-Za-z0-9]{6,10})(?:\/|$|\?)/

API.interceptors.request.use((config) => {
  const match = TICKET_URL_PATTERN.exec(String(config?.url || ''))
  const ticket = match ? getDownloadTicket(match[1]) : ''
  if (ticket) {
    config.headers = config.headers || {}
    if (typeof config.headers.set === 'function') config.headers.set('X-Download-Ticket', ticket)
    else config.headers['X-Download-Ticket'] = ticket
  }
  return config
})

function classifyTransportError(error) {
  if (error?.response) {
    const errorCode = error?.response?.data?.error?.code || null
    return {
      type: 'SERVER',
      status: Number(error.response.status || 500),
      errorCode,
      message: error?.response?.data?.error?.message || getBackendErrorMessage(errorCode, error?.message || 'Server error'),
    }
  }

  const code = String(error?.code || '').toUpperCase()
  const message = String(error?.message || '')

  if (code === 'ECONNABORTED' || /timeout/i.test(message)) {
    return { type: 'TIMEOUT', message: 'Request timed out' }
  }

  return { type: 'NETWORK', message: 'Network request failed' }
}

function isObjectPayload(payload) {
  return payload !== null && typeof payload === 'object' && !Array.isArray(payload)
}

function hasUsableMetadataPayload(payload) {
  if (!isObjectPayload(payload)) return false
  if (typeof payload.code !== 'string') return false
  if (!Array.isArray(payload.files)) return false
  return true
}

// Cold-start detection: if the very first request fails, backend is likely waking up
let _backendEverReached = false

// Retry interceptor for transient failures (cold-start aware)
API.interceptors.response.use(
  (response) => {
    _backendEverReached = true
    return response
  },
  async (error) => {
    const config = error.config
    if (!config) return Promise.reject(error)

    if (config.noRetry) {
      return Promise.reject(error)
    }

    if (Number(error?.response?.status) === 429) {
      try {
        const { default: toast } = await import('react-hot-toast')
        toast.error('Too many requests. Please wait a moment.', { id: 'rate-limit' })
      } catch {}
    }

    config.__retryCount = config.__retryCount || 0

    // Distinguish between real network errors and server responses
    const isRealNetworkError = !error.response && (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED')
    const isServerError = error.response && (error.response.status === 503 || error.response.status >= 500)
    const isRetryable = isRealNetworkError || isServerError
    const isIdempotent = (config.method || 'get').toLowerCase() === 'get'

    // During cold start, be more patient — retry up to 5 times with longer delays for mobile
    const maxRetries = _backendEverReached ? 2 : 5
    const baseDelay = _backendEverReached ? 1500 : 4000

    if (isRetryable && isIdempotent && config.__retryCount < maxRetries) {
      config.__retryCount += 1
      const delay = config.__retryCount * baseDelay
      await new Promise(r => setTimeout(r, delay))
      return API(config)
    }

    return Promise.reject(error)
  }
)

function unwrapResponse(payload) {
  if (payload && typeof payload === 'object' && payload.success === true && Object.prototype.hasOwnProperty.call(payload, 'data')) {
    return payload.data
  }

  return payload
}

function normalizeCode(code) {
  return encodeURIComponent(String(code || '').trim().toUpperCase())
}

function buildBackendUrl(path) {
  return `${baseURL}${path}`
}

function appendPasswordQuery(url, password, code) {
  const separator = url.includes('?') ? '&' : '?'
  const ticket = code ? getDownloadTicket(code) : ''
  if (ticket) {
    return `${url}${separator}ticket=${encodeURIComponent(ticket)}`
  }
  if (typeof password !== 'string' || !password.trim()) {
    return url
  }
  return `${url}${separator}password=${encodeURIComponent(password)}`
}

function appendClaimantTokenQuery(url, claimantToken) {
  if (typeof claimantToken !== 'string' || !claimantToken.trim()) {
    return url
  }

  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}claimantToken=${encodeURIComponent(claimantToken)}`
}

function toDataUrl(base64OrDataUrl, mimeType = 'image/png') {
  if (typeof base64OrDataUrl !== 'string' || !base64OrDataUrl) {
    return ''
  }

  if (base64OrDataUrl.startsWith('data:')) {
    return base64OrDataUrl
  }

  return `data:${mimeType};base64,${base64OrDataUrl}`
}

// ── Health ──────────────────────────────────
export async function pingServer() {
  const start = Date.now()
  try {
    // 20s is enough for a warm response and short enough that the health loop
    // can recover quickly on mobile networks. Cold-start (~30s) is handled by
    // the loop firing again rather than by a single 60s call that ties up the
    // banner state for a full minute on every transient miss.
    await API.get('/api/ping', { timeout: 20000, noRetry: true })
    _backendEverReached = true
    return { ok: true, latencyMs: Date.now() - start }
  } catch {
    return { ok: false, latencyMs: Date.now() - start }
  }
}

export function markBackendReachable() {
  _backendEverReached = true
}

// ── Upload ──────────────────────────────────
//
// Resilient upload tuned for mobile / unstable networks:
//  • True per-byte progress via XHR onUploadProgress (0..100%, capped at 99% until
//    the server's HTTP response arrives, so the bar doesn't sit at 100% during the
//    server→R2 finalization).
//  • Stall watchdog: if no bytes flow for STALL_TIMEOUT_MS, abort and retry.
//  • Retry on transient transport failures (ERR_NETWORK / aborted) up to RETRY_LIMIT
//    times, with light exponential backoff. The server generates a fresh code on each
//    retry, so re-sending the same FormData is safe.
//  • No fixed wall-clock timeout; the watchdog handles dead connections, and Node's
//    socket idle timeout protects the backend.
//  • File pre-read: On Android, files can become invalid due to MediaStore/Gallery
//    modifications between selection and upload. We pre-read into memory to avoid
//    Chrome's ERR_UPLOAD_FILE_CHANGED error.

// Adaptive stall timeout: calibrated by actual measured network speed.
// XHR progress fires on every TCP ACK burst, so the watchdog ONLY triggers
// when ZERO bytes move for the full duration — not just "slow" uploads.
// Being conservative here has no cost on a working connection.
function getStallTimeoutMs() {
  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection
    if (!conn) return 90_000 // Unknown: use original safe default

    // Prefer downlink (Mbps) over effectiveType — more granular
    const downlink = Number(conn.downlink) // Mbps, 0 if unknown
    if (downlink > 0) {
      // < 0.5 Mbps (slow-2g/2g): maximum patience for very slow links
      if (downlink < 0.5) return 150_000
      // 0.5–2 Mbps (3G range): tolerate radio handoff recovery
      if (downlink < 2) return 120_000
      // 2–10 Mbps (4G/LTE): allow for coverage gaps and band switches
      if (downlink < 10) return 90_000
      // ≥ 10 Mbps (WiFi/5G): still 60s — WiFi AP handoffs can pause 20–60s
      return 60_000
    }

    // Fallback to effectiveType when downlink unavailable
    if (conn.effectiveType === 'slow-2g') return 150_000
    if (conn.effectiveType === '2g') return 120_000
    if (conn.effectiveType === '3g') return 90_000
    return 90_000 // WiFi/4G — restored conservative original value
  } catch {
    return 90_000
  }
}

const RETRY_LIMIT = 3
const MAX_RETRY_DELAY_MS = 8_000 // Cap retry delay at 8 seconds

function attemptUpload(formData, { onProgress, signal, attemptNumber = 1, totalSize = 0, fileName = 'file', uploadStartTime = Date.now() } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const url = `${baseURL}/api/upload`
    let lastLoaded = 0
    let watchdog = null
    let aborted = false

    const armWatchdog = () => {
      if (watchdog) clearTimeout(watchdog)
      const stallMs = getStallTimeoutMs()
      watchdog = setTimeout(() => {
        const err = new Error(`Upload stalled (no progress for ${Math.round(stallMs / 1000)}s)`)
        err.code = 'ERR_STALLED'
        try { xhr.abort() } catch {}
        reject(err)
      }, stallMs)
    }

    const clearWatchdog = () => {
      if (watchdog) { clearTimeout(watchdog); watchdog = null }
    }

    // Handle user-initiated abort via signal
    if (signal) {
      if (signal.aborted) {
        try { xhr.abort() } catch {}
        return
      }
      signal.addEventListener('abort', () => {
        if (aborted) return
        aborted = true
        clearWatchdog()
        try { xhr.abort() } catch {}
      }, { once: true })
    }

    xhr.upload.addEventListener('progress', (e) => {
      if (!e.lengthComputable) return
      if (e.loaded !== lastLoaded) {
        lastLoaded = e.loaded
        armWatchdog()
      }
      if (typeof onProgress === 'function') {
        onProgress({ loaded: e.loaded, total: e.total })
      }
    })

    xhr.upload.addEventListener('loadend', () => {
      // Bytes have left the client. The server still needs to finalize (last R2 multipart
      // parts + DB write). Keep the watchdog armed against a hung response.
      armWatchdog()
    })

    xhr.addEventListener('load', () => {
      clearWatchdog()
      const status = xhr.status
      let parsed = null
      try { parsed = JSON.parse(xhr.responseText) } catch { parsed = null }

      if (status >= 200 && status < 300) {
        resolve(unwrapResponse(parsed))
        return
      }

      // Detect WAF / proxy 403: response body is HTML (no CORS header means browser
      // can't read it, but status is still visible). Mark with a special code so the
      // UI can show a targeted message and the retry logic does NOT loop on it.
      const contentType = xhr.getResponseHeader?.('content-type') || ''
      const isHtmlError = contentType.includes('text/html') || (parsed === null && xhr.responseText?.includes('<!DOCTYPE'))
      const err = new Error(parsed?.error?.message || `Upload failed (${status})`)
      err.response = { status, data: parsed }
      if (status === 403 && isHtmlError) err.code = 'ERR_WAF_BLOCKED'
      reject(err)
    })

    xhr.addEventListener('error', (e) => {
      clearWatchdog()
      
      // Detect Chrome's ERR_UPLOAD_FILE_CHANGED
      // This happens when Android file handles become invalid (file touched by Gallery/Photos/MediaStore)
      const err = new Error('Network error during upload')
      
      // Chrome doesn't expose the exact error code, but we can infer ERR_UPLOAD_FILE_CHANGED
      // from the context: if XHR fails immediately without any bytes sent and status = 0,
      // it's likely a file handle issue on Android
      if (xhr.readyState === 0 || xhr.status === 0) {
        // Check if this is a file handle issue by examining timing
        // If error happens very quickly (< 100ms), likely file access issue
        const elapsed = Date.now() - uploadStartTime
        if (elapsed < 100 && attemptNumber === 1) {
          err.code = 'ERR_UPLOAD_FILE_CHANGED'
          err.message = 'File became unavailable after selection'
        } else {
          err.code = 'ERR_NETWORK'
        }
      } else {
        err.code = 'ERR_NETWORK'
      }
      
      reject(err)
    })

    xhr.addEventListener('abort', () => {
      clearWatchdog()
      const err = new Error('Upload aborted')
      err.code = 'ERR_CANCELED'
      reject(err)
    })

    xhr.addEventListener('timeout', () => {
      clearWatchdog()
      const err = new Error('Upload timeout')
      err.code = 'ECONNABORTED'
      reject(err)
    })

    xhr.open('POST', url, true)
    xhr.withCredentials = false
    // Set XHR timeout to 10 minutes for large files on slow networks
    xhr.timeout = 600000
    armWatchdog()
    xhr.send(formData)
  })
}

function isTransientUploadError(err) {
  if (!err) return false
  const code = String(err.code || '').toUpperCase()
  
  // NEVER retry file access errors - file is gone/changed, retrying won't help
  if (code === 'ERR_UPLOAD_FILE_CHANGED') return false

  // NEVER retry WAF/proxy blocks - the file content itself triggered the block,
  // retrying will always produce the same 403 and loop forever.
  if (code === 'ERR_WAF_BLOCKED') return false
  
  // Retry network issues and stalls
  if (code === 'ERR_NETWORK' || code === 'ERR_STALLED') return true
  
  // 5xx from server: also retryable. 4xx (validation) is not.
  const status = Number(err?.response?.status || 0)
  return status >= 500 && status < 600
}

// Direct browser -> Cloudflare R2 presigned PUT upload
// Completely bypasses Render's edge WAF: file bytes never pass through Render.
async function directR2Upload(files, options = {}) {
  const {
    onProgress,
    signal,
    burnAfterDownload,
    passwordProtected,
    password,
    expiryMinutes,
    nearbyVisible,
    socketId,
  } = options

  // 1. Call /api/upload/init with retry for Render cold starts
  let initData = null
  let initAttempts = 0
  const maxInitAttempts = 3

  while (initAttempts < maxInitAttempts) {
    try {
      if (initAttempts > 0 && typeof onProgress === 'function') {
        onProgress({ retrying: true, message: 'Server waking up, please wait...' })
      }
      const initPayload = {
        files: files.map((f) => ({
          filename: f.name || 'file',
          size: f.size || 0,
          contentType: f.type || 'application/octet-stream',
        })),
      }
      const res = await API.post('/api/upload/init', initPayload, { signal })
      initData = res.data
      break
    } catch (err) {
      if (signal?.aborted) throw err
      initAttempts++
      if (initAttempts >= maxInitAttempts) throw err
      await new Promise((r) => setTimeout(r, 1500 * initAttempts))
    }
  }

  if (!initData?.success || !Array.isArray(initData.files)) {
    throw new Error(initData?.error?.message || 'Failed to initialize upload')
  }

  // 2. Upload each file directly to its presigned R2 PUT URL
  const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0)
  const loadedPerFile = new Array(files.length).fill(0)

  const uploadSingleFileToR2 = (file, presigned) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('PUT', presigned.uploadUrl, true)
      // R2 signed URLs require the EXACT same Content-Type specified during init
      xhr.setRequestHeader('Content-Type', presigned.contentType || 'application/octet-stream')
      xhr.timeout = 600000

      if (signal) {
        if (signal.aborted) {
          try { xhr.abort() } catch {}
          return reject(new Error('Upload aborted'))
        }
        signal.addEventListener('abort', () => {
          try { xhr.abort() } catch {}
          reject(new Error('Upload aborted'))
        }, { once: true })
      }

      xhr.upload.addEventListener('progress', (e) => {
        if (!e.lengthComputable) return
        const fileIdx = files.indexOf(file)
        if (fileIdx !== -1) {
          loadedPerFile[fileIdx] = Number.isFinite(e.loaded) ? e.loaded : 0
          const overallLoaded = loadedPerFile.reduce((a, b) => a + b, 0)
          if (typeof onProgress === 'function') {
            onProgress({
              loaded: overallLoaded,
              total: Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : overallLoaded,
            })
          }
        }
      })

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve()
        } else {
          const err = new Error(`Storage rejected upload (${xhr.status})`)
          err.status = xhr.status
          reject(err)
        }
      })

      xhr.addEventListener('error', () => {
        const err = new Error('Network error uploading file to storage')
        err.code = 'ERR_STORAGE_NETWORK'
        reject(err)
      })

      xhr.addEventListener('timeout', () => {
        const err = new Error('Storage upload timed out')
        err.code = 'ECONNABORTED'
        reject(err)
      })

      xhr.send(file)
    })
  }

  // Upload files concurrently
  for (let i = 0; i < files.length; i++) {
    await uploadSingleFileToR2(files[i], initData.files[i])
  }

  // 3. Call /api/upload/complete
  let completeAttempts = 0
  const maxCompleteAttempts = 3
  while (completeAttempts < maxCompleteAttempts) {
    try {
      const completePayload = {
        code: initData.code,
        files: initData.files.map((f, i) => ({
          key: f.key,
          filename: files[i].name || f.filename,
          size: files[i].size || f.size,
          contentType: f.contentType,
        })),
        burnAfterDownload,
        passwordProtected,
        password,
        expiryMinutes,
        nearbyVisible,
        socketId,
      }
      const res = await API.post('/api/upload/complete', completePayload, { signal })
      return unwrapResponse(res.data)
    } catch (err) {
      if (signal?.aborted) throw err
      completeAttempts++
      if (completeAttempts >= maxCompleteAttempts) throw err
      await new Promise((r) => setTimeout(r, 1500 * completeAttempts))
    }
  }
}

export async function uploadFiles(formData, opts = {}) {
  // If formData contains File objects, attempt direct R2 presigned upload first
  if (formData && typeof formData.getAll === 'function') {
    const rawFiles = formData.getAll('files')
    const actualFiles = rawFiles.filter((f) => f instanceof Blob || (f && typeof f.size === 'number' && f.name))

    if (actualFiles.length > 0) {
      try {
        const options = {
          ...opts,
          burnAfterDownload: formData.get('burnAfterDownload') === 'true',
          passwordProtected: formData.get('passwordProtected') === 'true',
          password: formData.get('password') || '',
          expiryMinutes: Number(formData.get('expiryMinutes')) || 10,
          nearbyVisible: formData.get('nearbyVisible') !== 'false',
          socketId: formData.get('socketId') || formData.get('senderSocketId') || '',
        }
        return await directR2Upload(actualFiles, options)
      } catch (directErr) {
        // If aborted by user, don't fall back
        if (opts?.signal?.aborted) throw directErr
        console.warn('[Upload] Direct R2 upload failed, falling back to streaming endpoint:', directErr.message)
      }
    }
  }

  if (formData?.get && !formData.get('senderSocketId') && formData.get('socketId')) {
    formData.append('senderSocketId', formData.get('socketId'))
  }

  const { onProgress, signal } = opts
  let attempt = 0
  let lastErr = null

  // Extract metadata for upload timing
  const fileName = formData.get('files')?.name || 'file'
  const totalSize = formData.getAll('files').reduce((sum, f) => sum + (f.size || 0), 0)
  const uploadStartTime = Date.now()

  while (attempt <= RETRY_LIMIT) {
    try {
      return await attemptUpload(formData, { 
        onProgress, 
        signal,
        attemptNumber: attempt + 1,
        totalSize,
        fileName,
        uploadStartTime,
      })
    } catch (err) {
      lastErr = err
      
      // User-initiated abort: don't retry.
      if (String(err?.code || '').toUpperCase() === 'ERR_CANCELED' && signal?.aborted) {
        throw err
      }
      
      // Check if error is retryable
      if (!isTransientUploadError(err) || attempt >= RETRY_LIMIT) {
        throw err
      }
      
      attempt += 1
      
      // Cap retry delay at MAX_RETRY_DELAY_MS to prevent excessive waiting
      const uncappedDelay = 2000 * attempt
      const delay = Math.min(uncappedDelay, MAX_RETRY_DELAY_MS)
      
      if (typeof onProgress === 'function') {
        onProgress({ retrying: true, attempt, maxAttempts: RETRY_LIMIT, delay })
      }
      
      // If the device is offline, don't freeze the app:
      // Give a brief grace window (max 3.5s) for quick network blips. If still offline, fail fast to unblock UI.
      if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
        await new Promise((resolve) => {
          if (navigator.onLine) return resolve()
          
          const onOnline = () => { 
            window.removeEventListener('online', onOnline)
            resolve() 
          }
          
          window.addEventListener('online', onOnline, { once: true })
          setTimeout(() => {
            window.removeEventListener('online', onOnline)
            resolve()
          }, 3500)
        })

        if (!navigator.onLine) {
          const offlineErr = new Error('No internet connection. Upload failed.')
          offlineErr.code = 'ERR_OFFLINE'
          throw offlineErr
        }
      }
      
      await new Promise((r) => setTimeout(r, delay))
    }
  }

  throw lastErr
}

// ── Text Sharing ────────────────────────────
export async function shareText({ content, title, expiryMinutes, burnAfterDownload, passwordProtected, password, socketId, nearbyVisible }) {
  const payload = {
    content,
    title,
    expiryMinutes,
    burnAfterDownload,
    socketId,
    nearbyVisible: passwordProtected ? false : (nearbyVisible !== false),
  }
  if (passwordProtected && password) {
    payload.passwordProtected = true
    payload.password = password
  }
  const { data } = await API.post('/api/text/share', payload)
  return unwrapResponse(data)
}

export async function getTextContent(code, password = undefined, ownershipToken = undefined, claimantToken = undefined) {
  const headers = {}
  if (password && !getDownloadTicket(code)) headers['X-Transfer-Password'] = password
  if (ownershipToken) headers['X-Ownership-Token'] = ownershipToken
  if (claimantToken) headers['X-Claimant-Token'] = claimantToken
  const config = Object.keys(headers).length > 0 ? { headers } : undefined
  const { data } = await API.get(`/api/file/${normalizeCode(code)}/text`, config)
  return unwrapResponse(data)
}

// ── Metadata & Status ───────────────────────
export async function getFileMetadata(code, requestConfig = undefined) {
  const { data } = await API.get(`/api/file/${normalizeCode(code)}`, requestConfig)
  return unwrapResponse(data)
}

export async function getFileMetadataOutcome(code, requestConfig = undefined) {
  try {
    const payload = await getFileMetadata(code, requestConfig)

    if (!hasUsableMetadataPayload(payload)) {
      return {
        ok: false,
        type: 'EMPTY_RESPONSE',
        errorCode: 'EMPTY_RESPONSE',
        message: 'Metadata response was empty or invalid',
      }
    }

    return { ok: true, data: payload }
  } catch (error) {
    const classified = classifyTransportError(error)
    return {
      ok: false,
      ...classified,
      rawError: error,
    }
  }
}

export async function getTransferStatus(code) {
  const { data } = await API.get(`/api/transfer/${normalizeCode(code)}/status`)
  return unwrapResponse(data)
}

export async function getTransferActivity(code) {
  const { data } = await API.get(`/api/transfer/${normalizeCode(code)}/activity`)
  return unwrapResponse(data)
}

// ── Password ───────────────────────────────
export async function verifyPassword(code, password, opts = {}) {
  const config = {
    timeout: opts?.timeout || 5000,
    ...(opts?.signal ? { signal: opts.signal } : {}),
  }
  const { data } = await API.post(`/api/transfer/${normalizeCode(code)}/verify-password`, { password }, config)
  const result = unwrapResponse(data)
  if (result?.verified && result?.ticket) {
    rememberDownloadTicket(normalizeCode(code), result.ticket, result.ticketExpiresInMs)
  }
  return result
}

// ── Actions ─────────────────────────────────
export async function verifyOwnership(code, ownershipToken, opts = {}) {
  const config = {
    ...(ownershipToken ? { headers: { 'X-Ownership-Token': String(ownershipToken) } } : {}),
    ...(opts?.signal ? { signal: opts.signal } : {}),
    timeout: opts?.timeout || 3500,
  }
  const { data } = await API.get(`/api/transfer/${normalizeCode(code)}/verify-ownership`, config)
  return unwrapResponse(data)
}

export async function extendTransfer(code, ownershipToken, minutes = 10) {
  const config = ownershipToken
    ? { headers: { 'X-Ownership-Token': String(ownershipToken) } }
    : {}
  const { data } = await API.post(`/api/transfer/${normalizeCode(code)}/extend`, { minutes }, config)
  return unwrapResponse(data)
}

export async function deleteTransfer(code, ownershipToken) {
  const config = ownershipToken
    ? { headers: { 'X-Ownership-Token': String(ownershipToken) } }
    : {}
  const { data } = await API.delete(`/api/transfer/${normalizeCode(code)}`, config)
  return unwrapResponse(data)
}

export async function updateTransferNearby(code, nearbyVisible, ownershipToken) {
  const config = ownershipToken
    ? { headers: { 'X-Ownership-Token': String(ownershipToken) } }
    : {}
  const { data } = await API.patch(`/api/transfer/${normalizeCode(code)}/nearby`, { nearbyVisible }, config)
  return unwrapResponse(data)
}

// ── Nearby ──────────────────────────────────
export async function getNearbyDevices(socketId) {
  const safeSocketId = String(socketId || '').trim()
  const path = safeSocketId
    ? `/api/nearby?socketId=${encodeURIComponent(safeSocketId)}`
    : '/api/nearby'
  const { data } = await API.get(path)
  return unwrapResponse(data)
}

// ── Download ────────────────────────────────
export function getDownloadUrl(code, password, claimantToken, ownershipToken, downloadSessionId) {
  let url = buildBackendUrl(`/api/download/${normalizeCode(code)}`)
  url = appendPasswordQuery(url, password, code)
  url = appendClaimantTokenQuery(url, claimantToken)
  if (ownershipToken) {
    url += (url.includes('?') ? '&' : '?') + `ownershipToken=${encodeURIComponent(ownershipToken)}`
  }
  if (downloadSessionId) {
    url += (url.includes('?') ? '&' : '?') + `downloadSessionId=${encodeURIComponent(downloadSessionId)}`
  }
  return url
}

export function getSingleDownloadUrl(code, index, password, claimantToken, ownershipToken, downloadSessionId) {
  const safeIndex = Number(index)
  let url = buildBackendUrl(`/api/download/${normalizeCode(code)}/single/${Number.isInteger(safeIndex) ? safeIndex : 0}`)
  url = appendPasswordQuery(url, password, code)
  url = appendClaimantTokenQuery(url, claimantToken)
  if (ownershipToken) {
    url += (url.includes('?') ? '&' : '?') + `ownershipToken=${encodeURIComponent(ownershipToken)}`
  }
  if (downloadSessionId) {
    url += (url.includes('?') ? '&' : '?') + `downloadSessionId=${encodeURIComponent(downloadSessionId)}`
  }
  return url
}

export function downloadFile(code, password, claimantToken, ownershipToken, downloadSessionId) {
  window.location.href = getDownloadUrl(code, password, claimantToken, ownershipToken, downloadSessionId)
}

export function downloadSingleFile(code, fileIndex, password, claimantToken, ownershipToken, downloadSessionId) {
  window.location.href = getSingleDownloadUrl(code, fileIndex, password, claimantToken, ownershipToken, downloadSessionId)
}

export function previewUrl(code, index, password, claimantToken, ownershipToken) {
  const safeIndex = Number(index)
  let url = buildBackendUrl(`/api/download/${normalizeCode(code)}/preview/${Number.isInteger(safeIndex) ? safeIndex : 0}`)
  url = appendPasswordQuery(url, password, code)
  url = appendClaimantTokenQuery(url, claimantToken)
  if (ownershipToken) {
    url += (url.includes('?') ? '&' : '?') + `ownershipToken=${encodeURIComponent(ownershipToken)}`
  }
  return url
}

export function reportClientError(error, info) {
  const payload = {
    message: error?.message || String(error),
    stack: error?.stack || null,
    componentStack: info?.componentStack || null,
    url: typeof window !== 'undefined' ? window.location.href : '',
  }
  
  const url = `${baseURL}/api/client-error`
  if (typeof fetch === 'function') {
    try {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {})
      return
    } catch (e) {
      // fallback to axios post
    }
  }
  
  API.post('/api/client-error', payload).catch(() => {})
}
