import { NextRequest, NextResponse } from 'next/server';
import { postController } from '@/controllers/postController';
import { verifyToken } from '@/lib/auth';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const tokenVal = request.cookies.get('auth-token')?.value;
    if (!tokenVal) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a aprecia un articol.' },
        { status: 401 }
      );
    }

    const payload = await verifyToken(tokenVal);
    if (!payload?.sub) {
      return NextResponse.json(
        { error: 'Sesiune invalidă sau expirată.' },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const userId = Number(payload.sub);

    const result = await postController.toggleLike(id, userId);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      liked: result.liked,
      likesCount: result.likesCount
    }, { status: 200 });

  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Eroare la procesarea aprecierii.' },
      { status: 500 }
    );
  }
}
