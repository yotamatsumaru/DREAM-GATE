import { describe, it, expect } from 'vitest';
import { aggregatePeerScores, mockAiScore } from '../../src/lib/skill/trial';

describe('mockAiScore', () => {
  it('returns score in 35-92 range', () => {
    for (const code of ['VOCAL', 'DANCE', 'ACTING', 'MC', 'VISUAL', 'SNS']) {
      const r = mockAiScore({ categoryCode: code, difficulty: 1, metadataSeed: 'x' });
      expect(r.score).toBeGreaterThanOrEqual(35);
      expect(r.score).toBeLessThanOrEqual(92);
      expect(r.feedback.length).toBeGreaterThan(0);
    }
  });

  it('is deterministic per seed', () => {
    const a = mockAiScore({ categoryCode: 'VOCAL', difficulty: 2, metadataSeed: 'fixed' });
    const b = mockAiScore({ categoryCode: 'VOCAL', difficulty: 2, metadataSeed: 'fixed' });
    expect(a.score).toBe(b.score);
    expect(a.feedback).toBe(b.feedback);
  });

  it('penalizes higher difficulty', () => {
    const easy = mockAiScore({ categoryCode: 'VOCAL', difficulty: 1, metadataSeed: 'd' });
    const hard = mockAiScore({ categoryCode: 'VOCAL', difficulty: 5, metadataSeed: 'd' });
    expect(hard.score).toBeLessThan(easy.score);
  });
});

describe('aggregatePeerScores', () => {
  it('returns null for axes with no votes', () => {
    const out = aggregatePeerScores([
      {
        scoreVocal: null,
        scoreDance: null,
        scoreActing: null,
        scoreMc: null,
        scoreVisual: null,
        scoreSns: null,
        reliability: 0.5,
      },
    ]);
    for (const k of Object.keys(out)) expect(out[k]).toBeNull();
  });

  it('weighted-averages by reliability', () => {
    const out = aggregatePeerScores([
      {
        scoreVocal: 80,
        scoreDance: null,
        scoreActing: null,
        scoreMc: null,
        scoreVisual: null,
        scoreSns: null,
        reliability: 1.0,
      },
      {
        scoreVocal: 40,
        scoreDance: null,
        scoreActing: null,
        scoreMc: null,
        scoreVisual: null,
        scoreSns: null,
        reliability: 1.0,
      },
    ]);
    expect(out.VOCAL).toBe(60); // (80+40)/2
  });

  it('a low-reliability reviewer counts less', () => {
    const out = aggregatePeerScores([
      {
        scoreVocal: 90,
        scoreDance: null,
        scoreActing: null,
        scoreMc: null,
        scoreVisual: null,
        scoreSns: null,
        reliability: 1.0,
      },
      {
        scoreVocal: 30,
        scoreDance: null,
        scoreActing: null,
        scoreMc: null,
        scoreVisual: null,
        scoreSns: null,
        reliability: 0.1,
      },
    ]);
    // weighted avg ≈ (90*1 + 30*0.1)/1.1 ≈ 84.5
    expect(out.VOCAL).toBeGreaterThan(80);
  });

  it('handles all axes independently', () => {
    const out = aggregatePeerScores([
      {
        scoreVocal: 70,
        scoreDance: 80,
        scoreActing: null,
        scoreMc: 50,
        scoreVisual: null,
        scoreSns: 65,
        reliability: 0.5,
      },
    ]);
    expect(out.VOCAL).toBe(70);
    expect(out.DANCE).toBe(80);
    expect(out.ACTING).toBeNull();
    expect(out.MC).toBe(50);
    expect(out.VISUAL).toBeNull();
    expect(out.SNS).toBe(65);
  });
});
