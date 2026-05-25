#!/usr/bin/env node
/**
 * DREAM GATE - SQLite データ export スクリプト
 *
 * SQLite (prisma/dev.db) の全テーブルを JSON にダンプし、stdout へ出力する。
 * 依存関係順 (FK 順) を意識した順序でテーブルを並べてある。
 *
 * 使い方:
 *   node scripts/export-sqlite.mjs > /tmp/dreamgate-dump.json
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// FK 依存順 - 親テーブルを先に。
const TABLES = [
  'user',
  'aspirantProfile',
  'agencyProfile',
  'skillCategory',
  'aspirantSkill',
  'skillEvaluation',
  'job',
  'application',
  'scout',
  'favorite',
  'message',
  'notification',
  'payment',
  'agencyReview',
  'auditLog',
  'session',
  'asset',
  'aIEvaluation',
];

async function main() {
  const dump = {
    meta: {
      exportedAt: new Date().toISOString(),
      source: 'sqlite',
      version: 1,
    },
    data: {},
  };

  for (const table of TABLES) {
    if (!prisma[table]) {
      // モデルが存在しないバージョン (例: 旧 dev.db) はスキップ
      process.stderr.write(`  [skip] ${table} (model missing)\n`);
      dump.data[table] = [];
      continue;
    }
    try {
      const rows = await prisma[table].findMany();
      dump.data[table] = rows;
      process.stderr.write(`  [ok]   ${table}: ${rows.length} rows\n`);
    } catch (e) {
      process.stderr.write(`  [warn] ${table}: ${e.message}\n`);
      dump.data[table] = [];
    }
  }

  // 標準出力に JSON ダンプ
  process.stdout.write(JSON.stringify(dump, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
