import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Reviews',
  description: 'Manage Prime Fast EV homepage reviews.',
  canonical: '/admin/testimonials',
  indexable: false,
});

export default function Layout({ children }) {
  return children;
}
