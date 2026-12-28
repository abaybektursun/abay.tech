import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  outputFileTracingIncludes: {
    '/**': ['./public/og/portfolio/**', './src/app/portfolio/opengraph-image.jpg'],
  },
  outputFileTracingExcludes: {
    '*': ['.open-next/**'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [25, 45, 60, 75, 85],
  },
  transpilePackages: [
    'three',
    'hast-util-to-text',
    'rehype-katex',
    'streamdown',
  ],
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      {
        source: '/blog/2018/07/01/why-does-batch-normalization-work',
        destination: '/posts/why-does-batch',
        permanent: true,
      },
      {
        source: '/blog/2023/07/08/unseen-opportunities-mining-upwork-with-gpt',
        destination: '/posts/upwork',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/april_28_2026_gevity',
        destination: '/april_28_2026_gevity/index.html',
      },
      {
        source: '/april_28_2026_gevity/',
        destination: '/april_28_2026_gevity/index.html',
      },
    ]
  }
};

export default nextConfig;