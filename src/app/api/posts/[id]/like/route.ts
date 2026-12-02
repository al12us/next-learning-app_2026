import { NextRequest, NextResponse } from 'next/server';
import { postController } from '@/controllers/postController';
import { getAuthenticatedUser } from '@/lib/session';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a aprecia un articol.' },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const result = await postController.toggleLike(id, user.id);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      liked: result.liked,
      likesCount: result.likesCount
    }, { status: 200 });
  } catch (error) {
    console.error('[POST /api/posts/[id]/like]', error);
    return NextResponse.json(
      { error: 'Eroare internă la procesarea aprecierii.' },
      { status: 500 }
    );
  }
}
