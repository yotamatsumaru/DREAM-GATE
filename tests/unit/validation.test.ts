/**
 * Unit tests: Zod スキーマ
 */
import { describe, it, expect } from 'vitest';
import {
  SignupSchema,
  LoginSchema,
  SkillUpsertSchema,
  JobUpsertSchema,
  MessageCreateSchema,
  AssetPresignSchema,
  AdminAgencyVerifySchema,
  AdminTrustScoreSchema,
  AIEvaluateSchema,
} from '@/lib/validation';

describe('SignupSchema', () => {
  it('accepts valid aspirant signup', () => {
    const r = SignupSchema.safeParse({
      email: 'mio@example.com',
      password: 'secret123',
      role: 'ASPIRANT',
      displayName: 'みお',
      birthDate: '2003-04-15',
      gender: 'FEMALE',
      prefecture: '東京都',
    });
    expect(r.success).toBe(true);
  });
  it('rejects short password', () => {
    const r = SignupSchema.safeParse({
      email: 'a@b.com',
      password: '123',
      role: 'ASPIRANT',
    });
    expect(r.success).toBe(false);
  });
  it('rejects invalid email', () => {
    const r = SignupSchema.safeParse({
      email: 'not-email',
      password: 'longpassword',
      role: 'ASPIRANT',
    });
    expect(r.success).toBe(false);
  });
});

describe('LoginSchema', () => {
  it('passes with email + password', () => {
    expect(
      LoginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success,
    ).toBe(true);
  });
});

describe('SkillUpsertSchema', () => {
  it('clamps selfScore range 0-100', () => {
    expect(
      SkillUpsertSchema.safeParse({ categoryCode: 'VOCAL', selfScore: 50 }).success,
    ).toBe(true);
    expect(
      SkillUpsertSchema.safeParse({ categoryCode: 'VOCAL', selfScore: 200 }).success,
    ).toBe(false);
  });
});

describe('JobUpsertSchema', () => {
  it('accepts a valid job', () => {
    const r = JobUpsertSchema.safeParse({
      title: 'アイドル新メンバー募集',
      description: 'これは 10 文字以上ある説明文です。',
      jobType: 'AUDITION',
      genre: 'IDOL',
      status: 'PUBLISHED',
    });
    expect(r.success).toBe(true);
  });
  it('rejects short title', () => {
    expect(
      JobUpsertSchema.safeParse({
        title: '',
        description: 'long enough description',
        jobType: 'AUDITION',
        genre: 'IDOL',
      }).success,
    ).toBe(false);
  });
});

describe('MessageCreateSchema', () => {
  it('requires applicationId or scoutId', () => {
    expect(
      MessageCreateSchema.safeParse({ body: 'hello' }).success,
    ).toBe(false);
    expect(
      MessageCreateSchema.safeParse({ applicationId: 'a1', body: 'hi' }).success,
    ).toBe(true);
    expect(
      MessageCreateSchema.safeParse({ scoutId: 's1', body: 'hi' }).success,
    ).toBe(true);
  });
});

describe('AssetPresignSchema', () => {
  it('accepts valid asset presign request', () => {
    const r = AssetPresignSchema.safeParse({
      type: 'PORTFOLIO_VIDEO',
      contentType: 'video/mp4',
      fileSize: 1024 * 1024,
      fileName: 'test.mp4',
    });
    expect(r.success).toBe(true);
  });
  it('rejects unknown type', () => {
    expect(
      AssetPresignSchema.safeParse({
        type: 'UNKNOWN',
        contentType: 'video/mp4',
      }).success,
    ).toBe(false);
  });
});

describe('Admin schemas', () => {
  it('AdminAgencyVerifySchema', () => {
    expect(
      AdminAgencyVerifySchema.safeParse({ status: 'APPROVED' }).success,
    ).toBe(true);
    expect(
      AdminAgencyVerifySchema.safeParse({ status: 'XYZ' }).success,
    ).toBe(false);
  });
  it('AdminTrustScoreSchema clamps 0..100', () => {
    expect(
      AdminTrustScoreSchema.safeParse({ trustScore: 200 }).success,
    ).toBe(false);
    expect(
      AdminTrustScoreSchema.safeParse({ trustScore: 80, trustBadge: 'GOLD' }).success,
    ).toBe(true);
  });
});

describe('AIEvaluateSchema', () => {
  it('requires assetId + categoryCode', () => {
    expect(
      AIEvaluateSchema.safeParse({ assetId: 'a', categoryCode: 'VOCAL' }).success,
    ).toBe(true);
    expect(
      AIEvaluateSchema.safeParse({ assetId: 'a' }).success,
    ).toBe(false);
  });
});
