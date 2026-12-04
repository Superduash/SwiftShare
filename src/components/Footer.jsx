import React from 'react'
import { Link } from 'react-router-dom'
import { Zap, Github, Linkedin, Twitter } from 'lucide-react'
import { SITE, PRIVACY_FACTS, LONGEST_EXPIRY } from '../content/site.js'
import { GUIDES, guidePath } from '../content/guides.js'

const SOCIAL_LINKS = [
  { icon: Github, href: 'https://github.com/Superduash', label: 'GitHub' },
  { icon: Linkedin, href: 'https://www.linkedin.com/in/ashwin-a-943114320', label: 'LinkedIn' },
  { icon: Twitter, href: 'https://x.com/superduash', label: 'X (Twitter)' },
]

const PRODUCT_LINKS = [
  { to: '/online-clipboard', label: 'Online clipboard' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/share-files-with-qr-code', label: 'Share with a QR code' },
  { to: '/self-destructing-file-sharing', label: 'Self-destructing files' },
  { to: '/password-protected-file-transfer', label: 'Password protection' },
  { to: '/share-text-and-code-snippets', label: 'Text and code snippets' },
  { to: '/send-files-without-signup', label: 'No sign-up needed' },
  { to: '/airdrop-alternative', label: 'AirDrop alternative' },
]

const GUIDE_LINKS = ['iphone-to-windows', 'android-to-mac', 'phone-to-phone', 'pc-to-phone', 'wetransfer', 'send-a-password-once']
  .map((slug) => GUIDES.find((g) => g.slug === slug))
  .filter(Boolean)
  .map((g) => ({ to: guidePath(g), label: g.metaTitle.split(':')[0] }))

const TRUST_LINKS = [
  { to: '/security', label: 'Security' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/faq', label: 'FAQ' },
  { to: '/changelog', label: 'Changelog' },
  { to: '/report-abuse', label: 'Report abuse' },
]

function LinkColumn({ title, links, extra }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text)' }}>{title}</h2>
      <ul className="space-y-2 text-sm">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className="hover:underline" style={{ color: 'var(--text-3)' }}>{link.label}</Link>
          </li>
        ))}
        {extra}
      </ul>
    </nav>
  )
}

export default function Footer() {
  const version = import.meta.env.PACKAGE_VERSION || ''
  return (
    <footer className="w-full mt-10 sm:mt-14 border-t" style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold" style={{ color: 'var(--text)' }}>
                <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent)' }}>
                  <Zap size={16} color="var(--logo-icon, var(--accent-contrast, #fff))" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <span>{SITE.name}</span>
              </Link>
              {version && (
                <Link to="/changelog" className="text-xs font-mono hover:underline" style={{ color: 'var(--text-3)' }}>
                  v{version}
                </Link>
              )}
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-3)' }}>
              {SITE.summary} Everything is deleted after {LONGEST_EXPIRY} at most.
            </p>
            <div className="flex items-center gap-2 pt-1">
              {SOCIAL_LINKS.map(({ icon: SocialIcon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-xl border transition-colors hover:text-[var(--text)]"
                  style={{ color: 'var(--text-3)', background: 'var(--bg-sunken)', borderColor: 'var(--border)' }}
                >
                  <SocialIcon size={16} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <LinkColumn title="Product" links={PRODUCT_LINKS} />
          <LinkColumn
            title="Guides"
            links={GUIDE_LINKS}
            extra={(
              <li>
                <Link to="/guides" className="hover:underline font-medium" style={{ color: 'var(--accent)' }}>All guides</Link>
              </li>
            )}
          />
          <LinkColumn title="Trust" links={TRUST_LINKS} />
        </div>

        <div className="mt-10 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>
          <p>© {new Date().getFullYear()} {SITE.name}</p>
          <Link to="/privacy" className="hover:underline text-center">{PRIVACY_FACTS.short}</Link>
        </div>
      </div>
    </footer>
  )
}
