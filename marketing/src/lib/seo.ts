const SITE_URL = 'https://daemon8.ai'
const SITE_NAME = 'Daemon8'
const DEFAULT_DESCRIPTION = 'A local runtime observation daemon for AI coding agents. Console, SQL, network, DOM -- streamed to every MCP client simultaneously. Built in Rust.'
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`

interface SeoOptions {
  title: string
  description?: string
  image?: string
  path?: string
  type?: 'website' | 'article'
}

export function seo({
  title,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  path = '/',
  type = 'website',
}: SeoOptions) {
  const url = `${SITE_URL}${path}`
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} -- ${SITE_NAME}`

  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: description },
      { property: 'og:type', content: type },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:image', content: image },
      { property: 'og:url', content: url },
      { property: 'og:site_name', content: SITE_NAME },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: image },
    ],
    links: [
      { rel: 'canonical', href: url },
    ],
  }
}
