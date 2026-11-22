import { NextResponse, NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Folosim jose direct în middleware (Edge Runtime compatible)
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
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;
  const session = await verifyAuthToken(token);

  // ─── 1. Protecție rute API Blog: /api/posts ───────────────────────────────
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

    // Validarea proprietății (autorul articolului vs ADMIN) se face la nivelul rutei API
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
