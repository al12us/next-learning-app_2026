import { NextResponse, NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Folosim jose direct în middleware (Edge Runtime compatible)
// Nu folosim @/lib/auth pentru că middleware-ul rulează pe Edge Runtime
// și path alias-urile pot fi problematice — importăm jose direct.
const getJwtSecret = () =>
  new TextEncoder().encode(process.env.JWT_SECRET ?? 'fallback-secret-replace-me-asap');

interface AuthSession {
  email: string;
  role: 'ADMIN' | 'USER';
}

// Verificare criptografică reală a JWT-ului semnat cu HS256
async function verifyAuthToken(tokenValue?: string): Promise<AuthSession | null> {
  if (!tokenValue) return null;

  try {
    const { payload } = await jwtVerify(tokenValue, getJwtSecret());
    const email = payload.email as string;
    const role = payload.role as 'ADMIN' | 'USER';

    if (!email || !role) return null;
    if (role !== 'ADMIN' && role !== 'USER') return null;

    return { email, role };
  } catch {
    // Token expirat, semnatură invalidă sau malformat
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;
  const session = await verifyAuthToken(token);

  // ─── 1. Protecție rute API: /api/posts ─────────────────────────────────────
  if (pathname.startsWith('/api/posts')) {
    // GET este public (oricine poate citi articolele din blog)
    if (request.method === 'GET') {
      return NextResponse.next();
    }

    // Pentru orice modificare (POST, PUT, DELETE), utilizatorul trebuie să fie autentificat
    if (!session) {
      return NextResponse.json(
        { error: 'Neautorizat! Trebuie să fii autentificat pentru a efectua această acțiune.' },
        { status: 401 }
      );
    }

    // POST: orice utilizator autentificat (USER sau ADMIN) poate adăuga articole
    if (request.method === 'POST') {
      return NextResponse.next();
    }

    // PUT și DELETE: doar administratorii au dreptul de modificare/ștergere
    if (request.method === 'PUT' || request.method === 'DELETE') {
      if (session.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'Acces interzis! Doar administratorii pot edita sau șterge articole.' },
          { status: 403 }
        );
      }
    }
  }

  // ─── 2. Protecție pagini private: /profile ─────────────────────────────────
  if (pathname.startsWith('/profile')) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // ─── 3. Pagini de Auth (/login, /register) când utilizatorul e deja conectat
  if (pathname === '/login' || pathname === '/register') {
    if (session) {
      return NextResponse.redirect(new URL('/profile', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/posts/:path*', '/profile/:path*', '/login', '/register'],
};
