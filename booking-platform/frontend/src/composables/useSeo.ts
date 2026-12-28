import { getCurrentInstance, onUnmounted } from 'vue'

const SITE = 'https://zarezerwuj.to'
const SITE_NAME = 'Zarezerwuj.To'
const DEFAULT_IMAGE = `${SITE}/social/og-image.png`

export interface SeoOptions {
  title: string
  description?: string
  image?: string
  path?: string
  type?: 'website' | 'article' | 'business.business'
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
  noindex?: boolean
}

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    document.head.appendChild(el)
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v))
  return el
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

/**
 * Ustawia tytuł, opis, Open Graph / Twitter Cards, canonical i dane strukturalne
 * dla bieżącego widoku. Po opuszczeniu widoku przywraca wartości domyślne.
 */
export function useSeo(options: SeoOptions) {
  const prevTitle = document.title
  const url = options.path ? `${SITE}${options.path}` : typeof window !== 'undefined' ? window.location.href : SITE
  const image = options.image?.startsWith('http') ? options.image : `${SITE}${options.image || '/social/og-image.png'}`

  document.title = `${options.title} | ${SITE_NAME}`

  if (options.description) {
    upsertMeta('meta[name="description"]', { name: 'description', content: options.description })
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: options.description })
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: options.description })
  }

  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: options.title })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: options.title })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: options.type || 'website' })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image })
  upsertMeta('meta[name="robots"]', { name: 'robots', content: options.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large' })
  upsertLink('canonical', url)

  // Dane strukturalne dla widoku
  const script = document.createElement('script')
  script.type = 'application/ld+json'
  script.dataset.seo = 'view'
  if (options.jsonLd) {
    const payload = Array.isArray(options.jsonLd) ? options.jsonLd : [options.jsonLd]
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': payload })
  }
  document.head.appendChild(script)

  // onUnmounted tylko w kontekście komponentu – applySeo() bywa wołane po await
  if (getCurrentInstance()) {
    onUnmounted(() => {
      document.title = prevTitle
      script.remove()
      upsertMeta('meta[name="robots"]', { name: 'robots', content: 'index, follow, max-image-preview:large' })
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: DEFAULT_IMAGE })
    })
  }
}

export const seoDefaults = { SITE, SITE_NAME, DEFAULT_IMAGE }
