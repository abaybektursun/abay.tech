/**
 * Single source of truth for site identity, metadata, and navigation.
 */
export const SITE = {
  name: 'Abay Bektursun',
  domain: 'abay.tech',
  url: 'https://abay.tech',
  twitter: '@abaybektursun',
  description:
    'Independent ML researcher and systems engineer. Writing on frontier models, systems, and software.',
  gaId: 'G-Z50F6SX483',
  nav: [
    { href: '/', label: 'About' },
    { href: '/projects', label: 'Projects' },
    { href: '/consulting', label: 'Consulting' },
  ],
} as const;
