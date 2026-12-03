import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Categories',
  description: 'Manage Prime Fast EV categories.',
  canonical: '/admin/categories',
  indexable: false,
});

export default function Layout({ children }) {
  return children;
}
