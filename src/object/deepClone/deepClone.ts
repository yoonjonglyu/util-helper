/**
 * Creates a deep copy of a value, preserving references and supporting circular structures.
 *
 * @param value The value to deep clone.
 * @returns A deep copy of the input.
 */
export const deepClone = <T>(value: T): T => {
  const cloneInternal = (val: any, hash = new WeakMap()): any => {
    if (val === null || typeof val !== 'object') {
      return val;
    }

    if (hash.has(val)) {
      return hash.get(val);
    }

    if (val instanceof Date) {
      const clonedDate = new Date(val.getTime());
      hash.set(val, clonedDate);
      return clonedDate;
    }

    if (val instanceof RegExp) {
      const clonedRegExp = new RegExp(val.source, val.flags);
      clonedRegExp.lastIndex = val.lastIndex;
      hash.set(val, clonedRegExp);
      return clonedRegExp;
    }

    if (val instanceof ArrayBuffer) {
      const clonedBuffer = val.slice(0);
      hash.set(val, clonedBuffer);
      return clonedBuffer;
    }

    if (ArrayBuffer.isView(val)) {
      const clonedBuffer = cloneInternal(val.buffer, hash);
      const clonedView =
        val instanceof DataView
          ? new DataView(clonedBuffer, val.byteOffset, val.byteLength)
          : new (val.constructor as new (
              buffer: ArrayBufferLike,
              byteOffset: number,
              length: number,
            ) => ArrayBufferView)(
              clonedBuffer,
              val.byteOffset,
              (val as ArrayBufferView & { length: number }).length,
            );
      hash.set(val, clonedView);
      return clonedView;
    }

    if (val instanceof Map) {
      const result = new Map();
      hash.set(val, result);
      val.forEach((v, k) => {
        result.set(cloneInternal(k, hash), cloneInternal(v, hash));
      });
      return result;
    }

    if (val instanceof Set) {
      const result = new Set();
      hash.set(val, result);
      val.forEach((v) => {
        result.add(cloneInternal(v, hash));
      });
      return result;
    }

    if (Array.isArray(val)) {
      const result: any[] = [];
      hash.set(val, result);
      for (let i = 0; i < val.length; i++) {
        result[i] = cloneInternal(val[i], hash);
      }
      return result;
    }

    const result: Record<PropertyKey, any> = Object.create(Object.getPrototypeOf(val));
    hash.set(val, result);

    const keys = Reflect.ownKeys(val);
    for (const key of keys) {
      Object.defineProperty(result, key, {
        value: cloneInternal(val[key], hash),
        writable: true,
        enumerable: Object.prototype.propertyIsEnumerable.call(val, key),
        configurable: true,
      });
    }

    return result;
  };

  return cloneInternal(value);
};
