import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Homepage',
  description: 'Manage Prime Fast EV homepage banners.',
  canonical: '/admin/banners',
  indexable: false,
});

export default function Layout({ children }) {
  return children;
}
