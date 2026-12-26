import type { Metadata } from 'next'
import { ToolsResearchHub } from '@/components/tools-and-research/tools-research-hub'
import { BASE_URL } from '@/lib/constants'

export const viewport = { viewportFit: 'cover' } as const

export const metadata: Metadata = {
  title: 'Tools & Research',
  description:
    'Explore security tools, research, cloud agents and bug report triage from Bluethroat Labs.',
  alternates: { canonical: '/tools-and-research' },
  openGraph: {
    type: 'website',
    url: '/tools-and-research',
    title: 'Tools & Research | Bluethroat Labs',
    description:
      'Explore security tools, research, cloud agents and bug report triage from Bluethroat Labs.',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tools & Research | Bluethroat Labs',
    description:
      'Explore security tools, research, cloud agents and bug report triage from Bluethroat Labs.',
    images: ['/og-image.png'],
  },
}

const collectionJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  '@id': `${BASE_URL}/tools-and-research`,
  name: 'Tools & Research | Bluethroat Labs',
  url: `${BASE_URL}/tools-and-research`,
  description:
    'Explore security tools, research, cloud agents and bug report triage from Bluethroat Labs.',
  publisher: {
    '@type': 'Organization',
    '@id': `${BASE_URL}/#organization`,
    name: 'Bluethroat Labs',
  },
}

export default function ToolsAndResearchPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <ToolsResearchHub />
    </>
  )
}
