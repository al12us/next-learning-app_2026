'use client';

import { useState } from 'react';

export default function CompoundInterestCalculator() {
  const [principal, setPrincipal] = useState<number>(10000);
  const [monthlyContrib, setMonthlyContrib] = useState<number>(500);
  const [interestRate, setInterestRate] = useState<number>(7);
  const [investYears, setInvestYears] = useState<number>(10);

  const r = interestRate / 100 / 12;
  const n = Math.max(1, investYears) * 12;
  const futurePrincipal = principal * Math.pow(1 + r, n);
  const futureContrib = r > 0 ? monthlyContrib * ((Math.pow(1 + r, n) - 1) / r) : monthlyContrib * n;
  const totalFinal = futurePrincipal + futureContrib;
  const totalDeposited = principal + monthlyContrib * n;
  const totalInterest = totalFinal - totalDeposited;
  const interestPercent = totalDeposited > 0 ? Math.round((totalInterest / totalDeposited) * 100) : 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label className="form-label">Suma Inițială (RON):</label>
          <input
            type="number"
            value={principal}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Depozit Lunar Adăugat (RON):</label>
          <input
            type="number"
            value={monthlyContrib}
            onChange={(e) => setMonthlyContrib(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Rata Dobânzii Anuale (%):</label>
          <input
            type="number"
            step="0.1"
            value={interestRate}
            onChange={(e) => setInterestRate(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Perioada Investiției (Ani): {investYears} ani</label>
          <input
            type="range"
            min={1}
            max={40}
            value={investYears}
            onChange={(e) => setInvestYears(Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent-emerald)' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ fontSize: '0.85rem', color: '#6ee7b7', textTransform: 'uppercase', fontWeight: '600' }}>
            Valoare Finală Estimată
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: '800', color: '#ffffff', margin: '4px 0' }}>
            {Math.round(totalFinal).toLocaleString()} RON
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            + {Math.round(totalInterest).toLocaleString()} RON din dobândă ({interestPercent}% profit)
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Depus de tine</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-primary)' }}>
              {Math.round(totalDeposited).toLocaleString()} RON
            </div>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Dobândă Acumulată</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--accent-emerald)' }}>
              {Math.round(totalInterest).toLocaleString()} RON
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
