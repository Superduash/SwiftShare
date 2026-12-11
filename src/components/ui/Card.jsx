import React from 'react'

export default function Card({ children, className = '', interactive = false, ...rest }) {
  return (
    <div
      className={`rounded-2xl border p-5 ${interactive ? 'transition-all duration-200 hover:border-[var(--accent)] hover:-translate-y-0.5' : ''} ${className}`}
      style={{
        background: 'var(--bg-elevated, var(--surface))',
        borderColor: 'var(--border)',
      }}
      {...rest}
    >
      {children}
    </div>
  )
}
