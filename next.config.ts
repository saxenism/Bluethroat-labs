import type { NextConfig } from 'next'
import createMDX from '@next/mdx'
import withPlaiceholder from '@plaiceholder/next'
import {
  sanityHtmlEmbedPath,
  sanityHtmlSandbox,
} from './src/lib/sanity/html-embed'

const withMDX = createMDX({})

const isProduction = process.env.NODE_ENV === 'production'

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://vercel.live https://core.sanity-cdn.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cdn.sanity.io https://lh3.googleusercontent.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://*.api.sanity.io https://*.apicdn.sanity.io https://cdn.sanity.io https://sanity-cdn.com https://vitals.vercel-insights.com wss://*.api.sanity.io",
  "frame-src 'self' https:",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  'upgrade-insecure-requests',
].join('; ')

const studioCsp = contentSecurityPolicy.replace(
  "script-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
)

const htmlEmbedCsp = [
  'default-src https: data: blob:',
  'base-uri https:',
  "frame-ancestors 'self'",
  `sandbox ${sanityHtmlSandbox}`,
  "object-src 'none'",
  "script-src https: data: blob: 'unsafe-inline' 'unsafe-eval'",
  "style-src https: data: blob: 'unsafe-inline'",
  'connect-src https: wss: data: blob:',
  'form-action https:',
].join('; ')

const nextConfig: NextConfig = {
  pageExtensions: ['js', 'jsx', 'md', 'mdx', 'ts', 'tsx'],
  devIndicators: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.sanity.io', pathname: '/images/**' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // ...(isProduction
          //   ? [{ key: 'Content-Security-Policy', value: contentSecurityPolicy }]
          //   : []),
        ],
      },
      ...(isProduction
        ? [
            {
              source: '/studio/:path*', // for the Sanity Studio
              headers: [{ key: 'Content-Security-Policy', value: studioCsp }],
            },
            {
              source: '/((?!studio).*)', // everything except /studio
              headers: [
                {
                  key: 'Content-Security-Policy',
                  value: contentSecurityPolicy,
                },
              ],
            },
          ]
        : []),
      {
        source: `${sanityHtmlEmbedPath}/:asset`,
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: htmlEmbedCsp },
        ],
      },
    ]
  },
}

export default withPlaiceholder(withMDX(nextConfig))
