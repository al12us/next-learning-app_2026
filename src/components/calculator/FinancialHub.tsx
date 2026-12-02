'use client';

import { useState } from 'react';
import { FinancialSubMode } from './types';
import CompoundInterestCalculator from './CompoundInterestCalculator';
import LoanCalculator from './LoanCalculator';
import InflationCalculator from './InflationCalculator';
import CurrencyConverter from './CurrencyConverter';
import BudgetCalculator from './BudgetCalculator';

const FINANCIAL_TABS: { id: FinancialSubMode; label: string }[] = [
  { id: 'invest', label: '📈 Dobândă Compusă' },
  { id: 'credit', label: '🏦 Rată Credit' },
  { id: 'inflation', label: '📉 Calcul Inflație' },
  { id: 'currency', label: '📊 Curs Valutar & Grafic LIVE' },
  { id: 'budget', label: '📋 Deficit / Excedent' },
];

export default function FinancialHub() {
  const [finSubMode, setFinSubMode] = useState<FinancialSubMode>('invest');

  return (
    <div className="glass-card-static" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Sub-Meniu Financiar Extins */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px', flexWrap: 'wrap' }}>
        {FINANCIAL_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFinSubMode(tab.id)}
            className={`btn btn-sm ${finSubMode === tab.id ? 'btn-emerald' : 'btn-ghost'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ display: finSubMode === 'invest' ? 'block' : 'none' }}>
        <CompoundInterestCalculator />
      </div>
      <div style={{ display: finSubMode === 'credit' ? 'block' : 'none' }}>
        <LoanCalculator />
      </div>
      <div style={{ display: finSubMode === 'inflation' ? 'block' : 'none' }}>
        <InflationCalculator />
      </div>
      <div style={{ display: finSubMode === 'currency' ? 'block' : 'none' }}>
        <CurrencyConverter />
      </div>
      <div style={{ display: finSubMode === 'budget' ? 'block' : 'none' }}>
        <BudgetCalculator />
      </div>
    </div>
  );
}
