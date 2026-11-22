import { prisma } from '@/lib/prisma';
import { htmlEscape } from '@/lib/security';

export const postController = {
  // GET: Returnează toate articolele din baza de date SQLite cu like-uri și număr comentarii
  getAll: async (currentUserId?: number) => {
    // Populare automată inițială dacă baza de date nu are niciun articol
    const count = await prisma.post.count();
    if (count === 0) {
      await prisma.post.createMany({
        data: [
          {
            title: "Primul meu articol Next.js",
            authorName: "Alexutu",
            content: "Next.js este un framework React fantastic care ne permite să creăm aplicații web rapide și sigure.",
            imageUrl: "https://picsum.photos/seed/picsum1/800/400"
          },
          {
            title: "De ce iubesc Server Components",
            authorName: "Alexutu",
            content: "Server Components îmbunătățesc performanța și securitatea aplicațiilor web reducând pachetul de JavaScript trimis pe client.",
            imageUrl: "https://picsum.photos/seed/picsum2/800/400"
          }
        ]
      });
    }

    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true, avatar: true }
        },
        _count: {
          select: { comments: true, likes: true }
        },
        likes: {
          where: { userId: currentUserId ?? -1 }
        }
      }
    });

    // Mapează autorul pentru compatibilitate cu interfața frontend (PostCard / PostsPage)
    return posts.map(p => ({
      id: p.id,
      title: p.title,
      author: p.author?.name || p.authorName,
      authorId: p.authorId,
      authorEmail: p.author?.email || null,
      content: p.content,
      imageUrl: p.imageUrl,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      likesCount: p._count.likes,
      commentsCount: p._count.comments,
      isLiked: Boolean(p.likes && p.likes.length > 0)
    }));
  },

  // GET: Returnează un articol după ID cu toate comentariile și like-urile
  getById: async (id: number | string, currentUserId?: number) => {
    const numericId = Number(id);
    if (isNaN(numericId)) return null;

    const post = await prisma.post.findUnique({
      where: { id: numericId },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true, avatar: true }
        },
        comments: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: { id: true, name: true, email: true, role: true, avatar: true }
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
      authorEmail: post.author?.email || null,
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
          email: c.author.email,
          role: c.author.role,
          avatar: c.author.avatar
        }
      }))
    };
  },

  // POST: Adaugă un articol nou în SQLite
  create: async (data: { title: string; author?: string; content: string; authorId?: number; email?: string }) => {
    const sanitizedTitle = htmlEscape(data.title || '');
    const sanitizedAuthor = htmlEscape(data.author || 'Anonim');
    const sanitizedContent = htmlEscape(data.content || '');

    // Dacă avem emailul utilizatorului autentificat, îl conectăm ca autor
    let resolvedAuthorId = data.authorId;
    if (!resolvedAuthorId && data.email) {
      const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase().trim() } });
      if (user) resolvedAuthorId = user.id;
    }

    const randomSeed = Math.floor(Math.random() * 1000);
    const imageUrl = `https://picsum.photos/seed/${randomSeed}/800/400`;

    const newPost = await prisma.post.create({
      data: {
        title: sanitizedTitle,
        content: sanitizedContent,
        authorName: sanitizedAuthor,
        imageUrl,
        authorId: resolvedAuthorId || null,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true }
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
    requester: { email: string; role: 'ADMIN' | 'USER' }
  ) => {
    const numericId = Number(id);
    const existing = await prisma.post.findUnique({
      where: { id: numericId },
      include: { author: true }
    });
    if (!existing) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    // Doar autorul sau un utilizator cu rol ADMIN poate edita
    const isOwner = existing.author?.email?.toLowerCase() === requester.email.toLowerCase();
    if (!isOwner && requester.role !== 'ADMIN') {
      return { success: false, status: 403, message: "Nu ai permisiunea de a edita acest articol!" };
    }

    const updated = await prisma.post.update({
      where: { id: numericId },
      data: {
        ...(data.title ? { title: htmlEscape(data.title) } : {}),
        ...(data.content ? { content: htmlEscape(data.content) } : {})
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
        authorEmail: existing.author?.email || null,
        content: updated.content,
        imageUrl: updated.imageUrl,
        updatedAt: updated.updatedAt
      }
    };
  },

  // DELETE: Șterge un articol din SQLite cu verificare de permisiune
  delete: async (
    id: number | string,
    requester: { email: string; role: 'ADMIN' | 'USER' }
  ) => {
    const numericId = Number(id);
    const existing = await prisma.post.findUnique({
      where: { id: numericId },
      include: { author: true }
    });
    if (!existing) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    // Doar autorul sau un utilizator cu rol ADMIN poate șterge
    const isOwner = existing.author?.email?.toLowerCase() === requester.email.toLowerCase();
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
    const numericPostId = Number(postId);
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
    const numericPostId = Number(postId);
    const post = await prisma.post.findUnique({ where: { id: numericPostId } });
    if (!post) {
      return { success: false, status: 404, message: "Articolul nu a fost găsit!" };
    }

    const trimmed = content?.trim();
    if (!trimmed) {
      return { success: false, status: 400, message: "Comentariul nu poate fi gol!" };
    }

    const sanitizedContent = htmlEscape(trimmed);

    const comment = await prisma.comment.create({
      data: {
        postId: numericPostId,
        authorId: userId,
        content: sanitizedContent
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true, avatar: true }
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

  // DELETE COMMENT: Șterge un comentariu cu verificare de permisiune
  deleteComment: async (commentId: number | string, requester: { email: string, role: string }) => {
    const numericCommentId = Number(commentId);
    const comment = await prisma.comment.findUnique({
      where: { id: numericCommentId },
      include: { author: true }
    });

    if (!comment) {
      return { success: false, status: 404, message: "Comentariul nu a fost găsit!" };
    }

    const isOwner = comment.author.email.toLowerCase() === requester.email.toLowerCase();
    if (!isOwner && requester.role !== 'ADMIN') {
      return { success: false, status: 403, message: "Nu ai permisiunea de a șterge acest comentariu!" };
    }

    await prisma.comment.delete({ where: { id: numericCommentId } });
    return { success: true, status: 200, message: "Comentariul a fost șters cu succes!" };
  }
};
