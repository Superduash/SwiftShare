import React from 'react'
import Footer from '../Footer'

// Server-rendered stand-in for the /join page (the real page needs the
// browser for its code input and the Nearby list). Same heading and layout.
export default function JoinStatic() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <main id="main" className="app-main-offset flex-1">
        <div className="page-shell-narrow py-8 sm:py-14">
          <div className="text-center mb-8">
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl mb-2" style={{ color: 'var(--text)' }}>
              Receive files
            </h1>
            <p className="text-sm sm:text-base" style={{ color: 'var(--text-3)' }}>
              Type the 6-digit code you were given, or open a transfer sent from your network.
            </p>
          </div>
          <div className="surface-card p-6 sm:p-8 mb-8 text-center">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-2)' }}>6-digit code</p>
            <p className="text-sm mt-2" style={{ color: 'var(--text-3)' }}>
              The code entry loads in a moment. You can also open the link or scan the QR code you were sent.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
