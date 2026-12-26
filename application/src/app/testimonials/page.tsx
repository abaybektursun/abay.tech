// src/app/testimonials/page.tsx
import type { Metadata } from 'next';
import Reviews from '@/components/reviews';
import { reviews } from '@/data/testimonials';

export const metadata: Metadata = {
  title: 'Testimonials',
  description: 'What founders, researchers, and engineering leaders say about working with Abay Bektursun.',
  alternates: { canonical: '/testimonials' },
  openGraph: {
    title: 'Testimonials — abay.tech',
    description: 'What founders, researchers, and engineering leaders say about working with Abay Bektursun.',
    url: '/testimonials',
    siteName: 'abay.tech',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Testimonials — abay.tech',
    description: 'What founders, researchers, and engineering leaders say about working with Abay Bektursun.',
    creator: '@abaybektursun',
  },
};

export default function ReviewsPage() {
  return <Reviews reviews={reviews} />;
}
