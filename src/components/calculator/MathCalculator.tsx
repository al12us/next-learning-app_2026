'use client';

import { useState, useEffect, useCallback } from 'react';
import { HistoryItem } from './types';
import { evaluateMathExpression } from './mathEvaluator';

interface MathCalculatorProps {
  isActive: boolean;
}

export default function MathCalculator({ isActive }: MathCalculatorProps) {
  const [expression, setExpression] = useState<string>('');
  const [result, setResult] = useState<string>('');
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const handleInput = useCallback((char: string) => {
    setExpression((prev) => prev + char);
  }, []);

  const handleClear = useCallback(() => {
    setExpression('');
    setResult('');
  }, []);

  const handleBackspace = useCallback(() => {
    setExpression((prev) => prev.slice(0, -1));
  }, []);

  const handleCalculate = useCallback(() => {
    if (!expression) return;
    const res = evaluateMathExpression(expression);
    setResult(res);

    if (res !== 'Eroare' && res !== 'Expresie invalidă' && res !== '') {
      setHistory((prev) => [
        { id: Date.now().toString(), expression, result: res },
        ...prev.slice(0, 4),
      ]);
    }
  }, [expression]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isActive) return;

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;

      if (/^[0-9+\-*/.()]$/.test(e.key)) {
        e.preventDefault();
        const charMap: Record<string, string> = { '*': '×', '/': '÷' };
        handleInput(charMap[e.key] || e.key);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleCalculate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, handleInput, handleCalculate, handleBackspace, handleClear]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
      {/* Card Calculator */}
      <div className="glass-card-static" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Afișaj Digital Glassmorphism */}
        <div
          style={{
            background: 'rgba(9, 13, 22, 0.9)',
            border: '1px solid var(--border-bright)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            textAlign: 'right',
            boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div style={{ minHeight: '24px', fontSize: '0.9rem', color: 'var(--text-muted)', fontFamily: 'monospace', overflowX: 'auto' }}>
            {expression || '0'}
          </div>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent-cyan)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
            {result || (expression ? evaluateMathExpression(expression) : '0')}
          </div>
        </div>

        {/* Tastatură Butoane */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
          <button onClick={handleClear} className="btn btn-danger" style={{ gridColumn: 'span 2' }}>AC</button>
          <button onClick={handleBackspace} className="btn btn-warning">⌫</button>
          <button onClick={() => handleInput('÷')} className="btn btn-secondary" style={{ color: 'var(--accent-purple)' }}>÷</button>

          <button onClick={() => handleInput('(')} className="btn btn-secondary">(</button>
          <button onClick={() => handleInput(')')} className="btn btn-secondary">)</button>
          <button onClick={() => handleInput('%')} className="btn btn-secondary">%</button>
          <button onClick={() => handleInput('×')} className="btn btn-secondary" style={{ color: 'var(--accent-purple)' }}>×</button>

          <button onClick={() => handleInput('7')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>7</button>
          <button onClick={() => handleInput('8')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>8</button>
          <button onClick={() => handleInput('9')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>9</button>
          <button onClick={() => handleInput('-')} className="btn btn-secondary" style={{ color: 'var(--accent-purple)' }}>-</button>

          <button onClick={() => handleInput('4')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>4</button>
          <button onClick={() => handleInput('5')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>5</button>
          <button onClick={() => handleInput('6')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>6</button>
          <button onClick={() => handleInput('+')} className="btn btn-secondary" style={{ color: 'var(--accent-purple)' }}>+</button>

          <button onClick={() => handleInput('1')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>1</button>
          <button onClick={() => handleInput('2')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>2</button>
          <button onClick={() => handleInput('3')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>3</button>
          <button onClick={handleCalculate} className="btn btn-primary" style={{ gridRow: 'span 2' }}>=</button>

          <button onClick={() => handleInput('0')} className="btn btn-ghost" style={{ gridColumn: 'span 2', background: 'rgba(255,255,255,0.03)' }}>0</button>
          <button onClick={() => handleInput('.')} className="btn btn-ghost" style={{ background: 'rgba(255,255,255,0.03)' }}>.</button>
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '4px' }}>
          💡 Sfat: Poți folosi și tastatura fizică (Tastat, Enter = Egal, Esc = Clear).
        </div>
      </div>

      {/* Istoric Calcule */}
      <div className="glass-card-static" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            📜 Istoric Recente
          </h3>
          {history.length > 0 && (
            <button onClick={() => setHistory([])} className="btn btn-ghost btn-sm" style={{ padding: '2px 8px', fontSize: '0.75rem' }}>
              Șterge
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textAlign: 'center', padding: '32px 0' }}>
            <span style={{ fontSize: '2rem', marginBottom: '8px' }}>💬</span>
            <p style={{ fontSize: '0.9rem' }}>Niciun calcul efectuat încă.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {history.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setExpression(item.result);
                  setResult('');
                }}
                style={{
                  padding: '10px 14px',
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                  {item.expression} =
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--accent-emerald)', fontFamily: 'monospace' }}>
                  {item.result}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
