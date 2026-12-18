import test from 'node:test';
import assert from 'node:assert/strict';
import { formatGeminiErrorResponse, withGeminiRetry } from './gemini-server';

test('formatGeminiErrorResponse maps 429 quota errors cleanly with guidance', () => {
  const err = new Error('429 You exceeded your current quota, please check your plan and billing details.');
  const formatted = formatGeminiErrorResponse(err, 'Fallback');
  assert.equal(formatted.status, 429);
  assert.ok(formatted.error.includes('429 RESOURCE_EXHAUSTED'));
  assert.ok(formatted.error.includes('Settings > Secrets'));
});

test('formatGeminiErrorResponse maps 403 permission errors cleanly', () => {
  const err = Object.assign(new Error('PERMISSION_DENIED'), { status: 403 });
  const formatted = formatGeminiErrorResponse(err, 'Fallback');
  assert.equal(formatted.status, 403);
  assert.ok(formatted.error.includes('Settings > Secrets'));
});

test('withGeminiRetry skips retry loop immediately on hard quota exhaustion', async () => {
  let attempts = 0;
  await assert.rejects(
    () =>
      withGeminiRetry(async () => {
        attempts += 1;
        throw new Error('429 You exceeded your current quota, please check your plan and billing details.');
      }, 2),
    /exceeded your current quota/
  );
  assert.equal(attempts, 1);
});

test('withGeminiRetry succeeds after transient 503 error', async () => {
  let attempts = 0;
  const result = await withGeminiRetry(async () => {
    attempts += 1;
    if (attempts === 1) {
      throw Object.assign(new Error('Service temporarily unavailable'), { status: 503 });
    }
    return 'ok';
  }, 1);
  assert.equal(result, 'ok');
  assert.equal(attempts, 2);
});
