import { SignJWT, jwtVerify } from 'jose';

// Cheia secretă din variabila de mediu — minimim 32 caractere pentru HS256
const getJwtSecret = () =>
  new TextEncoder().encode(process.env.JWT_SECRET ?? 'fallback-secret-replace-me-asap');

const ALGORITHM = 'HS256';
const EXPIRES_IN = '24h';

export interface JwtPayload {
  sub: string;              // userId (string)
  email: string;
  role: 'ADMIN' | 'USER';
  name: string;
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
 * Verifică și decodează un JWT.
 * Returnează payload-ul dacă token-ul e valid, altfel null.
 */
export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as JwtPayload;
  } catch {
    // Token expirat, semnatură invalidă sau malformat
    return null;
  }
}
