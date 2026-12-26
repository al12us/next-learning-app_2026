import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit, resetRateLimit, getClientIP } from '../src/lib/rateLimit.ts';

describe('rateLimit helpers', () => {
  it('permite până la limita configurată și blochează ulterior', () => {
    const ns = 'test-suite-ns';
    const ip = '10.0.0.1';
    resetRateLimit(ns, ip);

    assert.equal(checkRateLimit(ns, ip, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(ns, ip, 2, 60_000).allowed, true);
    const blocked = checkRateLimit(ns, ip, 2, 60_000);
    assert.equal(blocked.allowed, false);
    assert.ok((blocked.remainingMs ?? 0) > 0);

    resetRateLimit(ns, ip);
    assert.equal(checkRateLimit(ns, ip, 2, 60_000).allowed, true);
  });

  it('extrage corect IP-ul din x-forwarded-for sau x-real-ip', () => {
    const reqForwarded = new Request('http://localhost/test', {
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.2' },
    });
    assert.equal(getClientIP(reqForwarded), '203.0.113.10');

    const reqFallback = new Request('http://localhost/test');
    assert.equal(getClientIP(reqFallback), '0.0.0.0');
  });
});
