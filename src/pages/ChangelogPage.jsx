import React from 'react'
import ContentPageLayout from '../components/ContentPageLayout'
import { RELEASES } from '../content/changelog.js'
import { pageFor } from '../content/pages.js'

const PAGE = pageFor('/changelog')

export default function ChangelogPage() {
  return (
    <ContentPageLayout
      title={PAGE.h1}
      seoTitle={PAGE.title}
      description="What changed in each version of SwiftShare, newest first."
    >
      <div className="relative ml-1 sm:ml-2">
        <div
          className="absolute left-[7px] top-3 bottom-4 w-0.5 rounded-full"
          style={{ background: 'linear-gradient(180deg, var(--accent) 0%, var(--border) 20%, var(--border) 100%)' }}
          aria-hidden="true"
        />

        <ol className="space-y-10 list-none p-0 m-0">
          {RELEASES.map((release, index) => {
            const latest = index === 0
            return (
              <li key={release.version} className="relative pl-7 sm:pl-9">
                <div
                  className="absolute left-0 top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center"
                  style={{ background: 'var(--bg)', borderColor: latest ? 'var(--accent)' : 'var(--border)' }}
                  aria-hidden="true"
                >
                  {latest && <div className="w-2 h-2 rounded-full" style={{ background: 'var(--accent)' }} />}
                </div>

                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-1.5">
                  <h2 className="font-display font-bold text-lg sm:text-xl m-0" style={{ color: 'var(--text)' }}>
                    {release.title}
                  </h2>
                  {latest && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                      Latest
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm mb-3" style={{ color: 'var(--text-3)' }}>
                  Version {release.version}, {release.date}
                </p>

                <ul className="space-y-2 text-sm list-disc pl-5" style={{ color: 'var(--text-2)' }}>
                  {release.changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ol>
      </div>
    </ContentPageLayout>
  )
}
