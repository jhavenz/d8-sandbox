import { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION } from './seo'

export function jsonLd(schema: Record<string, unknown>) {
  return { 'script:ld+json': { '@context': 'https://schema.org', ...schema } }
}

export function organizationSchema() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Havy.tech LLC',
    url: 'https://havy.tech',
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
    operatingSystem: 'macOS',
    image: `${SITE_URL}/og-image.png`,
    codeRepository: 'https://github.com/havy-tech/daemon8',
    publisher: { '@id': `${SITE_URL}/#organization` },
    offers: {
      '@type': 'Offer',
      price: '100.00',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/#pricing`,
      description: 'Unlimited devices, per year. Free 7-day trial, no credit card required.',
    },
  }
}

export function faqPageSchema(faqs: Array<{ q: string; a: string }>) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  }
}
