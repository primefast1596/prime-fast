import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Products',
  description: 'Manage Prime Fast EV products.',
  canonical: '/admin/products',
  indexable: false,
});

export default function Layout({ children }) {
  return children;
}
