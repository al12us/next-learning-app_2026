import { NextRequest, NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';
import { getAuthenticatedUser } from '@/lib/session';
import { AppError, isValidAvatarDataUrl } from '@/lib/security';

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Neautorizat' }, { status: 401 });
    }

    const body = await request.json();
    const { avatar } = body;

    if (!avatar) {
      return NextResponse.json({ error: 'Imagine lipsă' }, { status: 400 });
    }

    if (typeof avatar === 'string' && avatar.length > 2.8 * 1024 * 1024) {
      return NextResponse.json({ error: 'Imaginea este prea mare (maxim 2MB).' }, { status: 400 });
    }

    if (!isValidAvatarDataUrl(avatar)) {
      return NextResponse.json(
        { error: 'Format invalid. Sunt permise doar imagini PNG, JPEG, WebP sau GIF.' },
        { status: 400 }
      );
    }

    await authController.updateAvatar(user.email, avatar);

    return NextResponse.json({ message: 'Avatar actualizat cu succes', avatar }, { status: 200 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[PUT /api/me/avatar]', error);
    return NextResponse.json({ error: 'Eroare internă a serverului' }, { status: 500 });
  }
}
