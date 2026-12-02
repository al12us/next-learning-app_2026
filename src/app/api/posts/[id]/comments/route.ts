import { NextRequest, NextResponse } from 'next/server';
import { postController } from '@/controllers/postController';
import { getAuthenticatedUser } from '@/lib/session';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST: Adaugă un comentariu nou pe articol
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a lăsa un comentariu.' },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    if (!body.content?.trim()) {
      return NextResponse.json(
        { error: 'Conținutul comentariului este obligatoriu.' },
        { status: 400 }
      );
    }

    const result = await postController.addComment(id, user.id, body.content);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: 'Comentariul a fost adăugat cu succes!',
      comment: result.comment
    }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/posts/[id]/comments]', error);
    return NextResponse.json(
      { error: 'Eroare internă la adăugarea comentariului.' },
      { status: 500 }
    );
  }
}

// DELETE: Șterge un comentariu (verificând apartenența la articolul [id], autorul sau ADMIN)
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a șterge un comentariu.' },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    if (!body.commentId) {
      return NextResponse.json(
        { error: 'ID-ul comentariului este obligatoriu.' },
        { status: 400 }
      );
    }

    const result = await postController.deleteComment(
      body.commentId,
      { id: user.id, email: user.email, role: user.role },
      id
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: result.message
    }, { status: 200 });
  } catch (error) {
    console.error('[DELETE /api/posts/[id]/comments]', error);
    return NextResponse.json(
      { error: 'Eroare internă la ștergerea comentariului.' },
      { status: 500 }
    );
  }
}
