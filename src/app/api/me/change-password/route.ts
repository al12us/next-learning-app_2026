import { NextRequest, NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';
import { verifyToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const tokenVal = request.cookies.get('auth-token')?.value;

    if (!tokenVal) {
      return NextResponse.json({ error: 'Neautorizat! Trebuie să fii autentificat.' }, { status: 401 });
    }

    const payload = await verifyToken(tokenVal);
    if (!payload?.email) {
      return NextResponse.json({ error: 'Sesiune invalidă sau expirată.' }, { status: 401 });
    }

    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Parola actuală și parola nouă sunt obligatorii.' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'Noua parolă trebuie să aibă cel puțin 8 caractere.' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'Noua parolă și confirmarea parolei nu coincid.' }, { status: 400 });
    }

    // Efectuăm schimbarea securizată
    await authController.changePassword(payload.email, currentPassword, newPassword);

    return NextResponse.json({
      message: 'Parola a fost modificată cu succes!'
    }, { status: 200 });

  } catch (error: any) {
    return NextResponse.json({
      error: error.message || 'Eroare la schimbarea parolei.'
    }, { status: 400 });
  }
}
