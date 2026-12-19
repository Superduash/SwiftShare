import axios from 'axios'

import { resolveBackendUrl } from '../config/env'

const API_BASE = resolveBackendUrl()

const TOKEN_KEY = 'swiftshare_admin_token'

// The admin stays signed in on this browser (localStorage) until the session
// expires on the server or they sign out.
export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAdminToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage blocked: the session lasts for this page only
  }
}

export function clearAdminToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
}

// 60s covers a Render free-tier cold start (the server sleeps when idle).
const adminClient = axios.create({
  baseURL: `${API_BASE}/api/admin`,
  timeout: 60000,
})

adminClient.interceptors.request.use((config) => {
  const token = getAdminToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auto-logout on 401 (except for /login itself)
adminClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = String(error.config?.url || '')
    if (error.response?.status === 401 && !reqUrl.includes('/login')) {
      clearAdminToken()
      window.dispatchEvent(new CustomEvent('swiftshare:admin-unauthorized'))
    }
    return Promise.reject(error)
  }
)

export async function adminLogin(username, password, totpCode = '') {
  const payload = { username, password }
  if (totpCode) {
    payload.totpCode = String(totpCode).trim()
  }
  const res = await adminClient.post('/login', payload)
  if (res.data?.token) {
    setAdminToken(res.data.token)
  }
  return res.data
}

export async function fetch2FAStatus() {
  const res = await adminClient.get('/2fa/status')
  return res.data
}

export async function setup2FA(password) {
  const res = await adminClient.post('/2fa/setup', { password: String(password || '') })
  return res.data
}

export async function verify2FA(token) {
  const res = await adminClient.post('/2fa/verify', { token: String(token).trim() })
  return res.data
}

export async function disable2FA(payload = {}) {
  const res = await adminClient.post('/2fa/disable', payload)
  return res.data
}

export async function regenerateBackupCodes(payload = {}) {
  const res = await adminClient.post('/2fa/backup-codes/regenerate', payload)
  return res.data
}

// Also renews the session: the server sends a fresh token when the current
// one is getting old, so an admin who keeps using the panel never gets logged out.
export async function checkAdminSession() {
  const res = await adminClient.get('/session')
  if (res.data?.token) setAdminToken(res.data.token)
  return res.data
}

export async function adminLogout() {
  try {
    await adminClient.post('/logout')
  } finally {
    clearAdminToken()
  }
}

export async function adminLogoutAll() {
  try {
    await adminClient.post('/logout-all')
  } finally {
    clearAdminToken()
  }
}

export async function fetchOverview(range = '7d') {
  const res = await adminClient.get(`/overview?range=${range}`)
  return res.data
}

export async function fetchTimeseries(metric = 'pageviews', range = '7d') {
  const res = await adminClient.get(`/timeseries?metric=${metric}&range=${range}`)
  return res.data
}

export async function fetchTrafficPages(range = '7d') {
  const res = await adminClient.get(`/traffic/pages?range=${range}`)
  return res.data
}

export async function fetchTrafficSources(range = '7d') {
  const res = await adminClient.get(`/traffic/sources?range=${range}`)
  return res.data
}

export async function fetchTrafficCountries(range = '7d') {
  const res = await adminClient.get(`/traffic/countries?range=${range}`)
  return res.data
}

export async function fetchTrafficDevices(range = '7d') {
  const res = await adminClient.get(`/traffic/devices?range=${range}`)
  return res.data
}

export async function fetchTrafficHours(range = '7d') {
  const res = await adminClient.get(`/traffic/hours?range=${range}`)
  return res.data
}

export async function fetchTrafficCrawlers(range = '7d') {
  const res = await adminClient.get(`/traffic/crawlers?range=${range}`)
  return res.data
}

export async function fetchFunnel(range = '7d') {
  const res = await adminClient.get(`/funnel?range=${range}`)
  return res.data
}

export async function fetchBreakdowns(range = '7d') {
  const res = await adminClient.get(`/breakdowns?range=${range}`)
  return res.data
}

export async function fetchTransfers(params = {}) {
  const query = new URLSearchParams()
  if (params.page) query.set('page', params.page)
  if (params.limit) query.set('limit', params.limit)
  if (params.status) query.set('status', params.status)
  if (params.burn) query.set('burn', params.burn)
  if (params.password) query.set('password', params.password)
  if (params.search) query.set('search', params.search)
  if (params.sort) query.set('sort', params.sort)

  const res = await adminClient.get(`/transfers?${query.toString()}`)
  return res.data
}

export async function fetchTransferDetails(code) {
  const res = await adminClient.get(`/transfers/${encodeURIComponent(code)}`)
  return res.data
}

export async function expireTransfer(code) {
  const res = await adminClient.post(`/transfers/${encodeURIComponent(code)}/expire`, { confirm: 'EXPIRE' })
  return res.data
}

export async function fetchSystemHealth() {
  const res = await adminClient.get('/system')
  return res.data
}

export async function fetchAuditLogs(action = '') {
  const res = await adminClient.get('/audit', { params: action ? { action } : {} })
  return res.data
}

// Downloads a CSV with the Authorization header (the token never goes in a URL).
export async function downloadExport(type = 'summary', range = '7d') {
  const res = await adminClient.get('/export', {
    params: { type, range },
    responseType: 'blob',
    timeout: 120000,
  })
  const disposition = String(res.headers?.['content-disposition'] || '')
  const match = /filename="?([^"]+)"?/i.exec(disposition)
  const filename = match ? match[1] : `swiftshare-${type}-${range}.csv`
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
