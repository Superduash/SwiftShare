import React from 'react'
import { LIMITS, expiryList } from '../../content/site.js'

// Hero copy for the home page. Shared with the prerendered HTML, so it must
// stay SSR-safe (no browser APIs, no context).
export default function HomeHero() {
  return (
    <div className="mb-5">
      <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-3" style={{ color: 'var(--text)' }}>
        Send files and text to any device with a {LIMITS.codeLength}-digit code
      </h1>
      <p className="text-base sm:text-lg" style={{ color: 'var(--text-2)' }}>
        Drop a file or paste text. Open the code on your other device. It deletes itself after {expiryList()}. No account, no app.
      </p>
    </div>
  )
}
