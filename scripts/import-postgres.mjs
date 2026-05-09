#!/usr/bin/env node
/**
 * DREAM GATE - PostgreSQL データ import スクリプト
 *
 * scripts/export-sqlite.mjs が生成した JSON を読み込み、
 * RDS PostgreSQL に FK 順で投入する。
 *
 * 重要: SQLite では String カラムだった enum 系を PostgreSQL の
 * native enum にキャストする必要があるが、Prisma Client が
 * 自動で型変換してくれるため、createMany にそのまま渡せる。
 *
 * 使い方:
 *   DATABASE_URL=postgresql://... node scripts/import-postgres.mjs /tmp/dreamgate-dump.json
 */

import fs from 'node:fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 親テーブル → 子テーブルの順 (export と同じ)
const ORDER = [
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

// SQLite→PG 移行時、JSON 系のカラムが「文字列」で保存されている可能性があるので
// パースしてオブジェクトに戻すフィールドリスト。
const JSON_FIELDS = {
  aspirantProfile: ['desiredGenres'],
  job: ['requiredSkills'],
  agencyProfile: ['genres', 'portfolioUrls'],
  asset: ['metadata'],
  aIEvaluation: ['metadata'],
  notification: ['payload'],
  auditLog: ['detail'],
};

function parseJsonFields(table, row) {
  const fields = JSON_FIELDS[table];
  if (!fields) return row;
  for (const f of fields) {
    if (typeof row[f] === 'string' && row[f].length > 0) {
      try {
        row[f] = JSON.parse(row[f]);
      } catch {
        /* leave as-is */
      }
    }
  }
  return row;
}

// 一部 DateTime が文字列でやってくるので Date にキャスト
function castDates(row) {
  for (const k of Object.keys(row)) {
    const v = row[k];
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v)) {
      const d = new Date(v);
      if (!isNaN(d.getTime())) row[k] = d;
    }
  }
  return row;
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node scripts/import-postgres.mjs <dump.json>');
    process.exit(1);
  }
  if (!fs.existsSync(file)) {
    console.error(`File not found: ${file}`);
    process.exit(1);
  }

  const dump = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!dump.data) {
    console.error('Invalid dump format');
    process.exit(1);
  }

  console.log(`==> import 開始 (source: ${dump.meta?.source ?? '?'})`);

  // 既存 PG データの初期化 (子→親の逆順で TRUNCATE)
  console.log('==> 既存テーブルをクリア');
  for (const table of [...ORDER].reverse()) {
    if (!prisma[table]) continue;
    try {
      const r = await prisma[table].deleteMany();
      process.stderr.write(`  [del]  ${table}: ${r.count}\n`);
    } catch (e) {
      process.stderr.write(`  [warn] ${table} delete: ${e.message}\n`);
    }
  }

  // import (親→子)
  console.log('==> データ投入');
  for (const table of ORDER) {
    if (!prisma[table]) continue;
    const rows = dump.data[table] ?? [];
    if (rows.length === 0) {
      process.stderr.write(`  [skip] ${table}: empty\n`);
      continue;
    }
    const transformed = rows.map((r) => castDates(parseJsonFields(table, r)));

    // 1 行ずつ create する (createMany は relation 型 enum で稀に失敗するため)
    let ok = 0;
    let ng = 0;
    for (const row of transformed) {
      try {
        await prisma[table].create({ data: row });
        ok++;
      } catch (e) {
        ng++;
        process.stderr.write(`  [err]  ${table}: ${e.message.split('\n')[0]}\n`);
      }
    }
    process.stderr.write(`  [imp]  ${table}: ${ok} ok / ${ng} fail\n`);
  }

  console.log('==> 完了');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
