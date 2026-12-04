import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import FaqAccordion from '../ui/FaqAccordion'
import { HOME_FAQ } from '../../content/faq.js'
import { LIMITS, PRIVACY_FACTS, expiryList } from '../../content/site.js'
import { GUIDES, guidePath } from '../../content/guides.js'

const STEPS = [
  { title: 'Drop or paste', body: `Up to ${LIMITS.maxFiles} files (${LIMITS.maxTotalMB} MB in total), or up to ${LIMITS.maxTextKB} KB of text. Pasting a screenshot works too.` },
  { title: 'Share the code', body: `You get a ${LIMITS.codeLength}-digit code, a QR code and a link. Devices on your Wi-Fi also see it in Nearby.` },
  { title: 'Open it, then it is gone', body: `The other device downloads or copies it. Everything is deleted after ${expiryList()}, or after the first download if you choose.` },
]

const TOP_GUIDES = ['iphone-to-windows', 'android-to-mac', 'phone-to-phone', 'send-a-password-once']
  .map((slug) => GUIDES.find((g) => g.slug === slug))
  .filter(Boolean)

// Below-the-fold explainer on the home page: what it is, how it works,
// privacy, guides and FAQ. Prerendered for crawlers; SSR-safe.
export default function HomeSections() {
  return (
    <section aria-labelledby="what-is" className="mt-16 pt-12 border-t" style={{ borderColor: 'var(--border)' }}>
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <h2 id="what-is" className="text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text)' }}>
            What SwiftShare is for
          </h2>
          <p className="text-base leading-relaxed max-w-2xl mx-auto" style={{ color: 'var(--text-2)' }}>
            Moving a file or a piece of text from one device to another when they are not signed in to the same
            accounts: your phone and a work PC, a friend&apos;s laptop, a library computer. Paste text on one device
            and read it on the other. Nothing to install on either.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="How it works">
          {STEPS.map((step, index) => (
            <li key={step.title} className="surface-card p-5">
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center mb-3 font-display font-bold text-sm"
                style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <h3 className="font-semibold text-base mb-1.5" style={{ color: 'var(--text)' }}>{step.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-3)' }}>{step.body}</p>
            </li>
          ))}
        </ol>

        <div className="surface-card-flat p-6 rounded-2xl flex flex-col sm:flex-row items-start gap-5 border" style={{ borderColor: 'var(--border)' }}>
          <span className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <ShieldCheck size={26} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h3 className="text-base font-semibold mb-1" style={{ color: 'var(--text)' }}>What happens to your files</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-3)' }}>
              {PRIVACY_FACTS.encryption} Add a password and the file names stay hidden until it is entered.{' '}
              <Link to="/security" className="underline" style={{ color: 'var(--accent)' }}>How security works</Link>
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--text)' }}>Guides</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {TOP_GUIDES.map((guide) => (
              <li key={guide.slug}>
                <Link
                  to={guidePath(guide)}
                  className="block h-full p-4 rounded-xl border transition-colors hover:border-[var(--accent)]"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <span className="block font-semibold" style={{ color: 'var(--text)' }}>{guide.title}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <Link to="/guides" className="underline" style={{ color: 'var(--accent)' }}>All guides</Link>
          </p>
        </div>

        <div>
          <h2 className="text-xl font-bold mb-4" style={{ color: 'var(--text)' }}>Questions</h2>
          <FaqAccordion items={HOME_FAQ} />
          <p className="mt-3 text-sm">
            <Link to="/faq" className="underline" style={{ color: 'var(--accent)' }}>More answers</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
