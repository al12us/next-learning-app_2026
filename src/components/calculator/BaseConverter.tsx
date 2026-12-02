'use client';

import { useState } from 'react';

type BitWidth = 8 | 16 | 32;

const MAX_VALUE_BY_BITS: Record<BitWidth, number> = {
  8: 255,
  16: 65535,
  32: 4294967295,
};

export default function BaseConverter() {
  const [bitWidth, setBitWidth] = useState<BitWidth>(8);
  const [decimalVal, setDecimalVal] = useState<number>(42);

  const maxValForBits = MAX_VALUE_BY_BITS[bitWidth];
  const currentUnsignedVal = Math.min(maxValForBits, Math.max(0, decimalVal >>> 0));
  const binaryString = currentUnsignedVal.toString(2).padStart(bitWidth, '0');
  const hexString = currentUnsignedVal.toString(16).toUpperCase().padStart(bitWidth / 4, '0');
  const octalString = currentUnsignedVal.toString(8);

  const toggleBit = (bitIndex: number) => {
    const current = decimalVal >>> 0;
    const mask = (1 << bitIndex) >>> 0;
    const newVal = (current ^ mask) >>> 0;
    if (newVal <= maxValForBits) {
      setDecimalVal(newVal);
    }
  };

  return (
    <div className="glass-card-static" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Selector Lungime Biți (8 / 16 / 32) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '4px' }}>⚙️ Setare Lungime Arhitectură Biți:</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Alege între 8 biți (Byte), 16 biți (Word) sau 32 biți (DWord)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {([8, 16, 32] as const).map((b) => (
            <button
              key={b}
              onClick={() => {
                setBitWidth(b);
                setDecimalVal((prev) => Math.min(prev >>> 0, MAX_VALUE_BY_BITS[b]));
              }}
              className={`btn btn-sm ${bitWidth === b ? 'btn-primary' : 'btn-secondary'}`}
            >
              {b} Biți
            </button>
          ))}
        </div>
      </div>

      {/* Input Zecimal */}
      <div>
        <label className="form-label">Introduceți un număr zecimal (0 - {maxValForBits.toLocaleString()}):</label>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <input
            type="number"
            min={0}
            max={maxValForBits}
            value={currentUnsignedVal}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              setDecimalVal(isNaN(val) ? 0 : Math.max(0, Math.min(maxValForBits, val)));
            }}
            className="form-input"
            style={{ fontSize: '1.3rem', fontWeight: '700', fontFamily: 'monospace', maxWidth: '280px' }}
          />
          {bitWidth <= 16 && (
            <input
              type="range"
              min={0}
              max={maxValForBits}
              value={currentUnsignedVal}
              onChange={(e) => setDecimalVal(Number(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--accent-indigo)' }}
            />
          )}
        </div>
      </div>

      {/* Grid Vizual Interactiv Biți (Click pe biți) */}
      <div>
        <h3 style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
          💡 Matrix Biți {bitWidth}-Bit (Click pe biți pentru comutare 0 / 1):
        </h3>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${bitWidth > 16 ? 8 : bitWidth}, 1fr)`,
            gap: '8px',
          }}
        >
          {binaryString.split('').map((bit, idx) => {
            const bitPower = bitWidth - 1 - idx;
            const isSet = bit === '1';
            return (
              <button
                key={idx}
                onClick={() => toggleBit(bitPower)}
                style={{
                  padding: '10px 4px',
                  background: isSet ? 'var(--gradient-brand)' : 'rgba(15, 23, 42, 0.8)',
                  border: isSet ? '1px solid rgba(168, 85, 247, 0.6)' : '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  color: isSet ? '#ffffff' : 'var(--text-muted)',
                  fontWeight: '700',
                  fontSize: '1.1rem',
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  boxShadow: isSet ? '0 0 10px rgba(168, 85, 247, 0.4)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                }}
              >
                <span>{bit}</span>
                <span style={{ fontSize: '0.6rem', opacity: 0.7, fontWeight: 'normal' }}>
                  b{bitPower}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grile Rezultate Conversie */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginTop: '8px' }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <span className="badge badge-cyan" style={{ marginBottom: '8px' }}>Binar ({bitWidth} Biți)</span>
          <div style={{ fontSize: '1.1rem', fontWeight: '700', fontFamily: 'monospace', color: 'var(--accent-cyan)', wordBreak: 'break-all' }}>
            0b{binaryString}
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <span className="badge badge-purple" style={{ marginBottom: '8px' }}>Hexazecimal (Base 16)</span>
          <div style={{ fontSize: '1.3rem', fontWeight: '700', fontFamily: 'monospace', color: '#d8b4fe' }}>
            0x{hexString}
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          <span className="badge badge-emerald" style={{ marginBottom: '8px' }}>Octal (Base 8)</span>
          <div style={{ fontSize: '1.3rem', fontWeight: '700', fontFamily: 'monospace', color: 'var(--accent-emerald)' }}>
            0o{octalString}
          </div>
        </div>
      </div>
    </div>
  );
}
