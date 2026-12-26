/**
 * Escapează caracterele HTML speciale (util pentru contexte HTML brute, non-React).
 */
export function htmlEscape(input: string): string {
  if (!input) return "";

  const escapeMap: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  };

  return String(input).replace(/[&<>"']/g, (c: string) => escapeMap[c]);
}

/**
 * Eroare controlată de aplicație cu cod HTTP explicit.
 * Previne scurgerea mesajelor interne Prisma / SQLite către client.
 */
export class AppError extends Error {
  public readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
    this.name = 'AppError';
  }
}

/**
 * Parsează și validează un ID numeric întreg pozitiv.
 */
export function parsePositiveInt(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const trimmed = typeof value === 'string' ? value.trim() : value;
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isInteger(num) && num > 0 ? num : null;
}

const ALLOWED_AVATAR_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

/**
 * Validează strict că avatarul este un Data URL base64 pentru imagini raster permise
 * (exclude SVG și blochează caractere ce ar putea injecta CSS sau atribute).
 */
export function isValidAvatarDataUrl(value: unknown, maxLength = 2.8 * 1024 * 1024): value is string {
  if (typeof value !== 'string') return false;
  if (value.length === 0 || value.length > maxLength) return false;
  return ALLOWED_AVATAR_DATA_URL_REGEX.test(value);
}

/**
 * Validează un parametru redirect intern pentru a preveni atacurile Open Redirect.
 */
export function getSafeRedirectPath(redirectParam: string | null, fallback = '/posts'): string {
  if (!redirectParam) return fallback;
  const trimmed = redirectParam.trim();
  // Trebuie să fie cale relativă internă (începe cu un singur '/')
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  return trimmed;
}

const PRIVATE_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1']);

/**
 * Validează opțional un URL extern pentru imaginea de copertă a unui articol.
 * Acceptă exclusiv HTTPS public (previne javascript:/data:/http nesigur) sau șir gol (null).
 */
export function validateSafeCoverImageUrl(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new AppError('URL-ul imaginii cover este invalid.', 400);
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.length > 500) {
    throw new AppError('URL-ul imaginii cover nu poate depăși 500 de caractere.', 400);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError('Imaginea cover trebuie să fie un URL valid (ex: https://...).', 400);
  }

  if (parsed.protocol !== 'https:') {
    throw new AppError('Imaginea cover trebuie să folosească protocolul securizat HTTPS (https://).', 400);
  }

  if (PRIVATE_HOSTNAMES.has(parsed.hostname.toLowerCase())) {
    throw new AppError('URL-ul imaginii cover nu poate indica o adresă locală.', 400);
  }

  return parsed.toString();
}
