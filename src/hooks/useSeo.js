import { useEffect } from 'react'
import { SITE } from '../content/site.js'
import { pageFor, canonicalUrl, ogImagePath, structuredData } from '../content/pages.js'
import { faqsFor } from '../content/faq.js'

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function setJsonLd(data) {
  let el = document.getElementById('ld-route')
  if (!data) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('script')
    el.type = 'application/ld+json'
    el.id = 'ld-route'
    document.head.appendChild(el)
  }
  el.textContent = JSON.stringify(data)
}

/**
 * Keeps the document head in step with SPA navigation: title, description,
 * robots, canonical, Open Graph, Twitter and the route's JSON-LD.
 * Pass `path` for registered pages (src/content/pages.js) and their values are
 * used; title/description override them. The same values are written into the
 * prerendered HTML at build time, so crawlers and the client agree.
 */
export function useSeo({ path, title, description, noindex = false } = {}) {
  useEffect(() => {
    const page = path ? pageFor(path) : null
    const finalTitle = title || page?.title || SITE.name
    const finalDescription = description || page?.description || SITE.summary
    document.title = finalTitle.includes(SITE.name) ? finalTitle : `${finalTitle} | ${SITE.name}`
    setMeta('name', 'description', finalDescription)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow, noarchive' : 'index, follow, max-image-preview:large')

    if (page && !noindex) {
      const url = canonicalUrl(page.path)
      const image = `${SITE.url}${ogImagePath(page)}`
      setCanonical(url)
      setMeta('property', 'og:title', finalTitle)
      setMeta('property', 'og:description', finalDescription)
      setMeta('property', 'og:url', url)
      setMeta('property', 'og:image', image)
      setMeta('name', 'twitter:title', finalTitle)
      setMeta('name', 'twitter:description', finalDescription)
      setMeta('name', 'twitter:image', image)
      setJsonLd(structuredData(page, { faqs: faqsFor(page.faq) }))
    } else {
      setCanonical(noindex ? null : `${SITE.url}${window.location.pathname}`)
      setJsonLd(null)
    }
  }, [path, title, description, noindex])
}
