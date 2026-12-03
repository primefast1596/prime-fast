import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Account',
  description: 'Your Prime Fast EV account.',
  canonical: '/account',
  indexable: false,
});

export default function AccountLayout({ children }) {
  return children;
}
