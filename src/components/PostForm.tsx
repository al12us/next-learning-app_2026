'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export interface CurrentUser {
  id?: number;
  name: string;
  email?: string;
  role: 'ADMIN' | 'USER';
}

interface PostFormProps {
  currentUser?: CurrentUser | null;
}

export default function PostForm({ currentUser }: PostFormProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState<'title' | 'content' | null>(null);
  const router = useRouter();

  // Dacă utilizatorul nu este autentificat, afișăm un banner de Call-To-Action
  if (!currentUser) {
    return (
      <div
        className="glass-card-static animate-fade-in"
        style={{
          padding: '36px 24px',
          marginTop: '36px',
          textAlign: 'center',
          borderRadius: '16px',
          border: '1px dashed var(--border-subtle)',
          background: 'rgba(15, 23, 42, 0.4)'
        }}
      >
        <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🔒</div>
        <h3 style={{ fontSize: '1.3rem', marginBottom: '8px', color: 'var(--text-primary)' }}>
          Vrei să publici un articol pe blog?
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '480px', margin: '0 auto 20px auto', lineHeight: '1.5' }}>
          Scrierea de articole noi și asistentul inteligent de generare AI sunt rezervate membrilor comunității.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link href="/login?redirect=/posts" className="btn btn-primary" style={{ padding: '10px 20px' }}>
            🔐 Autentifică-te pentru a scrie
          </Link>
          <Link href="/register" className="btn btn-ghost" style={{ padding: '10px 20px' }}>
            Creează Cont Nou
          </Link>
        </div>
      </div>
    );
  }

  const handleAIGenerate = async (type: 'title' | 'content') => {
    if (!content.trim() && type === 'title') {
      alert("Scrie câteva cuvinte în secțiunea Conținut pentru ca AI-ul să poată genera un titlu!");
      return;
    }

    setIsGenerating(type);
    setErrorMessage('');

    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: type === 'title' ? content : title || "Next.js", type })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (type === 'title') setTitle(data.suggestion);
        if (type === 'content') setContent(data.suggestion);
      } else {
        alert(data.error || "Eroare la generarea cu AI.");
      }
    } catch {
      alert("Eroare de conexiune la asistentul AI.");
    } finally {
      setIsGenerating(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setIsLoading(true);
    setMessage('');
    setErrorMessage('');

    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Eroare la adăugarea articolului.');
        return;
      }

      setMessage(data.message || 'Articolul a fost adăugat cu succes!');

      // Resetare câmpuri formular
      setTitle('');
      setContent('');

      // Notificăm Next.js Server Components să re-randeze lista actualizată
      router.refresh();
    } catch (err) {
      console.error('Eroare la adăugarea articolului:', err);
      setErrorMessage('Eroare de conexiune la server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="glass-card-static animate-fade-in" style={{ padding: '28px', marginTop: '36px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', color: 'var(--text-primary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            ➕ Adaugă Articol Nou <span style={{ fontSize: '1rem' }}>✨ cu AI</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Articolul va fi asociat automat contului tău.
          </p>
        </div>

        {/* Badge utilizator conectat */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.25)', padding: '6px 12px', borderRadius: '8px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Autor:</span>
          <strong style={{ fontSize: '0.9rem', color: '#c7d2fe' }}>{currentUser.name}</strong>
          <span className={`badge ${currentUser.role === 'ADMIN' ? 'badge-rose' : 'badge-indigo'}`} style={{ fontSize: '0.7rem', padding: '1px 6px' }}>
            {currentUser.role}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label className="form-label" style={{ margin: 0 }}>Titlul Articolului</label>
            <button 
              type="button" 
              onClick={() => handleAIGenerate('title')}
              disabled={isGenerating !== null}
              className="badge badge-purple" 
              style={{ cursor: 'pointer', background: isGenerating === 'title' ? 'rgba(168, 85, 247, 0.4)' : '' }}
            >
              {isGenerating === 'title' ? '⏳ Gândește...' : '✨ Sugerează Titlu AI'}
            </button>
          </div>
          <input
            className="form-input"
            type="text"
            placeholder="Ex: De ce Next.js 16 este atât de rapid..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            disabled={isGenerating !== null}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label className="form-label" style={{ margin: 0 }}>Conținutul Articolului</label>
            <button 
              type="button" 
              onClick={() => handleAIGenerate('content')}
              disabled={isGenerating !== null}
              className="badge badge-indigo" 
              style={{ cursor: 'pointer', background: isGenerating === 'content' ? 'rgba(99, 102, 241, 0.4)' : '' }}
            >
              {isGenerating === 'content' ? '⏳ Gândește...' : '✨ Generează Extindere AI'}
            </button>
          </div>
          <textarea
            className="form-textarea"
            style={{ minHeight: '110px', resize: 'vertical' }}
            placeholder="Scrie câteva rânduri despre subiectul tău (ex: react, next, api, frontend)..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            disabled={isGenerating !== null}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || isGenerating !== null}
          className="btn btn-emerald"
          style={{ width: '100%', padding: '12px 20px', fontSize: '1rem', marginTop: '4px' }}
        >
          {isLoading ? '⏳ Se publică articolul...' : '🚀 Publică Articolul'}
        </button>
      </form>

      {/* Mesaj de confirmare */}
      {message && (
        <div
          className="animate-fade-in"
          style={{
            marginTop: '18px',
            padding: '14px 18px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            borderRadius: '10px',
            color: '#6ee7b7',
            textAlign: 'center',
            fontWeight: '600',
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <span>✅</span>
          <span>{message}</span>
        </div>
      )}

      {/* Mesaj de eroare */}
      {errorMessage && (
        <div
          className="animate-fade-in"
          style={{
            marginTop: '18px',
            padding: '14px 18px',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '10px',
            color: '#fca5a5',
            textAlign: 'center',
            fontWeight: '600',
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <span>❌</span>
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
