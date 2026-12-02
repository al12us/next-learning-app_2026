'use client';

import { useState, useEffect, useCallback } from 'react';
import { CurrencyCode } from './types';
import CurrencyChart from './CurrencyChart';

const INITIAL_EXCHANGE_RATES: Record<CurrencyCode, number> = {
  RON: 1.0,
  EUR: 5.3447,
  USD: 4.7519,
  GBP: 6.2764,
  CHF: 5.7347,
};

export default function CurrencyConverter() {
  const [currencyAmount, setCurrencyAmount] = useState<number>(100);
  const [fromCurrency, setFromCurrency] = useState<CurrencyCode>('EUR');
  const [toCurrency, setToCurrency] = useState<CurrencyCode>('RON');
  const [exchangeRates, setExchangeRates] = useState<Record<CurrencyCode, number>>(INITIAL_EXCHANGE_RATES);
  const [ratesInfo, setRatesInfo] = useState<{ source: string; updatedAt: string }>({
    source: 'Se încarcă...',
    updatedAt: '',
  });
  const [isLoadingRates, setIsLoadingRates] = useState<boolean>(false);

  const fetchLiveRates = useCallback(async () => {
    setIsLoadingRates(true);
    try {
      const res = await fetch('/api/exchange-rates');
      if (!res.ok) return;
      const data = await res.json();
      if (data.rates) {
        setExchangeRates(data.rates);
        setRatesInfo({ source: data.source, updatedAt: data.updatedAt });
      }
    } catch (err) {
      console.error('Eroare la încărcarea cursurilor live:', err);
    } finally {
      setIsLoadingRates(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/exchange-rates')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.rates) {
          setExchangeRates(data.rates);
          setRatesInfo({ source: data.source, updatedAt: data.updatedAt });
        }
      })
      .catch((err) => {
        console.error('Eroare la încărcarea cursurilor live:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fromRate = exchangeRates[fromCurrency] || 1;
  const toRate = exchangeRates[toCurrency] || 1;
  const amountInRON = currencyAmount * fromRate;
  const converted = amountInRON / toRate;
  const rateDirect = fromRate / toRate;
  const currencyRes = {
    result: Number(converted.toFixed(2)),
    unitRate: Number(rateDirect.toFixed(4)),
  };

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '750px', margin: '0 auto', width: '100%' }}>
      {/* Status Bar Curs Valutar Live */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(15, 23, 42, 0.8)', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-bright)', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="badge badge-emerald" style={{ padding: '2px 8px' }}>🟢 LIVE</span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Sursă: <strong>{ratesInfo.source}</strong> {ratesInfo.updatedAt && `(Ora ${ratesInfo.updatedAt})`}
          </span>
        </div>
        <button
          onClick={fetchLiveRates}
          disabled={isLoadingRates}
          className="btn btn-primary btn-sm"
          style={{ padding: '4px 10px', fontSize: '0.8rem' }}
        >
          {isLoadingRates ? '⏳ Se actualizează...' : '🔄 Actualizează Cursul ACUM'}
        </button>
      </div>

      {/* Formular Conversie Valutară */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', gap: '12px', alignItems: 'end' }}>
        <div>
          <label className="form-label">Suma de convertit:</label>
          <input
            type="number"
            value={currencyAmount}
            onChange={(e) => setCurrencyAmount(Number(e.target.value))}
            className="form-input"
            style={{ fontSize: '1.2rem', fontWeight: '700' }}
          />
        </div>

        <div style={{ textAlign: 'center' }}>
          <button onClick={swapCurrencies} className="btn btn-secondary" style={{ width: '100%', padding: '12px 0' }} title="Comută monedele">
            ⇄
          </button>
        </div>

        <div>
          <label className="form-label">Din Moneda:</label>
          <select
            value={fromCurrency}
            onChange={(e) => setFromCurrency(e.target.value as CurrencyCode)}
            className="form-input"
            style={{ fontSize: '1rem', fontWeight: '600' }}
          >
            <option value="EUR">EUR (€)</option>
            <option value="RON">RON (Lei)</option>
            <option value="USD">USD ($)</option>
            <option value="GBP">GBP (£)</option>
            <option value="CHF">CHF (Fr)</option>
          </select>
        </div>
      </div>

      {/* Card Rezultat Conversie */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(15, 23, 42, 0.75)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-bright)' }}>
        <div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>În Moneda:</div>
          <select
            value={toCurrency}
            onChange={(e) => setToCurrency(e.target.value as CurrencyCode)}
            className="form-input"
            style={{ fontSize: '1rem', fontWeight: '600', marginTop: '4px', maxWidth: '140px' }}
          >
            <option value="RON">RON (Lei)</option>
            <option value="EUR">EUR (€)</option>
            <option value="USD">USD ($)</option>
            <option value="GBP">GBP (£)</option>
            <option value="CHF">CHF (Fr)</option>
          </select>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rezultat Conversie</div>
          <div style={{ fontSize: '2.4rem', fontWeight: '800', color: 'var(--accent-cyan)' }}>
            {currencyRes.result.toLocaleString()} {toCurrency}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            1 {fromCurrency} = {currencyRes.unitRate} {toCurrency}
          </div>
        </div>
      </div>

      {/* Grafic Interactiv Evoluție Curs Valutar */}
      <CurrencyChart fromCurrency={fromCurrency} toCurrency={toCurrency} unitRate={currencyRes.unitRate} />

      {/* Editare manuală de siguranță a cursului valutar */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '16px' }}>
        <details style={{ cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          <summary>✏️ Editează manual valoarea cursului valutar (pentru testare / comision bancă)</summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px', marginTop: '12px' }}>
            {(['EUR', 'USD', 'GBP', 'CHF'] as const).map((curr) => (
              <div key={curr}>
                <label style={{ fontSize: '0.75rem', display: 'block', marginBottom: '2px' }}>1 {curr} (RON):</label>
                <input
                  type="number"
                  step="0.0001"
                  value={exchangeRates[curr]}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val) && val > 0) {
                      setExchangeRates((prev) => ({ ...prev, [curr]: val }));
                      setRatesInfo({ source: 'Editat Manual de Utilizator', updatedAt: new Date().toLocaleTimeString('ro-RO') });
                    }
                  }}
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                />
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
