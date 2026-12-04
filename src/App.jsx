import { Component, useState, Suspense, lazy, useEffect, useLayoutEffect } from 'react'
import {
  BrowserRouter, Routes, Route, Navigate,
  useLocation, useNavigate, useParams,
} from 'react-router-dom'
import { motion, MotionConfig } from 'framer-motion'
import toast, { Toaster, ToastBar, useToasterStore, resolveValue } from 'react-hot-toast'

import { SocketProvider, useSocket } from './context/SocketContext'
import { TransferProvider } from './context/TransferContext'
import { ConnectionHealthProvider } from './context/ConnectionHealthContext'
import { getSettings } from './utils/storage'
import { reportClientError } from './services/api'


import ConnectionBanner from './components/ConnectionBanner'
import Navbar from './components/Navbar'
import AmbientBackground from './components/AmbientBackground'
// ── Error boundary for lazy routes ───────────
class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, isChunkError: false, autoReloaded: false }
  }
  static getDerivedStateFromError(error) {
    // ChunkLoadError happens when a new deploy removes old chunk hashes
    const isChunkError = /chunk|loading chunk|failed to fetch dynamically imported|error loading dynamically imported|dynamically imported module|ChunkLoadError/i.test(
      String(error?.message || error?.name || '')
    )
    return { hasError: true, error, isChunkError }
  }
  componentDidCatch(error, info) {
    console.error('[SwiftShare] Route failed to load:', error, info)
    
    if (this.state.isChunkError) {
      const lastReload = sessionStorage.getItem('swiftshare_last_chunk_reload')
      const now = Date.now()
      // Auto reload ONCE when a chunk error occurs. Guard against infinite loop.
      if (!lastReload || now - parseInt(lastReload, 10) > 15000) {
        sessionStorage.setItem('swiftshare_last_chunk_reload', String(now))
        return
      } else {
        // Mark as already auto-reloaded in this error cycle so fallback UI knows
        this.setState({ autoReloaded: true })
      }
    }

    try {
      reportClientError(error, info)
    } catch (e) {
      // ignore
    }
  }
  render() {
    if (this.state.hasError) {
      if (this.state.isChunkError) {
        return (
          <div style={{ minHeight: 'calc(var(--app-vh) * 100)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', gap: '16px', padding: '20px', textAlign: 'center' }}>
            <p style={{ color: 'var(--text)', fontWeight: 600, fontSize: '1.1rem' }}>⚡ Update Available</p>
            <p style={{ color: 'var(--text-3)', fontSize: '13px' }}>SwiftShare has been updated. Please reload to get the latest version.</p>
            <button style={{ padding: '10px 24px', background: 'var(--accent)', color: 'var(--accent-contrast, #fff)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }} onClick={() => window.location.reload()}>Reload Now</button>
          </div>
        )
      }
      return (
        <div style={{ minHeight: 'calc(var(--app-vh) * 100)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', gap: '16px' }}>
          <p style={{ color: 'var(--text)', fontWeight: 600 }}>Something went wrong loading this page.</p>
          <p style={{ color: 'var(--text-3)', fontSize: '13px', fontFamily: 'monospace' }}>{this.state.error?.message}</p>
          <button style={{ padding: '10px 20px', background: 'var(--accent)', color: 'var(--accent-contrast, #fff)', border: 'none', borderRadius: '8px', cursor: 'pointer' }} onClick={() => window.location.href = '/'}>Go Home</button>
        </div>
      )
    }
    return this.props.children
  }
}


// Eager — critical path
import HomePage from './pages/HomePage'
import JoinPage from './pages/JoinPage'
import ExpiredPage from './pages/ExpiredPage'
import NotFoundPage from './pages/NotFoundPage'

// Lazy — heavier pages
const SenderPage = lazy(() => import('./pages/SenderPage'))
const DownloadPage = lazy(() => import('./pages/DownloadPage'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))

// Lazy — SEO content pages
const HowItWorksPage = lazy(() => import('./pages/content/HowItWorksPage'))
const NoSignupPage = lazy(() => import('./pages/content/NoSignupPage'))
const QrSharePage = lazy(() => import('./pages/content/QrSharePage'))
const SelfDestructPage = lazy(() => import('./pages/content/SelfDestructPage'))
const PasswordProtectedPage = lazy(() => import('./pages/content/PasswordProtectedPage'))
const SnippetSharePage = lazy(() => import('./pages/content/SnippetSharePage'))
const OnlineClipboardPage = lazy(() => import('./pages/content/OnlineClipboardPage'))
const AirDropAlternativePage = lazy(() => import('./pages/content/AirDropAlternativePage'))
const SecurityPage = lazy(() => import('./pages/content/SecurityPage'))
const FaqPage = lazy(() => import('./pages/content/FaqPage'))
const PrivacyPage = lazy(() => import('./pages/content/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/content/TermsPage'))
const ReportAbusePage = lazy(() => import('./pages/content/ReportAbusePage'))
const ChangelogPage = lazy(() => import('./pages/ChangelogPage'))
const GuidePage = lazy(() => import('./pages/GuidePage'))
const GuidesIndexPage = lazy(() => import('./pages/GuidesIndexPage'))

import { trackPageView } from './utils/analytics'

// ── Scroll To Top On Route Change ────────────
function ScrollToTop() {
  const { pathname, search } = useLocation()
  useLayoutEffect(() => {
    try {
      window.scrollTo(0, 0)
      if (document.documentElement) document.documentElement.scrollTop = 0
      if (document.body) document.body.scrollTop = 0
    } catch {
      window.scrollTo(0, 0)
    }
  }, [pathname, search])
  return null
}

// ── Route Tracker for Analytics ──────────────
function RouteTracker() {
  const location = useLocation()
  useEffect(() => {
    trackPageView(location.pathname)
  }, [location.pathname])
  return null
}

// ── Page transition wrapper ──────────────────
const pageVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.16, ease: 'easeOut' }
  },
}

function PageWrapper({ children }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [])

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      style={{
        willChange: 'opacity',
      }}
    >
      {children}
    </motion.div>
  )
}

// ── Legacy redirect /g/:code → /download/:code ──
function LegacyShareRedirect() {
  const { code } = useParams()
  return <Navigate to={`/download/${encodeURIComponent(code || '')}`} replace />
}

function RouteLoadingFallback() {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'var(--bg)' }}
    >
      <div
        className="w-7 h-7 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin"
        aria-label="Loading page..."
      />
    </div>
  )
}

// ── Animated routes ──────────────────────────
function AnimatedRoutes() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<PageWrapper><HomePage /></PageWrapper>} />
          <Route path="/sender/:code" element={<PageWrapper><SenderPage /></PageWrapper>} />
          <Route path="/join" element={<PageWrapper><JoinPage /></PageWrapper>} />
          <Route path="/g/:code" element={<LegacyShareRedirect />} />
          <Route path="/s/:code" element={<LegacyShareRedirect />} />
          <Route path="/download/:code" element={<PageWrapper><DownloadPage /></PageWrapper>} />
          <Route path="/expired" element={<PageWrapper><ExpiredPage /></PageWrapper>} />
          
          {/* Informational & SEO Content Pages */}
          <Route path="/how-it-works" element={<PageWrapper><HowItWorksPage /></PageWrapper>} />
          <Route path="/send-files-without-signup" element={<PageWrapper><NoSignupPage /></PageWrapper>} />
          <Route path="/share-files-with-qr-code" element={<PageWrapper><QrSharePage /></PageWrapper>} />
          <Route path="/self-destructing-file-sharing" element={<PageWrapper><SelfDestructPage /></PageWrapper>} />
          <Route path="/password-protected-file-transfer" element={<PageWrapper><PasswordProtectedPage /></PageWrapper>} />
          <Route path="/share-text-and-code-snippets" element={<PageWrapper><SnippetSharePage /></PageWrapper>} />
          <Route path="/online-clipboard" element={<PageWrapper><OnlineClipboardPage /></PageWrapper>} />
          <Route path="/airdrop-alternative" element={<PageWrapper><AirDropAlternativePage /></PageWrapper>} />
          <Route path="/guides" element={<PageWrapper><GuidesIndexPage /></PageWrapper>} />
          <Route path="/send/:slug" element={<PageWrapper><GuidePage /></PageWrapper>} />
          <Route path="/alternatives/:slug" element={<PageWrapper><GuidePage /></PageWrapper>} />
          <Route path="/use-cases/:slug" element={<PageWrapper><GuidePage /></PageWrapper>} />
          <Route path="/security" element={<PageWrapper><SecurityPage /></PageWrapper>} />
          <Route path="/faq" element={<PageWrapper><FaqPage /></PageWrapper>} />
          <Route path="/privacy" element={<PageWrapper><PrivacyPage /></PageWrapper>} />
          <Route path="/terms" element={<PageWrapper><TermsPage /></PageWrapper>} />
          <Route path="/report-abuse" element={<PageWrapper><ReportAbusePage /></PageWrapper>} />
          <Route path="/changelog" element={<PageWrapper><ChangelogPage /></PageWrapper>} />

          {/* Admin Panel */}
          <Route path="/admin" element={<PageWrapper><AdminLogin /></PageWrapper>} />
          <Route path="/admin/*" element={<PageWrapper><AdminDashboard /></PageWrapper>} />
          
          {/* 404 Fallback */}
          <Route path="*" element={<PageWrapper><NotFoundPage /></PageWrapper>} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  )
}

function NearbyOfferListener() {
  const { socket } = useSocket()
  const navigate = useNavigate()

  useEffect(() => {
    if (!socket) return undefined

    const handleOffer = ({ code, filename } = {}) => {
      const safeCode = String(code || '').trim().toUpperCase()
      if (!safeCode) return

      toast((t) => (
        <div className="flex flex-col gap-2">
          <span className="font-semibold text-sm">Nearby Share</span>
          <span className="text-xs text-gray-500">Receive {filename || 'file'}?</span>

          <div className="flex gap-2 mt-1">
            <button
              onClick={() => {
                navigate(`/download/${safeCode}`)
                toast.dismiss(t.id)
              }}
              className="btn-primary text-xs py-1"
              style={{ touchAction: 'manipulation' }}
            >
              Accept
            </button>

            <button
              onClick={() => toast.dismiss(t.id)}
              className="btn-secondary text-xs py-1"
              style={{ touchAction: 'manipulation' }}
            >
              Decline
            </button>
          </div>
        </div>
      ), { duration: 10000 })
    }

    socket.on('receive-transfer-offer', handleOffer)

    return () => {
      socket.off('receive-transfer-offer', handleOffer)
    }
  }, [socket, navigate])

  return null
}

function AppContent() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')

  return (
    <>
      <ScrollToTop />
      <RouteTracker />
      {!isAdmin && <AmbientBackground />}
      <ConnectionBanner />
      {!isAdmin && <NearbyOfferListener />}
      {!isAdmin && <Navbar />}
      <AnimatedRoutes />
    </>
  )
}

// Global toast deduplicator & optimizer
// Ensures duplicate messages are never stacked and always update seamlessly
if (typeof window !== 'undefined' && !window.__swiftshare_toast_deduped) {
  window.__swiftshare_toast_deduped = true
  const origSuccess = toast.success
  const origError = toast.error
  const origLoading = toast.loading

  const getDedupeId = (msg, opts) => {
    if (opts?.id) return opts.id
    if (typeof msg === 'string' && msg.trim()) return msg.trim().toLowerCase()
    return undefined
  }

  toast.success = (message, opts = {}) => {
    const id = getDedupeId(message, opts)
    return origSuccess(message, id ? { id, ...opts } : opts)
  }

  toast.error = (message, opts = {}) => {
    const id = getDedupeId(message, opts)
    return origError(message, id ? { id, ...opts } : opts)
  }

  toast.loading = (message, opts = {}) => {
    const id = getDedupeId(message, opts)
    return origLoading(message, id ? { id, ...opts } : opts)
  }
}

function ToastLimiter({ limit = 2 }) {
  const { toasts } = useToasterStore()

  useEffect(() => {
    // 1. Immediately dismiss any duplicate visible toasts by message or id
    const seen = new Set()
    toasts
      .filter((t) => t.visible)
      .forEach((t) => {
        const key = typeof t.message === 'function' ? String(t.id) : String(t.message || t.id)
        if (seen.has(key)) {
          toast.dismiss(t.id)
        } else {
          seen.add(key)
        }
      })

    // 2. Limit maximum visible toasts to `limit`
    toasts
      .filter((t) => t.visible)
      .filter((_, i) => i >= limit)
      .forEach((t) => toast.dismiss(t.id))
  }, [toasts, limit])

  return null
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640)
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640)
    window.addEventListener('resize', handleResize, { passive: true })
    window.addEventListener('orientationchange', handleResize, { passive: true })
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
    }
  }, [])
  return isMobile
}

// ── Root ─────────────────────────────────────
export default function App() {
  const isMobile = useIsMobile()
  const [reducedMotion, setReducedMotion] = useState(() => {
    const settings = getSettings()
    // Strictly respect user setting; don't auto-disable particles unless they explicitly want it
    return Boolean(settings.reducedMotion)
  })

  // Backend warm-up is now handled by ConnectionHealthProvider

  useEffect(() => {
    const syncSettings = () => {
      const settings = getSettings()
      setReducedMotion(Boolean(settings.reducedMotion))
    }

    window.addEventListener('swiftshare:settings-changed', syncSettings)
    return () => {
      window.removeEventListener('swiftshare:settings-changed', syncSettings)
    }
  }, [])

  useEffect(() => {
    document.body.classList.toggle('reduce-motion', Boolean(reducedMotion))
  }, [reducedMotion])

  useEffect(() => {
    // Minimal viewport sync: use CSS 100dvh natively, only fallback to JS for legacy browsers
    // This removes viewport jitter caused by frequent resize recalculations
    const syncViewportHeight = () => {
      const height = window.visualViewport?.height || window.innerHeight || document.documentElement.clientHeight
      const vh = Math.max(1, height * 0.01)
      // Only update if there's a meaningful change (> 10px), reducing thrashing
      const current = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-vh'))
      if (Math.abs(vh - current) > 0.1) {
        document.documentElement.style.setProperty('--app-vh', `${vh}px`)
      }
    }

    syncViewportHeight()
    // Use passive listeners and debounce resize for better performance
    let resizeTimeout
    const debouncedSync = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(syncViewportHeight, 100)
    }
    window.addEventListener('resize', debouncedSync, { passive: true })
    window.addEventListener('orientationchange', syncViewportHeight, { passive: true })
    window.visualViewport?.addEventListener('resize', debouncedSync, { passive: true })

    return () => {
      clearTimeout(resizeTimeout)
      window.removeEventListener('resize', debouncedSync)
      window.removeEventListener('orientationchange', syncViewportHeight)
      window.visualViewport?.removeEventListener('resize', debouncedSync)
    }
  }, [])

  return (
    <>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
        <SocketProvider>
          <ConnectionHealthProvider>
          <TransferProvider>
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <AppContent />
            </BrowserRouter>
            <ToastLimiter limit={2} />
          </TransferProvider>
          </ConnectionHealthProvider>
        </SocketProvider>
      </MotionConfig>
      {/* Toaster is outside MotionConfig intentionally — Framer Motion intercepts
          transform styles on all descendants and rewrites them, which corrupts
          react-hot-toast's internal translate(calc(Xpx - 50%), Ypx) positioning
          and produces "NaNpx" console warnings when toast heights are unmeasured. */}
      <Toaster
        position={isMobile ? 'top-center' : 'top-right'}
        gutter={10}
        containerStyle={{
          top: 'calc(env(safe-area-inset-top, 0px) + 64px)',
          left: 'max(env(safe-area-inset-left, 0px), 16px)',
          right: 'max(env(safe-area-inset-right, 0px), 16px)',
          bottom: 'max(env(safe-area-inset-bottom, 0px), 16px)',
          zIndex: 99999,
          pointerEvents: 'none',
        }}
        toastOptions={{
          duration: 3000,
          style: {
            pointerEvents: 'auto',
            background: 'var(--toast-bg)',
            color: 'var(--toast-text)',
            border: '1px solid var(--toast-border)',
            borderRadius: '14px',
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '13px',
            fontWeight: '600',
            width: 'fit-content',
            minWidth: isMobile ? 'min(260px, calc(100vw - 32px))' : '260px',
            maxWidth: isMobile ? 'calc(100vw - 32px)' : '420px',
            boxShadow: '0 12px 32px -4px rgba(0,0,0,0.36), 0 0 0 1px var(--toast-border)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            padding: '10px 14px',
            cursor: 'pointer',
            userSelect: 'none',
          },
          success: {
            duration: 2500,
            iconTheme: { primary: '#16A34A', secondary: 'var(--toast-bg)' },
          },
          error: {
            duration: 4000,
            iconTheme: { primary: '#DC2626', secondary: 'var(--toast-bg)' },
          },
        }}
      >
        {(t) => (
          <ToastBar
            toast={t}
            style={{
              ...t.style,
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              width: 'fit-content',
              minWidth: isMobile ? 'min(260px, calc(100vw - 32px))' : '260px',
              maxWidth: isMobile ? 'calc(100vw - 32px)' : '420px',
            }}
          >
            {({ icon }) => (
              <div
                className="flex items-center gap-2.5 w-full min-w-0"
                onClick={() => toast.dismiss(t.id)}
                title="Click to dismiss"
              >
                {icon && <div className="flex-shrink-0 flex items-center">{icon}</div>}
                <div className="text-[13px] font-medium leading-snug flex-auto min-w-0 break-words text-left">
                  {resolveValue(t.message, t)}
                </div>
                      {t.type !== 'loading' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            toast.dismiss(t.id)
                          }}
                          aria-label="Dismiss notification"
                          className="ml-auto p-1 -mr-0.5 rounded-md opacity-45 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 transition-opacity flex-shrink-0 text-[11px] font-bold"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  )}
                </ToastBar>
              )}
            </Toaster>
    </>
  )
}
