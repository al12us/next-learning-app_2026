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
    const rl = checkRateLimit('register', ip, 5);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl.remainingMs ?? 15 * 60 * 1000, 5);
    }

    const body = await request.json();

    if (!body.name || !body.email || !body.password) {
      return NextResponse.json({ error: "Toate câmpurile sunt obligatorii." }, { status: 400 });
    }

    const newUser = await authController.register({
      name: body.name,
      email: body.email,
      password: body.password,
    });

    return NextResponse.json({ message: "Cont creat cu succes!", user: newUser }, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[POST /api/register]', error);
    return NextResponse.json({ error: "Eroare internă la crearea contului." }, { status: 500 });
  }
}
