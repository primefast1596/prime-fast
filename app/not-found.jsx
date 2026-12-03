import Link from 'next/link';
import { pageHead } from '@/lib/pageMeta';

export const metadata = pageHead({
  title: 'Page not found',
  description: 'That page is not available at Prime Fast EV.',
  canonical: '/',
  indexable: false,
});

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="text-gray-500 mt-2">Page not found</p>
      <Link href="/" className="mt-6 bg-black text-white px-6 py-2 rounded-lg">Go Home</Link>
    </div>
  );
}