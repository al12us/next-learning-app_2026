import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/auth';

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const includeActivity = request.nextUrl.searchParams.get('include') === 'activity';
    if (!includeActivity) {
      return NextResponse.json({ authenticated: true, user }, { status: 200 });
    }

    const [postsCount, commentsCount, likesReceived, userPosts] = await Promise.all([
      prisma.post.count({ where: { authorId: user.id } }),
      prisma.comment.count({ where: { authorId: user.id } }),
      prisma.like.count({ where: { post: { authorId: user.id } } }),
      prisma.post.findMany({
        where: { authorId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          title: true,
          createdAt: true,
          _count: {
            select: { likes: true, comments: true },
          },
        },
      }),
    ]);

    return NextResponse.json(
      {
        authenticated: true,
        user,
        activity: {
          stats: {
            postsCount,
            commentsCount,
            likesReceived,
          },
          posts: userPosts.map((p) => ({
            id: p.id,
            title: p.title,
            createdAt: p.createdAt,
            likesCount: p._count.likes,
            commentsCount: p._count.comments,
          })),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[GET /api/me]', error);
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Trebuie să fii autentificat pentru a modifica profilul.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawName = typeof body?.name === 'string' ? body.name.trim() : '';

    if (rawName.length < MIN_NAME_LENGTH || rawName.length > MAX_NAME_LENGTH) {
      return NextResponse.json(
        { error: `Numele trebuie să aibă între ${MIN_NAME_LENGTH} și ${MAX_NAME_LENGTH} de caractere.` },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { name: rawName },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
      },
    });

    const response = NextResponse.json(
      {
        message: 'Numele afișat a fost actualizat cu succes!',
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role === 'ADMIN' ? 'ADMIN' : 'USER',
          avatar: updatedUser.avatar,
        },
      },
      { status: 200 }
    );

    const jwtToken = await signToken({
      sub: String(updatedUser.id),
      email: updatedUser.email,
      role: updatedUser.role === 'ADMIN' ? 'ADMIN' : 'USER',
      name: updatedUser.name,
    });

    response.cookies.set('auth-token', jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    console.error('[PATCH /api/me]', error);
    return NextResponse.json({ error: 'Eroare internă la actualizarea profilului.' }, { status: 500 });
  }
}
