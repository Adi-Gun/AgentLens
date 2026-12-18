import { GoogleGenAI } from '@google/genai';

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const anyErr = err as Record<string, unknown>;
  if (typeof anyErr.status === 'number') return anyErr.status;
  if (typeof anyErr.code === 'number') return anyErr.code;
  const msg = anyErr.message ? String(anyErr.message) : '';
  if (/\b429\b|RESOURCE_EXHAUSTED|exceeded your current quota/i.test(msg)) return 429;
  if (/\b403\b|PERMISSION_DENIED/i.test(msg)) return 403;
  if (/\b400\b|API_KEY_INVALID/i.test(msg)) return 400;
  return undefined;
}

export async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      const rawMessage = err instanceof Error ? err.message : String(err);
      // Do not burn retries if daily/billing quota is strictly 0 or exhausted
      const isHardQuota = /exceeded your current quota|billing/i.test(rawMessage);
      const isTransient = (status === 429 && !isHardQuota) || status === 503;

      if (!isTransient || attempt === maxRetries) {
        throw err;
      }

      const delayMs = 1500 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export function formatGeminiErrorResponse(err: unknown, fallbackMessage: string) {
  const status = getErrorStatus(err) ?? 500;
  const rawMessage = err instanceof Error ? err.message : fallbackMessage;

  if (status === 429 || /429|RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      error:
        'Kuota / rate-limit Gemini API tercapai (429 RESOURCE_EXHAUSTED). Jika memakai Free Tier, tunggu ~1 menit atau pilih API key dengan billing aktif di panel Settings > Secrets AI Studio (cek kuota di https://aistudio.google.com/rate-limit).',
    };
  }

  if (status === 403 || status === 400 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: status === 400 ? 400 : 403,
      error:
        'API key Gemini tidak valid atau belum memiliki izin. Periksa kunci Anda di panel Settings > Secrets AI Studio.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    error: rawMessage || fallbackMessage,
  };
}
