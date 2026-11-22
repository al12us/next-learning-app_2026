import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { postController } from '@/controllers/postController';
import CommentsSection from '@/components/CommentsSection';
import PostCard from '@/components/PostCard';

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = 'force-dynamic';

export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params;

  // Preluăm sesiunea utilizatorului din JWT
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  const currentUser = token ? await verifyToken(token) : null;

  // Preluăm detaliile articolului din baza de date
  const post = await postController.getById(id, currentUser ? Number(currentUser.sub) : undefined);

  if (!post) {
    notFound();
  }

  // Formatare dată
  const formattedDate = new Date(post.createdAt).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <main className="app-container animate-fade-in" style={{ maxWidth: '840px', paddingBottom: '60px' }}>
      {/* Buton Înapoi */}
      <div style={{ marginBottom: '24px' }}>
        <Link href="/posts" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          ⬅ Înapoi la toate articolele
        </Link>
      </div>

      {/* Articolul Complet randat ca PostCard interactiv cu butoane de Like și Editare */}
      <div style={{ marginBottom: '32px' }}>
        <PostCard
          post={{
            id: post.id,
            title: post.title,
            author: post.author,
            authorId: post.authorId,
            authorEmail: post.authorEmail,
            content: post.content,
            imageUrl: post.imageUrl,
            likesCount: post.likesCount,
            commentsCount: post.commentsCount,
            isLiked: post.isLiked
          }}
          currentUser={currentUser}
        />
      </div>

      {/* Secțiunea de Comentarii */}
      <CommentsSection
        postId={post.id}
        initialComments={post.comments}
        currentUser={currentUser}
      />
    </main>
  );
}
