import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(message: string, status = 400, extra?: any) {
  return NextResponse.json(
    { ok: false, error: message, ...(extra ? { extra } : {}) },
    { status },
  );
}

export function handleError(err: unknown) {
  if (err instanceof ZodError) {
    return fail('VALIDATION_ERROR', 400, err.flatten());
  }
  if (err instanceof Error) {
    if (err.message === 'UNAUTHORIZED') return fail('UNAUTHORIZED', 401);
    if (err.message === 'FORBIDDEN') return fail('FORBIDDEN', 403);
    if (err.message === 'NOT_FOUND') return fail('NOT_FOUND', 404);
    return fail(err.message, 500);
  }
  return fail('INTERNAL_ERROR', 500);
}

export function jsonField<T>(s: string | null | undefined, fallback: T): T {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}
