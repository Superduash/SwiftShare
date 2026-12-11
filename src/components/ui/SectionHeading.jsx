import React from 'react'

export default function SectionHeading({ icon: Icon, children, className = '' }) {
  return (
    <h3
      className={`text-xs font-semibold mb-3 flex items-center gap-1.5 ${className}`}
      style={{ color: 'var(--text-3)' }}
    >
      {Icon && <Icon size={13} aria-hidden="true" />}
      <span>{children}</span>
    </h3>
  )
}
