import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAuthenticatedUser } from '@/lib/session';
import { postController } from '@/controllers/postController';
import CommentsSection from '@/components/CommentsSection';
import PostCard from '@/components/PostCard';

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = 'force-dynamic';

export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params;

  const authUser = await getAuthenticatedUser();
  const safeCurrentUser = authUser
    ? { id: authUser.id, name: authUser.name, role: authUser.role }
    : null;

  const post = await postController.getById(id, authUser?.id);

  if (!post) {
    notFound();
  }

  const formattedDate = new Date(post.createdAt).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <main className="app-container animate-fade-in" style={{ maxWidth: '840px', paddingBottom: '60px' }}>
      {/* Bara de sus: Buton Înapoi + Dată publicare */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <Link href="/posts" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          ⬅ Înapoi la toate articolele
        </Link>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          📅 Publicat pe {formattedDate}
        </span>
      </div>

      {/* Articolul complet */}
      <div style={{ marginBottom: '32px' }}>
        <PostCard
          post={{
            id: post.id,
            title: post.title,
            author: post.author,
            authorId: post.authorId,
            content: post.content,
            imageUrl: post.imageUrl,
            likesCount: post.likesCount,
            commentsCount: post.commentsCount,
            isLiked: post.isLiked
          }}
          currentUser={safeCurrentUser}
          isDetailView={true}
        />
      </div>

      {/* Secțiunea de Comentarii */}
      <CommentsSection
        postId={post.id}
        initialComments={post.comments}
        currentUser={safeCurrentUser}
      />
    </main>
  );
}
