/**
 * =====================================================================
 * DREAM GATE - Seed Data
 * =====================================================================
 * 開発用のサンプルデータを投入する。
 *   - スキルカテゴリ (6種)
 *   - 運営アカウント x1
 *   - 事務所アカウント x3 (うち2件審査済)
 *   - 志望者アカウント x10 (各種ランク)
 *   - 案件 x6
 *   - スキル評価多数
 * =====================================================================
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { recalcAspirantSkills } from '../src/lib/skill/scoring';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ---- 既存データクリア ----
  await prisma.skillEvaluation.deleteMany();
  await prisma.aspirantSkill.deleteMany();
  await prisma.application.deleteMany();
  await prisma.scout.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.message.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.agencyReview.deleteMany();
  await prisma.job.deleteMany();
  await prisma.aspirantProfile.deleteMany();
  await prisma.agencyProfile.deleteMany();
  await prisma.session.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.skillCategory.deleteMany();

  // ---- 1. スキルカテゴリ ----
  const categories = await Promise.all(
    [
      { code: 'VOCAL', name: '歌唱力', description: '音程・声量・表現力', weight: 1.5, sortOrder: 1 },
      { code: 'DANCE', name: 'ダンス', description: 'リズム感・キレ・表現', weight: 1.3, sortOrder: 2 },
      { code: 'ACTING', name: '演技', description: 'セリフ・感情表現', weight: 1.0, sortOrder: 3 },
      { code: 'MC', name: 'トーク・MC', description: 'コミュ力・反射神経', weight: 0.9, sortOrder: 4 },
      { code: 'VISUAL', name: 'ルックス', description: '写真映え・スタイル', weight: 1.2, sortOrder: 5 },
      { code: 'SNS', name: 'SNS発信力', description: 'フォロワー・コンテンツ力', weight: 1.0, sortOrder: 6 },
    ].map((d) => prisma.skillCategory.create({ data: d })),
  );
  console.log(`✓ Created ${categories.length} skill categories`);

  // ---- 2. 運営アカウント ----
  const passwordHash = await bcrypt.hash('Passw0rd!', 10);
  await prisma.user.create({
    data: {
      email: 'admin@dreamgate.jp',
      passwordHash,
      role: 'ADMIN',
      emailVerified: new Date(),
    },
  });

  // ---- 3. 事務所アカウント ----
  const agencyData = [
    {
      email: 'agency1@dreamgate.jp',
      companyName: 'スタープロモーション',
      prefecture: '東京都',
      verificationStatus: 'APPROVED',
      trustScore: 88,
      trustBadge: 'GOLD',
      subscriptionPlan: 'PRO',
      subscriptionStatus: 'ACTIVE',
      description: '正統派アイドル・女優を多数輩出。安心できる育成環境が自慢です。',
      genres: JSON.stringify(['IDOL', 'ACTRESS']),
      foundedYear: 2005,
    },
    {
      email: 'agency2@dreamgate.jp',
      companyName: 'NEXT WAVE Entertainment',
      prefecture: '大阪府',
      verificationStatus: 'APPROVED',
      trustScore: 75,
      trustBadge: 'SILVER',
      subscriptionPlan: 'BASIC',
      subscriptionStatus: 'ACTIVE',
      description: '関西発、地下アイドルから全国区まで幅広く展開。',
      genres: JSON.stringify(['IDOL', 'TALENT']),
      foundedYear: 2018,
    },
    {
      email: 'agency3@dreamgate.jp',
      companyName: '新興プロダクション',
      prefecture: '東京都',
      verificationStatus: 'PENDING',
      trustScore: 50,
      trustBadge: null,
      subscriptionPlan: 'FREE',
      subscriptionStatus: 'INACTIVE',
      description: '2025 年設立の新進プロダクション。',
      genres: JSON.stringify(['IDOL']),
      foundedYear: 2025,
    },
  ];
  const agencies: any[] = [];
  for (const a of agencyData) {
    const u = await prisma.user.create({
      data: { email: a.email, passwordHash, role: 'AGENCY', emailVerified: new Date() },
    });
    const profile = await prisma.agencyProfile.create({
      data: {
        userId: u.id,
        companyName: a.companyName,
        prefecture: a.prefecture,
        verificationStatus: a.verificationStatus,
        verifiedAt: a.verificationStatus === 'APPROVED' ? new Date() : null,
        trustScore: a.trustScore,
        trustBadge: a.trustBadge,
        subscriptionPlan: a.subscriptionPlan,
        subscriptionStatus: a.subscriptionStatus,
        description: a.description,
        genres: a.genres,
        foundedYear: a.foundedYear,
      },
    });
    agencies.push(profile);
  }
  console.log(`✓ Created ${agencies.length} agencies`);

  // ---- 4. 志望者アカウント ----
  const aspirantSeeds = [
    { name: 'みお', age: 19, gender: 'FEMALE', pref: '東京都',
      self: { VOCAL: 92, DANCE: 88, ACTING: 70, MC: 75, VISUAL: 90, SNS: 85 } },
    { name: 'さくら', age: 17, gender: 'FEMALE', pref: '東京都',
      self: { VOCAL: 80, DANCE: 78, ACTING: 60, MC: 65, VISUAL: 88, SNS: 92 } },
    { name: 'はるか', age: 22, gender: 'FEMALE', pref: '大阪府',
      self: { VOCAL: 70, DANCE: 65, ACTING: 85, MC: 80, VISUAL: 75, SNS: 60 } },
    { name: 'えま', age: 20, gender: 'FEMALE', pref: '神奈川県',
      self: { VOCAL: 65, DANCE: 70, ACTING: 55, MC: 60, VISUAL: 82, SNS: 70 } },
    { name: 'まなみ', age: 18, gender: 'FEMALE', pref: '愛知県',
      self: { VOCAL: 55, DANCE: 60, ACTING: 50, MC: 55, VISUAL: 65, SNS: 50 } },
    { name: 'ゆうな', age: 16, gender: 'FEMALE', pref: '東京都',
      self: { VOCAL: 75, DANCE: 80, ACTING: 65, MC: 70, VISUAL: 85, SNS: 78 } },
    { name: 'りお', age: 24, gender: 'FEMALE', pref: '福岡県',
      self: { VOCAL: 60, DANCE: 55, ACTING: 75, MC: 85, VISUAL: 70, SNS: 80 } },
    { name: 'けんた', age: 21, gender: 'MALE', pref: '東京都',
      self: { VOCAL: 78, DANCE: 85, ACTING: 70, MC: 65, VISUAL: 80, SNS: 60 } },
    { name: 'たくみ', age: 19, gender: 'MALE', pref: '埼玉県',
      self: { VOCAL: 50, DANCE: 65, ACTING: 60, MC: 50, VISUAL: 70, SNS: 45 } },
    { name: 'あおい', age: 23, gender: 'OTHER', pref: '京都府',
      self: { VOCAL: 70, DANCE: 60, ACTING: 80, MC: 75, VISUAL: 78, SNS: 72 } },
  ];

  // Romaji map for Latin-character emails (Zod email validator is ASCII-only)
  const romaji: Record<string, string> = {
    みお: 'mio', さくら: 'sakura', はるか: 'haruka', えま: 'ema',
    まなみ: 'manami', ゆうな: 'yuna', りお: 'rio',
    けんた: 'kenta', たくみ: 'takumi', あおい: 'aoi',
  };

  const aspirants: any[] = [];
  for (const a of aspirantSeeds) {
    const u = await prisma.user.create({
      data: {
        email: `${romaji[a.name] ?? a.name.toLowerCase()}@example.com`,
        passwordHash,
        role: 'ASPIRANT',
        emailVerified: new Date(),
      },
    });
    const birth = new Date();
    birth.setFullYear(birth.getFullYear() - a.age);
    const profile = await prisma.aspirantProfile.create({
      data: {
        userId: u.id,
        displayName: a.name,
        birthDate: birth,
        gender: a.gender,
        prefecture: a.pref,
        bio: `${a.age}歳・${a.pref}・${a.gender === 'FEMALE' ? '女性' : a.gender === 'MALE' ? '男性' : 'その他'}\nアイドルを目指して頑張ります！`,
        desiredGenres: JSON.stringify(['IDOL']),
        availability: 'FULL_TIME',
        isPublic: true,
        isOpenToScout: true,
      },
    });
    // 自己申告スキル登録
    for (const cat of categories) {
      const code = cat.code as keyof typeof a.self;
      if (a.self[code] != null) {
        await prisma.aspirantSkill.create({
          data: {
            aspirantId: profile.id,
            categoryId: cat.id,
            selfScore: a.self[code],
          },
        });
      }
    }
    // 評価員からのレビューを 0〜5件ランダムに付与
    const evalCount = Math.floor(Math.random() * 6);
    for (let i = 0; i < evalCount; i++) {
      const cat = categories[Math.floor(Math.random() * categories.length)];
      const selfScore = a.self[cat.code as keyof typeof a.self] ?? 50;
      // 自己申告 ± 15 点くらいの幅で評価される傾向
      const score = Math.max(
        0,
        Math.min(100, Math.round(selfScore + (Math.random() - 0.5) * 30)),
      );
      await prisma.skillEvaluation.create({
        data: {
          aspirantId: profile.id,
          categoryId: cat.id,
          evaluatorId: agencies[0].userId,
          score,
          source: i % 3 === 0 ? 'AUDITION' : 'HUMAN',
          comment: 'シード評価',
        },
      });
    }
    aspirants.push(profile);
  }

  // 全志望者のスコア再計算
  for (const asp of aspirants) {
    await recalcAspirantSkills(asp.id);
  }
  console.log(`✓ Created ${aspirants.length} aspirants and recalculated scores`);

  // ---- 5. 案件 ----
  const jobsData = [
    {
      agencyIdx: 0,
      title: '大型アイドルグループ新メンバーオーディション 2026',
      description:
        '弊社が手がける人気アイドルグループに加入する新メンバーを募集します。歌唱力・ダンス力ともに高水準の方を求めます。\n\n【求める人物像】\n・本気でアイドルを目指す方\n・チームワークを大切にできる方\n・週5日以上活動可能な方',
      jobType: 'AUDITION',
      genre: 'IDOL',
      gender: 'FEMALE',
      prefecture: '東京都',
      minAge: 15,
      maxAge: 22,
      minRank: 'B',
      requiredSkills: [
        { code: 'VOCAL', minScore: 70 },
        { code: 'DANCE', minScore: 70 },
        { code: 'VISUAL', minScore: 75 },
      ],
      compensationType: 'MONTHLY',
      compensationMin: 200000,
      compensationMax: 500000,
      status: 'PUBLISHED',
    },
    {
      agencyIdx: 0,
      title: '映画端役 (高校生役) オーディション',
      description: '青春映画の高校生役を募集。演技未経験可。',
      jobType: 'GIG',
      genre: 'ACTRESS',
      gender: 'ANY',
      prefecture: '東京都',
      minAge: 16,
      maxAge: 22,
      minRank: 'C',
      requiredSkills: [{ code: 'ACTING', minScore: 50 }],
      compensationType: 'PROJECT',
      compensationMin: 100000,
      compensationMax: 300000,
      status: 'PUBLISHED',
    },
    {
      agencyIdx: 1,
      title: '関西地下アイドル新グループ立ち上げメンバー',
      description: '大阪・京都を拠点に活動する新グループのメンバーを募集。',
      jobType: 'PERMANENT',
      genre: 'IDOL',
      gender: 'FEMALE',
      prefecture: '大阪府',
      minAge: 14,
      maxAge: 25,
      minRank: 'C',
      requiredSkills: [
        { code: 'DANCE', minScore: 50 },
        { code: 'SNS', minScore: 50 },
      ],
      compensationType: 'MONTHLY',
      compensationMin: 80000,
      compensationMax: 200000,
      status: 'PUBLISHED',
    },
    {
      agencyIdx: 1,
      title: 'ライブイベント MC',
      description: 'アイドルライブイベントの司会業務。',
      jobType: 'GIG',
      genre: 'TALENT',
      gender: 'ANY',
      prefecture: '大阪府',
      minAge: 18,
      maxAge: 35,
      minRank: 'C',
      requiredSkills: [{ code: 'MC', minScore: 70 }],
      compensationType: 'PER_GIG',
      compensationMin: 30000,
      compensationMax: 50000,
      status: 'PUBLISHED',
    },
    {
      agencyIdx: 0,
      title: '研修生コース 2026春',
      description:
        '半年間のレッスン+プロデビューを目指す研修生コース。レッスン費は事務所負担。',
      jobType: 'TRAINEE',
      genre: 'IDOL',
      gender: 'ANY',
      prefecture: '東京都',
      minAge: 14,
      maxAge: 20,
      minRank: 'D',
      requiredSkills: [],
      compensationType: 'TRAINEE',
      compensationMin: 0,
      compensationMax: 0,
      status: 'PUBLISHED',
    },
    {
      agencyIdx: 2,
      title: '新人女性アイドル募集',
      description: '新興プロダクションの新人募集 (審査中事務所)',
      jobType: 'PERMANENT',
      genre: 'IDOL',
      gender: 'FEMALE',
      prefecture: '東京都',
      minAge: 15,
      maxAge: 25,
      minRank: 'D',
      requiredSkills: [],
      status: 'DRAFT', // 審査中事務所は下書き状態
    },
  ];

  for (const j of jobsData) {
    const slug =
      j.title
        .toLowerCase()
        .replace(/[^a-z0-9一-龯ぁ-んァ-ヶー]+/gi, '-')
        .slice(0, 30) +
      '-' +
      Math.random().toString(36).slice(2, 8);
    await prisma.job.create({
      data: {
        agencyId: agencies[j.agencyIdx].id,
        title: j.title,
        slug,
        description: j.description,
        jobType: j.jobType,
        genre: j.genre,
        gender: j.gender,
        prefecture: j.prefecture,
        minAge: j.minAge,
        maxAge: j.maxAge,
        minRank: j.minRank,
        requiredSkills: JSON.stringify(j.requiredSkills),
        compensationType: j.compensationType,
        compensationMin: j.compensationMin,
        compensationMax: j.compensationMax,
        status: j.status,
        publishedAt: j.status === 'PUBLISHED' ? new Date() : null,
      },
    });
  }
  console.log(`✓ Created ${jobsData.length} jobs`);

  console.log('🎉 Seed completed!');
  console.log('\n--- ログイン情報 ---');
  console.log('運営:    admin@dreamgate.jp / Passw0rd!');
  console.log('事務所:  agency1@dreamgate.jp / Passw0rd!');
  console.log('         agency2@dreamgate.jp / Passw0rd!');
  console.log('志望者:  mio@example.com / Passw0rd!');
  console.log('         sakura@example.com, haruka@example.com, ... 他8名');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
