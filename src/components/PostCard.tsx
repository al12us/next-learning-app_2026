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
  authorEmail?: string | null;
  content: string;
  imageUrl?: string | null;
  likesCount?: number;
  commentsCount?: number;
  isLiked?: boolean;
}

export interface CurrentUser {
  email: string;
  role: 'ADMIN' | 'USER';
  name?: string;
  sub?: string;
}

interface PostCardProps {
  post: Post;
  currentUser?: CurrentUser | null;
}

export default function PostCard({ post, currentUser }: PostCardProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [isLoading, setIsLoading] = useState(false);

  // Stări pentru Like Optimist
  const [isLiked, setIsLiked] = useState(Boolean(post.isLiked));
  const [likesCount, setLikesCount] = useState(post.likesCount ?? 0);
  const [isLiking, setIsLiking] = useState(false);

  // Verificare drepturi: autorul articolului sau orice ADMIN
  const isOwner = !!(
    currentUser?.email &&
    post.authorEmail &&
    post.authorEmail.toLowerCase() === currentUser.email.toLowerCase()
  );
  const isAdmin = currentUser?.role === 'ADMIN';
  const canModify = isOwner || isAdmin;

  // ─── TOGGLE LIKE (OPTIMISTIC UI) ────────────────────────────
  const handleToggleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!currentUser) {
      router.push(`/login?redirect=/posts`);
      return;
    }

    if (isLiking) return;
    setIsLiking(true);

    const prevLiked = isLiked;
    const prevCount = likesCount;

    // Actualizare optimistă instantă
    setIsLiked(!prevLiked);
    setLikesCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);

    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        // Rollback în caz de eroare
        setIsLiked(prevLiked);
        setLikesCount(prevCount);
      } else {
        setIsLiked(data.liked);
        setLikesCount(data.likesCount);
      }
    } catch {
      // Rollback la eroare de rețea
      setIsLiked(prevLiked);
      setLikesCount(prevCount);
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

      router.refresh();
    } catch (err) {
      console.error(err);
      alert('Eroare de conexiune la ștergerea articolului.');
    } finally {
      setIsLoading(false);
    }
  };

  // ─── ACTUALIZARE ARTICOL ────────────────────────────────────
  const handleUpdate = async () => {
    if (!title.trim() || !content.trim()) return;
    setIsLoading(true);

    try {
      const res = await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: post.id, title, content }),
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

  return (
    <article className="glass-card" style={{ padding: '24px' }}>
      {isEditing ? (
        // ── Modul Editare ──
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label className="form-label">Titlul Articolului</label>
            <input
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titlu articol..."
            />
          </div>

          <div>
            <label className="form-label">Conținut</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: '90px', resize: 'vertical' }}
              value={content}
              onChange={(e) => setContent(e.target.value)}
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
                setTitle(post.title);
                setContent(post.content);
              }}
              className="btn btn-ghost btn-sm"
            >
              ✖ Anulează
            </button>
          </div>
        </div>
      ) : (
        // ── Modul Vizualizare ──
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {post.imageUrl && (
            <Link
              href={`/posts/${post.id}`}
              style={{ width: '100%', height: '220px', position: 'relative', marginBottom: '16px', borderRadius: '10px', overflow: 'hidden', display: 'block' }}
            >
              <Image 
                src={post.imageUrl} 
                alt={`Cover image for ${post.title}`}
                fill
                style={{ objectFit: 'cover', transition: 'transform 0.3s ease' }}
                className="hover-scale"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                priority={post.id <= 2}
              />
            </Link>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
            <Link href={`/posts/${post.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <h2 style={{ fontSize: '1.3rem', color: 'var(--text-primary)', lineHeight: '1.4', cursor: 'pointer', transition: 'color 0.2s' }}>
                {title}
              </h2>
            </Link>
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

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '16px' }}>
            {content.length > 220 ? `${content.slice(0, 220)}...` : content}
          </p>

          {/* Bara socială: Like-uri, Comentarii și Acțiuni */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {/* Buton Like Optimist */}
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

              {/* Contor Comentarii cu Link direct */}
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
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                href={`/posts/${post.id}`}
                className="btn btn-secondary btn-sm"
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              >
                Citește Tot ➔
              </Link>

              {canModify && (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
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
