import { prisma } from '@/lib/prisma';
import { htmlEscape } from '@/lib/security';

export const postController = {
  // GET: Returnează toate articolele din baza de date SQLite
  getAll: async () => {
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
        }
      }
    });

    // Mapează autorul pentru compatibilitate cu interfața frontend (PostCard / PostsPage)
    return posts.map(p => ({
      id: p.id,
      title: p.title,
      author: p.author?.name || p.authorName,
      authorId: p.authorId,
      content: p.content,
      imageUrl: p.imageUrl,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt
    }));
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

  // PUT: Actualizează un articol existent în SQLite
  update: async (id: number | string, data: { title?: string; content?: string }) => {
    const numericId = Number(id);
    const existing = await prisma.post.findUnique({ where: { id: numericId } });
    if (!existing) return null;

    const updated = await prisma.post.update({
      where: { id: numericId },
      data: {
        ...(data.title ? { title: htmlEscape(data.title) } : {}),
        ...(data.content ? { content: htmlEscape(data.content) } : {})
      }
    });

    return {
      id: updated.id,
      title: updated.title,
      author: updated.authorName,
      content: updated.content,
      imageUrl: updated.imageUrl,
      updatedAt: updated.updatedAt
    };
  },

  // DELETE: Șterge un articol din SQLite
  delete: async (id: number | string) => {
    const numericId = Number(id);
    const existing = await prisma.post.findUnique({ where: { id: numericId } });
    if (!existing) return null;

    const deleted = await prisma.post.delete({
      where: { id: numericId }
    });

    return {
      id: deleted.id,
      title: deleted.title
    };
  }
};
