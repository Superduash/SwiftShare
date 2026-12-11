import React, { useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'

export default function PasswordInput({
  value,
  onChange,
  placeholder = 'Enter password',
  disabled = false,
  autoFocus = false,
  id,
  name,
  className = '',
  showIcon = true,
  onKeyDown,
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={`relative flex items-center ${className}`}>
      {showIcon && (
        <Lock
          size={15}
          className="absolute left-3.5 pointer-events-none"
          style={{ color: 'var(--text-4)' }}
          aria-hidden="true"
        />
      )}
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        autoComplete="off"
        className={`w-full ${showIcon ? 'pl-9' : 'pl-3.5'} pr-10 py-2.5 rounded-xl text-sm focus:outline-none transition-colors`}
        style={{
          background: 'var(--bg-sunken)',
          color: 'var(--text)',
          border: '1px solid var(--input-border, var(--border))',
        }}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        disabled={disabled}
        className="absolute right-2.5 p-1.5 rounded-lg transition-colors"
        style={{ color: 'var(--text-3)' }}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  )
}
