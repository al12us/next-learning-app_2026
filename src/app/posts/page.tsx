import Link from 'next/link';
import PostForm from '@/components/PostForm';
import PostCard from '@/components/PostCard';
import { postController } from '@/controllers/postController';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Articole & Blog 📝 | NextApp',
  description: 'Citește cele mai noi articole și postează propriile tale creații.',
};

export const dynamic = 'force-dynamic';

export default async function PostsPage() {
  // Preluăm sesiunea utilizatorului din cookie-ul JWT pe Server
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  const currentUser = token ? await verifyToken(token) : null;

  // Preluăm articolele cu datele de like asociate utilizatorului curent
  const posts = await postController.getAll(currentUser ? Number(currentUser.sub) : undefined);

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
          Listă randată pe server cu suport complet pentru <strong>Like-uri</strong> și <strong>Comentarii</strong>.
        </p>
      </div>

      {/* Lista de Articole */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
        {posts.length === 0 ? (
          <div className="glass-card-static" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📭</div>
            <p>Nu există niciun articol publicat încă. Folosește formularul de mai jos pentru a crea primul articol!</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} />
          ))
        )}
      </div>

      {/* Formularul de Adăugare Articol (sau banner CTA dacă nu este logat) */}
      <PostForm currentUser={currentUser} />

      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '24px', marginTop: '36px' }}>
        <Link href="/" className="btn btn-ghost">
          ⬅ Înapoi la Acasă
        </Link>
      </div>
    </main>
  );
}
