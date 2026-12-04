import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Download, Check, HelpCircle, ChevronDown, ChevronUp, Settings2 } from 'lucide-react'
import { formatBytes } from '../utils/format'
import { saveSettings } from '../utils/storage'
import MultiDownloadGuide from './MultiDownloadGuide'

// Per-file download list. Each button is its own click (user gesture), so the
// browser's "multiple automatic downloads" block never applies to it.
export default function SeparateDownloadsModal({
  open,
  onClose,
  files = [],
  onDownloadFile,
  afterBulk = false, // true when shown after an "all at once" run, as a recovery step
}) {
  const [done, setDone] = useState(() => new Set())
  const [showGuide, setShowGuide] = useState(afterBulk)

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Reset only when the modal opens, not on every parent re-render.
  useEffect(() => {
    if (!open) return
    setDone(new Set())
    setShowGuide(afterBulk)
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, afterBulk])

  const handleFile = (index) => {
    onDownloadFile?.(index)
    setDone((prev) => new Set(prev).add(index))
  }

  const switchToOneAtATime = () => {
    saveSettings({ multiDownloadMode: 'manual' })
    onClose?.()
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="separate-downloads-title"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', duration: 0.3, bounce: 0.1 }}
            className="relative w-full max-w-md p-6 shadow-2xl rounded-2xl z-10 border flex flex-col max-h-[85vh]"
            style={{ background: 'var(--bg-raised)', borderColor: 'var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 id="separate-downloads-title" className="font-display font-bold text-lg" style={{ color: 'var(--text)' }}>
                  {afterBulk ? 'Missing some files?' : 'Download files one by one'}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
                  {afterBulk
                    ? 'If your browser blocked multiple downloads, only the first file came through. Grab the rest here: each click is always allowed.'
                    : 'Tap each file to save it. Single clicks are never blocked by the browser.'}
                </p>
              </div>
              <button type="button" className="btn-icon !w-8 !h-8 cursor-pointer shrink-0" onClick={onClose} aria-label="Close dialog" style={{ color: 'var(--text)' }}>
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 overflow-y-auto pr-1 mb-3">
              {files.map((file, i) => {
                const isDone = done.has(i)
                return (
                  <button
                    key={`${file.name}-${i}`}
                    type="button"
                    onClick={() => handleFile(i)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all hover:border-[var(--accent)] cursor-pointer"
                    style={{ background: 'var(--bg-sunken)', borderColor: isDone ? 'var(--success, #16a34a)' : 'var(--border)' }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        background: isDone ? 'var(--success-soft, rgba(22,163,74,0.15))' : 'var(--accent-soft)',
                        color: isDone ? 'var(--success, #16a34a)' : 'var(--accent)',
                      }}
                    >
                      {isDone ? <Check size={15} /> : <Download size={15} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text)' }}>{file.name || `File ${i + 1}`}</p>
                      <p className="text-[11px]" style={{ color: 'var(--text-4)' }}>
                        {formatBytes(file.size || 0)}{isDone ? ' · started, tap to retry' : ''}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="border-t pt-3" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="w-full text-[11px] font-medium flex items-center justify-between"
                style={{ color: 'var(--text-3)' }}
              >
                <span className="flex items-center gap-1.5">
                  <HelpCircle size={12} /> Blocked multiple downloads by mistake? Re-allow it
                </span>
                {showGuide ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              {showGuide && (
                <div className="mt-2">
                  <MultiDownloadGuide />
                </div>
              )}
              {afterBulk && (
                <button
                  type="button"
                  onClick={switchToOneAtATime}
                  className="mt-3 text-[11px] font-semibold inline-flex items-center gap-1.5 hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  <Settings2 size={12} /> Always download one at a time on this device
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
