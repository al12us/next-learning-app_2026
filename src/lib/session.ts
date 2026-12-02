import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { parsePositiveInt } from '@/lib/security';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  avatar: string | null;
}

/**
 * Extrage token-ul JWT (din NextRequest sau din cookies() Server Component)
 * și re-validează utilizatorul și rolul curent direct în baza de date.
 */
export async function getAuthenticatedUser(request?: NextRequest): Promise<AuthenticatedUser | null> {
  let tokenVal: string | undefined;

  if (request) {
    tokenVal = request.cookies.get('auth-token')?.value;
  } else {
    const cookieStore = await cookies();
    tokenVal = cookieStore.get('auth-token')?.value;
  }

  if (!tokenVal) return null;

  const payload = await verifyToken(tokenVal);
  if (!payload) return null;

  const userId = parsePositiveInt(payload.sub);
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatar: true,
    },
  });

  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    avatar: user.avatar,
  };
}
