const SITE_URL = 'https://daemon8.ai'
const SITE_NAME = 'Daemon8'
const DEFAULT_DESCRIPTION = 'Centralized logging for rich agentic autonomy. Daemon8 gives scattered runtime output one home — one local, durable, queryable stream for developers and AI agents.'

export function jsonLd(schema: Record<string, unknown>) {
  return { 'script:ld+json': { '@context': 'https://schema.org', ...schema } }
}

export function organizationSchema() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'mail@havy.tech',
      contactType: 'technical support',
    },
  }
}

export function webSiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}

export function webApplicationSchema() {
  return {
    '@type': 'WebApplication',
    '@id': `${SITE_URL}/#application`,
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'macOS, Linux, Windows',
    image: `${SITE_URL}/og-image.png`,
    publisher: { '@id': `${SITE_URL}/#organization` },
    offers: {
      '@type': 'Offer',
      price: '100.00',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/#pricing`,
      description: '$100/year. Unlimited devices.',
    },
  }
}
