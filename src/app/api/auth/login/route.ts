import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { LoginSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = LoginSchema.parse(body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user || !user.isActive) return fail('INVALID_CREDENTIALS', 401);
    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) return fail('INVALID_CREDENTIALS', 401);
    const res = ok({ id: user.id, role: user.role, email: user.email });
    await createSession(res, user);
    return res;
  } catch (err) {
    return handleError(err);
  }
}
