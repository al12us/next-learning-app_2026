import { NextRequest, NextResponse } from 'next/server';
import { postController } from '@/controllers/postController';
import { verifyToken, JwtPayload } from '@/lib/auth';

// Helper: extrage sesiunea utilizatorului din JWT
async function getAuthSession(request: NextRequest): Promise<JwtPayload | null> {
  const tokenVal = request.cookies.get('auth-token')?.value;
  if (!tokenVal) return null;
  return await verifyToken(tokenVal);
}

// GET: public
export async function GET() {
  try {
    const posts = await postController.getAll();
    return NextResponse.json(posts);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la preluarea articolelor" }, { status: 500 });
  }
}

// POST: doar utilizatori autentificați, autorul este forțat din contul de autentificare
export async function POST(request: NextRequest) {
  try {
    const session = await getAuthSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Trebuie să fii autentificat pentru a publica un articol." },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (!body.title?.trim() || !body.content?.trim()) {
      return NextResponse.json(
        { error: "Titlul și conținutul articolului sunt obligatorii." },
        { status: 400 }
      );
    }

    // Numele autorului este securizat și legat direct de utilizatorul conectat
    const newPost = await postController.create({
      title: body.title,
      content: body.content,
      author: session.name,
      email: session.email
    });

    return NextResponse.json({
      message: "Articolul a fost salvat cu succes în baza de date!",
      post: newPost
    }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la crearea articolului" }, { status: 500 });
  }
}

// PUT: doar autorul sau un ADMIN poate edita
export async function PUT(request: NextRequest) {
  try {
    const session = await getAuthSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Trebuie să fii autentificat pentru a edita acest articol." },
        { status: 401 }
      );
    }

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "ID-ul articolului este obligatoriu!" }, { status: 400 });
    }

    const result = await postController.update(
      body.id,
      body,
      { email: session.email, role: session.role }
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: "Articolul a fost actualizat cu succes în baza de date!",
      post: result.post
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la actualizarea articolului" }, { status: 500 });
  }
}

// DELETE: doar autorul sau un ADMIN poate șterge
export async function DELETE(request: NextRequest) {
  try {
    const session = await getAuthSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Trebuie să fii autentificat pentru a șterge acest articol." },
        { status: 401 }
      );
    }

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "ID-ul articolului este obligatoriu!" }, { status: 400 });
    }

    const result = await postController.delete(
      body.id,
      { email: session.email, role: session.role }
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: "Articolul a fost șters cu succes din baza de date!",
      post: result.post
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Eroare la ștergerea articolului" }, { status: 500 });
  }
}
