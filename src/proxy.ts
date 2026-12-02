import { NextResponse, NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;
  const session = token ? await verifyToken(token) : null;

  // ─── 1. Protecție rute API Blog: /api/posts ───────────────────────────────
  if (pathname.startsWith('/api/posts')) {
    if (request.method === 'GET') {
      return NextResponse.next();
    }

    if (!session) {
      return NextResponse.json(
        { error: 'Neautorizat! Trebuie să fii autentificat pentru a efectua această acțiune.' },
        { status: 401 }
      );
    }

    return NextResponse.next();
  }

  // ─── 2. Protecție asistent AI: /api/ai ────────────────────────────────────
  if (pathname.startsWith('/api/ai')) {
    if (!session) {
      return NextResponse.json(
        { error: 'Neautorizat! Trebuie să fii autentificat pentru a folosi asistentul AI.' },
        { status: 401 }
      );
    }
  }

  // ─── 3. Protecție pagini private: /profile ─────────────────────────────────
  if (pathname.startsWith('/profile')) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // ─── 4. Pagini de Auth (/login, /register) când utilizatorul e deja conectat
  if (pathname === '/login' || pathname === '/register') {
    if (session) {
      return NextResponse.redirect(new URL('/profile', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/posts/:path*', '/api/ai/:path*', '/profile/:path*', '/login', '/register'],
};
