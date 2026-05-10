/**
 * GET /api/improv-cards/draw  → POST のほうで実装するためここはリスト
 * GET /api/improv-cards       — list of all cards (rarity preview)
 */
import { prisma } from '@/lib/prisma';
import { ok, handleError } from '@/lib/api';

export async function GET() {
  try {
    const cards = await prisma.improvCard.findMany({
      where: { active: true },
      orderBy: [{ rarity: 'desc' }, { createdAt: 'asc' }],
    });
    return ok({ cards });
  } catch (err) {
    return handleError(err);
  }
}
