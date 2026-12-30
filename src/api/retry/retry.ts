import sleep from '../sleep/sleep';

export interface RetryOptions {
  retries?: number;
  delay?: number;
  backoff?: boolean | number;
  onRetry?: (error: any, attempt: number) => void;
}

const normalizeNonNegativeInt = (value: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;

const normalizeDelay = (value: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;

const calculateWaitTime = (
  delay: number,
  backoff: boolean | number,
  attempt: number,
): number => {
  if (backoff === false) return delay;
  const factor =
    typeof backoff === 'number' && Number.isFinite(backoff) && backoff > 0
      ? backoff
      : 2;
  return delay * Math.pow(factor, attempt - 1);
};

/**
 * Retries an async function with customizable delay and optional exponential backoff.
 * @param fn Async function to execute.
 * @param options Configuration for retry attempts, delay, and backoff.
 */
async function retry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const { retries = 3, delay = 1000, backoff = true, onRetry } = options;
  const maxRetries = normalizeNonNegativeInt(retries, 0);
  const baseDelay = normalizeDelay(delay);

  let lastError: any;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;
      if (attempt > maxRetries) {
        break;
      }

      onRetry?.(error, attempt);

      const waitTime = calculateWaitTime(baseDelay, backoff, attempt);
      if (waitTime > 0) {
        await sleep(waitTime);
      }
    }
  }

  throw lastError;
}

export default retry;
