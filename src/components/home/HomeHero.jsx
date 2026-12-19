import React from 'react'

// Home page heading. Shared by HomePage (browser) and the prerendered HTML
// (entry-prerender.jsx) so crawlers read exactly what visitors see.
export default function HomeHero() {
  return (
    <div className="mb-5">
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-2" style={{ color: 'var(--text)' }}>
        Online clipboard &amp;<br />
        <span style={{ color: 'var(--accent)' }}>instant file transfer</span>
      </h1>
      <p className="text-base sm:text-lg max-w-2xl" style={{ color: 'var(--text-3)' }}>
        Copy and paste text or send files between any phone, PC or tablet with a 6-digit code or a QR scan. No account needed.
      </p>
    </div>
  )
}
