'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
}

interface UserActivityStats {
  postsCount: number;
  commentsCount: number;
  likesReceived: number;
}

interface UserPostSummary {
  id: number;
  title: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UserActivityStats>({
    postsCount: 0,
    commentsCount: 0,
    likesReceived: 0,
  });
  const [myPosts, setMyPosts] = useState<UserPostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stări pentru editare nume afișat
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Stări pentru schimbarea parolei
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/me?include=activity')
      .then((res) => {
        if (!res.ok) throw new Error('Nu ești autentificat');
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (data.authenticated && data.user) {
          setUser(data.user);
          setDraftName(data.user.name);
        }
        if (data.activity?.stats) {
          setStats(data.activity.stats);
        }
        if (Array.isArray(data.activity?.posts)) {
          setMyPosts(data.activity.posts);
        }
      })
      .catch((err) => {
        if (!cancelled) console.error(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setNameFeedback({ type: 'error', text: 'Numele trebuie să aibă între 2 și 60 de caractere.' });
      return;
    }

    setSavingName(true);
    setNameFeedback(null);

    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        setNameFeedback({ type: 'error', text: data.error || 'Eroare la salvarea numelui.' });
        return;
      }

      setUser((prev) => (prev ? { ...prev, name: data.user.name } : prev));
      setDraftName(data.user.name);
      setIsEditingName(false);
      setNameFeedback({ type: 'success', text: data.message || 'Nume actualizat!' });
      window.dispatchEvent(new Event('auth-updated'));
      router.refresh();
    } catch {
      setNameFeedback({ type: 'error', text: 'Eroare de conexiune la server.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      alert('Tip de fișier nepermis. Alege o imagine PNG, JPEG, WebP sau GIF.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Imaginea este prea mare! Te rugăm să alegi o imagine sub 2MB.');
      return;
    }

    setUploadingAvatar(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Avatar = event.target?.result as string;

      try {
        const res = await fetch('/api/me/avatar', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatar: base64Avatar }),
        });

        const data = await res.json();

        if (res.ok) {
          setUser((prev) => (prev ? { ...prev, avatar: data.avatar } : prev));
          window.dispatchEvent(new Event('auth-updated'));
        } else {
          alert(data.error || 'Eroare la actualizarea imaginii');
        }
      } catch {
        alert('Eroare de rețea.');
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 8) {
      setPasswordError('Noua parolă trebuie să aibă cel puțin 8 caractere.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Noua parolă și confirmarea parolei nu coincid.');
      return;
    }

    setPasswordLoading(true);

    try {
      const res = await fetch('/api/me/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setPasswordError(data.error || 'Eroare la schimbarea parolei.');
        return;
      }

      setPasswordSuccess(data.message || 'Parola a fost modificată cu succes!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setShowPasswordForm(false), 2500);
    } catch {
      setPasswordError('Eroare de conexiune la server.');
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <div style={{ color: 'var(--text-secondary)' }}>⏳ Se încarcă profilul...</div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="app-container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <div className="glass-card" style={{ textAlign: 'center', padding: '40px', maxWidth: '400px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🔒</div>
          <h1 className="page-title" style={{ fontSize: '1.6rem', marginBottom: '12px', justifyContent: 'center' }}>Acces restricționat</h1>
          <p className="page-subtitle" style={{ fontSize: '0.9rem', marginBottom: '24px' }}>
            Trebuie să fii autentificat pentru a vizualiza această pagină.
          </p>
          <Link href="/login?redirect=/profile" className="btn btn-primary" style={{ padding: '10px 20px' }}>
            Mergi la Log In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="app-container animate-fade-in" style={{ padding: '40px 20px', maxWidth: '840px', margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <h1 className="page-title">Profilul <span className="gradient-text">Meu</span></h1>
        <p className="page-subtitle">Gestionează datele, activitatea și securitatea contului tău</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Avatar & Header (randat cu <img> sigur în loc de CSS url()) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '24px', flexWrap: 'wrap' }}>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleAvatarChange}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '80px', height: '80px', borderRadius: '50%',
                background: 'var(--gradient-brand)',
                display: 'flex', justifyContent: 'center', alignItems: 'center',
                fontSize: '2rem', color: '#fff', fontWeight: 'bold',
                boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)',
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden',
                flexShrink: 0,
              }}
              title="Apasă pentru a schimba poza de profil"
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={`Avatar ${user.name}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}

              <div
                style={{
                  position: 'absolute', inset: 0,
                  background: uploadingAvatar ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.35)',
                  display: 'flex', justifyContent: 'center', alignItems: 'center',
                  opacity: uploadingAvatar ? 1 : 0,
                  transition: 'opacity 0.2s',
                  fontSize: '1rem',
                }}
                onMouseOver={(e) => !uploadingAvatar && (e.currentTarget.style.opacity = '1')}
                onMouseOut={(e) => !uploadingAvatar && (e.currentTarget.style.opacity = '0')}
              >
                {uploadingAvatar ? '⏳' : '📷'}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '220px' }}>
              {isEditingName ? (
                <form onSubmit={handleSaveName} style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px' }}>
                  <input
                    type="text"
                    className="form-input"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    minLength={2}
                    maxLength={60}
                    required
                    style={{ maxWidth: '260px', padding: '7px 12px' }}
                    aria-label="Nume afișat"
                  />
                  <button type="submit" disabled={savingName} className="btn btn-primary btn-sm">
                    {savingName ? '⏳...' : '💾 Salvează'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingName(false);
                      setDraftName(user.name);
                      setNameFeedback(null);
                    }}
                    className="btn btn-ghost btn-sm"
                  >
                    ✖
                  </button>
                </form>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>{user.name}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(user.name);
                      setIsEditingName(true);
                      setNameFeedback(null);
                    }}
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                  >
                    ✏️ Editează numele
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{user.email}</span>
                <span className={`badge ${user.role === 'ADMIN' ? 'badge-rose' : 'badge-indigo'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                  {user.role}
                </span>
              </div>

              {nameFeedback && (
                <div style={{
                  marginTop: '8px',
                  fontSize: '0.82rem',
                  color: nameFeedback.type === 'success' ? '#6ee7b7' : '#fca5a5',
                }}>
                  {nameFeedback.type === 'success' ? '✅' : '❌'} {nameFeedback.text}
                </div>
              )}
            </div>
          </div>

          {/* Date Cont */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ID Utilizator</label>
              <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>#{user.id.toString().padStart(4, '0')}</div>
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status Cont</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '1.1rem', fontWeight: '500', color: 'var(--accent-emerald)' }}>
                🟢 Activ
              </div>
            </div>
          </div>

          {/* Statistici Activitate */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>📝 Articole publicate</div>
              <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--accent-cyan)' }}>{stats.postsCount}</div>
            </div>
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>❤️ Like-uri primite</div>
              <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#fb7185' }}>{stats.likesReceived}</div>
            </div>
            <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>💬 Comentarii scrise</div>
              <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--accent-emerald)' }}>{stats.commentsCount}</div>
            </div>
          </div>

          {/* Secțiune Securitate & Schimbare Parolă */}
          <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-bright)' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🔒 Securitate Cont
            </h3>

            {!showPasswordForm ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ fontWeight: '500' }}>Parolă Cont</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Protejată criptografic cu bcrypt (cost 10)</div>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordForm(true);
                      setPasswordSuccess('');
                      setPasswordError('');
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '8px 16px' }}
                  >
                    🔑 Schimbă Parola
                  </button>
                  <Link href="/forgot-password" className="btn btn-ghost btn-sm" style={{ padding: '8px 14px' }}>
                    Ai uitat parola?
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.85rem' }}>Parola Actuală</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="Introdu parola pe care o folosești acum..."
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.85rem' }}>Noua Parolă (minim 8 caractere)</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Minim 8 caractere..."
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.85rem' }}>Confirmă Noua Parolă</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Reintrodu noua parolă..."
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                {passwordSuccess && (
                  <div style={{ padding: '10px 14px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '8px', color: '#6ee7b7', fontSize: '0.9rem' }}>
                    ✅ {passwordSuccess}
                  </div>
                )}

                {passwordError && (
                  <div style={{ padding: '10px 14px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '8px', color: '#fca5a5', fontSize: '0.9rem' }}>
                    ❌ {passwordError}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="btn btn-primary btn-sm"
                    style={{ padding: '9px 18px' }}
                  >
                    {passwordLoading ? '⏳ Se actualizează...' : '💾 Salvează Noua Parolă'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordForm(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                      setPasswordError('');
                      setPasswordSuccess('');
                    }}
                    className="btn btn-ghost btn-sm"
                  >
                    ✖ Anulează
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Lista Articolele Mele */}
        <section className="glass-card-static" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
            <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              📚 Articolele Mele <span className="badge badge-indigo">{stats.postsCount}</span>
            </h3>
            <Link href="/posts" className="btn btn-primary btn-sm">
              ➕ Scrie articol nou
            </Link>
          </div>

          {myPosts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-secondary)' }}>
              <p style={{ marginBottom: '14px' }}>Nu ai publicat niciun articol încă.</p>
              <Link href="/posts" className="btn btn-secondary btn-sm">
                ✍️ Publică primul tău articol ➔
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {myPosts.map((post) => {
                const formattedDate = new Date(post.createdAt).toLocaleDateString('ro-RO', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                return (
                  <div
                    key={post.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '14px 16px',
                      background: 'rgba(15, 23, 42, 0.55)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <Link href={`/posts/${post.id}`} style={{ fontWeight: '600', color: 'var(--text-primary)', textDecoration: 'none', fontSize: '1rem' }}>
                        {post.title}
                      </Link>
                      <div style={{ display: 'flex', gap: '14px', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        <span>📅 {formattedDate}</span>
                        <span>❤️ {post.likesCount}</span>
                        <span>💬 {post.commentsCount}</span>
                      </div>
                    </div>

                    <Link href={`/posts/${post.id}`} className="btn btn-secondary btn-sm">
                      Deschide ➔
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
