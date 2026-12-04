import React from 'react'
import { Link } from 'react-router-dom'
import ContentPageLayout from '../components/ContentPageLayout'
import { GUIDES, GUIDE_SECTIONS, guidePath } from '../content/guides.js'

export default function GuidesIndexPage() {
  return (
    <ContentPageLayout path="/guides">
      {Object.entries(GUIDE_SECTIONS).map(([key, section]) => (
        <section key={key} aria-labelledby={`guides-${key}`}>
          <h2 id={`guides-${key}`}>{section.label}</h2>
          <ul className="not-prose grid gap-3 sm:grid-cols-2" style={{ listStyle: 'none', paddingLeft: 0 }}>
            {GUIDES.filter((g) => g.section === key).map((guide) => (
              <li key={guide.slug} className="m-0 p-0">
                <Link
                  to={guidePath(guide)}
                  className="block h-full p-4 rounded-xl border transition-colors hover:border-[var(--accent)]"
                  style={{ background: 'var(--surface)', borderColor: 'var(--border)', textDecoration: 'none' }}
                >
                  <span className="block font-semibold mb-1" style={{ color: 'var(--text)' }}>{guide.title}</span>
                  <span className="block text-sm" style={{ color: 'var(--text-3)' }}>{guide.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </ContentPageLayout>
  )
}
