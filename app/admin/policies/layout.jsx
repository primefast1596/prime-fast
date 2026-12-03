import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Policies',
  description: 'Manage Prime Fast EV contact details and policy pages.',
  canonical: '/admin/policies',
  indexable: false,
});

export default function Layout({ children }) {
  return children;
}
