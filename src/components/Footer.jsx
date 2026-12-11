import React from 'react'
import { Link } from 'react-router-dom'
import { Zap, Github, Linkedin, Twitter, Mail } from 'lucide-react'
import { SITE, PRIVACY_FACTS } from '../content/site'

const SOCIAL_LINKS = [
  { icon: Github, href: 'https://github.com/Superduash', label: 'GitHub profile', external: true },
  { icon: Linkedin, href: 'https://www.linkedin.com/in/ashwin-a-943114320', label: 'LinkedIn profile', external: true },
  { icon: Twitter, href: 'https://x.com/superduash', label: 'X / Twitter profile', external: true },
  { icon: Mail, href: 'mailto:contact@swiftshare.io', label: 'Email support', external: false },
]

export default function Footer() {
  return (
    <footer className="w-full mt-10 sm:mt-14 border-t" style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Link to="/" className="inline-flex items-center gap-2 text-base font-extrabold tracking-tight" style={{ color: 'var(--text)' }}>
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent)' }}>
                  <Zap size={14} color="var(--logo-icon, var(--accent-contrast, #fff))" strokeWidth={2.5} />
                </div>
                <span>SwiftShare</span>
              </Link>
              <Link
                to="/changelog"
                title="View product changelog"
                className="text-xs font-mono opacity-70 hover:opacity-100 hover:text-[var(--accent)] hover:underline transition-all"
              >
                v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : (import.meta.env.PACKAGE_VERSION || '0.8.5')}
              </Link>
            </div>
            <p className="text-xs max-w-md" style={{ color: 'var(--text-3)' }}>
              {SITE.summary} {PRIVACY_FACTS.short}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map(({ icon: SocialIcon, href, label, external }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="w-8 h-8 inline-flex items-center justify-center rounded-xl transition-all hover:scale-105 border border-[var(--border)]/40 hover:border-[var(--accent)]/40 hover:text-[var(--text)] flex-shrink-0"
                style={{ color: 'var(--text-3)', background: 'var(--bg-sunken)' }}
              >
                <SocialIcon size={15} />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-3)' }}>
          <p>© {new Date().getFullYear()} SwiftShare</p>
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            <Link to="/join" className="hover:underline">Receive</Link>
            <Link to="/faq" className="hover:underline">FAQ</Link>
            <Link to="/security" className="hover:underline">Security</Link>
            <Link to="/privacy" className="hover:underline">Privacy</Link>
            <Link to="/terms" className="hover:underline">Terms</Link>
            <Link to="/changelog" className="hover:underline">Changelog</Link>
            <Link to="/report-abuse" className="hover:underline" style={{ color: 'var(--danger)' }}>Report abuse</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
