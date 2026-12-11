import React from 'react'

export default function Toggle({
  checked = false,
  onChange,
  label,
  description,
  icon: Icon,
  disabled = false,
  className = '',
  highlightWhenOn = false,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      style={{
        background: highlightWhenOn && checked ? 'var(--accent-soft)' : 'transparent',
        border: `1px solid ${highlightWhenOn && checked ? 'var(--accent)' : 'var(--border)'}`,
      }}
    >
      {Icon && <Icon size={16} className="shrink-0" style={{ color: checked && highlightWhenOn ? 'var(--accent)' : 'var(--text-3)' }} />}
      <div className="flex-1 min-w-0">
        {label && (
          <p className="text-sm font-medium" style={{ color: checked && highlightWhenOn ? 'var(--accent)' : 'var(--text-2)' }}>
            {label}
          </p>
        )}
        {description && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-4)' }}>
            {description}
          </p>
        )}
      </div>
      <span
        aria-hidden="true"
        className="w-10 h-6 rounded-full relative transition-colors shrink-0 inline-block"
        style={{ background: checked ? 'var(--accent)' : 'var(--border-strong)' }}
      >
        <span
          className="w-4 h-4 rounded-full absolute top-1 transition-all"
          style={{
            background: '#FFFFFF',
            left: checked ? '20px' : '4px',
          }}
        />
      </span>
    </button>
  )
}
