import React, { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'

// Accessible FAQ list. Answers are always in the DOM (hidden when closed) so
// prerendered HTML and crawlers see the full text that FAQPage data describes.
export default function FaqAccordion({ items = [], defaultOpen = null, headingLevel = 3 }) {
  const [open, setOpen] = useState(defaultOpen)
  const baseId = useId()
  const Heading = `h${headingLevel}`

  return (
    <div className="space-y-2">
      {items.map((item, index) => {
        const isOpen = open === index
        const buttonId = `${baseId}-q${index}`
        const panelId = `${baseId}-a${index}`
        return (
          <div
            key={item.q}
            className="rounded-xl border transition-colors"
            style={{ background: isOpen ? 'var(--bg-elevated)' : 'var(--surface)', borderColor: isOpen ? 'var(--accent)' : 'var(--border)' }}
          >
            <Heading className="m-0 text-base">
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : index)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left font-semibold"
                style={{ color: 'var(--text)', touchAction: 'manipulation' }}
              >
                <span>{item.q}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="flex-shrink-0 transition-transform duration-200"
                  style={{ color: 'var(--text-3)', transform: isOpen ? 'rotate(180deg)' : 'none' }}
                />
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-4 pb-4 text-sm leading-relaxed"
              style={{ color: 'var(--text-2)' }}
            >
              {item.a}
            </div>
          </div>
        )
      })}
    </div>
  )
}
