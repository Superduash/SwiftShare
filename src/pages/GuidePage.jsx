import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import ContentPageLayout from '../components/ContentPageLayout'
import NotFoundPage from './NotFoundPage'
import { pageFor } from '../content/pages.js'
import { guideBySlug, guidePath } from '../content/guides.js'

// Template for every /send, /alternatives and /use-cases page. Content lives
// in src/content/guides.js; this file only lays it out.
export default function GuidePage({ pathname }) {
  const location = useLocation()
  const page = pageFor(pathname || location.pathname)
  if (!page || page.kind !== 'guide') return <NotFoundPage />
  const { guide } = page

  return (
    <ContentPageLayout path={page.path} lead={guide.intro[0]} faqs={guide.faq}>
      <p>{guide.intro[1]}</p>

      {guide.compare && (
        <section aria-labelledby="compare">
          <h2 id="compare">At a glance</h2>
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border)' }}>
            <table>
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">Feature</span></th>
                  {guide.compare.columns.map((column) => <th key={column} scope="col">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {guide.compare.rows.map(([label, ...cells]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {cells.map((cell, index) => <td key={index}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {guide.compare.note && <p className="mt-3 text-sm" style={{ color: 'var(--text-3)' }}>{guide.compare.note}</p>}
        </section>
      )}

      <section aria-labelledby="steps">
        <h2 id="steps">Steps</h2>
        <ol>
          {guide.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>

      <section aria-labelledby="good-to-know">
        <h2 id="good-to-know">Good to know</h2>
        {guide.notes.map((note) => (
          <div key={note.title}>
            <h3>{note.title}</h3>
            <p>{note.body}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="when-not">
        <h2 id="when-not">When SwiftShare is not the right tool</h2>
        <ul>
          {guide.whenNot.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>

      {guide.related?.length > 0 && (
        <section aria-labelledby="related">
          <h2 id="related">Related guides</h2>
          <ul>
            {guide.related.map(guideBySlug).filter(Boolean).map((related) => (
              <li key={related.slug}><Link to={guidePath(related)}>{related.title}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </ContentPageLayout>
  )
}
