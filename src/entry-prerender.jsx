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
import HomeHero from './components/home/HomeHero'
import HomeSections from './components/home/HomeSections'
import GuidePage from './pages/GuidePage'
import GuidesIndexPage from './pages/GuidesIndexPage'
import JoinStatic from './components/home/JoinStatic'
import ChangelogPage from './pages/ChangelogPage'
import HowItWorksPage from './pages/content/HowItWorksPage'
import NoSignupPage from './pages/content/NoSignupPage'
import QrSharePage from './pages/content/QrSharePage'
import SelfDestructPage from './pages/content/SelfDestructPage'
import PasswordProtectedPage from './pages/content/PasswordProtectedPage'
import SnippetSharePage from './pages/content/SnippetSharePage'
import OnlineClipboardPage from './pages/content/OnlineClipboardPage'
import AirDropAlternativePage from './pages/content/AirDropAlternativePage'
import SecurityPage from './pages/content/SecurityPage'
import FaqPage from './pages/content/FaqPage'
import PrivacyPage from './pages/content/PrivacyPage'
import TermsPage from './pages/content/TermsPage'
import ReportAbusePage from './pages/content/ReportAbusePage'
import { pageFor } from './content/pages.js'

const CONTENT = {
  '/how-it-works': HowItWorksPage,
  '/send-files-without-signup': NoSignupPage,
  '/share-files-with-qr-code': QrSharePage,
  '/self-destructing-file-sharing': SelfDestructPage,
  '/password-protected-file-transfer': PasswordProtectedPage,
  '/share-text-and-code-snippets': SnippetSharePage,
  '/online-clipboard': OnlineClipboardPage,
  '/airdrop-alternative': AirDropAlternativePage,
  '/security': SecurityPage,
  '/faq': FaqPage,
  '/privacy': PrivacyPage,
  '/terms': TermsPage,
  '/report-abuse': ReportAbusePage,
  '/changelog': ChangelogPage,
  '/guides': GuidesIndexPage,
  '/join': JoinStatic,
}

// Home: the upload widget needs the browser, so the server renders the hero,
// a static placeholder where the drop zone goes, and the explainer below.
function HomeStatic() {
  return (
    <div className="min-h-screen flex flex-col">
      <main id="main" className="app-main-offset flex-1">
        <div className="page-shell-wide py-6 lg:py-10">
          <div className="lg:grid lg:grid-cols-5 lg:gap-10">
            <div className="lg:col-span-3">
              <HomeHero />
              <div className="surface-card p-8 text-center" style={{ minHeight: 220 }}>
                <p className="text-base font-semibold" style={{ color: 'var(--text)' }}>Drop files here, or paste text</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-3)' }}>The uploader loads in a moment. It needs JavaScript.</p>
              </div>
            </div>
          </div>
          <HomeSections />
        </div>
      </main>
      <Footer />
    </div>
  )
}

function pageElement(path) {
  if (path === '/') return <HomeStatic />
  const page = pageFor(path)
  if (page?.kind === 'guide') return <GuidePage pathname={path} />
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
