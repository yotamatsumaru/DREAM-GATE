import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { SignupSchema } from '@/lib/validation';
import { ok, fail, handleError } from '@/lib/api';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = SignupSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) return fail('EMAIL_TAKEN', 409);

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        role: data.role,
      },
    });

    if (data.role === 'ASPIRANT') {
      if (!data.displayName || !data.birthDate || !data.gender || !data.prefecture) {
        // Clean up the created user
        await prisma.user.delete({ where: { id: user.id } });
        return fail('MISSING_ASPIRANT_FIELDS', 400);
      }
      await prisma.aspirantProfile.create({
        data: {
          userId: user.id,
          displayName: data.displayName,
          birthDate: new Date(data.birthDate),
          gender: data.gender,
          prefecture: data.prefecture,
        },
      });
    } else if (data.role === 'AGENCY') {
      if (!data.companyName) {
        await prisma.user.delete({ where: { id: user.id } });
        return fail('MISSING_AGENCY_FIELDS', 400);
      }
      await prisma.agencyProfile.create({
        data: {
          userId: user.id,
          companyName: data.companyName,
          prefecture: data.prefecture ?? '東京都',
          verificationStatus: 'PENDING',
        },
      });
    }

    const res = ok({ id: user.id, role: user.role, email: user.email });
    await createSession(res, user);
    return res;
  } catch (err) {
    return handleError(err);
  }
}
