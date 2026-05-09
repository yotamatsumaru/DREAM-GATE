# DREAM GATE データベース ER 図

> アイドル志望者 × 事務所 マッチング & キャリアプラットフォーム
> Prisma スキーマ ([prisma/schema.prisma](../prisma/schema.prisma)) と完全一致。

## 全体図

```mermaid
erDiagram
    User ||--o| AspirantProfile : "has (1:1)"
    User ||--o| AgencyProfile   : "has (1:1)"
    User ||--o{ Session         : ""
    User ||--o{ Notification    : ""
    User ||--o{ AuditLog        : ""

    AspirantProfile ||--o{ AspirantSkill    : ""
    AspirantProfile ||--o{ SkillEvaluation  : "受ける"
    AspirantProfile ||--o{ Application      : "応募"
    AspirantProfile ||--o{ Scout            : "受信"
    AspirantProfile ||--o{ Favorite         : "お気に入り"

    AgencyProfile   ||--o{ Job              : "掲載"
    AgencyProfile   ||--o{ Scout            : "送信"
    AgencyProfile   ||--o{ Application      : "受信 (denorm)"
    AgencyProfile   ||--o{ Favorite         : ""
    AgencyProfile   ||--o{ Payment          : ""
    AgencyProfile   ||--o{ AgencyReview     : ""

    SkillCategory   ||--o{ AspirantSkill    : ""
    SkillCategory   ||--o{ SkillEvaluation  : ""

    Job             ||--o{ Application      : ""
    Job             ||--o{ Scout            : "(任意)"

    Application     ||--o{ Message          : ""
    Scout           ||--o{ Message          : ""

    User {
      string id PK
      string email UK
      string passwordHash
      string role  "ASPIRANT|AGENCY|ADMIN"
      bool   isActive
    }

    AspirantProfile {
      string id PK
      string userId FK,UK
      string displayName
      date   birthDate
      string gender
      string prefecture
      int    totalScore "0-1000"
      string rank "S|A|B|C|D"
      bool   isPublic
      bool   isOpenToScout
    }

    AgencyProfile {
      string id PK
      string userId FK,UK
      string companyName
      string verificationStatus "PENDING|APPROVED|REJECTED|SUSPENDED"
      int    trustScore "0-100"
      string subscriptionPlan "FREE|BASIC|PRO"
      string stripeCustomerId UK
      string stripeSubscriptionId UK
    }

    SkillCategory {
      string id PK
      string code UK "VOCAL|DANCE|ACTING|MC|VISUAL|SNS"
      string name
      float  weight
    }

    AspirantSkill {
      string id PK
      string aspirantId FK
      string categoryId FK
      int    selfScore     "自己申告 0-100"
      int    verifiedScore "第三者検証 0-100"
      int    finalScore    "採用される最終スコア"
    }

    SkillEvaluation {
      string id PK
      string aspirantId FK
      string categoryId FK
      string evaluatorId
      int    score
      string source "HUMAN|AI|AUDITION"
    }

    Job {
      string id PK
      string agencyId FK
      string title
      string slug UK
      string jobType "AUDITION|GIG|PERMANENT|TRAINEE"
      string genre
      string requiredSkills "JSON"
      string minRank
      string status "DRAFT|PUBLISHED|CLOSED|FILLED"
    }

    Application {
      string id PK
      string jobId FK
      string aspirantId FK
      string agencyId FK
      string status "PENDING..ACCEPTED|REJECTED|WITHDRAWN"
      int    matchScore
    }

    Scout {
      string id PK
      string agencyId FK
      string aspirantId FK
      string jobId FK
      string subject
      string status "SENT|OPENED|REPLIED|ACCEPTED|DECLINED|EXPIRED"
      int    matchScore
      datetime expiresAt
    }

    Payment {
      string id PK
      string agencyId FK
      string type "SUBSCRIPTION|JOB_FEATURE|SCOUT_CREDIT|EVENT_TICKET"
      int    amount
      string status "PENDING|SUCCEEDED|FAILED|REFUNDED"
      string stripeSessionId UK
    }
```

## 設計上のポイント

### 1. ユーザーの 3 ロール分離
- `User.role` = `ASPIRANT | AGENCY | ADMIN`
- 1:1 で `AspirantProfile` または `AgencyProfile` を持つ
- ロール毎に閲覧/操作可能なデータを API 層で分離

### 2. スキル評価の 3 層モデル
```
selfScore  ─┐
            ├──→ finalScore (採用値)
verifiedScore (= 評価員の集計)
```
- `selfScore`: 志望者本人の自己申告
- `SkillEvaluation` レコードを集計し `verifiedScore` を導出
- `finalScore` = ベイズ的混合（評価が増えるほど検証スコアに収束）
- 詳細: [SKILL_ALGORITHM.md](./SKILL_ALGORITHM.md)

### 3. 信頼性 (Trust) 設計
- `AgencyProfile.verificationStatus` で運営審査を管理
- `AgencyProfile.trustScore` を `AgencyReview` から自動算出
- 志望者は審査済み事務所のみが見える設計（公開クエリで filter）

### 4. 応募とスカウトの非対称性
- **応募 (Application)**: 志望者 → 案件（job 必須）
- **スカウト (Scout)**: 事務所 → 志望者（job は任意）
- どちらも `Message` でスレッド化

### 5. 決済モデル
- 事務所サブスク: `Payment.type = SUBSCRIPTION` + `AgencyProfile.subscriptionPlan`
- 案件特集掲載: `Payment.type = JOB_FEATURE`
- スカウトクレジット: `Payment.type = SCOUT_CREDIT`
- 全て Stripe Checkout/Webhook 経由で同期

### 6. インデックス戦略
| テーブル | インデックス | 理由 |
|---|---|---|
| AspirantProfile | rank, totalScore, prefecture | 検索/ソート |
| AgencyProfile | verificationStatus, trustScore | 公開フィルタ |
| Job | status, genre, prefecture, (agencyId, status) | 一覧表示 |
| Application | status, aspirantId, agencyId | ダッシュボード |
| Scout | (aspirantId, status), (agencyId, status) | 受信箱 |
| Payment | status, agencyId | 決済確認 |

### 7. SQLite → PostgreSQL 移行ノート
- MVP では SQLite を採用（サンドボックス制約）
- スキーマは Postgres 互換の構文のみ使用
- `enum` は SQLite 非対応のため `String` で表現 → Postgres 移行時に `enum` 化推奨
- `JSON` フィールド (`desiredGenres`, `requiredSkills` 等) は Postgres では `Jsonb` 推奨

## 主要クエリパターン

```sql
-- 志望者向け おすすめ案件 (推薦エンジンの SQL イメージ)
SELECT j.*, ap.trustScore
FROM Job j
JOIN AgencyProfile ap ON j.agencyId = ap.id
WHERE j.status = 'PUBLISHED'
  AND ap.verificationStatus = 'APPROVED'
  AND (j.minRank IS NULL OR rank_value(j.minRank) <= rank_value(:user_rank))
ORDER BY j.publishedAt DESC LIMIT 200;
-- このあとアプリ層 (lib/matching/match.ts) で computeMatch() し再ソート

-- 事務所向け スカウト候補
SELECT a.*, COUNT(s.id) as skillCount, AVG(s.finalScore) as avgScore
FROM AspirantProfile a
LEFT JOIN AspirantSkill s ON a.id = s.aspirantId
WHERE a.isPublic = TRUE AND a.isOpenToScout = TRUE
GROUP BY a.id
ORDER BY a.totalScore DESC LIMIT 500;
```
