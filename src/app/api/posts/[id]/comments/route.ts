import { NextRequest, NextResponse } from 'next/server';
import { postController } from '@/controllers/postController';
import { verifyToken } from '@/lib/auth';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST: Adaugă un comentariu nou pe articol
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const tokenVal = request.cookies.get('auth-token')?.value;
    if (!tokenVal) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a lăsa un comentariu.' },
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
    const body = await request.json();

    if (!body.content?.trim()) {
      return NextResponse.json(
        { error: 'Conținutul comentariului este obligatoriu.' },
        { status: 400 }
      );
    }

    const result = await postController.addComment(id, Number(payload.sub), body.content);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: 'Comentariul a fost adăugat cu succes!',
      comment: result.comment
    }, { status: 201 });

  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Eroare la adăugarea comentariului.' },
      { status: 500 }
    );
  }
}

// DELETE: Șterge un comentariu (doar autorul sau ADMIN)
export async function DELETE(request: NextRequest, _context: RouteContext) {
  try {
    const tokenVal = request.cookies.get('auth-token')?.value;
    if (!tokenVal) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a șterge un comentariu.' },
        { status: 401 }
      );
    }

    const payload = await verifyToken(tokenVal);
    if (!payload?.email) {
      return NextResponse.json(
        { error: 'Sesiune invalidă sau expirată.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    if (!body.commentId) {
      return NextResponse.json(
        { error: 'ID-ul comentariului este obligatoriu.' },
        { status: 400 }
      );
    }

    const result = await postController.deleteComment(body.commentId, {
      email: payload.email,
      role: payload.role
    });

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: result.message
    }, { status: 200 });

  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Eroare la ștergerea comentariului.' },
      { status: 500 }
    );
  }
}
