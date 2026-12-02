import { NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';
import { AppError } from '@/lib/security';
import {
  getClientIP,
  checkRateLimit,
  rateLimitExceededResponse,
} from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const ip = getClientIP(request);
    const rl = checkRateLimit('forgot-password', ip, 5);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.remainingMs ?? 15 * 60 * 1000, 5);
    }

    const { email } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Emailul este obligatoriu.' }, { status: 400 });
    }

    const token = await authController.createResetToken(email);

    if (!token) {
      if (process.env.NODE_ENV !== 'production') {
        return NextResponse.json({
          error: `Adresa "${email}" nu există în baza de date! Te rugăm să te înregistrezi mai întâi (/register).`,
        }, { status: 404 });
      }

      return NextResponse.json({
        message: 'Dacă adresa există în sistem, vei primi instrucțiunile de resetare.',
      }, { status: 200 });
    }

    const resetLink = `/reset-password?token=${token}`;

    return NextResponse.json({
      message: 'Link-ul de resetare a fost generat cu succes!',
      devResetLink: process.env.NODE_ENV !== 'production' ? resetLink : undefined,
    }, { status: 200 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[POST /api/forgot-password]', error);
    return NextResponse.json({ error: 'Eroare internă.' }, { status: 500 });
  }
}
