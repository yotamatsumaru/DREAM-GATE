import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { signToken, verifyToken, type AuthPayload } from './jwt';
import { prisma } from '@/lib/prisma';

export const SESSION_COOKIE = 'dg_session';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

/**
 * Issue a JWT and set it as an HTTP-only cookie.
 */
export async function createSession(
  res: NextResponse,
  user: { id: string; email: string; role: string },
) {
  const token = await signToken({
    sub: user.id,
    email: user.email,
    role: user.role as AuthPayload['role'],
  });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  });

  return token;
}

export function clearSession(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
}

/**
 * Read the current user from the cookie. Returns null if unauthenticated.
 */
export async function getCurrentUser() {
  const store = cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: {
      aspirantProfile: true,
      agencyProfile: true,
    },
  });
  if (!user || !user.isActive) return null;
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error('UNAUTHORIZED');
  return user;
}

export async function requireRole(role: 'ASPIRANT' | 'AGENCY' | 'ADMIN') {
  const user = await requireUser();
  if (user.role !== role) throw new Error('FORBIDDEN');
  return user;
}
