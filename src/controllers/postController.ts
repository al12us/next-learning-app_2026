import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { parsePositiveInt, validateSafeCoverImageUrl } from '@/lib/security';

export interface PostRequester {
  id: number;
  email: string;
  role: 'ADMIN' | 'USER';
}

export type PostSortOption = 'newest' | 'popular';

export interface PostListOptions {
  currentUserId?: number;
  query?: string;
  sort?: PostSortOption;
  page?: number;
  pageSize?: number;
}

function buildPostInclude(currentUserId?: number) {
  return {
    author: {
      select: { id: true, name: true, role: true, avatar: true },
    },
    _count: {
      select: { comments: true, likes: true },
    },
    likes: {
      where: { userId: currentUserId ?? -1 },
    },
  } satisfies Prisma.PostInclude;
}

type PostWithMeta = Prisma.PostGetPayload<{ include: ReturnType<typeof buildPostInclude> }>;

function mapPostSummary(p: PostWithMeta) {
  return {
    id: p.id,
    title: p.title,
    author: p.author?.name || p.authorName,
    authorId: p.authorId,
    content: p.content,
    imageUrl: p.imageUrl,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    likesCount: p._count.likes,
    commentsCount: p._count.comments,
    isLiked: Boolean(p.likes && p.likes.length > 0),
  };
}

export const postController = {
  // GET: Returnează toate articolele din baza de date SQLite cu like-uri și număr comentarii (fără PII/email public)
  getAll: async (currentUserId?: number) => {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: buildPostInclude(currentUserId),
    });

    return posts.map(mapPostSummary);
  },

  // LIST: Returnează articole filtrate, sortate și paginate pentru blog
  list: async (options: PostListOptions = {}) => {
    const cleanQuery = options.query?.trim() || '';
    const sort: PostSortOption = options.sort === 'popular' ? 'popular' : 'newest';
    const rawPageSize = options.pageSize ?? 5;
    const pageSize = Math.min(Math.max(1, Number.isInteger(rawPageSize) ? rawPageSize : 5), 50);

    const where: Prisma.PostWhereInput = cleanQuery
      ? {
          OR: [
            { title: { contains: cleanQuery } },
            { content: { contains: cleanQuery } },
            { authorName: { contains: cleanQuery } },
            { author: { is: { name: { contains: cleanQuery } } } },
          ],
        }
      : {};

    const orderBy: Prisma.PostOrderByWithRelationInput[] =
      sort === 'popular'
        ? [{ likes: { _count: 'desc' } }, { createdAt: 'desc' }]
        : [{ createdAt: 'desc' }];

    const totalCount = await prisma.post.count({ where });
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const requestedPage = options.page && Number.isInteger(options.page) && options.page > 0 ? options.page : 1;
    const page = Math.min(requestedPage, totalPages);

    const posts = await prisma.post.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: buildPostInclude(options.currentUserId),
    });

    return {
      posts: posts.map(mapPostSummary),
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  },

  // GET: Returnează un articol după ID cu toate comentariile și like-urile (fără PII/email public)
  getById: async (id: number | string, currentUserId?: number) => {
    const numericId = parsePositiveInt(id);
    if (!numericId) return null;

    const post = await prisma.post.findUnique({
      where: { id: numericId },
      include: {
        author: {
          select: { id: true, name: true, role: true, avatar: true }
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: { id: true, name: true, role: true, avatar: true }
            }
          }
        },
        _count: {
          select: { likes: true, comments: true }
        },
        likes: {
          where: { userId: currentUserId ?? -1 }
        }
      }
    });

    if (!post) return null;

    return {
      id: post.id,
      title: post.title,
      author: post.author?.name || post.authorName,
      authorId: post.authorId,
      content: post.content,
      imageUrl: post.imageUrl,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      likesCount: post._count.likes,
      commentsCount: post._count.comments,
      isLiked: Boolean(post.likes && post.likes.length > 0),
      comments: post.comments.map(c => ({
        id: c.id,
        content: c.content,
        createdAt: c.createdAt,
        author: {
          id: c.author.id,
          name: c.author.name,
          role: c.author.role,
          avatar: c.author.avatar
        }
      }))
    };
  },

  // POST: Adaugă un articol nou în SQLite (React escapează nativ la randare — fără double-escaping în DB)
  create: async (data: {
    title: string;
    author?: string;
    content: string;
    imageUrl?: string;
    authorId?: number;
    email?: string;
  }) => {
    const cleanTitle = (data.title || '').trim();
    const cleanAuthor = (data.author || 'Anonim').trim();
    const cleanContent = (data.content || '').trim();
    const validatedCover = validateSafeCoverImageUrl(data.imageUrl);

    let resolvedAuthorId = data.authorId;
    if (!resolvedAuthorId && data.email) {
      const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase().trim() } });
      if (user) resolvedAuthorId = user.id;
    }

    const randomSeed = Math.floor(Math.random() * 1000);
    const imageUrl = validatedCover ?? `https://picsum.photos/seed/${randomSeed}/800/400`;

    const newPost = await prisma.post.create({
      data: {
        title: cleanTitle,
        content: cleanContent,
        authorName: cleanAuthor,
        imageUrl,
        authorId: resolvedAuthorId || null,
      },
      include: {
        author: {
          select: { id: true, name: true, role: true }
        }
      }
    });

    return {
      id: newPost.id,
      title: newPost.title,
      author: newPost.author?.name || newPost.authorName,
      authorId: newPost.authorId,
      content: newPost.content,
      imageUrl: newPost.imageUrl,
      createdAt: newPost.createdAt
    };
  },

  // PUT: Actualizează un articol existent în SQLite cu verificare de permisiune
  update: async (
    id: number | string,
    data: { title?: string; content?: string },
    requester: PostRequester
  ) => {
    const numericId = parsePositiveInt(id);
    if (!numericId) {
      return { success: false, status: 400, message: "ID-ul articolului este invalid!" };
    }

    const existing = await prisma.post.findUnique({
      where: { id: numericId },
      include: { author: { select: { id: true, name: true } } }
    });
    if (!existing) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    // Doar autorul sau un utilizator cu rol ADMIN poate edita
    const isOwner = existing.authorId !== null && existing.authorId === requester.id;
    if (!isOwner && requester.role !== 'ADMIN') {
      return { success: false, status: 403, message: "Nu ai permisiunea de a edita acest articol!" };
    }

    const cleanTitle = typeof data.title === 'string' ? data.title.trim() : undefined;
    const cleanContent = typeof data.content === 'string' ? data.content.trim() : undefined;

    if ((data.title !== undefined && !cleanTitle) || (data.content !== undefined && !cleanContent)) {
      return { success: false, status: 400, message: "Titlul și conținutul nu pot fi goale!" };
    }

    const updated = await prisma.post.update({
      where: { id: numericId },
      data: {
        ...(cleanTitle ? { title: cleanTitle } : {}),
        ...(cleanContent ? { content: cleanContent } : {})
      }
    });

    return {
      success: true,
      status: 200,
      post: {
        id: updated.id,
        title: updated.title,
        author: existing.author?.name || updated.authorName,
        authorId: updated.authorId,
        content: updated.content,
        imageUrl: updated.imageUrl,
        updatedAt: updated.updatedAt
      }
    };
  },

  // DELETE: Șterge un articol din SQLite cu verificare de permisiune
  delete: async (
    id: number | string,
    requester: PostRequester
  ) => {
    const numericId = parsePositiveInt(id);
    if (!numericId) {
      return { success: false, status: 400, message: "ID-ul articolului este invalid!" };
    }

    const existing = await prisma.post.findUnique({
      where: { id: numericId },
      select: { id: true, title: true, authorId: true }
    });
    if (!existing) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    // Doar autorul sau un utilizator cu rol ADMIN poate șterge
    const isOwner = existing.authorId !== null && existing.authorId === requester.id;
    if (!isOwner && requester.role !== 'ADMIN') {
      return { success: false, status: 403, message: "Nu ai permisiunea de a șterge acest articol!" };
    }

    const deleted = await prisma.post.delete({
      where: { id: numericId }
    });

    return {
      success: true,
      status: 200,
      post: {
        id: deleted.id,
        title: deleted.title
      }
    };
  },

  // TOGGLE LIKE: Like / Unlike pe un articol
  toggleLike: async (postId: number | string, userId: number) => {
    const numericPostId = parsePositiveInt(postId);
    if (!numericPostId) {
      return { success: false, status: 400, message: "ID-ul articolului este invalid!" };
    }

    const post = await prisma.post.findUnique({ where: { id: numericPostId } });
    if (!post) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    const existingLike = await prisma.like.findUnique({
      where: {
        postId_userId: {
          postId: numericPostId,
          userId
        }
      }
    });

    if (existingLike) {
      await prisma.like.delete({
        where: { id: existingLike.id }
      });
      const likesCount = await prisma.like.count({ where: { postId: numericPostId } });
      return { success: true, status: 200, liked: false, likesCount };
    } else {
      await prisma.like.create({
        data: {
          postId: numericPostId,
          userId
        }
      });
      const likesCount = await prisma.like.count({ where: { postId: numericPostId } });
      return { success: true, status: 200, liked: true, likesCount };
    }
  },

  // ADD COMMENT: Adaugă comentariu pe un articol
  addComment: async (postId: number | string, userId: number, content: string) => {
    const numericPostId = parsePositiveInt(postId);
    if (!numericPostId) {
      return { success: false, status: 400, message: "ID-ul articolului este invalid!" };
    }

    const post = await prisma.post.findUnique({ where: { id: numericPostId } });
    if (!post) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    const trimmed = typeof content === 'string' ? content.trim() : '';
    if (!trimmed) {
      return { success: false, status: 400, message: "Comentariul nu poate fi gol!" };
    }

    const comment = await prisma.comment.create({
      data: {
        postId: numericPostId,
        authorId: userId,
        content: trimmed
      },
      include: {
        author: {
          select: { id: true, name: true, role: true, avatar: true }
        }
      }
    });

    return {
      success: true,
      status: 201,
      comment: {
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt,
        author: comment.author
      }
    };
  },

  // DELETE COMMENT: Șterge un comentariu cu verificare de apartenență la articol și permisiune
  deleteComment: async (
    commentId: number | string,
    requester: PostRequester,
    expectedPostId?: number | string
  ) => {
    const numericCommentId = parsePositiveInt(commentId);
    if (!numericCommentId) {
      return { success: false, status: 400, message: "ID-ul comentariului este invalid!" };
    }

    const numericPostId = expectedPostId !== undefined ? parsePositiveInt(expectedPostId) : null;
    if (expectedPostId !== undefined && !numericPostId) {
      return { success: false, status: 400, message: "ID-ul articolului este invalid!" };
    }

    const comment = await prisma.comment.findUnique({
      where: { id: numericCommentId },
      select: { id: true, postId: true, authorId: true }
    });

    if (!comment) {
      return { success: false, status: 404, message: "Comentariul nu a fost găsit!" };
    }

    if (numericPostId !== null && comment.postId !== numericPostId) {
      return { success: false, status: 404, message: "Comentariul nu aparține acestui articol!" };
    }

    const isOwner = comment.authorId === requester.id;
    if (!isOwner && requester.role !== 'ADMIN') {
      return { success: false, status: 403, message: "Nu ai permisiunea de a șterge acest comentariu!" };
    }

    await prisma.comment.delete({ where: { id: numericCommentId } });
    return { success: true, status: 200, message: "Comentariul a fost șters cu succes!" };
  }
};
