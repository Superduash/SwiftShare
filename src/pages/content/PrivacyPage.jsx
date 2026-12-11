import React from 'react'
import { Link } from 'react-router-dom'
import ContentPageLayout from '../../components/ContentPageLayout'
import { PRIVACY_FACTS, expiryList } from '../../content/site'

export default function PrivacyPage() {
  return (
    <ContentPageLayout
      title="Privacy Policy"
      seoTitle="Privacy Policy | SwiftShare"
      description="Exactly what SwiftShare stores about transfers and visits, how long, and how to turn visit counting off."
      badge="Privacy"
      badgeColor="var(--success)"
    >
      <section className="space-y-6 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-2)' }}>
        <p className="text-sm sm:text-base" style={{ color: 'var(--text)' }}>
          {PRIVACY_FACTS.short} Here is what we store, why we store it, and how to turn visit counting off.
        </p>

        <div>
          <h2 className="text-lg sm:text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>
            1. Information we do not collect
          </h2>
          <p>
            SwiftShare does not require accounts, email addresses, phone numbers, or payment details. We do not load third-party ad networks, third-party analytics scripts, or cross-site tracking cookies.
          </p>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>
            2. Temporary file and text storage
          </h2>
          <p>
            {PRIVACY_FACTS.transfers} Transfers expire automatically after {expiryList()}, or right after the first download when Burn mode is on.
          </p>
          <p className="mt-2">
            {PRIVACY_FACTS.encryption}
          </p>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>
            3. Visit counts (what our analytics sends)
          </h2>
          <p className="mb-2">
            When you open a page, SwiftShare sends a first-party page-view beacon to our own backend. No third party receives this data. Each beacon includes:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {PRIVACY_FACTS.analytics.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2">
            Page-view records are kept for {PRIVACY_FACTS.analyticsRetentionDays} days. Retained IP addresses on expired transfer records are scrubbed after 30 days.
          </p>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>
            4. Opting out of visit counting
          </h2>
          <p>
            {PRIVACY_FACTS.optOut}
          </p>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-bold mb-2" style={{ color: 'var(--text)' }}>
            5. Contact
          </h2>
          <p>
            For privacy questions or removal requests, use our <Link to="/report-abuse" className="underline font-semibold" style={{ color: 'var(--accent)' }}>Report abuse</Link> page.
          </p>
        </div>
      </section>
    </ContentPageLayout>
  )
}
