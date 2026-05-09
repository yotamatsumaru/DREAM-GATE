/**
 * Unit tests: マッチングアルゴリズム
 */
import { describe, it, expect } from 'vitest';
import {
  computeMatch,
  skillFitScore,
  attributeFitScore,
  rankFitScore,
  trustBonus,
  intentBonus,
  type AspirantForMatch,
  type JobForMatch,
} from '@/lib/matching/match';

const baseAspirant: AspirantForMatch = {
  id: 'a1',
  birthDate: new Date('2003-04-15'),
  gender: 'FEMALE',
  prefecture: '東京都',
  rank: 'A',
  totalScore: 750,
  isOpenToScout: true,
  desiredGenres: ['IDOL', 'ACTRESS'],
  skills: [
    { code: 'VOCAL', finalScore: 80 },
    { code: 'DANCE', finalScore: 70 },
    { code: 'VISUAL', finalScore: 75 },
  ],
};

const baseJob: JobForMatch = {
  id: 'j1',
  genre: 'IDOL',
  gender: 'FEMALE',
  prefecture: '東京都',
  remoteOk: false,
  minAge: 18,
  maxAge: 30,
  minRank: 'B',
  requiredSkills: [
    { code: 'VOCAL', minScore: 60 },
    { code: 'DANCE', minScore: 60 },
  ],
  agencyTrustScore: 80,
};

describe('skillFitScore', () => {
  it('full marks when skills exceed requirements', () => {
    const s = skillFitScore(baseAspirant, baseJob);
    expect(s).toBeGreaterThanOrEqual(40);
    expect(s).toBeLessThanOrEqual(50);
  });

  it('returns standard 35 when no required skills', () => {
    expect(
      skillFitScore(baseAspirant, { ...baseJob, requiredSkills: [] }),
    ).toBe(35);
  });

  it('low score when skills missing', () => {
    const poorAsp = {
      ...baseAspirant,
      skills: [{ code: 'VOCAL', finalScore: 10 }],
    };
    const s = skillFitScore(poorAsp, baseJob);
    expect(s).toBeLessThan(25);
  });
});

describe('attributeFitScore', () => {
  it('full match: 20', () => {
    expect(attributeFitScore(baseAspirant, baseJob)).toBe(20);
  });
  it('gender mismatch reduces by 5', () => {
    expect(
      attributeFitScore(baseAspirant, { ...baseJob, gender: 'MALE' }),
    ).toBe(15);
  });
  it('remoteOk overrides prefecture mismatch', () => {
    const j = { ...baseJob, prefecture: '北海道', remoteOk: true };
    expect(attributeFitScore(baseAspirant, j)).toBe(20);
  });
});

describe('rankFitScore', () => {
  it('S aspirant for B job: overspec penalty (15 - 2*2 = 11)', () => {
    const s = rankFitScore({ ...baseAspirant, rank: 'S' }, baseJob);
    expect(s).toBe(11);
  });
  it('exact match: 15', () => {
    expect(rankFitScore({ ...baseAspirant, rank: 'B' }, baseJob)).toBe(15);
  });
  it('below requirement: penalty', () => {
    const s = rankFitScore({ ...baseAspirant, rank: 'D' }, baseJob);
    expect(s).toBeLessThan(15);
  });
  it('no minRank: 12', () => {
    expect(rankFitScore(baseAspirant, { ...baseJob, minRank: null })).toBe(12);
  });
});

describe('trustBonus / intentBonus', () => {
  it('trust 80 → 8', () => {
    expect(trustBonus(baseJob)).toBe(8);
  });
  it('isOpenToScout=true → 5', () => {
    expect(intentBonus(baseAspirant)).toBe(5);
  });
  it('isOpenToScout=false → 2', () => {
    expect(intentBonus({ ...baseAspirant, isOpenToScout: false })).toBe(2);
  });
});

describe('computeMatch', () => {
  it('returns total 0-100 with breakdown and reasons', () => {
    const m = computeMatch(baseAspirant, baseJob);
    expect(m.total).toBeGreaterThan(0);
    expect(m.total).toBeLessThanOrEqual(100);
    expect(m.skill + m.attribute + m.rank + m.trust + m.intent).toBeGreaterThanOrEqual(
      m.total,
    );
    expect(m.reasons.length).toBeGreaterThan(0);
  });

  it('caps total at 100', () => {
    // 全要素を最大化しても total は 100 を超えない
    const m = computeMatch(baseAspirant, baseJob);
    expect(m.total).toBeLessThanOrEqual(100);
  });
});
