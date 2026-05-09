# マッチング / 推薦アルゴリズム

> 実装: [`src/lib/matching/match.ts`](../src/lib/matching/match.ts), [`src/lib/matching/recommend.ts`](../src/lib/matching/recommend.ts)
>
> 志望者と案件の "適合度" を 0-100 点で算出する中核ロジック。

## 用途

| 用途 | エンドポイント | 利用関数 |
|---|---|---|
| 志望者 → 案件のおすすめ | `GET /api/recommend/jobs` | `recommendJobsForAspirant` |
| 事務所 → スカウト候補 | `GET /api/recommend/aspirants?jobId=` | `recommendAspirantsForJob` |
| 応募/スカウト送信時の matchScore 記録 | `POST /api/applications`, `POST /api/scouts` | `matchAspirantToJob` |

## スコア構成 (合計 100 点)

| サブスコア | 配点 | 説明 |
|---|---|---|
| **スキル適合度** | 50 | `requiredSkills` の最低スコアに対する達成率の平均 |
| **属性適合度** | 20 | 年齢・性別・エリア・希望ジャンルの一致 |
| **ランク適合度** | 15 | 案件 `minRank` との差分（オーバースペック減点あり） |
| **信頼性ボーナス** | 10 | 事務所 `trustScore` に比例 |
| **活動意欲ボーナス** | 5 | `isOpenToScout` でブースト |

## 各サブスコアの計算式

### 1. スキル適合度 (skillFitScore)

```
要件無し (requiredSkills = [])  → 35 点 (中央値)
それ以外:
  各 req について  ratio = min(have / minScore, 1.2) / 1.2  ∈ [0,1]
  ratio_avg = mean(ratio)
  return  round(ratio_avg × 50)
```

- `1.2` のクリップで「満点を超過」の青天井を防ぐ
- スコアが要件を満たしていれば 1.0 に近付く

### 2. 属性適合度 (attributeFitScore)

| 項目 | 配点 | 一致条件 |
|---|---|---|
| 性別 | 5 | 案件 `gender` が `ANY` または一致 |
| 年齢 | 5 | `minAge..maxAge` の範囲内 |
| エリア | 5 | `remoteOk` または都道府県一致 |
| ジャンル | 5 | `desiredGenres` 未設定 or 案件 genre を含む |

### 3. ランク適合度 (rankFitScore)

```
S=5, A=4, B=3, C=2, D=1
案件 minRank が無い  → 12 点
本人 ≥ minRank      → 15 - over×2  (下限 8)
本人 < minRank      → 15 - diff×5  (下限 0)
```

オーバースペックには軽い減点を入れることで、ランク S 志望者が研修生案件で常に最高点になることを防ぐ。

### 4. 信頼性ボーナス (trustBonus)

```
return round(agency.trustScore / 100 × 10)   // 0-10
```

### 5. 活動意欲ボーナス (intentBonus)

```
isOpenToScout ? 5 : 2
```

## 推薦の流れ (recommend)

```
1. ベース候補を SQL で絞り込む
   - 志望者 → 案件: status = PUBLISHED の最新 200 件
   - 事務所 → 志望者: isPublic && isOpenToScout の totalScore 上位 500 件

2. アプリ層で computeMatch() を全件適用

3. total スコア降順で limit 件を返す
```

スケール時は Step 2 を Lambda / Worker に切り出してキャッシュ可能。

## reasons (推薦理由)

各マッチ結果には人間が読める「理由」を付与:

```ts
- "要件スキルを高水準で満たしています" (skill ≥ 40)
- "属性条件 (年齢/性別/エリア) が完全一致" (attribute ≥ 18)
- "求人最低ランク B を満たしています" (rank クリア時)
- "信頼度の高い事務所です" (trust ≥ 8)
```

UI に表示することでブラックボックス感を減らし、ユーザー納得感を高める。

## 拡張案 (Future Work)

| 拡張 | 効果 |
|---|---|
| 行動ログから学習 (応募成功率) | パーソナライズ精度 ↑ |
| Embedding ベース類似度 | "好み" の言語化に強くなる |
| 事務所 ↔ 志望者の双方マッチ条件 | スカウト承諾率 ↑ |
| Diversity 制約 | 同じ事務所だけが推薦されない |
| マッチ理由の説明性 (SHAP 等) | ユーザー信頼性 ↑ |
