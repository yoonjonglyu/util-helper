/**
 * Pauses execution for the specified number of milliseconds.
 * @param ms Number of milliseconds to sleep.
 * @param signal Optional AbortSignal to cancel sleeping early.
 * @returns Promise that resolves after the specified time.
 */
const createAbortError = (signal: AbortSignal): unknown =>
  signal.reason ?? new DOMException('This operation was aborted', 'AbortError');

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  const safeMs =
    typeof ms === 'number' && Number.isFinite(ms) ? Math.max(0, ms) : 0;

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(createAbortError(signal));
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError(signal!));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, safeMs);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
export default sleep;