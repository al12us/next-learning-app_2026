'use client';

import { useState } from 'react';
import { CalculatorMode } from '@/components/calculator/types';
import MathCalculator from '@/components/calculator/MathCalculator';
import BaseConverter from '@/components/calculator/BaseConverter';
import FinancialHub from '@/components/calculator/FinancialHub';

const MAIN_MODES: { id: CalculatorMode; label: string; activeClass: string }[] = [
  { id: 'math', label: '🧮 Calculator Matematic', activeClass: 'btn-primary' },
  { id: 'converter', label: '🔢 Convertor Baze (Biți)', activeClass: 'btn-primary' },
  { id: 'financial', label: '💰 Hub Financiar & Economie', activeClass: 'btn-emerald' },
];

export default function CalculatorPage() {
  const [mode, setMode] = useState<CalculatorMode>('math');

  return (
    <div className="app-container page-wrapper animate-fade-in">
      {/* Header Pagină */}
      <div className="page-header" style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 36px' }}>
        <div style={{ display: 'inline-flex', gap: '8px', marginBottom: '12px' }}>
          <span className="badge badge-indigo">🚀 React Client Component</span>
          <span className="badge badge-purple">Hub Multi-Tool</span>
        </div>
        <h1 className="page-title" style={{ justifyContent: 'center' }}>
          Calculator & <span className="gradient-text">Hub Economic / Baze</span>
        </h1>
        <p className="page-subtitle">
          Calculator matematic, convertor de biți (8/16/32-bit), conversie valutară live cu grafic interactiv, inflație și deficit.
        </p>

        {/* Meniu Principal Tab-uri */}
        <div
          style={{
            display: 'inline-flex',
            padding: '5px',
            background: 'rgba(15, 23, 42, 0.75)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-subtle)',
            marginTop: '24px',
            gap: '4px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {MAIN_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`btn btn-sm ${mode === m.id ? m.activeClass : 'btn-ghost'}`}
              style={{ borderRadius: 'var(--radius-md)' }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px', maxWidth: '950px', margin: '0 auto' }}>
        <div style={{ display: mode === 'math' ? 'block' : 'none' }}>
          <MathCalculator isActive={mode === 'math'} />
        </div>

        <div style={{ display: mode === 'converter' ? 'block' : 'none' }}>
          <BaseConverter />
        </div>

        <div style={{ display: mode === 'financial' ? 'block' : 'none' }}>
          <FinancialHub />
        </div>

        {/* Card Explicativ: Next.js Concepts */}
        <div
          className="glass-card-static"
          style={{
            padding: '24px',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(168, 85, 247, 0.08) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.25)',
          }}
        >
          <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🧠</span> Ce am învățat din această pagină Next.js?
          </h3>
          <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.7' }}>
            <li>
              <strong style={{ color: 'var(--text-primary)' }}>Grafice Vectoriale SVG & React (useMemo):</strong> Am utilizat <code>useMemo</code> pentru a genera dinamic coordonatele și graficul de evoluție valutară cu umplere gradient și tooltip la hover.
            </li>
            <li>
              <strong style={{ color: 'var(--text-primary)' }}>Route Handler (`/api/exchange-rates`):</strong> Am creat un API în Serverul Next.js care preia automat cursurile valutare live de pe piețele financiare.
            </li>
            <li>
              <strong style={{ color: 'var(--text-primary)' }}>Interactive Timeframes:</strong> Paginarea pe 7 Zile, 30 Zile și 1 An adaptează instantaneu datele și pantele din graficul interactiv.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
