type FuncType<T extends any[], R> = (...args: T) => R;

const normalizeWait = (wait: number): number =>
  typeof wait === 'number' && Number.isFinite(wait) ? Math.max(0, wait) : 0;

function debounce<T extends any[], R>(
  func: FuncType<T, R>,
  wait: number,
): {
  (...args: T): Promise<() => R>;
  cancel: () => void;
  pending: () => boolean;
} {
  let debounceId: ReturnType<typeof setTimeout> | null = null;
  let result: R;
  let latestArgs: T;
  const delay = normalizeWait(wait);

  const invokeFunc = () => {
    debounceId = null;
    result = func.call(func, ...(latestArgs || ([] as unknown as T)));
  };

  const start = () => {
    if (debounceId !== null) {
      clearTimeout(debounceId);
    }
    debounceId = setTimeout(invokeFunc, delay);
  };

  const cancel = () => {
    if (debounceId !== null) {
      clearTimeout(debounceId);
      debounceId = null;
    }
  };

  const pending = () => debounceId !== null;

  const debounced = async (...args: T) => {
    latestArgs = args;
    start();
    return () => result;
  };
  debounced.cancel = cancel;
  debounced.pending = pending;

  return debounced;
}

export default debounce;
