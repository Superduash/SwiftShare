import React from 'react'
import ContentPageLayout from '../../components/ContentPageLayout'
import FaqAccordion from '../../components/ui/FaqAccordion'
import { FAQ_PAGE } from '../../content/faq.js'
import { pageFor } from '../../content/pages.js'

const PAGE = pageFor('/faq')

// Questions come from content/faq.js, the same list the FAQPage structured
// data is built from, so what Google reads matches what visitors see.
export default function FaqPage() {
  return (
    <ContentPageLayout
      title={PAGE.h1}
      seoTitle={PAGE.title}
      description="Limits, timers, passwords, privacy and which devices work."
    >
      <FaqAccordion items={FAQ_PAGE} headingLevel={2} />
    </ContentPageLayout>
  )
}
