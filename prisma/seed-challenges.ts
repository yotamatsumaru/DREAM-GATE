/**
 * =====================================================================
 * DREAM GATE - Seed: Challenge / DailyTask / ImprovCard / LiveAudition
 * =====================================================================
 * 既存 DB に対して "スキル試し機能" の初期データを投入する。
 * 既存の SkillCategory / User / AspirantProfile データは破壊しない。
 * =====================================================================
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding skill-trial features...');

  // ---- Clean existing trial data ----
  await prisma.improvDraw.deleteMany();
  await prisma.improvCard.deleteMany();
  await prisma.trainingSession.deleteMany();
  await prisma.liveVote.deleteMany();
  await prisma.livePerformer.deleteMany();
  await prisma.liveAudition.deleteMany();
  await prisma.streak.deleteMany();
  await prisma.dailyTaskAttempt.deleteMany();
  await prisma.dailyTask.deleteMany();
  await prisma.peerReview.deleteMany();
  await prisma.challengeAttempt.deleteMany();
  await prisma.challenge.deleteMany();

  // ---- 1. Challenges (軸別お題) ----
  const challenges = [
    // VOCAL
    {
      categoryCode: 'VOCAL',
      title: '課題曲30秒（キーD）',
      description: '提示されたメロディーラインを30秒間、自然な発声で歌ってください。',
      difficulty: 2,
      mediaType: 'AUDIO',
      durationSec: 30,
      rubricJson: JSON.stringify({
        pitch: '基音F0精度（±20cent以内）',
        rhythm: 'リズム同期度',
        expression: '声量・表情',
      }),
    },
    {
      categoryCode: 'VOCAL',
      title: 'ロングトーン15秒チャレンジ',
      description: '安定したロングトーン（A4）を15秒キープしてください。',
      difficulty: 3,
      mediaType: 'AUDIO',
      durationSec: 15,
      rubricJson: JSON.stringify({ stability: 'ピッチブレ ≤ 30cent', breath: '呼気持続時間' }),
    },
    // DANCE
    {
      categoryCode: 'DANCE',
      title: '16カウント振りコピー',
      description: 'お手本動画の振付を完コピして30秒間踊ってください。',
      difficulty: 2,
      mediaType: 'VIDEO',
      durationSec: 30,
      referenceUrl: 'https://example.com/reference/dance-16count.mp4',
      rubricJson: JSON.stringify({
        accuracy: 'お手本との関節角度差分',
        rhythm: 'BPMとの同期',
        expression: '表情・キレ',
      }),
    },
    {
      categoryCode: 'DANCE',
      title: 'フリースタイル15秒',
      description: 'BGMに合わせて自由に15秒踊ってください。',
      difficulty: 1,
      mediaType: 'VIDEO',
      durationSec: 15,
      rubricJson: JSON.stringify({ originality: '独創性', musicality: '音楽性' }),
    },
    // ACTING
    {
      categoryCode: 'ACTING',
      title: '台詞朗読「雨の別れ」',
      description: '指定された台本を感情を込めて30秒で朗読してください。',
      difficulty: 3,
      mediaType: 'VIDEO',
      durationSec: 30,
      rubricJson: JSON.stringify({
        emotion: '感情の振れ幅',
        articulation: '滑舌',
        believability: '説得力',
      }),
    },
    {
      categoryCode: 'ACTING',
      title: '感情ジャンプ（喜→怒→哀→楽）',
      description: '4つの感情を5秒ずつ切り替えて表現してください。',
      difficulty: 4,
      mediaType: 'VIDEO',
      durationSec: 20,
      rubricJson: JSON.stringify({ range: '感情幅', transition: '切替の自然さ' }),
    },
    // MC
    {
      categoryCode: 'MC',
      title: '30秒自己紹介',
      description: '初対面の相手に響く自己紹介を30秒で。',
      difficulty: 1,
      mediaType: 'VIDEO',
      durationSec: 30,
      rubricJson: JSON.stringify({
        clarity: '滑舌',
        pace: '話速 (300-360字/分)',
        smile: '笑顔率',
        filler: 'フィラー語率（低いほど良）',
      }),
    },
    {
      categoryCode: 'MC',
      title: '商品PR即興',
      description: 'ランダムに表示される商品を30秒でPRしてください。',
      difficulty: 3,
      mediaType: 'VIDEO',
      durationSec: 30,
      rubricJson: JSON.stringify({ structure: '構成', persuasion: '訴求力' }),
    },
    // VISUAL
    {
      categoryCode: 'VISUAL',
      title: 'バストアップ写真3枚',
      description: '正面・斜め・笑顔のバストアップ写真を3枚提出してください。',
      difficulty: 1,
      mediaType: 'IMAGE',
      durationSec: 0,
      rubricJson: JSON.stringify({
        composition: '構図',
        expression: '表情',
        styling: '身だしなみ',
      }),
    },
    {
      categoryCode: 'VISUAL',
      title: '私服コーディネート全身',
      description: '自分らしい全身コーデの写真を提出してください。',
      difficulty: 2,
      mediaType: 'IMAGE',
      durationSec: 0,
      rubricJson: JSON.stringify({ originality: '個性', balance: '全体バランス' }),
    },
    // SNS
    {
      categoryCode: 'SNS',
      title: '15秒縦動画（SNS用）',
      description: 'ショート動画用の15秒コンテンツを企画から撮影まで自分で。',
      difficulty: 2,
      mediaType: 'VIDEO',
      durationSec: 15,
      rubricJson: JSON.stringify({
        thumbnail: 'サムネ視認性',
        trend: 'トレンド適合',
        retention: '最後まで見たくなる構成',
      }),
    },
    {
      categoryCode: 'SNS',
      title: '3秒インパクト動画',
      description: '最初の3秒で目を止めさせる動画を作ってください。',
      difficulty: 4,
      mediaType: 'VIDEO',
      durationSec: 3,
      rubricJson: JSON.stringify({ hook: 'フック力' }),
    },
  ];
  for (const c of challenges) {
    await prisma.challenge.create({ data: c });
  }
  console.log(`✓ ${challenges.length} challenges seeded`);

  // ---- 2. Daily Tasks (毎日3分の試し) ----
  const dailyTasks = [
    {
      categoryCode: 'MC',
      title: '今日の早口言葉',
      description: '「赤巻紙青巻紙黄巻紙」を3回連続で正確に。',
      taskType: 'TONGUE_TWISTER',
      durationSec: 30,
    },
    {
      categoryCode: 'MC',
      title: '笑顔キープ10秒',
      description: '自然な笑顔を10秒間キープしてください。',
      taskType: 'SMILE_HOLD',
      durationSec: 10,
    },
    {
      categoryCode: 'ACTING',
      title: '今日の表情筋エクササイズ',
      description: '😀😡😢を1秒ずつ繰り返してください（10秒）。',
      taskType: 'EXPRESSION_REPS',
      durationSec: 10,
    },
    {
      categoryCode: 'VOCAL',
      title: 'ピッチホールド',
      description: '指定の音をブレずに10秒キープ。',
      taskType: 'PITCH_HOLD',
      durationSec: 10,
    },
    {
      categoryCode: 'DANCE',
      title: '8カウント反復',
      description: '基本ステップを8カウント x 3回。',
      taskType: 'DANCE_BASIC',
      durationSec: 30,
    },
    {
      categoryCode: 'VISUAL',
      title: 'ベスト1枚セルフィー',
      description: '今日のベストショットを1枚アップロード。',
      taskType: 'DAILY_SELFIE',
      durationSec: 0,
    },
    {
      categoryCode: 'SNS',
      title: '今日の投稿企画書（30秒）',
      description: '次にSNS投稿したい企画を30秒で口頭プレゼン。',
      taskType: 'PITCH_30S',
      durationSec: 30,
    },
  ];
  for (const t of dailyTasks) {
    await prisma.dailyTask.create({ data: t });
  }
  console.log(`✓ ${dailyTasks.length} daily tasks seeded`);

  // ---- 3. Improv Cards (即興ガチャ) ----
  const improvCards = [
    {
      title: '雨の駅ホーム',
      scenario: '雨の駅。感情:後悔。台詞自由。15秒。',
      emotionTag: 'REGRET',
      rarity: 'N',
      scoreFactor: 1.0,
    },
    {
      title: '深夜のコンビニ',
      scenario: '深夜のコンビニ。感情:孤独。心の声を独白。15秒。',
      emotionTag: 'LONELINESS',
      rarity: 'N',
      scoreFactor: 1.0,
    },
    {
      title: '初恋告白',
      scenario: '高校の屋上。感情:緊張＋希望。告白の瞬間。15秒。',
      emotionTag: 'NERVOUS_HOPE',
      rarity: 'R',
      scoreFactor: 1.1,
    },
    {
      title: 'クリスマスの別れ',
      scenario: 'クリスマス。感情:悲しみと優しさ。「ありがとう」と「ごめん」を入れて。15秒。',
      emotionTag: 'BITTERSWEET',
      rarity: 'R',
      scoreFactor: 1.1,
    },
    {
      title: '夢の合格通知',
      scenario: '一人部屋。感情:歓喜→号泣。一切セリフなし、表情のみ。15秒。',
      emotionTag: 'JOY_TEARS',
      rarity: 'SR',
      scoreFactor: 1.2,
    },
    {
      title: '公園のベンチ',
      scenario: '夕方の公園。感情:諦め→希望。心境の転換を15秒で。',
      emotionTag: 'TURN',
      rarity: 'SR',
      scoreFactor: 1.2,
    },
    {
      title: 'ステージ前30秒',
      scenario: '初ライブ直前。感情:極度の緊張から覚悟へ。マイクを握る瞬間まで。15秒。',
      emotionTag: 'RESOLVE',
      rarity: 'UR',
      scoreFactor: 1.5,
    },
    {
      title: 'ラスト1秒',
      scenario: '人生最後の1秒前。感情:全部。何を遺すか。15秒。',
      emotionTag: 'FINAL',
      rarity: 'UR',
      scoreFactor: 1.5,
    },
  ];
  for (const c of improvCards) {
    await prisma.improvCard.create({ data: c });
  }
  console.log(`✓ ${improvCards.length} improv cards seeded`);

  // ---- 4. Sample Live Audition (1件、開催予定) ----
  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  if (admin) {
    const future = new Date();
    future.setDate(future.getDate() + 3);
    await prisma.liveAudition.create({
      data: {
        title: '【週末オーディション】DREAM GATE Live #1',
        description:
          '土曜21時開催。司会AIがランダムにお題を出題、視聴者と事務所スカウターが同時採点します。',
        hostUserId: admin.id,
        status: 'SCHEDULED',
        scheduledAt: future,
      },
    });
    console.log('✓ 1 live audition scheduled');
  }

  console.log('🎉 Skill-trial seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
