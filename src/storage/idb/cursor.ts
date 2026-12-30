import { transaction } from './core';
import { CursorOptions } from './types';

/**
 * 기본 커서 순회
 */
export async function each<T = any>(
  dbName: string,
  store: string,
  callback: (value: T, key: IDBValidKey, cursor: IDBCursorWithValue) => void
): Promise<void> {
  return transaction(dbName, store, 'readonly', storeObj => {
    return new Promise((resolve, reject) => {
      const req = storeObj.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          callback(cursor.value, cursor.key, cursor);
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => reject(req.error);
    });
  });
}

/**
 * 고급 커서 검색 (limit, offset, filter, sort 포함)
 */
export async function query<T = any>(
  dbName: string,
  store: string,
  options: CursorOptions<T> = {}
): Promise<T[]> {
  const {
    range = null,
    offset = 0,
    limit = Infinity,
    filter,
    sort,
  } = options;

  if (typeof limit === 'number' && (Number.isNaN(limit) || limit <= 0)) {
    return [];
  }
  const safeOffset =
    typeof offset === 'number' && Number.isFinite(offset)
      ? Math.max(0, Math.floor(offset))
      : 0;

  const safeLimit =
    typeof limit === 'number' && Number.isFinite(limit)
      ? Math.floor(limit)
      : Infinity;

  if (safeLimit === 0) return [];

  return transaction(dbName, store, 'readonly', storeObj => {
    return new Promise<T[]>((resolve, reject) => {
      const result: T[] = [];
      let skipped = 0;

      const req = storeObj.openCursor(range);

      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          if (sort) {
            result.sort(sort);
            const end =
              safeLimit === Infinity ? undefined : safeOffset + safeLimit;
            resolve(result.slice(safeOffset, end));
            return;
          }
          resolve(result);
          return;
        }

        const value = cursor.value as T;

        if (filter && !filter(value, cursor.key)) {
          cursor.continue();
          return;
        }

        if (sort) {
          result.push(value);
          cursor.continue();
          return;
        }

        if (skipped < safeOffset) {
          skipped++;
          cursor.continue();
          return;
        }

        result.push(value);
        if (result.length < safeLimit) {
          cursor.continue();
        } else {
          resolve(result);
        }
      };

      req.onerror = () => reject(req.error);
    });
  });
}
