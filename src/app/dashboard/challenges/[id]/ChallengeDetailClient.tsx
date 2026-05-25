'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Trophy,
  Loader2,
  Mic,
  Video,
  Image as ImageIcon,
  Send,
  CheckCircle2,
  Star,
} from 'lucide-react';

type Challenge = {
  id: string;
  categoryCode: string;
  title: string;
  description: string;
  difficulty: number;
  durationSec: number;
  mediaType: string;
  rubricJson: string;
};

type Attempt = {
  id: string;
  aiScore: number | null;
  aiFeedback: string | null;
  finalScore: number | null;
  status: string;
  createdAt: string;
};

export default function ChallengeDetailClient({
  challengeId,
}: {
  challengeId: string;
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaBlobUrl, setMediaBlobUrl] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<Attempt | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function load() {
    setLoading(true);
    const r = await fetch(`/api/challenges/${challengeId}`);
    const j = await r.json();
    if (j.ok) {
      setChallenge(j.data.challenge);
      setAttempts(j.data.attempts || []);
    }
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, [challengeId]);

  async function startRecording() {
    if (!challenge) return;
    try {
      const constraints: MediaStreamConstraints = {
        audio: true,
        video: challenge.mediaType === 'VIDEO',
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: challenge.mediaType === 'VIDEO' ? 'video/webm' : 'audio/webm',
        });
        const url = URL.createObjectURL(blob);
        setMediaBlobUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      // Auto-stop at duration
      if (challenge.durationSec > 0) {
        setTimeout(() => stopRecording(), challenge.durationSec * 1000);
      }
    } catch (e) {
      alert('カメラ/マイクのアクセスを許可してください');
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  async function submit() {
    if (!challenge) return;
    setSubmitting(true);
    setLatestResult(null);
    // For demo: submit metadata only (mock AI scoring server-side)
    const r = await fetch(`/api/challenges/${challengeId}/attempts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mediaUrl: mediaBlobUrl ?? null,
        metadata: { recorded: !!mediaBlobUrl },
      }),
    });
    const j = await r.json();
    if (j.ok) {
      setLatestResult(j.data.attempt);
      await load();
      setMediaBlobUrl(null);
    } else {
      alert('提出に失敗しました');
    }
    setSubmitting(false);
  }

  if (loading || !challenge) {
    return (
      <div className="card p-8 flex items-center justify-center text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        読み込み中
      </div>
    );
  }

  const rubric = JSON.parse(challenge.rubricJson || '{}');

  const mediaIcon =
    challenge.mediaType === 'VIDEO' ? (
      <Video className="w-5 h-5" />
    ) : challenge.mediaType === 'AUDIO' ? (
      <Mic className="w-5 h-5" />
    ) : (
      <ImageIcon className="w-5 h-5" />
    );

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/challenges"
        className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        チャレンジ一覧
      </Link>

      <div className="card p-6">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <span className="badge bg-slate-100 dark:bg-slate-800">
            {challenge.categoryCode}
          </span>
          <span className="inline-flex items-center text-amber-500">
            {Array.from({ length: challenge.difficulty }).map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-current" />
            ))}
          </span>
        </div>
        <h1 className="text-2xl font-bold mt-2 text-slate-900 dark:text-white">
          {challenge.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          {challenge.description}
        </p>
        <div className="mt-3 flex items-center gap-3 text-sm">
          {mediaIcon}
          <span className="text-slate-500 dark:text-slate-400">
            {challenge.mediaType === 'IMAGE'
              ? '画像提出'
              : `${challenge.durationSec}秒以内`}
          </span>
        </div>

        {Object.keys(rubric).length > 0 && (
          <div className="mt-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              採点基準
            </div>
            <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
              {Object.entries(rubric).map(([k, v]) => (
                <li key={k}>
                  <b>{k}</b> — {String(v)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Recorder */}
      <div className="card p-6">
        <h2 className="font-bold mb-3 text-slate-900 dark:text-white">提出</h2>
        {challenge.mediaType !== 'IMAGE' ? (
          <div className="space-y-3">
            {!recording && !mediaBlobUrl && (
              <button
                onClick={startRecording}
                className="btn-primary"
              >
                {mediaIcon}
                録画/録音を開始
              </button>
            )}
            {recording && (
              <button onClick={stopRecording} className="btn-secondary">
                <span className="w-3 h-3 rounded-full bg-rose-500 animate-pulse mr-2" />
                録画中... 停止する
              </button>
            )}
            {mediaBlobUrl && (
              <div>
                {challenge.mediaType === 'VIDEO' ? (
                  <video src={mediaBlobUrl} controls className="rounded-lg w-full max-w-md" />
                ) : (
                  <audio src={mediaBlobUrl} controls />
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            画像チャレンジ：このデモではメタデータのみ提出します。
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            onClick={submit}
            disabled={submitting}
            className="btn-primary"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            AIに採点してもらう
          </button>
          {mediaBlobUrl && (
            <button
              onClick={() => setMediaBlobUrl(null)}
              className="btn-secondary"
            >
              撮り直す
            </button>
          )}
        </div>

        {latestResult && (
          <div className="mt-5 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-900/10 border border-emerald-200 dark:border-emerald-800/50">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
              <CheckCircle2 className="w-5 h-5" />
              採点完了
            </div>
            <div className="mt-2 text-3xl font-bold text-emerald-700 dark:text-emerald-300">
              {latestResult.aiScore} 点
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
              {latestResult.aiFeedback}
            </p>
          </div>
        )}
      </div>

      {/* History */}
      {attempts.length > 0 && (
        <div className="card p-6">
          <h2 className="font-bold mb-3 text-slate-900 dark:text-white">過去の挑戦</h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {attempts.map((a) => (
              <li key={a.id} className="py-2 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">
                  {new Date(a.createdAt).toLocaleString('ja-JP')}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {a.finalScore ?? a.aiScore}点
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
