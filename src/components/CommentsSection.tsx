'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export interface CommentAuthor {
  id: number;
  name: string;
  role: string;
  avatar?: string | null;
}

export interface CommentItem {
  id: number;
  content: string;
  createdAt: string | Date;
  author: CommentAuthor;
}

export interface CurrentUser {
  id?: number;
  sub?: string;
  role: 'ADMIN' | 'USER';
  name?: string;
}

interface CommentsSectionProps {
  postId: number;
  initialComments: CommentItem[];
  currentUser?: CurrentUser | null;
}

export default function CommentsSection({
  postId,
  initialComments,
  currentUser,
}: CommentsSectionProps) {
  const router = useRouter();
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const currentUserId = currentUser?.id ?? (currentUser?.sub ? Number(currentUser.sub) : null);

  const formatDate = (dateInput: string | Date) => {
    const d = new Date(dateInput);
    return d.toLocaleDateString('ro-RO', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!currentUser) {
      router.push(`/login?redirect=/posts/${postId}`);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment.trim() })
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'Eroare la adăugarea comentariului.');
        return;
      }

      setComments([data.comment, ...comments]);
      setNewComment('');
      router.refresh();
    } catch {
      setErrorMessage('Eroare de conexiune la adăugarea comentariului.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('Sigur dorești să ștergi acest comentariu?')) return;

    setDeletingId(commentId);

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commentId })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Eroare la ștergerea comentariului.');
        return;
      }

      setComments(comments.filter(c => c.id !== commentId));
      router.refresh();
    } catch {
      alert('Eroare de conexiune la ștergerea comentariului.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section style={{ marginTop: '40px', paddingTop: '32px', borderTop: '1px solid var(--border-subtle)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '1.35rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          💬 Comentarii <span className="badge badge-indigo" style={{ fontSize: '0.8rem' }}>{comments.length}</span>
        </h3>
      </div>

      {/* Formular de adăugare sau Call to Action */}
      {currentUser ? (
        <form onSubmit={handleAddComment} className="glass-card-static" style={{ padding: '20px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'var(--gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: '700'
            }}>
              {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Comentezi ca <strong style={{ color: '#c7d2fe' }}>{currentUser.name}</strong>
            </span>
          </div>

          <textarea
            className="form-textarea"
            rows={3}
            placeholder="Scrie părerea ta despre acest articol..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            required
            disabled={isSubmitting}
            style={{ marginBottom: '12px' }}
          />

          {errorMessage && (
            <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', color: '#fca5a5', fontSize: '0.85rem', marginBottom: '12px' }}>
              ❌ {errorMessage}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={isSubmitting || !newComment.trim()}
              className="btn btn-primary btn-sm"
              style={{ padding: '8px 18px' }}
            >
              {isSubmitting ? '⏳ Se trimite...' : '🚀 Trimite Comentariul'}
            </button>
          </div>
        </form>
      ) : (
        <div className="glass-card-static" style={{ padding: '24px', textAlign: 'center', marginBottom: '32px', borderRadius: '12px' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '14px' }}>
            🔒 Trebuie să fii autentificat pentru a putea lăsa un comentariu.
          </p>
          <Link href={`/login?redirect=/posts/${postId}`} className="btn btn-primary btn-sm" style={{ padding: '8px 20px' }}>
            🔐 Conectează-te pentru a comenta
          </Link>
        </div>
      )}

      {/* Lista de comentarii */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {comments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
            Niciun comentariu până acum. Fii primul care începe discuția! ✨
          </div>
        ) : (
          comments.map((comment) => {
            const isCommentAuthor = Boolean(currentUserId && comment.author?.id === currentUserId);
            const canDelete = isCommentAuthor || currentUser?.role === 'ADMIN';

            return (
              <div
                key={comment.id}
                className="glass-card-static animate-fade-in"
                style={{
                  padding: '16px 20px',
                  borderRadius: '12px',
                  background: 'rgba(15, 23, 42, 0.45)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'var(--gradient-cyan-indigo)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '0.85rem',
                      fontWeight: '700',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}>
                      {comment.author?.avatar ? (
                        <img
                          src={comment.author.avatar}
                          alt={comment.author.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        comment.author?.name ? comment.author.name.charAt(0).toUpperCase() : '?'
                      )}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{comment.author?.name || 'Anonim'}</strong>
                        {comment.author?.role === 'ADMIN' && (
                          <span className="badge badge-rose" style={{ fontSize: '0.65rem', padding: '1px 5px' }}>ADMIN</span>
                        )}
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(comment.createdAt)}</span>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      disabled={deletingId === comment.id}
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px', fontSize: '0.8rem', color: '#f87171' }}
                      title="Șterge comentariul"
                    >
                      {deletingId === comment.id ? '⏳' : '🗑️'}
                    </button>
                  )}
                </div>

                <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: '1.5', whiteSpace: 'pre-wrap', paddingLeft: '42px' }}>
                  {comment.content}
                </p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
