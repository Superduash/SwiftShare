// Build-time renderer for public pages (scripts/prerender.mjs).
// Produces static HTML for #root so crawlers and first paint see real content.
// The browser does NOT hydrate this markup: main.jsx calls createRoot() and
// renders over it, so random themes or localStorage can never cause a
// hydration mismatch. Everything imported here must be SSR-safe.
import React from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { MotionConfig } from 'framer-motion'

import Navbar from './components/Navbar'
import Footer from './components/Footer'
import JoinStatic from './components/home/JoinStatic'
import ChangelogPage from './pages/ChangelogPage'
import SecurityPage from './pages/content/SecurityPage'
import FaqPage from './pages/content/FaqPage'
import PrivacyPage from './pages/content/PrivacyPage'
import TermsPage from './pages/content/TermsPage'
import ReportAbusePage from './pages/content/ReportAbusePage'

const CONTENT = {
  '/security': SecurityPage,
  '/faq': FaqPage,
  '/privacy': PrivacyPage,
  '/terms': TermsPage,
  '/report-abuse': ReportAbusePage,
  '/changelog': ChangelogPage,
  '/join': JoinStatic,
}

// Home: the upload widget needs the browser, so the server renders the hero,
// a static placeholder where the drop zone goes, and the footer.
function HomeStatic() {
  return (
    <div className="min-h-screen flex flex-col">
      <main id="main" className="app-main-offset flex-1">
        <div className="page-shell-wide py-6 lg:py-10">
          <div className="lg:grid lg:grid-cols-5 lg:gap-10">
            <div className="lg:col-span-3">
              <div className="mb-6 text-center lg:text-left">
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[42px] leading-tight tracking-tight" style={{ color: 'var(--text)' }}>
                  Send files and text to any device with a 6-digit code
                </h1>
                <p className="mt-2.5 text-sm sm:text-base max-w-xl mx-auto lg:mx-0" style={{ color: 'var(--text-3)' }}>
                  Drop a file or paste text. Open the code on your other device. It deletes itself after 10 minutes, 1 hour or 5 hours. No account, no app.
                </p>
              </div>
              <div className="surface-card p-8 text-center" style={{ minHeight: 220 }}>
                <p className="text-base font-semibold" style={{ color: 'var(--text)' }}>Drop files here, or paste text</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-3)' }}>The uploader loads in a moment. It needs JavaScript.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

function pageElement(path) {
  if (path === '/') return <HomeStatic />
  const Component = CONTENT[path]
  return Component ? <Component /> : null
}

export function render(path) {
  const element = pageElement(path)
  if (!element) return null
  return renderToString(
    <MotionConfig reducedMotion="always">
      <StaticRouter location={path}>
        <Navbar />
        {element}
      </StaticRouter>
    </MotionConfig>,
  )
}
