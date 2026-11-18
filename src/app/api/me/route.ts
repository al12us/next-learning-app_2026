import { NextRequest, NextResponse } from 'next/server';
import { authController } from '@/controllers/authController';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const tokenVal = request.cookies.get('auth-token')?.value;

  if (!tokenVal) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    // Verificăm și decodăm JWT-ul criptografic
    const payload = await verifyToken(tokenVal);

    if (!payload?.email) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const user = await authController.getUserByEmail(payload.email);

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({ authenticated: true, user }, { status: 200 });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
