import Link from 'next/link';
import PostForm from '@/components/PostForm';
import PostCard from '@/components/PostCard';
import PostsToolbar from '@/components/PostsToolbar';
import { postController, PostSortOption } from '@/controllers/postController';
import { getAuthenticatedUser } from '@/lib/session';
import { parsePositiveInt } from '@/lib/security';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Articole & Blog 📝 | NextApp',
  description: 'Citește cele mai noi articole și postează propriile tale creații.',
};

export const dynamic = 'force-dynamic';

interface PostsPageProps {
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}

function buildPostsPageHref(query: string, sort: PostSortOption, page: number): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (sort !== 'newest') params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  const qs = params.toString();
  return qs ? `/posts?${qs}` : '/posts';
}

export default async function PostsPage({ searchParams }: PostsPageProps) {
  const resolvedParams = await searchParams;
  const query = typeof resolvedParams.q === 'string' ? resolvedParams.q.trim() : '';
  const sort: PostSortOption = resolvedParams.sort === 'popular' ? 'popular' : 'newest';
  const requestedPage = parsePositiveInt(resolvedParams.page) ?? 1;

  // Preluăm sesiunea autentificată verificată live din DB (fără a expune email-ul în HTML-ul public)
  const authUser = await getAuthenticatedUser();
  const safeCurrentUser = authUser
    ? { id: authUser.id, name: authUser.name, role: authUser.role }
    : null;

  // Preluăm articolele filtrate, sortate și paginate pentru blog
  const { posts, totalCount, page, totalPages } = await postController.list({
    currentUserId: authUser?.id,
    query,
    sort,
    page: requestedPage,
    pageSize: 5,
  });

  return (
    <main className="app-container animate-fade-in" style={{ maxWidth: '840px' }}>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span className="badge badge-emerald">CRUD API & Server Component</span>
        </div>
        <h1 className="page-title">
          Blog & Articole 📝
        </h1>
        <p className="page-subtitle">
          Listă randată pe server cu căutare, sortare, paginare, suport pentru <strong>Like-uri</strong> și <strong>Comentarii</strong>.
        </p>
      </div>

      {/* Bară de căutare și sortare */}
      <PostsToolbar
        key={`${query}|${sort}`}
        initialQuery={query}
        initialSort={sort}
        totalCount={totalCount}
      />

      {/* Lista de Articole */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
        {posts.length === 0 ? (
          <div className="glass-card-static" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📭</div>
            {query ? (
              <>
                <p style={{ marginBottom: '16px' }}>
                  Nu am găsit niciun articol care să conțină <strong>&ldquo;{query}&rdquo;</strong>.
                </p>
                <Link href="/posts" className="btn btn-secondary btn-sm">
                  Vezi toate articolele
                </Link>
              </>
            ) : (
              <p>Nu există niciun articol publicat încă. Folosește formularul de mai jos pentru a crea primul articol!</p>
            )}
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={safeCurrentUser} />
          ))
        )}
      </div>

      {/* Paginare */}
      {totalPages > 1 && (
        <nav
          aria-label="Paginare articole"
          className="glass-card-static"
          style={{
            padding: '14px 18px',
            marginBottom: '32px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {page > 1 ? (
            <Link href={buildPostsPageHref(query, sort, page - 1)} className="btn btn-secondary btn-sm">
              ⬅ Anterior
            </Link>
          ) : (
            <span className="btn btn-ghost btn-sm" style={{ opacity: 0.45, pointerEvents: 'none' }}>
              ⬅ Anterior
            </span>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <Link
                key={pageNum}
                href={buildPostsPageHref(query, sort, pageNum)}
                className={`btn btn-sm ${pageNum === page ? 'btn-primary' : 'btn-ghost'}`}
                style={{ minWidth: '36px', textAlign: 'center', padding: '6px 10px' }}
              >
                {pageNum}
              </Link>
            ))}
          </div>

          {page < totalPages ? (
            <Link href={buildPostsPageHref(query, sort, page + 1)} className="btn btn-secondary btn-sm">
              Următor ➔
            </Link>
          ) : (
            <span className="btn btn-ghost btn-sm" style={{ opacity: 0.45, pointerEvents: 'none' }}>
              Următor ➔
            </span>
          )}
        </nav>
      )}

      {/* Formularul de Adăugare Articol (sau banner CTA dacă nu este logat) */}
      <PostForm currentUser={safeCurrentUser} />

      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '24px', marginTop: '36px' }}>
        <Link href="/" className="btn btn-ghost">
          ⬅ Înapoi la Acasă
        </Link>
      </div>
    </main>
  );
}
