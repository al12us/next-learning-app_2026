import { NextRequest, NextResponse } from 'next/server';
import { postController } from '@/controllers/postController';
import { verifyToken } from '@/lib/auth';

// Funcție utilitară: extrage emailul din JWT-ul semnat criptografic
async function getAuthEmail(request: NextRequest): Promise<string | undefined> {
  const tokenVal = request.cookies.get('auth-token')?.value;
  if (!tokenVal) return undefined;

  const payload = await verifyToken(tokenVal);
  return payload?.email ?? undefined;
}

export async function GET() {
  try {
    const posts = await postController.getAll();
    return NextResponse.json(posts);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la preluarea articolelor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = await getAuthEmail(request);

    const newPost = await postController.create({
      ...body,
      email: email || undefined
    });

    return NextResponse.json({
      message: "Articolul a fost salvat cu succes în baza de date!",
      post: newPost
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la crearea articolului" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ message: "ID-ul articolului este obligatoriu!" }, { status: 400 });
    }

    const updatedPost = await postController.update(body.id, body);

    if (!updatedPost) {
      return NextResponse.json({ message: "Articolul nu a fost găsit!" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Articolul a fost actualizat cu succes în baza de date!",
      post: updatedPost
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la actualizarea articolului" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ message: "ID-ul articolului este obligatoriu!" }, { status: 400 });
    }

    const deletedPost = await postController.delete(body.id);

    if (!deletedPost) {
      return NextResponse.json({ message: "Articolul nu a fost găsit!" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Articolul a fost șters cu succes din baza de date!",
      post: deletedPost
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la ștergerea articolului" }, { status: 500 });
  }
}
