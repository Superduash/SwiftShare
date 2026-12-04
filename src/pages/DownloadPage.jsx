import React, { useEffect, useRef, useState, useCallback, lazy, Suspense, useMemo } from 'react'
import { Navigate, useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, CheckCircle2, Lock, Eye, EyeOff, ShieldX, XCircle, Clock, Flame, RefreshCw, Copy, Share2, AlertTriangle } from 'lucide-react'
import { Helmet } from 'react-helmet-async'
import Spinner from '../components/Spinner'
import toast from 'react-hot-toast'
import { useSocket } from '../context/SocketContext'
import { getFileMetadataOutcome, previewUrl, verifyPassword, downloadSingleFile, getTextContent, getSingleDownloadUrl } from '../services/api'
import { smartDownload } from '../utils/download'
import {
  saveTransfer,
  updateTransferStatus,
  getSettings,
  getCachedTransfer,
  saveCachedTransfer,
  removeCachedTransfer,
  mergeTransferData,
} from '../utils/storage'

import { savePasswordSession, getPasswordSession } from '../utils/passwordSession'
import { formatBytes } from '../utils/format'
import { playDownloadSuccess } from '../utils/sound'
import CountdownRing from '../components/CountdownRing'
import FileCard from '../components/FileCard'
import TransferReceipt from '../components/TransferReceipt'
import DownloadChoiceModal from '../components/DownloadChoiceModal'
import SeparateDownloadsModal from '../components/SeparateDownloadsModal'
import { shareOrCopy, copyFileToClipboard, isImageFile, isTextFile } from '../utils/clipboard'
import ErrorState from '../components/ErrorState'
import StatusBanner from '../components/StatusBanner'
import SharedTextDisplay from '../components/SharedTextDisplay'
import ContextMenu from '../components/ContextMenu'
import SecurityInfoCard from '../components/SecurityInfoCard'
import { useSeo } from '../hooks/useSeo'
import { hashClaimantToken, announceLocalBurnClaim } from '../utils/burnClaim'

const FilePreviewModal = lazy(() =>
  import('../components/FilePreviewModal').catch(() => ({ default: () => null }))
)

const REQUEST_STATE = {
  IDLE: 'idle',
  LOADING: 'loading',
  RETRYING: 'retrying',
  SUCCESS: 'success',
  FAILED: 'failed',
}

const listVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04, delayChildren: 0.1 } }
}

const RETRY_DELAY_MS = 3000
const MAX_AUTO_RETRIES = 5

export default function DownloadPage() {
  const { code } = useParams()
  const normalizedCode = String(code || '').trim().toUpperCase()

  useSeo({
    title: 'Download Transfer',
    description: 'Direct file download on SwiftShare.',
    noindex: true,
  })

  const navigate = useNavigate()
  const location = useLocation()
  const navState = location.state?.transferData || null
  const { socket, joinRoom, leaveRoom, rejoinRoom } = useSocket()

  const initialCachedTransfer = getCachedTransfer(normalizedCode)

  const [meta, setMeta] = useState(initialCachedTransfer)
  const [claimantToken] = useState(() => {
    const key = `swiftshare:claimant:${normalizedCode}`
    let token = sessionStorage.getItem(key)
    if (!token) {
      token = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
      sessionStorage.setItem(key, token)
    }
    return token
  })
  const [secondsRemaining, setSecondsRemaining] = useState(() => {
    if (initialCachedTransfer?.expiresAt) {
      return Math.max(0, Math.ceil((new Date(initialCachedTransfer.expiresAt).getTime() - Date.now()) / 1000))
    }
    const cachedSeconds = Number(initialCachedTransfer?.secondsRemaining)
    if (Number.isFinite(cachedSeconds) && cachedSeconds >= 0) return cachedSeconds
    return 0
  })
  const [totalSeconds, setTotalSeconds] = useState(() => {
    if (initialCachedTransfer?.expiresAt && initialCachedTransfer?.createdAt) {
      const span = Math.ceil((new Date(initialCachedTransfer.expiresAt).getTime() - new Date(initialCachedTransfer.createdAt).getTime()) / 1000)
      return Math.max(span, 60)
    }
    return 600
  })
  const [requestState, setRequestState] = useState(() => {
    if (initialCachedTransfer) {
      if (initialCachedTransfer.burnAfterDownload) {
        return REQUEST_STATE.LOADING
      }
      return REQUEST_STATE.SUCCESS
    }
    return REQUEST_STATE.IDLE
  })
  const [requestError, setRequestError] = useState(null)
  const [retryAttempt, setRetryAttempt] = useState(0)
  const [downloading, setDownloading] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [needsPassword, setNeedsPassword] = useState(Boolean(initialCachedTransfer?.passwordProtected))
  const [passwordVerified, setPasswordVerified] = useState(false)
  const [password, setPassword] = useState('')
  const [showDownloadChoiceModal, setShowDownloadChoiceModal] = useState(false)
  const [separateModal, setSeparateModal] = useState({ open: false, afterBulk: false })
  const sessionIdRef = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : 'sess_' + Math.random().toString(36).substring(2) + Date.now().toString(36)
  )
  const [showPassword, setShowPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [transferStatus, setTransferStatus] = useState(initialCachedTransfer?.status || 'ACTIVE')
  const [previewFile, setPreviewFile] = useState(null)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [receipt, setReceipt] = useState(null)
  const [textContent, setTextContent] = useState(null)
  const [textLoading, setTextLoading] = useState(false)
  const [contextMenu, setContextMenu] = useState({ open: false, x: 0, y: 0, index: null })
  const [burnClaimed, setBurnClaimed] = useState(false)
  
  const verifiedPasswordRef = useRef('')
  const downloadingRef = useRef(false)
  const mountedRef = useRef(true)

  const terminalStatus = String(transferStatus || meta?.status || '').toUpperCase()
  const isUnavailable = terminalStatus === 'CANCELLED' || terminalStatus === 'DELETED' || terminalStatus === 'EXPIRED' || terminalStatus === 'CONSUMED'
  const canDownload = !isUnavailable && (!needsPassword || passwordVerified)
  const metaRef = useRef(initialCachedTransfer)
  const transferStatusRef = useRef(initialCachedTransfer?.status || 'ACTIVE')
  const downloadedAnyRef = useRef(false)
  const burnFinalizeRequestedRef = useRef(false)
  const requestInFlightRef = useRef(false)
  const clockOffsetRef = useRef(0)
  const requestTokenRef = useRef(0)
  const retryTimerRef = useRef(null)
  const terminalNavigatedRef = useRef(false)
  const isUnloadingRef = useRef(false)

  useEffect(() => {
    return () => { mountedRef.current = false }
  }, [])
  useEffect(() => { metaRef.current = meta }, [meta])
  useEffect(() => { transferStatusRef.current = transferStatus }, [transferStatus])

  // Load session password.
  useEffect(() => {
    const sessionPassword = getPasswordSession(normalizedCode)
    if (sessionPassword && needsPassword) {
      verifiedPasswordRef.current = sessionPassword
      setPasswordVerified(true)
      setNeedsPassword(false)
    }
  }, [normalizedCode, needsPassword])

  const finalizeBurnSessionIfNeeded = useCallback(async () => {
    if (burnFinalizeRequestedRef.current) return

    const transfer = metaRef.current
    if (!transfer?.burnAfterDownload) return
    if (!downloadedAnyRef.current) return

    const status = String(transferStatusRef.current || transfer?.status || '').toUpperCase()
    if (status === 'DELETED' || status === 'CANCELLED' || status === 'EXPIRED') return

    burnFinalizeRequestedRef.current = true
    try {
      // Use navigator.sendBeacon for more reliable delivery during unmount
      const url = `${import.meta.env.VITE_API_URL || window.location.origin}/api/transfer/${normalizedCode}/burn-finalize`
      navigator.sendBeacon(url, new Blob([JSON.stringify({})], { type: 'application/json' }))
      
      // Fallback/parallel fetch with keepalive for environments where beacon fails or headers are needed
      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Claimant-Token': claimantToken || ''
        },
        keepalive: true
      }).catch(() => {})
      
      updateTransferStatus(normalizedCode, 'DELETED')
    } catch {
      // Cleanup service will finalize stale claimed sessions if this request fails during tab close.
    }
  }, [normalizedCode, updateTransferStatus, claimantToken])

  // Genuinely ending session detection (React Router navigation vs Refresh)
  useEffect(() => {
    const handleBeforeUnload = () => {
      isUnloadingRef.current = true
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      
      // If we are unmounting but NOT unloading the browser document, 
      // it means the user clicked a link to navigate away (e.g. to Home).
      // We finalize immediately without waiting 15 seconds.
      if (!isUnloadingRef.current) {
        finalizeBurnSessionIfNeeded()
      }
    }
  }, [finalizeBurnSessionIfNeeded])

  useEffect(() => {
    verifiedPasswordRef.current = ''
    setPassword('')
    setPasswordVerified(false)
    setPasswordError('')
  }, [normalizedCode])

  useEffect(() => {
    downloadingRef.current = downloading
  }, [downloading])

  const patchCachedTransfer = useCallback((patch) => {
    setMeta((prev) => {
      const merged = mergeTransferData(prev, patch)
      if (!merged) return prev

      metaRef.current = merged
      const persisted = saveCachedTransfer(normalizedCode, merged) || merged
      saveTransfer({
        code: normalizedCode,
        filename: persisted?.files?.[0]?.name || normalizedCode,
        isSender: false,
        status: persisted?.status,
        expiresAt: persisted?.expiresAt,
        createdAt: persisted?.createdAt,
        files: persisted?.files,
        transfer: persisted,
      })

      return persisted
    })
  }, [normalizedCode])

  const applyTransferSnapshot = useCallback((incoming, options = {}) => {
    const { persist = true } = options
    if (!incoming) return null

    const merged = mergeTransferData(metaRef.current, incoming)
    if (!merged) return null

    metaRef.current = merged
    setMeta(merged)

    // Keep expiration timer in sync.
    if (merged.expiresAt) {
      const calculated = Math.max(0, Math.ceil((new Date(merged.expiresAt).getTime() - Date.now()) / 1000))
      setSecondsRemaining(calculated)
    } else {
      const directSeconds = Number(merged.secondsRemaining)
      if (Number.isFinite(directSeconds) && directSeconds >= 0) {
        setSecondsRemaining(directSeconds)
      }
    }

    const sessionDuration = merged.expiresAt && merged.createdAt
      ? Math.ceil((new Date(merged.expiresAt).getTime() - new Date(merged.createdAt).getTime()) / 1000)
      : 600
    setTotalSeconds(Math.max(sessionDuration, 60))

    setNeedsPassword(Boolean(merged.passwordProtected))
    if (merged.status) {
      setTransferStatus(merged.status)
    }

    const firstFile = merged?.files?.[0]
    const firstFileType = String(firstFile?.mimeType || firstFile?.type || '').toLowerCase()

    if (persist) {
      const persisted = saveCachedTransfer(normalizedCode, merged) || merged
      saveTransfer({
        code: normalizedCode,
        filename: persisted?.files?.[0]?.name || normalizedCode,
        isSender: false,
        status: persisted?.status,
        expiresAt: persisted?.expiresAt,
        createdAt: persisted?.createdAt,
        files: persisted?.files,
        transfer: persisted,
      })
    }

    return merged
  }, [normalizedCode])

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  const loadMetadata = useCallback(async () => {
    if (!normalizedCode || requestInFlightRef.current) return

    requestInFlightRef.current = true
    clearRetryTimer()
    const requestToken = ++requestTokenRef.current

    setRequestState(REQUEST_STATE.LOADING)
    setRequestError(null)

    // Force React to paint the loading state before firing the request
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    const startTime = Date.now()

    try {
      const requestConfig = { timeout: 45000, noRetry: true }
      const headers = {}
      if (verifiedPasswordRef.current) headers['X-Transfer-Password'] = verifiedPasswordRef.current
      if (claimantToken) headers['X-Claimant-Token'] = claimantToken
      if (Object.keys(headers).length) requestConfig.headers = headers
      const outcome = await getFileMetadataOutcome(normalizedCode, requestConfig)

      // Guarantee Minimum Visible Duration (MVD) to prevent flashing
      const elapsed = Date.now() - startTime
      if (elapsed < 350) {
        await new Promise(r => setTimeout(r, 350 - elapsed))
      }

      if (!mountedRef.current || requestToken !== requestTokenRef.current) return

      if (outcome.ok) {
        const data = outcome.data
        const status = String(data?.status || '').toUpperCase()
        
        // CLAIMED: burn transfer has an active claimant — never render content
        if (status === 'CLAIMED') {
          removeCachedTransfer(normalizedCode)
          setBurnClaimed(true)
          return
        }
        
        // FIX: Handle CONSUMED state - burn transfer already downloaded
        if (status === 'CONSUMED') {
          updateTransferStatus(normalizedCode, 'CONSUMED')
          // For the owner who downloaded it, show success state
          if (data?.burnAfterDownload) {
            setDownloaded(true)
            setTransferStatus('CONSUMED')
            applyTransferSnapshot(data, { persist: true })
            return
          }
          removeCachedTransfer(normalizedCode)
          navigate('/expired?reason=burned', { replace: true })
          return
        }
        
        if (status === 'EXPIRED' || status === 'CANCELLED' || status === 'DELETED') {
          updateTransferStatus(normalizedCode, status)
          removeCachedTransfer(normalizedCode)
          const reason = status === 'DELETED' ? 'burned' : status.toLowerCase()
          navigate(`/expired?reason=${reason}`, { replace: true })
          return
        }

        applyTransferSnapshot(data, { persist: true })
        // Load text content immediately if inlined.
        if (data?.text?.content) {
          setTextContent(data.text.content)
          setTextLoading(false)
        }
        setRetryAttempt(0)
        setRequestError(null)
        setRequestState(REQUEST_STATE.SUCCESS)
        return
      }

      if (outcome.type === 'SERVER') {
        const errCode = outcome.errorCode || 'SERVER_ERROR'
        if (errCode === 'TRANSFER_EXPIRED') {
          updateTransferStatus(normalizedCode, 'EXPIRED')
          removeCachedTransfer(normalizedCode)
          navigate('/expired?reason=expired', { replace: true })
          return
        }
        if (errCode === 'BURN_TRANSFER_CLAIMED') {
          // Backend denied access — competing user. Show wall, never set meta.
          removeCachedTransfer(normalizedCode)
          setBurnClaimed(true)
          return
        }
        if (errCode === 'ALREADY_DOWNLOADED') {
          updateTransferStatus(normalizedCode, 'DELETED')
          removeCachedTransfer(normalizedCode)
          navigate('/expired?reason=burned', { replace: true })
          return
        }
        if (errCode === 'TRANSFER_NOT_FOUND') {
          removeCachedTransfer(normalizedCode)
          navigate('/expired?reason=notfound', { replace: true })
          return
        }

        setRequestError(errCode)
        setRequestState(REQUEST_STATE.FAILED)
        return
      }

      if (outcome.type === 'EMPTY_RESPONSE') {
        setRequestError('EMPTY_RESPONSE')
        setRequestState(REQUEST_STATE.FAILED)
        return
      }

      if (outcome.type === 'TIMEOUT') {
        setRequestError('TIMEOUT_ERROR')
        setRequestState(REQUEST_STATE.RETRYING)
        return
      }

      setRequestError('NETWORK_ERROR')
      setRequestState(REQUEST_STATE.RETRYING)
    } finally {
      if (requestToken === requestTokenRef.current) {
        requestInFlightRef.current = false
      }
    }
  }, [normalizedCode, applyTransferSnapshot, navigate, clearRetryTimer])

  // Fetch metadata
  useEffect(() => {
    if (!normalizedCode) return

    const navStateCode = String(navState?.code || '').trim().toUpperCase()
    const navTransfer = navState && navStateCode === normalizedCode
      ? { ...navState, code: normalizedCode }
      : null

    const cachedTransfer = getCachedTransfer(normalizedCode)
    const seed = mergeTransferData(cachedTransfer, navTransfer)

    if (seed) {
      setRequestError(null)
      if (!seed.burnAfterDownload) {
        setRequestState(REQUEST_STATE.SUCCESS)
      }
      applyTransferSnapshot(seed, { persist: !seed.burnAfterDownload })
      if (seed?.text?.content && !seed.burnAfterDownload) {
        setTextContent(seed.text.content)
        setTextLoading(false)
      }
    }

    const hasUsableCache = Boolean(seed && Array.isArray(seed.files) && seed.files.length > 0 && !seed.burnAfterDownload)

    if (hasUsableCache) {
      return
    }

    setRetryAttempt(0)
    void loadMetadata()
  }, [normalizedCode, navState, applyTransferSnapshot, loadMetadata])

  // Retry transient connection failures.
  useEffect(() => {
    if (requestState !== REQUEST_STATE.RETRYING) return

    if (retryAttempt >= MAX_AUTO_RETRIES) {
      setRequestState(REQUEST_STATE.FAILED)
      return
    }

    clearRetryTimer()
    retryTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return
      setRetryAttempt((prev) => prev + 1)
      void loadMetadata()
    }, RETRY_DELAY_MS)

    return () => {
      clearRetryTimer()
    }
  }, [requestState, retryAttempt, clearRetryTimer, loadMetadata])

  useEffect(() => {
    return () => {
      clearRetryTimer()
    }
  }, [clearRetryTimer])

  const [transferAlreadyOpen, setTransferAlreadyOpen] = useState(false)
  const isBurnClaimedRef = useRef(sessionStorage.getItem(`swiftshare:claimed:${normalizedCode}`) === 'true')

  useEffect(() => {
    if (!normalizedCode || !meta?.burnAfterDownload) return
    
    const channel = new BroadcastChannel(`swiftshare:burn:${normalizedCode}`)
    
    channel.onmessage = (e) => {
      if (e.data === 'ping') {
        if (isBurnClaimedRef.current) channel.postMessage('pong')
      } else if (e.data === 'pong') {
        setTransferAlreadyOpen(true)
      } else if (e.data === 'claimed') {
        isBurnClaimedRef.current = true
        channel.postMessage('ping')
      }
    }

    if (isBurnClaimedRef.current) {
      channel.postMessage('ping')
    }

    return () => channel.close()
  }, [normalizedCode, meta?.burnAfterDownload])

  // Socket
  useEffect(() => {
    if (!socket || !normalizedCode) return

    // Silent reconnect handler.
    const connectRoom = async () => {
      try {
        const ack = await rejoinRoom(normalizedCode)
        if (ack?.ok && Number(ack.secondsRemaining) > 0) {
          socket.emit('register-claimant', { code: normalizedCode, claimantToken }, (res) => {
            if (res && !res.ok && res.error === 'already_claimed') {
              setBurnClaimed(true)
            }
          })
          return
        }
      } catch {}

      socket.emit('register-claimant', { code: normalizedCode, claimantToken }, (res) => {
        if (res && !res.ok && res.error === 'already_claimed') {
          setBurnClaimed(true)
        }
      })
    }

    connectRoom()
    
    // Single source of truth: calculate from expiresAt every second
    const timerRef = { current: null }
    timerRef.current = setInterval(() => {
      const currentMeta = metaRef.current
      if (currentMeta?.expiresAt) {
        const seconds = Math.max(0, Math.ceil((new Date(currentMeta.expiresAt).getTime() - (Date.now() + clockOffsetRef.current)) / 1000))
        setSecondsRemaining(seconds)
      }
    }, 1000)
    
    const onExpired = () => {
      setTransferStatus('EXPIRED')
      patchCachedTransfer({ status: 'EXPIRED' })
    }
    const onCountdownTick = ({ secondsRemaining: syncedSeconds, serverTime } = {}) => {
      if (Number.isFinite(Number(serverTime))) {
        clockOffsetRef.current = Number(serverTime) - Date.now()
      }
      if (Number.isFinite(Number(syncedSeconds))) {
        setSecondsRemaining(Math.max(0, Math.ceil(Number(syncedSeconds))))
      }
    }
    const onDownComplete = () => {
      if (metaRef.current?.burnAfterDownload) {
        downloadedAnyRef.current = true
      }
      if (!downloadingRef.current) return
      setDownloading(false)
      setDownloaded(true)
    }
    const onCancelled = () => {
      if (terminalNavigatedRef.current) return
      terminalNavigatedRef.current = true
      setTransferStatus('CANCELLED')
      patchCachedTransfer({ status: 'CANCELLED' })
      updateTransferStatus(normalizedCode, 'CANCELLED')
      navigate('/expired?reason=cancelled', { replace: true })
    }
    const onDeleted = ({ reason } = {}) => {
      if (terminalNavigatedRef.current) return
      setTransferStatus('DELETED')
      patchCachedTransfer({ status: 'DELETED' })
      updateTransferStatus(normalizedCode, 'DELETED')

      const isActiveClaimant = downloadedAnyRef.current || downloadingRef.current
      // Only show error if user hasn't downloaded and isn't currently downloading
      if (reason === 'burn' && !isActiveClaimant) {
        toast.error('This burn transfer has already been claimed.')
      }
      if (!isActiveClaimant) {
        terminalNavigatedRef.current = true
        navigate(reason === 'burn' ? '/expired?reason=burned' : '/expired?reason=deleted', { replace: true })
      }
    }
    const onClaimed = async (data) => {
      // This tab is the active claimant: ignore. The server only sends a hash
      // of the claimant's token (older servers sent the raw token).
      if (data?.claimantToken && data.claimantToken === claimantToken) return
      if (data?.claimantTokenHash && data.claimantTokenHash === await hashClaimantToken(claimantToken)) return

      // A competing user is on the page right now when another tab claims.
      // Show the hard wall without navigating or leaking any content.
      setBurnClaimed(true)
    }
    const onReceipt = (data) => setReceipt(data)

    const onSocketReconnected = () => {
      if (!mountedRef.current || !normalizedCode) return
      void loadMetadata()
    }
    window.addEventListener('swiftshare:socket-reconnected', onSocketReconnected)

    socket.on('connect', connectRoom)
    socket.on('transfer-expired', onExpired)
    socket.on('countdown-tick', onCountdownTick)
    socket.on('download-complete', onDownComplete)
    socket.on('transfer-cancelled', onCancelled)
    socket.on('transfer-deleted', onDeleted)
    socket.on('transfer-claimed', onClaimed)
    socket.on('transfer-receipt', onReceipt)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      socket.off('connect', connectRoom)
      socket.off('transfer-expired', onExpired)
      socket.off('countdown-tick', onCountdownTick)
      socket.off('download-complete', onDownComplete)
      socket.off('transfer-cancelled', onCancelled)
      socket.off('transfer-deleted', onDeleted)
      socket.off('transfer-claimed', onClaimed)
      socket.off('transfer-receipt', onReceipt)
      window.removeEventListener('swiftshare:socket-reconnected', onSocketReconnected)
      leaveRoom(normalizedCode)
    }
  }, [socket, normalizedCode, joinRoom, rejoinRoom, leaveRoom, navigate, patchCachedTransfer])

  // Password verification
  async function handlePasswordSubmit(e) {
    e?.preventDefault()
    if (!password.trim() || verifying) return

    if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
      setPasswordError('You appear to be offline. Please reconnect and try again.')
      toast.error('You appear to be offline. Reconnect to verify password.', { id: 'verify-offline' })
      return
    }

    setVerifying(true)
    setPasswordError('')

    try {
      const result = await verifyPassword(normalizedCode, password, { timeout: 4500 })
      if (result?.verified) {
        setPasswordVerified(true)
        verifiedPasswordRef.current = password
        // Save password session for 5 minutes
        savePasswordSession(normalizedCode, password)
        // File names stay hidden until the password is checked: reload them.
        void loadMetadata()
      }
    } catch (err) {
      const errCode = err?.response?.data?.error?.code
      const serverMessage = err?.response?.data?.error?.message
      if (errCode === 'INVALID_PASSWORD') {
        const message = serverMessage || 'Wrong password.'
        setPasswordError(message)
        toast.error(message, { id: 'invalid-password' })
      } else if (err?.response?.status === 429) {
        const message = serverMessage || 'Too many tries. Wait a few minutes and try again.'
        setPasswordError(message)
        toast.error(message, { id: 'rate-limited' })
      } else {
        setPasswordError('Verification failed. Please check your connection.')
        toast.error('Verification failed. Please try again.', { id: 'verify-failed' })
      }
    } finally {
      setVerifying(false)
    }
  }

  // Download
  const handleDownload = useCallback(async () => {
    if (downloading) return
    setDownloaded(false)
    setDownloading(true)

    let downloadSucceeded = false
    try {
      if (meta?.burnAfterDownload) {
        isBurnClaimedRef.current = true
        announceLocalBurnClaim(normalizedCode)
      }

      await smartDownload(normalizedCode, {
        originalName: meta?.files?.[0]?.name,
        password: verifiedPasswordRef.current || undefined,
        claimantToken,
        downloadSessionId: sessionIdRef.current,
      })

      downloadSucceeded = true
      downloadedAnyRef.current = true
      setDownloaded(true)

      const currentSettings = getSettings()

      // Trigger theme-colored confetti on success.
      let confettiModule = window._confettiModule
      if (!confettiModule) {
        try {
          confettiModule = await import('canvas-confetti')
          window._confettiModule = confettiModule
        } catch (e) {
          // Ignore import error
        }
      }
      
      if (currentSettings.confettiEnabled && !meta?.burnAfterDownload && confettiModule) {
        try {
          const confetti = confettiModule.default
          const themeColors = []
          const root = document.documentElement
          const accent = getComputedStyle(root).getPropertyValue('--accent').trim()
          const success = getComputedStyle(root).getPropertyValue('--success').trim()
          if (accent) themeColors.push(accent)
          if (success) themeColors.push(success)
          
          confetti({
            particleCount: 72,
            spread: 80,
            origin: { y: 0.6 },
            colors: themeColors.length ? themeColors : ['#E8634A', '#16A34A', '#0891B2'],
          })
        } catch (e) {
          // Fallback if chunk fails to load
        }
      }

      // Success sound
      if (currentSettings.soundEnabled) {
        playDownloadSuccess()
      }
    } catch {
      toast.error('Download failed. Please try again.')
    } finally {
      setDownloading(false)
    }
  }, [downloading, meta, normalizedCode, claimantToken])

  // Download all separate files
  const handleDownloadSeparate = useCallback(async () => {
    if (downloading) return

    // "One at a time" mode: every file gets its own click, which browsers never block.
    if (getSettings().multiDownloadMode === 'manual') {
      setSeparateModal({ open: true, afterBulk: false })
      return
    }

    setDownloaded(false)
    setDownloading(true)
    const toastId = toast.loading(`Preparing to download ${meta?.files?.length || 0} files...`)

    try {
      if (meta?.burnAfterDownload) {
        isBurnClaimedRef.current = true
        announceLocalBurnClaim(normalizedCode)
      }

      const pw = verifiedPasswordRef.current || undefined
      const total = meta?.files?.length || 0
      
      const triggerFileDownload = (url, filename) => {
        const isIos = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent || '')
        if (isIos) {
          const a = document.createElement('a')
          a.href = url
          a.download = filename || 'download'
          a.target = '_blank'
          document.body.appendChild(a)
          a.click()
          setTimeout(() => { try { document.body.removeChild(a) } catch {} }, 1500)
        } else {
          const iframe = document.createElement('iframe')
          iframe.style.display = 'none'
          iframe.src = url
          document.body.appendChild(iframe)
          setTimeout(() => {
            try { document.body.removeChild(iframe) } catch {}
          }, 60000)
        }
      }

      for (let i = 0; i < total; i++) {
        const file = meta.files[i]
        toast.loading(`Downloading ${i + 1} of ${total}: ${file.name || 'file'}`, { id: toastId })
        const url = getSingleDownloadUrl(normalizedCode, i, pw, claimantToken, undefined, sessionIdRef.current)

        triggerFileDownload(url, file.name || `file_${i + 1}`)

        if (i < total - 1) {
          await new Promise((resolve) => setTimeout(resolve, 700))
        }
      }

      toast.success((t) => (
        <span className="flex items-center gap-2 flex-wrap">
          <span>Started {total} downloads.</span>
          <button
            type="button"
            className="underline font-semibold"
            onClick={() => {
              toast.dismiss(t.id)
              setSeparateModal({ open: true, afterBulk: true })
            }}
          >
            Missing files?
          </button>
        </span>
      ), { id: toastId, duration: 10000 })
      downloadedAnyRef.current = true
      setDownloaded(true)

      const currentSettings = getSettings()
      if (currentSettings.soundEnabled) {
        playDownloadSuccess()
      }
    } catch (err) {
      console.error('Multi-file download error:', err)
      toast.error('Download failed. Please try again.', { id: toastId })
    } finally {
      setDownloading(false)
    }
  }, [downloading, meta?.files, meta?.burnAfterDownload, normalizedCode, claimantToken])

  const handleDownloadClick = useCallback(() => {
    if ((meta?.files?.length ?? 0) > 1) {
      setShowDownloadChoiceModal(true)
    } else {
      handleDownload()
    }
  }, [meta?.files?.length, handleDownload])

  // Space/Enter shortcut for download
  useEffect(() => {
    const onKey = (e) => {
      const activeTag = document.activeElement?.tagName
      if (['INPUT', 'TEXTAREA', 'BUTTON', 'A'].includes(activeTag)) return
      
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (canDownload && !downloading && !downloaded) {
          handleDownloadClick()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canDownload, downloading, downloaded, handleDownloadClick])

  // Per-file operations
  function handlePreview(index) {
    const file = meta?.files?.[index]
    if (file && meta?.burnAfterDownload && !isBurnClaimedRef.current) {
      // Opening a burn transfer's preview uses its one-time access.
      const ok = window.confirm('This transfer can be opened once. Previewing it now uses that access, and nobody else will be able to open it. Continue?')
      if (!ok) return
      isBurnClaimedRef.current = true
      sessionStorage.setItem(`swiftshare:claimed:${normalizedCode}`, 'true')
    }
    if (file) {
      setPreviewFile(file)
      setPreviewIndex(index)
    }
  }

  const handleDownloadSingle = useCallback((index) => {
    const pw = verifiedPasswordRef.current || undefined
    if (meta?.burnAfterDownload) {
      isBurnClaimedRef.current = true
      announceLocalBurnClaim(normalizedCode)
    }
    
    downloadSingleFile(normalizedCode, index, pw, claimantToken, undefined, sessionIdRef.current)
  }, [normalizedCode, claimantToken, meta?.burnAfterDownload])

  const receiverMenuItems = () => {
    if (contextMenu.index === null) return []
    const file = meta?.files?.[contextMenu.index]
    if (!file) return []
    const isImg = isImageFile(file)
    const isTxt = isTextFile(file)
    const copyLabel = isImg ? 'Copy image' : isTxt ? 'Copy file content' : 'Copy filename'
    const fileUrl = previewUrl(normalizedCode, contextMenu.index, verifiedPasswordRef.current, claimantToken)
    return [
      { icon: Eye, label: 'Preview', action: () => handlePreview(contextMenu.index) },
      { icon: Download, label: 'Download this file', action: () => handleDownloadSingle(contextMenu.index) },
      {
        icon: Copy,
        label: copyLabel,
        action: async () => {
          const res = await copyFileToClipboard(file, fileUrl)
          if (res?.success) {
            if (res.type === 'image') toast.success('Image copied to clipboard')
            else if (res.type === 'text') toast.success('File content copied to clipboard')
            else if (res.isFallback) toast.success('Copied filename (direct copy only supports images & text)')
            else toast.success('Filename copied')
          } else {
            toast.error('Failed to copy')
          }
        }
      },
    ]
  }

  // Check if this is a text share
  const isTextShare = meta?.files?.length === 1 && meta?.files?.[0]?.name?.endsWith('.txt')

  // Fetch text content when unlocked
  useEffect(() => {
    if (!isTextShare || (!passwordVerified && needsPassword) || textContent !== null) return

    async function fetchText() {
      setTextLoading(true)
      try {
        const password = needsPassword ? verifiedPasswordRef.current : undefined
        const result = await getTextContent(normalizedCode, password, undefined, claimantToken)
        setTextContent(result.content)
      } catch (err) {
        console.error('Failed to fetch text content:', err)
        toast.error('Failed to load text content')
      } finally {
        setTextLoading(false)
      }
    }

    fetchText()
  }, [isTextShare, passwordVerified, needsPassword, normalizedCode, textContent])

  async function handleTextUnlock(password) {
    try {
      const result = await verifyPassword(normalizedCode, password)
      if (result?.verified) {
        verifiedPasswordRef.current = password
        setPasswordVerified(true)
        setNeedsPassword(false)
        // Save password session for 5 minutes
        savePasswordSession(normalizedCode, password)
        toast.success('Text unlocked')
      }
    } catch (err) {
      const errCode = err?.response?.data?.error?.code
      if (errCode === 'INVALID_PASSWORD') {
        toast.error('The password entered is incorrect.')
      } else if (err?.response?.status === 429) {
        toast.error('Please wait before trying again.')
      } else {
        toast.error('Verification failed. Please try again.')
      }
      throw err
    }
  }

  // Retry handler for network/server errors (must be before conditional returns for hooks rules)
  const handleRetry = useCallback(async () => {
    setRetryAttempt(0)
    await loadMetadata()
  }, [loadMetadata])

  const memoizedFileList = useMemo(() => {
    return (meta?.files || []).map((f, i) => (
      <FileCard
        key={i}
        file={f}
        index={i}
        fileUrl={previewUrl(normalizedCode, i, verifiedPasswordRef.current, claimantToken)}
        showDownload={canDownload && (meta?.files?.length ?? 0) > 1}
        onPreview={(!needsPassword || passwordVerified) ? () => handlePreview(i) : undefined}
        onDownloadSingle={canDownload ? () => handleDownloadSingle(i) : undefined}
        onContextMenu={(e, idx, pos) => {
          if (needsPassword && !passwordVerified) return
          e.preventDefault()
          setContextMenu({ open: true, x: pos.x, y: pos.y, index: idx })
        }}
      />
    ))
  }, [meta?.files, canDownload, needsPassword, passwordVerified, setContextMenu, normalizedCode, claimantToken])

  const isInitialLoading = requestState === REQUEST_STATE.LOADING && (!meta || meta.burnAfterDownload)
  const isRetrying = requestState === REQUEST_STATE.RETRYING

  // Hard wall: render before loading skeleton so there is zero flicker.
  // burnClaimed is set the instant the backend returns 423 BURN_TRANSFER_CLAIMED.
  if (burnClaimed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="surface-card p-8 text-center max-w-sm w-full">
          <Flame size={32} className="mx-auto mb-4" style={{ color: 'var(--danger)' }} />
          <h2 className="text-xl font-bold font-display mb-2" style={{ color: 'var(--text)' }}>Transfer Unavailable</h2>
          <p className="text-sm" style={{ color: 'var(--text-3)' }}>
            This burn transfer has already been claimed by another device.
          </p>
        </div>
      </div>
    )
  }

  if (isInitialLoading) {
    return (
      <div className="min-h-screen">
        <div className="app-main-offset page-shell-narrow py-8 sm:py-10 space-y-4">
          <div className="shimmer-block h-6 w-1/3 rounded-xl mx-auto mb-6" />
          <div className="shimmer-block h-24 w-full rounded-2xl" />
          <div className="shimmer-block h-16 w-full rounded-xl" />
          <div className="shimmer-block h-16 w-full rounded-xl" />
          <div className="shimmer-block h-14 w-full rounded-xl mt-6" />
        </div>
      </div>
    )
  }

  if (requestState === REQUEST_STATE.FAILED && requestError) {
    return (
      <div className="min-h-screen">
        <div className="app-main-offset">
          <ErrorState
            code={requestError}
            onRetry={handleRetry}
            autoRetry={true}
          />
        </div>
      </div>
    )
  }

  if (isUnavailable) {
    return <Navigate to={`/expired?reason=${terminalStatus.toLowerCase()}`} replace />
  }

  if (transferAlreadyOpen) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="surface-card p-8 text-center max-w-sm w-full">
          <Flame size={32} className="mx-auto mb-4" style={{ color: 'var(--warning)' }} />
          <h2 className="text-xl font-bold font-display mb-2" style={{ color: 'var(--text)' }}>Transfer Already Open</h2>
          <p className="text-sm" style={{ color: 'var(--text-3)' }}>
            This burn transfer is currently open in another tab. Please return to the original window to download the files.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{meta?.files?.[0]?.name ? `Downloading ${meta.files[0].name}` : 'Downloading file'}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <Suspense fallback={null}>
        <FilePreviewModal
          open={!!previewFile}
          onClose={() => setPreviewFile(null)}
          file={previewFile}
          code={normalizedCode}
          fileIndex={previewIndex}
          onDownload={canDownload ? handleDownloadSingle : undefined}
          password={verifiedPasswordRef.current || undefined}
          passwordRequired={needsPassword && !passwordVerified}
          claimantToken={claimantToken}
        />
      </Suspense>

      <DownloadChoiceModal
        open={showDownloadChoiceModal}
        onClose={() => setShowDownloadChoiceModal(false)}
        filesCount={meta?.files?.length || 0}
        totalSize={meta?.totalSize || 0}
        isBurnMode={meta?.burnAfterDownload}
        onDownloadZip={handleDownload}
        onDownloadSeparate={handleDownloadSeparate}
      />

      <SeparateDownloadsModal
        open={separateModal.open}
        afterBulk={separateModal.afterBulk}
        onClose={() => setSeparateModal({ open: false, afterBulk: false })}
        files={meta?.files || []}
        onDownloadFile={handleDownloadSingle}
      />

      <main className="app-main-offset">
        <div className="page-shell-narrow py-8 sm:py-12">

          {/* Status banner */}
          <AnimatePresence>
            {isRetrying && (
              <StatusBanner
                key="retrying"
                tone="info"
                icon={RefreshCw}
                title="Trying again..."
                description="Retrying the metadata request."
                className="mb-4"
                action={
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={handleRetry}
                  >
                    Retry now
                  </button>
                }
              />
            )}
            {transferStatus === 'CANCELLED' && (
              <StatusBanner
                key="cancelled"
                tone="danger"
                icon={XCircle}
                title="This transfer has been cancelled by the sender"
                className="mb-4"
              />
            )}
            {transferStatus === 'CLAIMED' && (
              <StatusBanner
                key="claimed"
                tone="warning"
                icon={Flame}
                title="Burn session claimed — file will self-destruct after download"
                className="mb-4"
              />
            )}
            {transferStatus === 'EXPIRED' && !downloaded && (
              <StatusBanner
                key="expired"
                tone="warning"
                icon={Clock}
                title="This transfer has expired"
                className="mb-4"
              />
            )}
            {transferStatus === 'DELETED' && !downloaded && (
              <StatusBanner
                key="deleted"
                tone="danger"
                icon={Flame}
                title="This file has been deleted"
                className="mb-4"
              />
            )}
            {/* Expiry warning banners */}
            {!isUnavailable && !downloaded && secondsRemaining > 0 && secondsRemaining <= 60 && (
              <StatusBanner
                key="expiring-critical"
                tone="danger"
                icon={AlertTriangle}
                title={`Expires in ${secondsRemaining}s — download now!`}
                className="mb-4"
              />
            )}
            {!isUnavailable && !downloaded && secondsRemaining > 60 && secondsRemaining <= 300 && (
              <StatusBanner
                key="expiring-soon"
                tone="warning"
                icon={Clock}
                title={`Expires in ${Math.ceil(secondsRemaining / 60)} min — download soon`}
                className="mb-4"
              />
            )}
          </AnimatePresence>

          {/* Header */}
          <motion.div
            className="text-center mb-8"
            initial={{ y: 14 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl mb-1" style={{ color: 'var(--text)' }}>
              {downloaded ? 'Download Complete' : isUnavailable ? 'Transfer Unavailable' : 'Ready to download'}
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-3)' }}>
              {downloaded 
                ? 'Your files have been downloaded successfully.' 
                : meta?.senderDeviceName 
                  ? `From ${meta.senderDeviceName}` 
                  : `Code: ${normalizedCode}`}
            </p>
          </motion.div>

          {/* Transfer Info Panel */}
          {meta && !needsPassword && !isTextShare && (
            <motion.div 
              className="surface-card-flat p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-4)' }}>
                  From
                </p>
                <p className="text-sm font-medium mt-0.5 truncate" style={{ color: 'var(--text-2)' }}>
                  {meta.senderDeviceName || 'Unknown device'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-4)' }}>
                  Total size
                </p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-2)' }}>
                  {formatBytes(meta.totalSize || 0)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-4)' }}>
                  Files
                </p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-2)' }}>
                  {meta.fileCount || meta.files?.length || 0} file{(meta.fileCount || meta.files?.length) !== 1 ? 's' : ''}
                </p>
              </div>
              {meta.burnAfterDownload && (
                <div className="col-span-full flex items-center gap-1.5 pt-2 mt-1" style={{ borderTop: '1px solid var(--border)' }}>
                  <Flame size={12} style={{ color: 'var(--danger)' }} />
                  <span className="text-xs" style={{ color: 'var(--danger)' }}>
                    Burns after download — files auto-delete once you download
                  </span>
                </div>
              )}
            </motion.div>
          )}

          {/* Text Share Display or File cards */}
          {isTextShare ? (
            /* Show text content inline */
            <motion.div
              className="mb-6"
              initial={{ y: 6 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.1 }}
            >
              {textLoading ? (
                <div className="surface-card p-8 text-center">
                  <Spinner size={24} className="mx-auto mb-2" style={{ color: 'var(--accent)' }} />
                  <p className="text-sm" style={{ color: 'var(--text-3)' }}>Loading text...</p>
                </div>
              ) : (
                <SharedTextDisplay
                  textContent={textContent || ''}
                  title={meta?.files?.[0]?.name?.replace(/\.txt$/i, '') || 'Text Snippet'}
                  isPasswordProtected={needsPassword}
                  isUnlocked={passwordVerified || !needsPassword}
                  onUnlock={handleTextUnlock}
                  allowEdit={false}
                />
              )}
            </motion.div>
          ) : (
            /* Show files as cards */
            <motion.div
              className="space-y-2 mb-6"
              variants={listVariants}
              initial="hidden"
              animate="visible"
            >
              {memoizedFileList}
              <ContextMenu
                open={contextMenu.open}
                x={contextMenu.x}
                y={contextMenu.y}
                items={receiverMenuItems()}
                onClose={() => setContextMenu(prev => ({ ...prev, open: false }))}
              />
              {meta?.totalSize > 0 && (
                <p className="text-xs text-center" style={{ color: 'var(--text-4)' }}>
                  {meta?.files?.length || 0} file{(meta?.files?.length || 0) !== 1 ? 's' : ''} · {formatBytes(meta.totalSize)}
                </p>
              )}
            </motion.div>
          )}

          {/* Burn badge */}
          {meta?.burnAfterDownload && !isUnavailable && (
            <StatusBanner
              tone="warning"
              icon={Flame}
              title="Burn Mode Enabled"
              description="This transfer will be permanently removed after it is claimed."
              className="mb-4"
            />
          )}

          {/* Password gate */}
          {needsPassword && !passwordVerified && !downloaded && !isUnavailable && (
            <motion.div
              className="mb-6"
              initial={{ y: 6 }}
              animate={{ y: 0 }}
            >
              <div className="surface-card p-5">
                <div className="flex items-center gap-2 mb-1">
                  <Lock size={18} style={{ color: 'var(--accent)' }} />
                  <p className="text-sm font-semibold font-display" style={{ color: 'var(--text)' }}>
                    Password Required
                  </p>
                </div>
                <p className="text-xs mb-3" style={{ color: 'var(--text-3)' }}>
                  Enter the transfer password to continue.
                </p>
                <form onSubmit={handlePasswordSubmit}>
                  <div className="relative mb-3">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setPasswordError('') }}
                      placeholder="Enter password..."
                      maxLength={64}
                      autoFocus
                      aria-label="Transfer password"
                      aria-describedby={passwordError ? "password-error" : undefined}
                      className="w-full px-3 py-2.5 pr-10 rounded-xl text-sm outline-none transition-all"
                      style={{
                        background: 'var(--bg-sunken)',
                        border: `1.5px solid ${passwordError ? 'var(--danger)' : 'var(--border)'}`,
                        color: 'var(--text)',
                      }}
                      onFocus={(e) => { if (!passwordError) e.target.style.borderColor = 'var(--accent)' }}
                      onBlur={(e) => { if (!passwordError) e.target.style.borderColor = 'var(--border)' }}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 btn-eye-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword
                        ? <EyeOff size={16} />
                        : <Eye size={16} />
                      }
                    </button>
                  </div>
                  {passwordError && (
                    <div id="password-error" role="alert" className="flex items-center gap-1.5 mb-3">
                      <ShieldX size={14} style={{ color: 'var(--danger)' }} />
                      <p className="text-xs" style={{ color: 'var(--danger)' }}>{passwordError}</p>
                    </div>
                  )}
                  <button
                    type="submit"
                    className="btn-primary w-full text-sm"
                    disabled={!password.trim() || verifying}
                  >
                    {verifying ? <Spinner size={16} /> : <Lock size={16} />}
                    {verifying ? 'Verifying...' : 'Unlock'}
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {/* Countdown */}
          {!downloaded && !isUnavailable && (
            <div className="flex justify-center mb-6">
              <CountdownRing secondsRemaining={secondsRemaining} totalSeconds={totalSeconds} size={100} />
            </div>
          )}

          {/* Download */}
          <AnimatePresence mode="wait">
            {!downloaded ? (
              <motion.div key="download" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {isUnavailable ? null : (needsPassword && !passwordVerified) ? null : (
                  <>
                    {/* Security Info Card */}
                    <SecurityInfoCard 
                      burnAfterDownload={meta?.burnAfterDownload} 
                      passwordProtected={meta?.passwordProtected} 
                    />

                    {/* Download Button (with sticky mobile wrapper) */}
                    <div className="sticky-action-bar">
                      <button className="btn-primary w-full text-base mb-2 shadow-lg" onClick={handleDownloadClick} disabled={downloading}>
                        <Download size={18} />
                        {meta?.files?.length > 1
                          ? `Download All (${meta.files.length} files · ${formatBytes(meta.totalSize || 0)})`
                          : (() => {
                              const fileName = meta?.files?.[0]?.name || 'File';
                              const fileSize = formatBytes(meta?.files?.[0]?.size || meta?.files?.[0]?.fileSize || meta?.totalSize || 0);
                              const truncated = fileName.length > 35 
                                ? fileName.slice(0, 30) + '...' + (fileName.includes('.') ? fileName.split('.').pop() : '')
                                : fileName;
                              return `Download ${truncated} (${fileSize})`;
                            })()
                        }
                      </button>
                    </div>
                    {meta?.files?.length > 1 && (
                      <p className="text-[11px] text-center mb-4" style={{ color: 'var(--text-4)' }}>
                        Or download individual files using the ↓ buttons next to each file
                      </p>
                    )}
                    {!meta?.burnAfterDownload && (
                      <button
                        className="btn-ghost text-sm gap-2 w-full mb-6"
                        onClick={async () => {
                          const url = `${window.location.origin}/download/${normalizedCode}`
                          try {
                            const result = await shareOrCopy({ title: 'SwiftShare file', url })
                            if (result === 'copied') toast.success('Link copied to clipboard')
                          } catch {}
                        }}
                      >
                        <Share2 size={14} /> Forward to someone else
                      </button>
                    )}
                  </>
                )}
              </motion.div>
            ) : (
              <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <div className="text-center mb-6">
                  <motion.div
                    className="w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center"
                    style={{ background: 'var(--success-soft)' }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', damping: 12, delay: 0.2 }}
                  >
                    <CheckCircle2 size={32} style={{ color: 'var(--success)' }} />
                  </motion.div>
                </div>

                <TransferReceipt
                  code={normalizedCode}
                  files={meta?.files}
                  senderDevice={meta?.senderDeviceName}
                  totalSize={meta?.totalSize}
                  burnAfterDownload={meta?.burnAfterDownload}
                  receipt={receipt}
                  onDownloadSingle={canDownload ? handleDownloadSingle : undefined}
                  onDownloadAll={canDownload ? handleDownloadClick : undefined}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
