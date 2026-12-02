'use client';

import { useState } from 'react';

export default function LoanCalculator() {
  const [loanAmount, setLoanAmount] = useState<number>(250000);
  const [loanRate, setLoanRate] = useState<number>(6.5);
  const [loanYears, setLoanYears] = useState<number>(25);

  const P = Math.max(0, loanAmount);
  const r = Math.max(0, loanRate) / 100 / 12;
  const n = Math.max(1, loanYears) * 12;

  const monthlyPayment = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = monthlyPayment * n;
  const totalInterest = totalPayment - P;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label className="form-label">Suma Împrumutată (RON):</label>
          <input
            type="number"
            value={loanAmount}
            onChange={(e) => setLoanAmount(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Dobândă Anuală (%):</label>
          <input
            type="number"
            step="0.1"
            value={loanRate}
            onChange={(e) => setLoanRate(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Durată Credit (Ani): {loanYears} ani</label>
          <input
            type="range"
            min={1}
            max={35}
            value={loanYears}
            onChange={(e) => setLoanYears(Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent-rose)' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.3)', padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ fontSize: '0.85rem', color: '#a5b4fc', textTransform: 'uppercase', fontWeight: '600' }}>
            Rată Lunară Estimată
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: '800', color: '#ffffff', margin: '4px 0' }}>
            {Math.round(monthlyPayment).toLocaleString()} RON / lună
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Plătit pe o perioadă de {loanYears * 12} luni
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total de Rambursat</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-primary)' }}>
              {Math.round(totalPayment).toLocaleString()} RON
            </div>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Dobândă Totală Bancă</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--accent-rose)' }}>
              {Math.round(totalInterest).toLocaleString()} RON
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
