'use client';

import { useState } from 'react';

export default function BudgetCalculator() {
  const [budgetIncome, setBudgetIncome] = useState<number>(8000);
  const [budgetExpenses, setBudgetExpenses] = useState<number>(6500);

  const netBalance = budgetIncome - budgetExpenses;
  const isDeficit = netBalance < 0;
  const annualBalance = netBalance * 12;
  const percentOfIncome = budgetIncome > 0 ? Math.round((Math.abs(netBalance) / budgetIncome) * 100) : 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label className="form-label">Venit Lunar Total (RON):</label>
          <input
            type="number"
            value={budgetIncome}
            onChange={(e) => setBudgetIncome(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Cheltuieli Lunare Totale (RON):</label>
          <input
            type="number"
            value={budgetExpenses}
            onChange={(e) => setBudgetExpenses(Number(e.target.value))}
            className="form-input"
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center' }}>
        <div
          style={{
            background: isDeficit ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
            border: isDeficit ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
            padding: '20px',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div style={{ fontSize: '0.85rem', color: isDeficit ? '#fca5a5' : '#6ee7b7', textTransform: 'uppercase', fontWeight: '600' }}>
            {isDeficit ? '⚠️ Deficit Bugetar Lunar' : '🎉 Excedent Bugetar Lunar'}
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: '800', color: '#ffffff', margin: '4px 0' }}>
            {Math.abs(netBalance).toLocaleString()} RON / lună
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Reprezintă {percentOfIncome}% din venitul tău total.
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Proiecție Anuală (12 luni):</div>
          <div style={{ fontSize: '1.3rem', fontWeight: '700', color: isDeficit ? 'var(--accent-rose)' : 'var(--accent-emerald)', marginTop: '4px' }}>
            {annualBalance > 0 ? '+' : ''}{annualBalance.toLocaleString()} RON / an
          </div>
        </div>
      </div>
    </div>
  );
}
