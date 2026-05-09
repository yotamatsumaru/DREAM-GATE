/**
 * =====================================================================
 * 推薦エンジン: DB から候補を取得して MatchScore でランキング
 * =====================================================================
 */
import { prisma } from '@/lib/prisma';
import {
  computeMatch,
  type AspirantForMatch,
  type JobForMatch,
  type MatchBreakdown,
} from './match';

function parseJsonArray(s: string | null | undefined): any[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

async function loadAspirantForMatch(aspirantId: string): Promise<AspirantForMatch | null> {
  const a = await prisma.aspirantProfile.findUnique({
    where: { id: aspirantId },
    include: { skills: { include: { category: true } } },
  });
  if (!a) return null;
  return {
    id: a.id,
    birthDate: a.birthDate,
    gender: a.gender,
    prefecture: a.prefecture,
    rank: a.rank,
    totalScore: a.totalScore,
    isOpenToScout: a.isOpenToScout,
    desiredGenres: parseJsonArray(a.desiredGenres),
    skills: a.skills.map((s) => ({
      code: s.category.code,
      finalScore: s.finalScore,
    })),
  };
}

async function loadJobForMatch(jobId: string): Promise<JobForMatch | null> {
  const j = await prisma.job.findUnique({
    where: { id: jobId },
    include: { agency: true },
  });
  if (!j) return null;
  return {
    id: j.id,
    genre: j.genre,
    gender: j.gender,
    prefecture: j.prefecture,
    remoteOk: j.remoteOk,
    minAge: j.minAge,
    maxAge: j.maxAge,
    minRank: j.minRank,
    requiredSkills: parseJsonArray(j.requiredSkills),
    agencyTrustScore: j.agency.trustScore,
  };
}

/** 1案件 ↔ 1志望者 のマッチ */
export async function matchAspirantToJob(
  aspirantId: string,
  jobId: string,
): Promise<MatchBreakdown | null> {
  const [asp, job] = await Promise.all([
    loadAspirantForMatch(aspirantId),
    loadJobForMatch(jobId),
  ]);
  if (!asp || !job) return null;
  return computeMatch(asp, job);
}

/** 志望者向け: おすすめ案件リスト */
export async function recommendJobsForAspirant(aspirantId: string, limit = 20) {
  const asp = await loadAspirantForMatch(aspirantId);
  if (!asp) return [];

  const jobs = await prisma.job.findMany({
    where: { status: 'PUBLISHED' },
    include: { agency: true },
    take: 200,
    orderBy: { publishedAt: 'desc' },
  });

  const scored = jobs.map((j) => {
    const jm: JobForMatch = {
      id: j.id,
      genre: j.genre,
      gender: j.gender,
      prefecture: j.prefecture,
      remoteOk: j.remoteOk,
      minAge: j.minAge,
      maxAge: j.maxAge,
      minRank: j.minRank,
      requiredSkills: parseJsonArray(j.requiredSkills),
      agencyTrustScore: j.agency.trustScore,
    };
    return { job: j, match: computeMatch(asp, jm) };
  });

  return scored
    .sort((a, b) => b.match.total - a.match.total)
    .slice(0, limit);
}

/** 事務所向け: スカウト候補リスト */
export async function recommendAspirantsForJob(jobId: string, limit = 30) {
  const job = await loadJobForMatch(jobId);
  if (!job) return [];

  const aspirants = await prisma.aspirantProfile.findMany({
    where: { isPublic: true, isOpenToScout: true },
    include: { skills: { include: { category: true } } },
    take: 500,
    orderBy: { totalScore: 'desc' },
  });

  const scored = aspirants.map((a) => {
    const am: AspirantForMatch = {
      id: a.id,
      birthDate: a.birthDate,
      gender: a.gender,
      prefecture: a.prefecture,
      rank: a.rank,
      totalScore: a.totalScore,
      isOpenToScout: a.isOpenToScout,
      desiredGenres: parseJsonArray(a.desiredGenres),
      skills: a.skills.map((s) => ({
        code: s.category.code,
        finalScore: s.finalScore,
      })),
    };
    return { aspirant: a, match: computeMatch(am, job) };
  });

  return scored
    .sort((a, b) => b.match.total - a.match.total)
    .slice(0, limit);
}
