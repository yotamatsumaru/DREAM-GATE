import { z } from 'zod';

// =====================================================================
// 共通
// =====================================================================
export const RoleEnum = z.enum(['ASPIRANT', 'AGENCY', 'ADMIN']);
export type Role = z.infer<typeof RoleEnum>;

export const GenderEnum = z.enum(['FEMALE', 'MALE', 'OTHER']);
export const RankEnum = z.enum(['S', 'A', 'B', 'C', 'D']);

// =====================================================================
// 認証
// =====================================================================
export const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(72),
  role: z.enum(['ASPIRANT', 'AGENCY']),
  // 志望者
  displayName: z.string().min(1).max(50).optional(),
  birthDate: z.string().optional(), // ISO date
  gender: GenderEnum.optional(),
  prefecture: z.string().min(1).max(20).optional(),
  // 事務所
  companyName: z.string().min(1).max(100).optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// =====================================================================
// 志望者プロフィール更新
// =====================================================================
export const AspirantUpdateSchema = z.object({
  displayName: z.string().min(1).max(50).optional(),
  bio: z.string().max(2000).optional(),
  heightCm: z.number().int().min(100).max(220).optional(),
  prefecture: z.string().max(20).optional(),
  twitter: z.string().max(50).optional(),
  instagram: z.string().max(50).optional(),
  tiktok: z.string().max(50).optional(),
  youtube: z.string().max(100).optional(),
  isPublic: z.boolean().optional(),
  isOpenToScout: z.boolean().optional(),
  desiredGenres: z.array(z.string()).optional(),
  availability: z.enum(['FULL_TIME', 'PART_TIME', 'WEEKENDS']).optional(),
});

// =====================================================================
// スキル
// =====================================================================
export const SkillUpsertSchema = z.object({
  categoryCode: z.string().min(1).max(20),
  selfScore: z.number().int().min(0).max(100),
  evidenceUrl: z.string().url().optional(),
});

export const SkillEvaluationSchema = z.object({
  aspirantId: z.string().min(1),
  categoryCode: z.string().min(1),
  score: z.number().int().min(0).max(100),
  comment: z.string().max(1000).optional(),
  source: z.enum(['HUMAN', 'AI', 'AUDITION']).default('HUMAN'),
});

// =====================================================================
// 事務所
// =====================================================================
export const AgencyUpdateSchema = z.object({
  companyName: z.string().min(1).max(100).optional(),
  legalName: z.string().max(100).optional(),
  representative: z.string().max(50).optional(),
  prefecture: z.string().max(20).optional(),
  address: z.string().max(200).optional(),
  phone: z.string().max(20).optional(),
  websiteUrl: z.string().url().optional(),
  description: z.string().max(2000).optional(),
  genres: z.array(z.string()).optional(),
  foundedYear: z.number().int().min(1900).max(2100).optional(),
});

// =====================================================================
// 案件
// =====================================================================
export const RequiredSkillSchema = z.object({
  code: z.string().min(1),
  minScore: z.number().int().min(0).max(100),
});

export const JobUpsertSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().min(10).max(5000),
  jobType: z.enum(['AUDITION', 'GIG', 'PERMANENT', 'TRAINEE']),
  genre: z.string().min(1),
  minAge: z.number().int().optional(),
  maxAge: z.number().int().optional(),
  gender: z.enum(['FEMALE', 'MALE', 'ANY']).optional(),
  prefecture: z.string().optional(),
  remoteOk: z.boolean().optional(),
  requiredSkills: z.array(RequiredSkillSchema).optional(),
  minRank: RankEnum.optional(),
  compensationType: z.enum(['MONTHLY', 'PROJECT', 'PER_GIG', 'TRAINEE']).optional(),
  compensationMin: z.number().int().min(0).optional(),
  compensationMax: z.number().int().min(0).optional(),
  applicationDeadline: z.string().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED', 'FILLED']).default('DRAFT'),
});

// =====================================================================
// 応募 / スカウト
// =====================================================================
export const ApplicationCreateSchema = z.object({
  jobId: z.string().min(1),
  message: z.string().max(2000).optional(),
});

export const ScoutCreateSchema = z.object({
  aspirantId: z.string().min(1),
  jobId: z.string().optional(),
  subject: z.string().min(1).max(120),
  body: z.string().min(1).max(2000),
  expiresInDays: z.number().int().min(1).max(60).default(14),
});
