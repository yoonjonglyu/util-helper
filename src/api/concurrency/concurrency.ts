export interface PMapOptions {
  /** Maximum number of concurrent async operations. Defaults to Infinity. */
  concurrency?: number;
}

/**
 * Maps an array of items to asynchronous operations with a controlled concurrency limit.
 * Preserves the order of results matching the input array.
 *
 * @param items The array of items to process.
 * @param mapper The async function to invoke for each item.
 * @param options Options specifying the concurrency limit.
 * @returns A promise that resolves to an array of mapped results.
 */
const normalizeConcurrency = (value: number | undefined, max: number): number => {
  if (value === undefined || value === Infinity) return max;
  if (typeof value !== 'number' || Number.isNaN(value)) return 1;
  return Math.min(max, Math.max(1, Math.floor(value)));
};

export const pMap = async <T, R>(
  items: T[],
  mapper: (item: T, index: number) => Promise<R>,
  options: PMapOptions = {}
): Promise<R[]> => {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const workerCount = normalizeConcurrency(options.concurrency, items.length);
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  let aborted = false;

  const workers = Array.from({ length: workerCount }, async () => {
    while (!aborted && nextIndex < items.length) {
      const currentIndex = nextIndex++;
      try {
        results[currentIndex] = await mapper(items[currentIndex], currentIndex);
      } catch (error) {
        aborted = true;
        throw error;
      }
    }
  });

  await Promise.all(workers);

  return results;
};
