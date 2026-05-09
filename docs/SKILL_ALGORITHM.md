# スキル評価アルゴリズム

> 実装: [`src/lib/skill/scoring.ts`](../src/lib/skill/scoring.ts)
>
> DREAM GATE のコアバリュー「実力の公平評価」を担うロジック。

## なぜ自己申告だけでは駄目か

- 志望者は自己評価を高く付けがち（バイアス）
- スカウトの公平性が損なわれる
- 事務所が信頼してマッチングできない

→ **第三者評価で補正する 2 層スコアリング**を採用。

## データモデル

```
AspirantSkill
  ├─ selfScore      (0-100)  本人の自己申告
  ├─ verifiedScore  (0-100)  第三者評価の集計値（自動算出）
  └─ finalScore     (0-100)  実際に使われる最終値（自動算出）

SkillEvaluation (1 件 = 1 評価レコード)
  ├─ score   (0-100)
  └─ source  (HUMAN | AI | AUDITION)
```

## アルゴリズム概要

### Step 1. ソース別重み

| Source | weight | 理由 |
|---|---|---|
| AUDITION | 1.5 | 実際のオーディション結果は最も信頼度が高い |
| HUMAN    | 1.0 | 評価員レビュー |
| AI       | 0.6 | AI 採点は参考程度 |

### Step 2. 外れ値除外 (IQR)

同じ source 内で `Q1 - 1.5×IQR` ~ `Q3 + 1.5×IQR` の範囲外を除外。
極端な高評価・低評価による撹乱を防ぐ。

### Step 3. verifiedScore 算出

```
verifiedScore = Σ(score_i × weight_i) / Σ(weight_i)
confidence    = 1 - exp(-n / 5)         // n = 評価件数 (10件で ≈ 0.86)
```

### Step 4. finalScore (ベイズ的混合)

```
評価ゼロ:  finalScore = selfScore × 0.5    // 自己申告ペナルティ
評価あり:  finalScore = (1 - confidence) × (selfScore × 0.5)
                       + confidence       × verifiedScore
```

### Step 5. totalScore と Rank

```
totalScore (0-1000) = Σ(finalScore × カテゴリ重み) / Σ(カテゴリ重み) × 10

Rank S: 850+
     A: 700-849
     B: 550-699
     C: 350-549
     D: 0-349
```

## カテゴリ重み

| Code | カテゴリ | weight |
|---|---|---|
| VOCAL | 歌唱力 | 1.5 |
| DANCE | ダンス | 1.3 |
| VISUAL | ルックス | 1.2 |
| ACTING | 演技 | 1.0 |
| SNS | SNS発信力 | 1.0 |
| MC | トーク・MC | 0.9 |

## 計算例

志望者 A の VOCAL スキル:
- selfScore = 90
- 評価: AUDITION 80, HUMAN 75, HUMAN 78, AI 60

```
verifiedScore = (80×1.5 + 75×1.0 + 78×1.0 + 60×0.6) / (1.5+1.0+1.0+0.6)
              = (120 + 75 + 78 + 36) / 4.1
              = 309 / 4.1 ≈ 75
confidence    = 1 - exp(-4/5) ≈ 0.55
finalScore    = (1-0.55) × (90×0.5) + 0.55 × 75
              = 0.45 × 45 + 0.55 × 75
              = 20.25 + 41.25 ≈ 62
```

→ 自己申告 90 でも、実評価が 75 程度なら finalScore は 62 に補正される。

## API

```ts
// スキル登録時に自動再計算
POST /api/skills
  body: { categoryCode, selfScore, evidenceUrl? }

// 第三者が評価を付与（事務所/運営）
POST /api/skills/evaluate
  body: { aspirantId, categoryCode, score, source, comment? }

// 内部関数
recalcAspirantSkills(aspirantId)
  → AspirantSkill 全件と AspirantProfile.{totalScore, rank} を更新
```

## 公平性の担保

1. **自己申告ペナルティ (×0.5)**: 評価が無いと selfScore は半減 → 評価を集める動機付け
2. **外れ値除外 (IQR)**: 友人の超高評価/アンチの超低評価を排除
3. **ソース重み付け**: 客観性の高い AUDITION を最重視
4. **件数による信頼度**: 評価が少ないうちは慎重に、多くなれば検証スコアを信頼

## 拡張案 (Future Work)

- 評価者の評判 (Reputation) による動的重み
- 時系列減衰: 古い評価ほど影響を弱める
- スキル間の相関 (歌が上手い人はダンスも比較的高い等) を加味
- ジャンル別重み (アイドル vs 女優で重みを変える)
