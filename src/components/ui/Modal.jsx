import React, { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useFocusTrap } from '../../hooks/useFocusTrap'

export default function Modal({
  open,
  onClose,
  title,
  ariaLabel,
  maxWidth = 'max-w-md',
  children,
  className = '',
}) {
  const dialogRef = useRef(null)
  useFocusTrap(dialogRef, open)

  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel || title || 'Dialog'}
        className={`relative z-10 w-full ${maxWidth} rounded-2xl border shadow-2xl overflow-hidden ${className}`}
        style={{
          background: 'var(--bg-elevated, var(--surface))',
          borderColor: 'var(--border)',
          color: 'var(--text)',
        }}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <h2 className="font-display font-bold text-base sm:text-lg" style={{ color: 'var(--text)' }}>
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="btn-icon"
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
