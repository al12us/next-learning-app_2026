import { NextRequest, NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';
import { getAuthenticatedUser } from '@/lib/session';
import { AppError } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Neautorizat! Trebuie să fii autentificat.' }, { status: 401 });
    }

    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Parola actuală și parola nouă sunt obligatorii.' }, { status: 400 });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return NextResponse.json({ error: 'Noua parolă trebuie să aibă cel puțin 8 caractere.' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'Noua parolă și confirmarea parolei nu coincid.' }, { status: 400 });
    }

    await authController.changePassword(user.email, currentPassword, newPassword);

    return NextResponse.json({
      message: 'Parola a fost modificată cu succes!'
    }, { status: 200 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[POST /api/me/change-password]', error);
    return NextResponse.json({ error: 'Eroare internă la schimbarea parolei.' }, { status: 500 });
  }
}
