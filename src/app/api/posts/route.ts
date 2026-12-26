import { NextRequest, NextResponse } from 'next/server';
import { postController, PostSortOption } from '@/controllers/postController';
import { getAuthenticatedUser } from '@/lib/session';
import { AppError, parsePositiveInt } from '@/lib/security';

// GET: public (suportă opțional ?q=&sort=&page=&pageSize=, plus isLiked când există sesiune)
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    const params = request.nextUrl.searchParams;
    const hasFilterParams =
      params.has('q') || params.has('sort') || params.has('page') || params.has('pageSize');

    if (hasFilterParams) {
      const query = params.get('q') ?? '';
      const sort: PostSortOption = params.get('sort') === 'popular' ? 'popular' : 'newest';
      const page = parsePositiveInt(params.get('page')) ?? 1;
      const pageSize = parsePositiveInt(params.get('pageSize')) ?? 5;

      const result = await postController.list({
        currentUserId: user?.id,
        query,
        sort,
        page,
        pageSize,
      });
      return NextResponse.json(result);
    }

    const posts = await postController.getAll(user?.id);
    return NextResponse.json(posts);
  } catch (error) {
    console.error('[GET /api/posts]', error);
    return NextResponse.json({ error: "Eroare la preluarea articolelor." }, { status: 500 });
  }
}

// POST: doar utilizatori autentificați și existenți în DB
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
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

    const newPost = await postController.create({
      title: body.title,
      content: body.content,
      imageUrl: body.imageUrl,
      author: user.name,
      authorId: user.id,
      email: user.email,
    });

    return NextResponse.json({
      message: "Articolul a fost salvat cu succes în baza de date!",
      post: newPost
    }, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('[POST /api/posts]', error);
    return NextResponse.json({ error: "Eroare la crearea articolului." }, { status: 500 });
  }
}

// PUT: doar autorul sau un ADMIN (rol verificat live din DB)
export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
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
      { title: body.title, content: body.content },
      { id: user.id, email: user.email, role: user.role }
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: "Articolul a fost actualizat cu succes în baza de date!",
      post: result.post
    });
  } catch (error) {
    console.error('[PUT /api/posts]', error);
    return NextResponse.json({ error: "Eroare la actualizarea articolului." }, { status: 500 });
  }
}

// DELETE: doar autorul sau un ADMIN (rol verificat live din DB)
export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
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
      { id: user.id, email: user.email, role: user.role }
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    return NextResponse.json({
      message: "Articolul a fost șters cu succes din baza de date!",
      post: result.post
    });
  } catch (error) {
    console.error('[DELETE /api/posts]', error);
    return NextResponse.json({ error: "Eroare la ștergerea articolului." }, { status: 500 });
  }
}
