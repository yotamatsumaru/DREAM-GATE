/**
 * Unit tests: スキル評価ロジック
 */
import { describe, it, expect } from 'vitest';
import {
  computeFinalScore,
  computeTotalScore,
  computeVerifiedScore,
  rankFromTotal,
} from '@/lib/skill/scoring';

describe('rankFromTotal', () => {
  it('S/A/B/C/D thresholds', () => {
    expect(rankFromTotal(900)).toBe('S');
    expect(rankFromTotal(850)).toBe('S');
    expect(rankFromTotal(849)).toBe('A');
    expect(rankFromTotal(700)).toBe('A');
    expect(rankFromTotal(699)).toBe('B');
    expect(rankFromTotal(550)).toBe('B');
    expect(rankFromTotal(549)).toBe('C');
    expect(rankFromTotal(350)).toBe('C');
    expect(rankFromTotal(349)).toBe('D');
    expect(rankFromTotal(0)).toBe('D');
  });
});

describe('computeVerifiedScore', () => {
  it('returns 0 confidence for empty evaluations', () => {
    const r = computeVerifiedScore([]);
    expect(r.verifiedScore).toBe(0);
    expect(r.confidence).toBe(0);
    expect(r.count).toBe(0);
  });

  it('AUDITION weighted higher than HUMAN, AI lowest', () => {
    const r = computeVerifiedScore([
      { score: 100, source: 'AUDITION' },
      { score: 60, source: 'AI' },
    ]);
    // weighted avg = (100*1.5 + 60*0.6) / (1.5 + 0.6) = 186 / 2.1 ≈ 88.6
    expect(r.verifiedScore).toBeGreaterThan(85);
    expect(r.verifiedScore).toBeLessThan(95);
  });

  it('IQR removes outliers (>=4 entries)', () => {
    const r = computeVerifiedScore([
      { score: 70, source: 'HUMAN' },
      { score: 72, source: 'HUMAN' },
      { score: 74, source: 'HUMAN' },
      { score: 76, source: 'HUMAN' },
      { score: 5, source: 'HUMAN' }, // outlier
    ]);
    expect(r.verifiedScore).toBeGreaterThanOrEqual(70);
    expect(r.verifiedScore).toBeLessThanOrEqual(76);
  });

  it('confidence increases with count', () => {
    const a = computeVerifiedScore([{ score: 70, source: 'HUMAN' }]);
    const b = computeVerifiedScore(
      Array.from({ length: 10 }, () => ({ score: 70, source: 'HUMAN' as const })),
    );
    expect(b.confidence).toBeGreaterThan(a.confidence);
    expect(b.confidence).toBeLessThan(1);
  });
});

describe('computeFinalScore', () => {
  it('penalizes self-only declarations (× 0.5)', () => {
    const r = computeFinalScore({ selfScore: 100, evaluations: [] });
    expect(r.finalScore).toBe(50);
    expect(r.evaluationCount).toBe(0);
  });

  it('blends self + verified by confidence', () => {
    const r = computeFinalScore({
      selfScore: 100,
      evaluations: [{ score: 60, source: 'HUMAN' }],
    });
    // 1 件のみ → confidence ~0.18, finalScore ≈ 0.82*50 + 0.18*60 ≈ 51-52
    expect(r.finalScore).toBeGreaterThan(40);
    expect(r.finalScore).toBeLessThan(70);
  });

  it('clamps to 0..100', () => {
    const r = computeFinalScore({
      selfScore: 1000 as any,
      evaluations: [{ score: 200 as any, source: 'HUMAN' }],
    });
    expect(r.finalScore).toBeLessThanOrEqual(100);
    expect(r.finalScore).toBeGreaterThanOrEqual(0);
  });
});

describe('computeTotalScore', () => {
  it('returns rank D when no skills', () => {
    const r = computeTotalScore([]);
    expect(r.totalScore).toBe(0);
    expect(r.rank).toBe('D');
  });

  it('weighted average × 10 → 0-1000', () => {
    const r = computeTotalScore([
      { code: 'VOCAL', finalScore: 80, weight: 2.0 },
      { code: 'DANCE', finalScore: 70, weight: 1.0 },
    ]);
    // (80*2 + 70*1) / 3 = 76.67 -> 767
    expect(r.totalScore).toBeGreaterThan(750);
    expect(r.totalScore).toBeLessThan(780);
    expect(r.rank).toBe('A');
  });

  it('breakdown contains all skills', () => {
    const r = computeTotalScore([
      { code: 'VOCAL', finalScore: 50, weight: 1 },
      { code: 'DANCE', finalScore: 50, weight: 1 },
    ]);
    expect(r.breakdown).toHaveLength(2);
  });
});
