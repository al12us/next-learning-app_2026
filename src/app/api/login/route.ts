import { NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';
import { signToken } from '@/lib/auth';
import { AppError } from '@/lib/security';
import {
  getClientIP,
  checkRateLimit,
  resetRateLimit,
  rateLimitExceededResponse,
} from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const ip = getClientIP(request);
    const rl = checkRateLimit('login', ip, 5);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.remainingMs ?? 15 * 60 * 1000, 5);
    }

    const body = await request.json();
    if (!body.email || !body.password) {
      return NextResponse.json({ error: 'Email și parolă obligatorii.' }, { status: 400 });
    }

    const user = await authController.login({
      email: body.email,
      password: body.password,
    });

    resetRateLimit('login', ip);

    const response = NextResponse.json({ message: 'Login cu succes', user }, { status: 200 });

    const jwtToken = await signToken({
      sub: String(user.id),
      email: user.email,
      role: user.role as 'ADMIN' | 'USER',
      name: user.name,
    });

    response.cookies.set('auth-token', jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[POST /api/login]', error);
    return NextResponse.json({ error: 'Eroare internă la autentificare.' }, { status: 500 });
  }
}
