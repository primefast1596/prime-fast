import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/jwt';
import { productionOrigin } from '@/lib/site';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Admin write APIs that must have a valid admin JWT */
const ADMIN_WRITE_API_PREFIXES = [
  '/api/products',
  '/api/categories',
  '/api/attributes',
  '/api/banners',
  '/api/testimonials',
  '/api/policies',
  '/api/footer-links',
  '/api/store-profile',
  '/api/upload',
];

function hostRedirect(req) {
  if (process.env.VERCEL_ENV !== 'production') return null;
  const host = (req.headers.get('host') || '').toLowerCase();
  if (!host || host.startsWith('localhost') || host.startsWith('127.0.0.1')) return null;
  const target = productionOrigin();
  if (!target || host === target.host) return null;
  const url = req.nextUrl.clone();
  url.protocol = target.protocol;
  url.host = target.host;
  return NextResponse.redirect(url, 308);
}

function isAdminWriteApi(pathname, method) {
  if (!WRITE_METHODS.has(method)) return false;
  return ADMIN_WRITE_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function middleware(req) {
  const redirect = hostRedirect(req);
  if (redirect) return redirect;

  const { pathname } = req.nextUrl;
  const method = req.method.toUpperCase();

  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isLoginPage = pathname === '/login';
  const isWriteApi = isAdminWriteApi(pathname, method);

  if (!isAdminPage && !isLoginPage && !isWriteApi) return NextResponse.next();

  const token = req.cookies.get('token')?.value;
  const user = token ? await verifyToken(token) : null;
  const isAdmin = user?.role === 'admin';

  if (isLoginPage) {
    if (isAdmin) return NextResponse.redirect(new URL('/admin', req.url));
    return NextResponse.next();
  }

  if (isWriteApi) {
    if (!isAdmin) {
      return NextResponse.json(
        { success: false, message: token ? 'Forbidden' : 'Unauthorized' },
        { status: token ? 403 : 401 },
      );
    }
    return NextResponse.next();
  }

  // /admin and /admin/*
  if (!isAdmin) {
    const res = NextResponse.redirect(new URL('/login', req.url));
    if (token) res.cookies.delete('token');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\..*).*)'],
};
