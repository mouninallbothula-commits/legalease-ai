import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export const TEXT_MODEL = 'gemini-helium';
export const EMBEDDING_MODEL = 'gemini-embedding-2';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

/**
 * Retry helper for transient 429/503 upstream responses with short exponential backoff.
 */
export async function withRetry<T>(fn: () => Promise<T>, retries = 2, baseDelayMs = 600): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status ?? err?.code;
      const msg = String(err?.message ?? '');
      const retryable = status === 429 || status === 503 || status === 502 || /overloaded|temporarily|rate limit/i.test(msg);
      if (!retryable || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

/**
 * Formats upstream Gemini errors into clean, actionable messages without leaking internal keys.
 */
export function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return 'Please verify your Gemini API key in Settings > Secrets.';
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return 'Gemini API quota reached temporarily. Please wait a moment or check your billing tier in Settings > Secrets.';
  }
  if (/GEMINI_API_KEY is not configured/i.test(raw)) {
    return 'Gemini API key is not configured. Check Settings > Secrets to enable AI analysis.';
  }
  return raw.slice(0, 260) || 'An unexpected error occurred while contacting Gemini.';
}
