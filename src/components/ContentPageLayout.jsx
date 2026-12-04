import React from 'react'
import { Link } from 'react-router-dom'
import { Upload, Download, ChevronRight } from 'lucide-react'
import { useSeo } from '../hooks/useSeo'
import { pageFor } from '../content/pages.js'
import Footer from './Footer'
import FaqAccordion from './ui/FaqAccordion'

function formatDate(iso) {
  const date = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

// Layout for public content pages. Title, lead and dates come from
// src/content/pages.js (pass `path`); title/description props still work for
// pages that are not registered. Everything here must stay SSR-safe: it is
// rendered to static HTML at build time.
export default function ContentPageLayout({ path, title, description, lead, faqs, faqTitle = 'Questions', cta = true, children }) {
  const page = path ? pageFor(path) : null
  const heading = page?.h1 || title
  const intro = lead ?? page?.description ?? description

  useSeo({ path, title: page ? undefined : title, description: page ? undefined : description })

  const crumbs = [{ to: '/', label: 'Home' }]
  if (page?.kind === 'guide') crumbs.push({ to: '/guides', label: 'Guides' })

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      <main id="main" className="app-main-offset flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm">
            <ol className="flex flex-wrap items-center gap-1" style={{ color: 'var(--text-3)' }}>
              {crumbs.map((crumb) => (
                <li key={crumb.to} className="flex items-center gap-1">
                  <Link to={crumb.to} className="hover:underline">{crumb.label}</Link>
                  <ChevronRight size={14} aria-hidden="true" />
                </li>
              ))}
              <li aria-current="page" style={{ color: 'var(--text-2)' }}>{page?.breadcrumb || heading}</li>
            </ol>
          </nav>

          <header className="mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4" style={{ color: 'var(--text)', lineHeight: 1.2 }}>
              {heading}
            </h1>
            {intro && (
              <p className="text-base sm:text-lg leading-relaxed" style={{ color: 'var(--text-2)' }}>
                {intro}
              </p>
            )}
            {page?.updated && (
              <p className="mt-3 text-sm" style={{ color: 'var(--text-3)' }}>
                Updated <time dateTime={page.updated}>{formatDate(page.updated)}</time>
              </p>
            )}
          </header>

          <article className="content-prose space-y-8 text-base leading-relaxed" style={{ color: 'var(--text)' }}>
            {children}

            {faqs?.length > 0 && (
              <section aria-labelledby="page-faq">
                <h2 id="page-faq" className="text-xl font-bold mb-4">{faqTitle}</h2>
                <FaqAccordion items={faqs} />
              </section>
            )}
          </article>

          {cta && (
            <aside
              className="mt-12 p-6 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-5"
              style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
            >
              <div className="text-center sm:text-left">
                <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text)' }}>Send a file now</h2>
                <p className="text-sm" style={{ color: 'var(--text-3)' }}>It takes about 10 seconds. No account, nothing to install.</p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Link to="/" className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-semibold whitespace-nowrap">
                  <Upload size={16} aria-hidden="true" />
                  <span>Send</span>
                </Link>
                <Link to="/join" className="btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-semibold whitespace-nowrap">
                  <Download size={16} aria-hidden="true" />
                  <span>Receive</span>
                </Link>
              </div>
            </aside>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
