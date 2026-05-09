/**
 * AWS S3 ユーティリティ
 *
 * 本番では S3 へ直接 PUT (presigned URL) し、CloudFront 経由で配信する。
 * 開発環境 (AWS_S3_BUCKET 未設定) では DEMO モードで動作し、
 * 仮想 URL を返すだけの no-op になる。
 */
import { randomUUID } from 'node:crypto';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const REGION = process.env.AWS_REGION || 'ap-northeast-1';
const BUCKET = process.env.AWS_S3_BUCKET || '';
const CDN_DOMAIN = process.env.AWS_CLOUDFRONT_DOMAIN || '';

export const isS3Configured = !!BUCKET;

let _client: S3Client | null = null;
function client(): S3Client {
  if (!_client) {
    _client = new S3Client({
      region: REGION,
      ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
        ? {
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
            },
          }
        : {}),
    });
  }
  return _client;
}

export type AssetType =
  | 'AVATAR'
  | 'COVER'
  | 'PORTFOLIO_IMAGE'
  | 'PORTFOLIO_VIDEO'
  | 'EVIDENCE_VIDEO'
  | 'EVIDENCE_AUDIO';

/** S3 キーを組み立てる: users/{userId}/{type}/{uuid}.{ext} */
export function buildS3Key(opts: {
  userId: string;
  type: AssetType;
  contentType: string;
  fileName?: string;
}) {
  const ext =
    opts.fileName?.split('.').pop()?.toLowerCase() ||
    contentTypeToExt(opts.contentType) ||
    'bin';
  const id = randomUUID();
  const folder = opts.type.toLowerCase();
  return `users/${opts.userId}/${folder}/${id}.${ext}`;
}

function contentTypeToExt(ct: string): string | null {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'video/mp4': 'mp4',
    'video/quicktime': 'mov',
    'video/webm': 'webm',
    'audio/mpeg': 'mp3',
    'audio/mp4': 'm4a',
    'audio/wav': 'wav',
  };
  return map[ct] ?? null;
}

/** PUT 用 presigned URL を発行 */
export async function presignPut(opts: {
  s3Key: string;
  contentType: string;
  expiresInSec?: number;
}): Promise<string> {
  if (!isS3Configured) {
    // DEMO: ダミー URL を返す（実際にはクライアント側で skip するか mock サーバへ）
    return `https://demo.local/upload/${encodeURIComponent(opts.s3Key)}?contentType=${encodeURIComponent(opts.contentType)}`;
  }
  const cmd = new PutObjectCommand({
    Bucket: BUCKET,
    Key: opts.s3Key,
    ContentType: opts.contentType,
  });
  return await getSignedUrl(client(), cmd, {
    expiresIn: opts.expiresInSec ?? 60 * 10, // 10 分
  });
}

/** GET 用 presigned URL (Private bucket からの一時取得) */
export async function presignGet(s3Key: string, expiresInSec = 60 * 60) {
  if (!isS3Configured) return `https://demo.local/get/${encodeURIComponent(s3Key)}`;
  const cmd = new GetObjectCommand({ Bucket: BUCKET, Key: s3Key });
  return await getSignedUrl(client(), cmd, { expiresIn: expiresInSec });
}

/** CloudFront 経由の公開 URL */
export function publicUrl(s3Key: string): string {
  if (!isS3Configured) return `https://demo.local/cdn/${encodeURIComponent(s3Key)}`;
  if (CDN_DOMAIN) return `https://${CDN_DOMAIN}/${s3Key}`;
  return `https://${BUCKET}.s3.${REGION}.amazonaws.com/${s3Key}`;
}

export async function deleteObject(s3Key: string) {
  if (!isS3Configured) return;
  await client().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: s3Key }));
}
