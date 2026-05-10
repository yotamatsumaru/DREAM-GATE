/**
 * POST /api/improv-cards/draw
 *   - Gacha-style random draw (rarity-weighted)
 *   - Returns drawn card; user can then submit performance to attempt endpoint
 */
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api';

const RARITY_WEIGHT: Record<string, number> = {
  N: 60,
  R: 25,
  SR: 12,
  UR: 3,
};

export async function POST() {
  try {
    const user = await requireRole('ASPIRANT');
    const aId = user.aspirantProfile!.id;

    const cards = await prisma.improvCard.findMany({ where: { active: true } });
    if (cards.length === 0) return ok({ card: null });

    // Weighted random
    const weighted = cards.map((c) => ({ c, w: RARITY_WEIGHT[c.rarity] ?? 1 }));
    const total = weighted.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    let chosen = weighted[0].c;
    for (const x of weighted) {
      r -= x.w;
      if (r <= 0) {
        chosen = x.c;
        break;
      }
    }

    const draw = await prisma.improvDraw.create({
      data: { aspirantId: aId, cardId: chosen.id },
    });

    return ok({ card: chosen, draw });
  } catch (err) {
    return handleError(err);
  }
}
