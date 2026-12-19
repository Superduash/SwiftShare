import React, { useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, useAnimate } from 'framer-motion'
import { ArrowRight, QrCode } from 'lucide-react'
import Spinner from '../components/Spinner'

import { getFileMetadataOutcome } from '../services/api'
import NearbyDevices from '../components/NearbyDevices'
import ErrorState from '../components/ErrorState'
import { saveTransfer } from '../utils/storage'
import { useSeo } from '../hooks/useSeo'
import { LIMITS } from '../content/site'
import Footer from '../components/Footer'

const CODE_LENGTH = LIMITS.codeLength

// The scanner only opens on tap, so it loads separately from the page.
const loadQrScanner = () => import('../components/QRScannerModal')
const QRScannerModal = lazy(loadQrScanner)
const JOIN_REQUEST_HARD_TIMEOUT_MS = 60000 // 60s for Render cold starts
const MAX_JOIN_RETRIES = 3
const JOIN_RETRY_DELAY_MS = 2000

export default function JoinPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const prefill = (params.get('code') || '').toUpperCase().replace(/[^0-9A-Za-z]/g, '').slice(0, CODE_LENGTH)

  const [chars, setChars] = useState(() => {
    const arr = Array(CODE_LENGTH).fill('')
    prefill.split('').forEach((c, i) => { arr[i] = c })
    return arr
  })

  const [scope, animate] = useAnimate()
  const codeString = chars.join('')

  useEffect(() => {
    if (codeString.length === 6) {
      animate(scope.current,
        { scale: [1, 1.04, 1] },
        { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }
      )
    }
  }, [codeString, animate, scope])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const qrModalUsed = useRef(false)
  if (qrModalOpen) qrModalUsed.current = true

  // Fetch the scanner while the page is idle so the first tap opens it at once.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500))
    idle(() => { loadQrScanner().catch(() => {}) })
  }, [])
  const inputRefs = useRef([])
  const submitInFlightRef = useRef(false)
  const mountedRef = useRef(true)

  const hasCameraSupport = typeof navigator !== 'undefined' && Boolean(
    navigator?.mediaDevices?.getUserMedia ||
    navigator?.getUserMedia ||
    navigator?.webkitGetUserMedia ||
    (typeof window !== 'undefined' && window.isSecureContext !== false)
  )

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Auto-focus first empty
  useEffect(() => {
    const firstEmpty = chars.findIndex(c => !c)
    if (firstEmpty >= 0) inputRefs.current[firstEmpty]?.focus()
  }, [])

  const handleSubmit = useCallback(async (rawCode) => {
    const normalizedCode = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '')
    if (normalizedCode.length < 6 || normalizedCode.length > 10 || submitInFlightRef.current) return

    submitInFlightRef.current = true
    setLoading(true)
    setError(null)

    // Force React to paint the loading state before firing the request
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
    const startTime = Date.now()

    try {
      let outcome = null
      for (let attempt = 0; attempt <= MAX_JOIN_RETRIES; attempt += 1) {
        let hardTimeoutId
        const timeoutFallback = new Promise((resolve) => {
          hardTimeoutId = window.setTimeout(() => {
            resolve({ ok: false, type: 'TIMEOUT' })
          }, JOIN_REQUEST_HARD_TIMEOUT_MS)
        })

        try {
          outcome = await Promise.race([
            getFileMetadataOutcome(normalizedCode, { timeout: 50000, noRetry: true }),
            timeoutFallback,
          ])
        } finally {
          window.clearTimeout(hardTimeoutId)
        }

        const isTransient = outcome?.type === 'TIMEOUT' || outcome?.type === 'NETWORK'
        if (outcome?.ok || !isTransient || attempt === MAX_JOIN_RETRIES) {
          break
        }

        await new Promise((resolve) => {
          window.setTimeout(resolve, JOIN_RETRY_DELAY_MS)
        })

        if (!mountedRef.current) return
      }

      // Guarantee Minimum Visible Duration (MVD) to prevent flashing
      const elapsed = Date.now() - startTime
      if (elapsed < 350) {
        await new Promise(r => setTimeout(r, 350 - elapsed))
      }

      if (!mountedRef.current) return

      if (outcome?.ok) {
        const data = outcome.data
        if (data?.status === 'CLAIMED') {
          navigate('/expired?reason=claimed', { replace: true })
          return
        }
        saveTransfer({
          code: normalizedCode,
          filename: data?.files?.[0]?.name || normalizedCode,
          isSender: false,
          role: 'receiver',
          status: data?.status,
          expiresAt: data?.expiresAt,
          createdAt: data?.createdAt,
          files: data?.files,
          transfer: { ...data, code: normalizedCode },
        })
        navigate(`/download/${normalizedCode}`, { state: { transferData: { ...data, code: normalizedCode } } })
        return
      }

      // Handle all error cases
      if (outcome?.type === 'SERVER') {
        const errCode = outcome.errorCode || 'SERVER_ERROR'
        if (errCode === 'TRANSFER_EXPIRED') {
          navigate('/expired?reason=expired', { replace: true })
          return
        }
        if (errCode === 'ALREADY_DOWNLOADED') {
          navigate('/expired?reason=burned', { replace: true })
          return
        }
        setError(errCode)
      } else if (outcome?.type === 'TIMEOUT') {
        setError('TIMEOUT_ERROR')
      } else if (outcome?.type === 'EMPTY_RESPONSE') {
        setError('EMPTY_RESPONSE')
      } else {
        setError('NETWORK_ERROR')
      }

      // Shake animation
      const el = document.getElementById('code-input-row')
      if (el) {
        el.classList.add('animate-shake')
        setTimeout(() => el.classList.remove('animate-shake'), 500)
      }
    } catch (err) {
      if (!mountedRef.current) return
      setError('SERVER_ERROR')
      const el = document.getElementById('code-input-row')
      if (el) {
        el.classList.add('animate-shake')
        setTimeout(() => el.classList.remove('animate-shake'), 500)
      }
    } finally {
      submitInFlightRef.current = false
      setLoading(false)
    }
  }, [navigate])

  // Auto-submit when complete
  useEffect(() => {
    if (chars.every(c => c) && chars.length === CODE_LENGTH) {
      void handleSubmit(chars.join(''))
    }
  }, [chars, handleSubmit])

  const handleScanQr = useCallback((scannedCode) => {
    setQrModalOpen(false)
    if (!scannedCode) return
    const cleanCode = String(scannedCode).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 10)
    if (cleanCode.length >= 6) {
      if (cleanCode.length === CODE_LENGTH) {
        const nextChars = cleanCode.split('')
        setChars(nextChars)
      }
      void handleSubmit(cleanCode)
    }
  }, [handleSubmit])

  function handlePaste(e) {
    e.preventDefault()
    const text = (e.clipboardData || window.clipboardData)?.getData('text') || ''
    const clean = text.toUpperCase().replace(/[^0-9A-Z]/g, '')
    if (!clean) return
    if (clean.length > CODE_LENGTH) {
      void handleSubmit(clean)
      return
    }
    const next = [...chars]
    clean.split('').slice(0, CODE_LENGTH).forEach((c, i) => {
      next[i] = c
    })
    setChars(next)
    const focusIdx = Math.min(clean.length, CODE_LENGTH - 1)
    inputRefs.current[focusIdx]?.focus()
  }

  function handleChange(idx, value) {
    const ch = value.toUpperCase().replace(/[^0-9A-Z]/g, '')
    if (!ch) return

    // Handle paste inside input change
    if (ch.length > 1) {
      if (ch.length > CODE_LENGTH) {
        void handleSubmit(ch)
        return
      }
      const pasted = ch.slice(0, CODE_LENGTH).split('')
      const next = [...chars]
      pasted.forEach((c, i) => {
        if (idx + i < CODE_LENGTH) next[idx + i] = c
      })
      setChars(next)
      const focusIdx = Math.min(idx + pasted.length, CODE_LENGTH - 1)
      inputRefs.current[focusIdx]?.focus()
      return
    }

    const next = [...chars]
    next[idx] = ch[0]
    setChars(next)
    if (idx < CODE_LENGTH - 1) inputRefs.current[idx + 1]?.focus()
  }

  function handleKeyDown(idx, e) {
    if (e.key === 'Backspace') {
      if (chars[idx]) {
        const next = [...chars]
        next[idx] = ''
        setChars(next)
      } else if (idx > 0) {
        const next = [...chars]
        next[idx - 1] = ''
        setChars(next)
        inputRefs.current[idx - 1]?.focus()
      }
    }
    if (e.key === 'Enter') {
      const code = chars.join('')
      if (code.length === CODE_LENGTH) void handleSubmit(code)
    }
  }

  useSeo({ path: '/join' })

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main className="app-main-offset flex-1">
        <div className="page-shell-narrow py-8 sm:py-14">
          {/* Header */}
          <motion.div
            className="text-center mb-8"
            initial={{ y: 14 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl mb-2" style={{ color: 'var(--text)' }}>
              Receive files
            </h1>
            <p className="text-sm sm:text-base" style={{ color: 'var(--text-3)' }}>
              Type the 6-digit code you were given, or open a transfer sent from your network.
            </p>
          </motion.div>

          {/* Primary Code Entry Card */}
          <motion.div
            className="surface-card p-6 sm:p-8 mb-8"
            initial={{ y: 10 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.08 }}
          >
            <div className="text-center mb-5">
              <span className="text-sm font-semibold block" style={{ color: 'var(--text-2)' }}>
                6-digit code
              </span>
            </div>

            {/* OTP Input */}
            <div
              ref={scope}
              id="code-input-row"
              className="flex justify-center items-center gap-1.5 sm:gap-3 mb-4 w-full max-w-sm mx-auto px-1"
            >
              {chars.map((ch, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  maxLength={CODE_LENGTH}
                  value={ch}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={handlePaste}
                  onFocus={(e) => e.target.select()}
                  className="w-11 sm:w-14 h-14 sm:h-16 flex-1 max-w-[56px] text-center font-mono font-extrabold text-2xl sm:text-3xl rounded-xl sm:rounded-2xl outline-none transition-all duration-150 cursor-text uppercase"
                  style={{
                    background: 'var(--code-char-bg)',
                    border: `2px solid ${ch ? 'var(--accent)' : error ? 'var(--danger)' : 'var(--code-char-border)'}`,
                    color: 'var(--accent)',
                    caretColor: 'var(--accent)',
                    boxShadow: ch ? '0 0 14px var(--accent-glow)' : '0 2px 6px rgba(0,0,0,0.04)',
                    WebkitAppearance: 'none',
                    MozAppearance: 'none',
                    appearance: 'none',
                  }}
                  aria-label={`Code digit ${i + 1}`}
                />
              ))}
            </div>

            {/* Code hint */}
            <p className="text-center text-xs mb-6" style={{ color: 'var(--text-4)' }}>
              You can also paste the code or the whole link
            </p>

            {/* Error */}
            {error && (
              <motion.div
                className="text-center mb-5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <ErrorState
                  code={error}
                  onRetry={() => {
                    setError(null)
                    setLoading(false)
                    const code = chars.join('')
                    if (code.length === CODE_LENGTH) void handleSubmit(code)
                  }}
                  autoRetry={true}
                  hideAction={true}
                />
              </motion.div>
            )}

            {/* Submit button & Scan QR action */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                className="btn-primary w-full sm:w-auto sm:px-10"
                onClick={() => { void handleSubmit(chars.join('')) }}
                disabled={loading || chars.some(c => !c)}
              >
                {loading ? (
                  <><Spinner size={16} /> Checking code...</>
                ) : (
                  <>Get file <ArrowRight size={16} /></>
                )}
              </button>
              {hasCameraSupport && (
                <button
                  type="button"
                  className="btn-secondary w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:border-[var(--accent)]"
                  onClick={() => setQrModalOpen(true)}
                  aria-label="Scan QR Code"
                >
                  <QrCode size={16} className="text-[var(--accent)]" />
                  <span>Scan QR</span>
                </button>
              )}
            </div>
          </motion.div>

          {/* Section Divider */}
          <div className="flex items-center gap-3 my-8">
            <div className="h-px flex-1" style={{ background: 'var(--border)' }} />
            <span className="text-xs font-medium" style={{ color: 'var(--text-4)' }}>
              Or receive from nearby Wi-Fi
            </span>
            <div className="h-px flex-1" style={{ background: 'var(--border)' }} />
          </div>

          {/* Nearby Devices */}
          <NearbyDevices />
        </div>
      </main>
      {qrModalUsed.current && (
        <Suspense fallback={null}>
          <QRScannerModal
            open={qrModalOpen}
            onClose={() => setQrModalOpen(false)}
            onScan={handleScanQr}
          />
        </Suspense>
      )}
      <Footer />
    </div>
  )
}

