import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Customers',
  description: 'View customers who placed WhatsApp orders.',
  canonical: '/admin/customers',
  indexable: false,
});

export default function Layout({ children }) {
  return children;
}
