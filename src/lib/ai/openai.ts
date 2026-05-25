/**
 * OpenAI クライアント
 * 環境変数 OPENAI_API_KEY が無い場合は demo モードで動作する。
 */
import OpenAI from 'openai';

const KEY = process.env.OPENAI_API_KEY;
export const isOpenAIConfigured = !!KEY;

let _client: OpenAI | null = null;
export function openai(): OpenAI {
  if (!_client) {
    _client = new OpenAI({ apiKey: KEY ?? 'sk-demo-not-configured' });
  }
  return _client;
}

export const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o';
