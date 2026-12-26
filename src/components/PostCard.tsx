'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

export interface Post {
  id: number;
  title: string;
  author: string;
  authorId?: number | null;
  content: string;
  imageUrl?: string | null;
  likesCount?: number;
  commentsCount?: number;
  isLiked?: boolean;
}

export interface CurrentUser {
  id?: number;
  sub?: string;
  role: 'ADMIN' | 'USER';
  name?: string;
}

interface PostCardProps {
  post: Post;
  currentUser?: CurrentUser | null;
  isDetailView?: boolean;
}

export default function PostCard({ post, currentUser, isDetailView = false }: PostCardProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content);
  const [isLoading, setIsLoading] = useState(false);

  // Stări pentru Like Optimist sincronizate automat cu prop-urile la refresh
  const propIsLiked = Boolean(post.isLiked);
  const propLikesCount = post.likesCount ?? 0;
  const [likeOverride, setLikeOverride] = useState<{
    baseLiked: boolean;
    baseCount: number;
    isLiked: boolean;
    likesCount: number;
  } | null>(null);
  const [isLiking, setIsLiking] = useState(false);

  const hasActiveLikeOverride =
    likeOverride !== null &&
    likeOverride.baseLiked === propIsLiked &&
    likeOverride.baseCount === propLikesCount;

  const isLiked = hasActiveLikeOverride ? likeOverride.isLiked : propIsLiked;
  const likesCount = hasActiveLikeOverride ? likeOverride.likesCount : propLikesCount;

  const currentUserId = currentUser?.id ?? (currentUser?.sub ? Number(currentUser.sub) : null);

  // Verificare drepturi după ID (fără a expune email-uri publice)
  const isOwner = Boolean(
    currentUserId &&
    post.authorId !== null &&
    post.authorId !== undefined &&
    post.authorId === currentUserId
  );
  const isAdmin = currentUser?.role === 'ADMIN';
  const canModify = isOwner || isAdmin;

  // ─── TOGGLE LIKE (OPTIMISTIC UI) ────────────────────────────
  const handleToggleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!currentUser) {
      router.push(`/login?redirect=${encodeURIComponent(isDetailView ? `/posts/${post.id}` : '/posts')}`);
      return;
    }

    if (isLiking) return;
    setIsLiking(true);

    const prevLiked = isLiked;
    const prevCount = likesCount;

    setLikeOverride({
      baseLiked: propIsLiked,
      baseCount: propLikesCount,
      isLiked: !prevLiked,
      likesCount: prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1,
    });

    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setLikeOverride({
          baseLiked: propIsLiked,
          baseCount: propLikesCount,
          isLiked: prevLiked,
          likesCount: prevCount,
        });
      } else {
        setLikeOverride({
          baseLiked: propIsLiked,
          baseCount: propLikesCount,
          isLiked: data.liked,
          likesCount: data.likesCount,
        });
      }
    } catch {
      setLikeOverride({
        baseLiked: propIsLiked,
        baseCount: propLikesCount,
        isLiked: prevLiked,
        likesCount: prevCount,
      });
    } finally {
      setIsLiking(false);
    }
  };

  // ─── ȘTERGERE ARTICOL ───────────────────────────────────────
  const handleDelete = async () => {
    if (!confirm(`Sigur vrei să ștergi articolul "${post.title}"?`)) return;
    setIsLoading(true);

    try {
      const res = await fetch('/api/posts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: post.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Eroare la ștergerea articolului.');
        return;
      }

      if (isDetailView) {
        router.push('/posts');
      } else {
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      alert('Eroare de conexiune la ștergerea articolului.');
    } finally {
      setIsLoading(false);
    }
  };

  // ─── ACTUALIZARE ARTICOL ────────────────────────────────────
  const handleUpdate = async () => {
    if (!editTitle.trim() || !editContent.trim()) return;
    setIsLoading(true);

    try {
      const res = await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: post.id, title: editTitle, content: editContent }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Eroare la actualizarea articolului.');
        return;
      }

      setIsEditing(false);
      router.refresh();
    } catch (err) {
      console.error(err);
      alert('Eroare de conexiune la salvarea modificărilor.');
    } finally {
      setIsLoading(false);
    }
  };

  const isPicsumCover = Boolean(post.imageUrl && post.imageUrl.startsWith('https://picsum.photos/'));

  const coverImage = post.imageUrl ? (
    <div style={{ width: '100%', height: isDetailView ? '300px' : '220px', position: 'relative', marginBottom: '16px', borderRadius: '10px', overflow: 'hidden' }}>
      <Image
        src={post.imageUrl}
        alt={`Cover image for ${post.title}`}
        fill
        unoptimized={!isPicsumCover}
        style={{ objectFit: 'cover' }}
        className={isDetailView ? undefined : 'hover-scale'}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        priority={post.id <= 2 || isDetailView}
      />
    </div>
  ) : null;

  return (
    <article className="glass-card" style={{ padding: '24px' }}>
      {isEditing ? (
        // ── Modul Editare ──
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label className="form-label">Titlul Articolului</label>
            <input
              className="form-input"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Titlu articol..."
            />
          </div>

          <div>
            <label className="form-label">Conținut</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: '120px', resize: 'vertical' }}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder="Conținutul..."
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <button
              onClick={handleUpdate}
              disabled={isLoading}
              className="btn btn-primary btn-sm"
            >
              {isLoading ? '⏳ Se salvează...' : '✅ Salvează Modificările'}
            </button>
            <button
              onClick={() => {
                setIsEditing(false);
                setEditTitle(post.title);
                setEditContent(post.content);
              }}
              className="btn btn-ghost btn-sm"
            >
              ✖ Anulează
            </button>
          </div>
        </div>
      ) : (
        // ── Modul Vizualizare (randează direct prop-urile actuale) ──
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {coverImage && (
            isDetailView ? coverImage : (
              <Link href={`/posts/${post.id}`} style={{ display: 'block' }}>
                {coverImage}
              </Link>
            )
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
            {isDetailView ? (
              <h1 style={{ fontSize: '1.65rem', color: 'var(--text-primary)', lineHeight: '1.35' }}>
                {post.title}
              </h1>
            ) : (
              <Link href={`/posts/${post.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)', lineHeight: '1.4', cursor: 'pointer', transition: 'color 0.2s' }}>
                  {post.title}
                </h2>
              </Link>
            )}
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              {isOwner && (
                <span className="badge badge-cyan" style={{ fontSize: '0.72rem', textTransform: 'none' }}>
                  Articolul tău
                </span>
              )}
              {isAdmin && !isOwner && (
                <span className="badge badge-rose" style={{ fontSize: '0.72rem', textTransform: 'none' }}>
                  Mod Admin
                </span>
              )}
              <span className="badge badge-indigo" style={{ textTransform: 'none', flexShrink: 0 }}>
                ID #{post.id}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <span>✍️ Autor: <strong style={{ color: '#c7d2fe' }}>{post.author}</strong></span>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: isDetailView ? '1.02rem' : '0.95rem', lineHeight: '1.65', marginBottom: '16px', whiteSpace: 'pre-wrap' }}>
            {isDetailView || post.content.length <= 220
              ? post.content
              : `${post.content.slice(0, 220)}...`}
          </p>

          {/* Bara socială: Like-uri, Comentarii și Acțiuni */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={handleToggleLike}
                disabled={isLiking}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  background: isLiked ? 'rgba(244, 63, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  color: isLiked ? '#fb7185' : 'var(--text-secondary)',
                  border: isLiked ? '1px solid rgba(244, 63, 94, 0.45)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  fontSize: '0.85rem'
                }}
                title={currentUser ? (isLiked ? 'Nu mai aprecia' : 'Apreciază') : 'Autentifică-te pentru a da like'}
              >
                <span style={{ transform: isLiked ? 'scale(1.2)' : 'scale(1)', transition: 'transform 0.15s ease' }}>
                  {isLiked ? '❤️' : '🤍'}
                </span>
                <span style={{ fontWeight: '600' }}>{likesCount}</span>
              </button>

              {isDetailView ? (
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 10px' }}>
                  <span>💬</span>
                  <span>{post.commentsCount ?? 0} {post.commentsCount === 1 ? 'comentariu' : 'comentarii'}</span>
                </span>
              ) : (
                <Link
                  href={`/posts/${post.id}`}
                  className="btn btn-ghost btn-sm"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    borderRadius: '20px',
                    color: 'var(--text-secondary)',
                    textDecoration: 'none',
                    fontSize: '0.85rem'
                  }}
                >
                  <span>💬</span>
                  <span>{post.commentsCount ?? 0} {post.commentsCount === 1 ? 'comentariu' : 'comentarii'}</span>
                </Link>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {!isDetailView && (
                <Link
                  href={`/posts/${post.id}`}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '6px 14px', fontSize: '0.82rem' }}
                >
                  Citește Tot ➔
                </Link>
              )}

              {canModify && (
                <>
                  <button
                    onClick={() => {
                      setEditTitle(post.title);
                      setEditContent(post.content);
                      setIsEditing(true);
                    }}
                    className="btn btn-warning btn-sm"
                    style={{ padding: '6px 10px' }}
                    title="Editează articolul"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={isLoading}
                    className="btn btn-danger btn-sm"
                    style={{ padding: '6px 10px' }}
                    title="Șterge articolul"
                  >
                    {isLoading ? '⏳' : '🗑️'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
