import { SignJWT, jwtVerify } from 'jose';

const ALGORITHM = 'HS256';
const EXPIRES_IN = '24h';

export interface JwtPayload {
  sub: string;              // userId (string)
  email: string;
  role: 'ADMIN' | 'USER';
  name: string;
}

/**
 * Obține cheia secretă pentru semnarea/verificarea JWT.
 * În producție eșuează explicit dacă variabila de mediu JWT_SECRET lipsește.
 */
function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL: JWT_SECRET trebuie configurat în producție (minim 32 caractere).');
    }
    // Fallback strict pentru development local dacă .env nu a fost încă încărcat
    const devFallback = secret && secret.length > 0 ? secret : 'dev-only-jwt-secret-replace-in-env-2026';
    return new TextEncoder().encode(devFallback);
  }
  return new TextEncoder().encode(secret);
}

/**
 * Semnează un JWT cu payload-ul specificat.
 * Returnează token-ul ca string.
 */
export async function signToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime(EXPIRES_IN)
    .sign(getJwtSecret());
}

/**
 * Verifică și decodează un JWT (compatibil Edge Runtime și Node.js).
 * Returnează payload-ul validat sau null.
 */
export async function verifyToken(token: string): Promise<JwtPayload | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const email = payload.email;
    const role = payload.role;
    const sub = payload.sub;
    const name = payload.name;

    if (
      typeof email !== 'string' ||
      !email ||
      typeof sub !== 'string' ||
      !sub ||
      (role !== 'ADMIN' && role !== 'USER')
    ) {
      return null;
    }

    return {
      sub,
      email,
      role,
      name: typeof name === 'string' ? name : email,
    };
  } catch {
    // Token expirat, semnătură invalidă sau malformat
    return null;
  }
}
