import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import FaqAccordion from '../ui/FaqAccordion'
import { HOME_FAQ } from '../../content/faq.js'
import { LIMITS, expiryList } from '../../content/site.js'

const STEPS = [
  {
    title: 'Drop or paste',
    desc: `Drop up to ${LIMITS.maxFiles} files (${LIMITS.maxTotalMB} MB in total) or paste up to ${LIMITS.maxTextKB} KB of text.`,
  },
  {
    title: 'Share the code',
    desc: 'Read out the 6-digit code, send the link, or let the other device scan the QR code.',
  },
  {
    title: 'Open it, then it\'s gone',
    desc: `The other side downloads the files or copies the text. Everything is deleted after ${expiryList()}, or right after the first download in burn mode.`,
  },
]

// Below-the-fold explainer and FAQ on the home page. SSR-safe: rendered into
// the static HTML at build time as well as in the browser.
export default function HomeAbout() {
  return (
    <section className="mt-16 pt-12 border-t" style={{ borderColor: 'var(--border)' }} aria-labelledby="about-heading">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <h2 id="about-heading" className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--text)' }}>
            What is SwiftShare?
          </h2>
          <p className="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto" style={{ color: 'var(--text-2)' }}>
            SwiftShare is a free online clipboard that runs in your browser. Paste text or drop files on one device,
            then open them on another with a 6-digit code or a QR scan. Nobody signs up and nothing gets installed.
          </p>
          <p className="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto" style={{ color: 'var(--text-2)' }}>
            Use it to get a link from your laptop onto your phone, move photos from an iPhone to a Windows PC,
            or print a file from a shared computer without logging in to your email.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STEPS.map((item, idx) => (
            <div key={item.title} className="surface-card p-5 text-center">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 font-display font-bold text-sm"
                style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {idx + 1}
              </div>
              <h3 className="font-bold text-sm mb-1.5" style={{ color: 'var(--text)' }}>{item.title}</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-3)' }}>{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="surface-card-flat p-6 rounded-2xl flex flex-col sm:flex-row items-center gap-5 border" style={{ borderColor: 'var(--border)' }}>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <ShieldCheck size={26} aria-hidden="true" />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-base font-bold mb-1" style={{ color: 'var(--text)' }}>Private by default</h3>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-3)' }}>
              Transfers travel over HTTPS and are deleted when the timer runs out. Add a password to hide file names,
              or turn on burn mode so only the first person can open it. Files are not end-to-end encrypted, so
              encrypt anything very sensitive before you upload it.{' '}
              <Link to="/security" className="underline" style={{ color: 'var(--accent)' }}>How security works</Link>
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-center mb-6" style={{ color: 'var(--text)' }}>
            Frequently asked questions
          </h2>
          <FaqAccordion items={HOME_FAQ} />
          <p className="text-center text-sm mt-5" style={{ color: 'var(--text-3)' }}>
            <Link to="/faq" className="underline" style={{ color: 'var(--accent)' }}>More answers in the FAQ</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
