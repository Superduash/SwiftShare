import React, { useEffect, useState, useCallback, memo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, ArrowRight, Trash2, FileText, X, ArrowUpFromLine } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  getRecentTransfers,
  clearTransfers,
  removeTransfer,
  updateTransferStatus,
  getCachedTransfer,
  mergeTransferData,
} from '../utils/storage'
import { getTransferStatus } from '../services/api'
import { timeAgo } from '../utils/format'

const STATUS_STYLES = {
  ACTIVE: { bg: 'var(--success-soft)', color: 'var(--success)', label: 'Active', quiet: false },
  CLAIMED: { bg: 'var(--warning-soft)', color: 'var(--warning)', label: 'Claimed', quiet: false },
  EXPIRED: { bg: 'var(--bg-sunken)', color: 'var(--text-4)', label: 'Expired', quiet: true },
  CANCELLED: { bg: 'var(--bg-sunken)', color: 'var(--text-4)', label: 'Cancelled', quiet: true },
  DELETED: { bg: 'var(--bg-sunken)', color: 'var(--text-4)', label: 'Deleted', quiet: true },
  unknown: { bg: 'var(--bg-sunken)', color: 'var(--text-4)', label: '...', quiet: true },
}

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase()
}

function normalizeStatus(status) {
  return String(status || '').trim().toUpperCase()
}

function statusToExpiredReason(status) {
  if (status === 'CANCELLED') return 'cancelled'
  if (status === 'DELETED') return 'burned'
  if (status === 'EXPIRED') return 'expired'
  return 'expired'
}

function sortRecentTransfers(list) {
  return [...list].sort((a, b) => {
    const aActive = a.status === 'ACTIVE' || a.status === 'CLAIMED'
    const bActive = b.status === 'ACTIVE' || b.status === 'CLAIMED'
    if (aActive && !bActive) return -1
    if (!aActive && bActive) return 1
    return (new Date(b.savedAt || 0).getTime()) - (new Date(a.savedAt || 0).getTime())
  })
}

// Memoized transfer item component to prevent unnecessary re-renders
const TransferItem = memo(({ transfer, index, onRemove, onClick }) => {
  const s = STATUS_STYLES[transfer.status] || STATUS_STYLES.unknown
  const isQuiet = s.quiet

  return (
    <motion.div
      role="button"
      tabIndex={0}
      className={`w-full surface-card-flat p-2.5 sm:p-3 flex items-center gap-3 text-left group cursor-pointer transition-opacity ${isQuiet ? 'opacity-65 hover:opacity-100' : ''}`}
      initial={{ x: -6 }}
      animate={{ x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ delay: index * 0.04 }}
      onClick={() => onClick(transfer)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick(transfer)
        }
      }}
    >
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: isQuiet ? 'var(--bg-sunken)' : 'var(--file-icon-bg)' }}>
        <FileText size={15} style={{ color: isQuiet ? 'var(--text-4)' : 'var(--file-icon-color)' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs sm:text-sm font-medium truncate" style={{ color: isQuiet ? 'var(--text-3)' : 'var(--text)' }}>
          {transfer.files?.length > 1 ? `${transfer.files.length} files` : (transfer.filename || transfer.code)}
        </p>
        <p className="text-[10px]" style={{ color: 'var(--text-4)' }}>
          {timeAgo(transfer.savedAt)} · {transfer.isSender === true ? 'Sent' : 'Received'} {transfer.files?.length > 1 ? `· ${transfer.code}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: s.bg, color: s.color }}>
          {s.label}
        </span>
        <button
          className="btn-icon opacity-0 group-hover:opacity-100 transition-opacity !w-6 !h-6"
          onClick={(e) => onRemove(e, transfer.code)}
          aria-label="Remove from recents"
          title="Remove from recents"
        >
          <X size={12} />
        </button>
        <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--text-4)' }} />
      </div>
    </motion.div>
  )
})

TransferItem.displayName = 'TransferItem'

function RecentTransfers() {
  const [transfers, setTransfers] = useState(() => {
    const list = getRecentTransfers()
    // Instantly calculate status based on the local clock so the UI doesn't wait for the backend.
    const mapped = list.map(t => {
      if (t.expiresAt && new Date(t.expiresAt).getTime() < Date.now()) {
        return { ...t, status: 'EXPIRED' }
      }
      return { ...t, status: t.status || 'ACTIVE' }
    })
    return sortRecentTransfers(mapped)
  })
  const [confirmClear, setConfirmClear] = useState(false)
  const navigate = useNavigate()
  const mountedRef = useRef(true)

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Listen for storage changes (e.g., when SettingsPanel clears history)
  useEffect(() => {
    const handleStorageChange = () => {
      if (!mountedRef.current) return
      const list = getRecentTransfers()
      const mapped = list.map(t => {
        if (t.expiresAt && new Date(t.expiresAt).getTime() < Date.now()) {
          return { ...t, status: 'EXPIRED' }
        }
        return { ...t, status: t.status || 'ACTIVE' }
      })
      setTransfers(sortRecentTransfers(mapped))
    }

    window.addEventListener('storage', handleStorageChange)
    // Also listen for custom event for same-tab updates
    window.addEventListener('swiftshare:transfers-cleared', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('swiftshare:transfers-cleared', handleStorageChange)
    }
  }, [])

  // Real-time client-side expiry check (every 10 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      if (!mountedRef.current) return
      setTransfers(prev => {
        let changed = false
        const mapped = prev.map(t => {
          const status = normalizeStatus(t?.status)
          if (status === 'CANCELLED' || status === 'DELETED' || status === 'EXPIRED') return t
          if (t.expiresAt && new Date(t.expiresAt).getTime() < Date.now()) {
            changed = true
            return { ...t, status: 'EXPIRED' }
          }
          return t
        })
        // Nothing expired: keep the same array so the list doesn't re-render.
        return changed ? sortRecentTransfers(mapped) : prev
      })
    }, 10000)
    return () => clearInterval(timer)
  }, [])

  const INITIAL_SHOW = 5
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? transfers : transfers.slice(0, INITIAL_SHOW)

  const handleRemove = useCallback((e, code) => {
    e.stopPropagation()
    const normalizedCode = normalizeCode(code)
    removeTransfer(normalizedCode)
    setTransfers(prev => prev.filter(t => normalizeCode(t.code) !== normalizedCode))
  }, [])

  const handleClick = useCallback(async (t) => {
    const normalizedCode = normalizeCode(t.code)
    if (!normalizedCode) return

    let status = normalizeStatus(t?.status) || 'ACTIVE'

    if (!['EXPIRED', 'CANCELLED', 'DELETED'].includes(status)) {
      try {
        const live = await getTransferStatus(normalizedCode)
        const liveStatus = normalizeStatus(live?.status)
        if (liveStatus) {
          status = liveStatus
          if (liveStatus !== normalizeStatus(t?.status)) {
            updateTransferStatus(normalizedCode, liveStatus)
            setTransfers(prev => prev.map(item =>
              normalizeCode(item?.code) === normalizedCode
                ? { ...item, status: liveStatus }
                : item
            ))
          }
        }
      } catch {
        // Keep existing local status when status endpoint is unreachable.
      }
    }

    if (['EXPIRED', 'CANCELLED', 'DELETED'].includes(status)) {
      navigate(`/expired?reason=${statusToExpiredReason(status)}`)
      return
    }

    const transferData = {
      ...t,
      code: normalizedCode,
      status,
      files: Array.isArray(t?.files) && t.files.length
        ? t.files
        : (t?.filename ? [{ name: t.filename }] : []),
    }

    const cachedTransfer = getCachedTransfer(normalizedCode)
    const resolvedTransferData = mergeTransferData(cachedTransfer || t?.transfer, transferData) || transferData

    // Determine if this is a sender or receiver transfer
    // isSender === true means user sent this file (go to /sender)
    // isSender === false means user received this file (go to /download)
    const isSender = t.isSender === true || String(t?.role || '').toLowerCase() === 'sender'

    // Pass local transfer data so destination pages can render immediately.
    try {
      navigate(isSender ? `/sender/${normalizedCode}` : `/download/${normalizedCode}`, {
        state: { transferData: resolvedTransferData }
      })
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('[RecentTransfers] Navigation error:', err)
      }
      // Fallback: navigate without state
      navigate(isSender ? `/sender/${normalizedCode}` : `/download/${normalizedCode}`)
    }
  }, [navigate])

  if (!transfers.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Clock size={14} style={{ color: 'var(--text-4)' }} />
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-4)' }}>Recent</h3>
        </div>
        <div
          className="surface-card-flat p-5 text-center"
          style={{ borderStyle: 'dashed' }}
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center mx-auto mb-2.5"
            style={{ background: 'var(--accent-soft)' }}
          >
            <ArrowUpFromLine size={15} style={{ color: 'var(--accent)' }} />
          </div>
          <p className="text-sm font-medium mb-0.5" style={{ color: 'var(--text-2)' }}>
            Your transfers appear here
          </p>
          <p className="text-xs" style={{ color: 'var(--text-4)' }}>
            Drop a file above to get started
          </p>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ y: 6 }}
      animate={{ y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Clock size={14} style={{ color: 'var(--text-3)' }} />
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--text-3)' }}>Recent</h3>
        </div>
        {confirmClear ? (
          <div className="flex items-center gap-1.5 animate-fadeIn">
            <span className="text-xs font-medium" style={{ color: 'var(--danger)' }}>Clear history?</span>
            <button
              type="button"
              className="inline-flex items-center justify-center px-2.5 py-0.5 text-xs font-semibold rounded-md transition-all active:scale-95 cursor-pointer"
              style={{
                background: 'var(--danger)',
                color: '#ffffff',
                border: '1px solid var(--danger)',
              }}
              onClick={() => {
                clearTransfers()
                setTransfers([])
                setConfirmClear(false)
              }}
            >
              Yes
            </button>
            <button
              type="button"
              className="inline-flex items-center justify-center px-2.5 py-0.5 text-xs font-medium rounded-md transition-all active:scale-95 cursor-pointer"
              style={{
                background: 'var(--bg-sunken)',
                color: 'var(--text-2)',
                border: '1px solid var(--border)',
              }}
              onClick={() => setConfirmClear(false)}
            >
              No
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md transition-colors cursor-pointer"
            style={{
              color: 'var(--text-3)',
              background: 'transparent',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--text)'
              e.currentTarget.style.background = 'var(--surface-hover, var(--bg-sunken))'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--text-3)'
              e.currentTarget.style.background = 'transparent'
            }}
            onClick={() => setConfirmClear(true)}
            title="Clear transfer history"
          >
            <Trash2 size={11} /> Clear
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] mb-1" style={{ color: 'var(--text-4)' }}>Clearing removes local history only</p>
        <AnimatePresence>
          {visible.map((t, idx) => (
            <TransferItem
              key={t.code}
              transfer={t}
              index={idx}
              onRemove={handleRemove}
              onClick={handleClick}
            />
          ))}
        </AnimatePresence>
        {!showAll && transfers.length > INITIAL_SHOW && (
          <button className="btn-ghost text-xs w-full mt-2" onClick={() => setShowAll(true)}>
            Show {transfers.length - INITIAL_SHOW} more
          </button>
        )}
      </div>
    </motion.div>
  )
}

export default memo(RecentTransfers)
