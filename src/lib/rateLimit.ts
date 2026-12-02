import { NextResponse } from 'next/server';

interface RateLimitRecord {
  count: number;
  firstAttemptAt: number;
}

const stores = new Map<string, Map<string, RateLimitRecord>>();

export function getClientIP(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? '0.0.0.0';
}

/**
 * Verifică și incrementează limita de cereri per IP pentru un endpoint (in-memory).
 */
export function checkRateLimit(
  namespace: string,
  ip: string,
  maxAttempts = 5,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; remainingMs?: number } {
  let map = stores.get(namespace);
  if (!map) {
    map = new Map();
    stores.set(namespace, map);
  }

  const now = Date.now();
  // Curățare periodică pentru a preveni creșterea memoriei
  if (map.size > 500) {
    for (const [key, rec] of map.entries()) {
      if (now - rec.firstAttemptAt > windowMs) {
        map.delete(key);
      }
    }
  }

  const record = map.get(ip);
  if (!record || now - record.firstAttemptAt > windowMs) {
    map.set(ip, { count: 1, firstAttemptAt: now });
    return { allowed: true };
  }

  if (record.count >= maxAttempts) {
    return { allowed: false, remainingMs: windowMs - (now - record.firstAttemptAt) };
  }

  record.count++;
  map.set(ip, record);
  return { allowed: true };
}

export function resetRateLimit(namespace: string, ip: string): void {
  stores.get(namespace)?.delete(ip);
}

export function rateLimitExceededResponse(remainingMs: number, limit = 5) {
  const minutesLeft = Math.max(1, Math.ceil(remainingMs / 60000));
  return NextResponse.json(
    { error: `Prea multe încercări. Încearcă din nou în ${minutesLeft} minut${minutesLeft !== 1 ? 'e' : ''}.` },
    {
      status: 429,
      headers: {
        'Retry-After': String(Math.ceil(remainingMs / 1000)),
        'X-RateLimit-Limit': String(limit),
      },
    }
  );
}
