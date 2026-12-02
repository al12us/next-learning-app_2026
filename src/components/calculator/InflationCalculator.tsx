'use client';

import { useState } from 'react';

export default function InflationCalculator() {
  const [inflationAmount, setInflationAmount] = useState<number>(10000);
  const [annualInflationRate, setAnnualInflationRate] = useState<number>(6.5);
  const [inflationYears, setInflationYears] = useState<number>(10);

  const r = annualInflationRate / 100;
  const t = inflationYears;
  const futurePurchasingPower = inflationAmount / Math.pow(1 + r, t);
  const futureEquivalentCost = inflationAmount * Math.pow(1 + r, t);
  const valueLoss = inflationAmount - futurePurchasingPower;
  const lossPercent = inflationAmount > 0 ? Math.round((valueLoss / inflationAmount) * 100) : 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '28px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label className="form-label">Suma Actuală (RON):</label>
          <input
            type="number"
            value={inflationAmount}
            onChange={(e) => setInflationAmount(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Rata Anuală a Inflației (%):</label>
          <input
            type="number"
            step="0.1"
            value={annualInflationRate}
            onChange={(e) => setAnnualInflationRate(Number(e.target.value))}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">Orizont de timp (Ani): {inflationYears} ani</label>
          <input
            type="range"
            min={1}
            max={30}
            value={inflationYears}
            onChange={(e) => setInflationYears(Number(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent-amber)' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center' }}>
        <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '20px', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ fontSize: '0.85rem', color: '#fde047', textTransform: 'uppercase', fontWeight: '600' }}>
            Puterea de Cumpărare Reală Peste {inflationYears} Ani
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: '800', color: '#ffffff', margin: '4px 0' }}>
            {Math.round(futurePurchasingPower).toLocaleString()} RON
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Ai o pierdere de valoare reală de -{lossPercent}% (-{Math.round(valueLoss).toLocaleString()} RON)
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Cât va costa un produs de {inflationAmount.toLocaleString()} RON peste {inflationYears} ani:
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--accent-amber)', marginTop: '4px' }}>
            {Math.round(futureEquivalentCost).toLocaleString()} RON
          </div>
        </div>
      </div>
    </div>
  );
}
