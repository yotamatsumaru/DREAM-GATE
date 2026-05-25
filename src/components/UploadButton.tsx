'use client';

import { useRef, useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';

type AssetType =
  | 'AVATAR'
  | 'COVER'
  | 'PORTFOLIO_IMAGE'
  | 'PORTFOLIO_VIDEO'
  | 'EVIDENCE_VIDEO'
  | 'EVIDENCE_AUDIO';

export default function UploadButton({
  type,
  accept,
  label = 'アップロード',
  onComplete,
}: {
  type: AssetType;
  accept?: string;
  label?: string;
  onComplete?: (asset: { assetId: string; cdnUrl: string; s3Key: string }) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function pick() {
    ref.current?.click();
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    setProgress(0);
    try {
      // 1. Presign
      const r1 = await fetch('/api/uploads/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          contentType: file.type || 'application/octet-stream',
          fileName: file.name,
          fileSize: file.size,
        }),
      });
      const j1 = await r1.json();
      if (!j1.ok) throw new Error(j1.error);
      const { uploadUrl, assetId, s3Key, cdnUrl, demo } = j1.data;

      // 2. PUT to S3 (demo モードはスキップ)
      if (!demo) {
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('PUT', uploadUrl);
          xhr.setRequestHeader(
            'Content-Type',
            file.type || 'application/octet-stream',
          );
          xhr.upload.onprogress = (ev) => {
            if (ev.lengthComputable) setProgress((ev.loaded / ev.total) * 100);
          };
          xhr.onload = () =>
            xhr.status >= 200 && xhr.status < 300
              ? resolve()
              : reject(new Error(`S3 upload failed: ${xhr.status}`));
          xhr.onerror = () => reject(new Error('Network error'));
          xhr.send(file);
        });
      } else {
        setProgress(100);
      }

      // 3. メタ情報抽出 (image/video のみ)
      const meta = await readMedia(file).catch(() => ({}));

      // 4. Complete
      const r2 = await fetch('/api/uploads/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assetId, ...meta }),
      });
      const j2 = await r2.json();
      if (!j2.ok) throw new Error(j2.error);

      onComplete?.({ assetId, cdnUrl, s3Key });
      setProgress(null);
    } catch (e: any) {
      setErr(e.message || 'upload failed');
      setProgress(null);
    } finally {
      if (ref.current) ref.current.value = '';
    }
  }

  return (
    <div className="inline-block">
      <button
        type="button"
        onClick={pick}
        disabled={progress !== null}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium
                   bg-pink-500 hover:bg-pink-600 text-white rounded-lg
                   disabled:opacity-50 transition-colors
                   dark:bg-pink-500 dark:hover:bg-pink-400"
      >
        {progress !== null ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            アップロード中 {progress.toFixed(0)}%
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            {label}
          </>
        )}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        onChange={handleFile}
        className="hidden"
      />
      {err && (
        <div className="text-xs text-red-500 mt-1 dark:text-red-400">{err}</div>
      )}
    </div>
  );
}

async function readMedia(
  file: File,
): Promise<{ width?: number; height?: number; duration?: number }> {
  if (file.type.startsWith('image/')) {
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => resolve({});
      img.src = URL.createObjectURL(file);
    });
  }
  if (file.type.startsWith('video/')) {
    return await new Promise((resolve) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () =>
        resolve({
          width: v.videoWidth,
          height: v.videoHeight,
          duration: v.duration,
        });
      v.onerror = () => resolve({});
      v.src = URL.createObjectURL(file);
    });
  }
  if (file.type.startsWith('audio/')) {
    return await new Promise((resolve) => {
      const a = document.createElement('audio');
      a.preload = 'metadata';
      a.onloadedmetadata = () => resolve({ duration: a.duration });
      a.onerror = () => resolve({});
      a.src = URL.createObjectURL(file);
    });
  }
  return {};
}
