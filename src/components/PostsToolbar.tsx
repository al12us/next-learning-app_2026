'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PostSortOption } from '@/controllers/postController';

interface PostsToolbarProps {
  initialQuery: string;
  initialSort: PostSortOption;
  totalCount: number;
}

export default function PostsToolbar({ initialQuery, initialSort, totalCount }: PostsToolbarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<PostSortOption>(initialSort);

  const navigateWithFilters = (nextQuery: string, nextSort: PostSortOption) => {
    const params = new URLSearchParams();
    const trimmed = nextQuery.trim();
    if (trimmed) params.set('q', trimmed);
    if (nextSort !== 'newest') params.set('sort', nextSort);

    const qs = params.toString();
    router.push(qs ? `/posts?${qs}` : '/posts');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithFilters(query, sort);
  };

  const handleSortChange = (nextSort: PostSortOption) => {
    setSort(nextSort);
    navigateWithFilters(query, nextSort);
  };

  const handleReset = () => {
    setQuery('');
    setSort('newest');
    router.push('/posts');
  };

  const hasActiveFilters = Boolean(initialQuery.trim()) || initialSort !== 'newest';

  return (
    <div
      className="glass-card-static"
      style={{
        padding: '18px 20px',
        marginBottom: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 1fr) auto auto',
          gap: '10px',
          alignItems: 'center',
        }}
      >
        <input
          type="search"
          aria-label="Caută articole"
          className="form-input"
          placeholder="🔍 Caută după titlu, conținut sau autor..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <select
          aria-label="Sortează articolele"
          className="form-input"
          value={sort}
          onChange={(e) => handleSortChange(e.target.value as PostSortOption)}
          style={{ width: 'auto', minWidth: '175px' }}
        >
          <option value="newest">🕒 Cele mai noi</option>
          <option value="popular">❤️ Cele mai apreciate</option>
        </select>

        <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '11px 18px' }}>
          Caută
        </button>
      </form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: '8px' }}>
        <span>
          {totalCount === 1 ? '1 articol găsit' : `${totalCount} articole găsite`}
          {initialQuery.trim() ? ` pentru „${initialQuery.trim()}”` : ''}
        </span>

        {hasActiveFilters && (
          <button type="button" onClick={handleReset} className="btn btn-ghost btn-sm" style={{ padding: '3px 10px', fontSize: '0.78rem' }}>
            ✖ Resetează filtrele
          </button>
        )}
      </div>
    </div>
  );
}
