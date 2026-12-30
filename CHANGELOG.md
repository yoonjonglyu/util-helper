# Changelog

Notable changes to isa-util are documented here.

## 1.2.0

### Added

- **`cookie` (`setCookie`):** Added `maxAge` option and case-insensitive `sameSite` values (`'strict' | 'lax' | 'none'`) while preserving existing `days` and capitalized `sameSite` compatibility.
- **`retry`:** Extended `backoff` option to accept a numeric multiplier (`boolean | number`) in addition to boolean exponential backoff.
- **`deepClone`:** Added support for cloning `ArrayBuffer`, `DataView`, and `TypedArray` instances while preserving shared references and `RegExp.lastIndex`.

### Fixed

- **FlushQueue:** A debounce that expires during an active flush now schedules a follow-up batch without waiting for another edit. Newer debounces take precedence; cancelling the last queued item clears its scheduled work. Job and callback failures no longer poison the queue or release it before the active batch finishes. ([#13](https://github.com/yoonjonglyu/util-helper/issues/13))
- Thanks to [@ma3203947426](https://github.com/ma3203947426) for independently identifying the bug, providing a clear reproduction and proposing a patch and regression test. The fix incorporates that regression scenario and expands coverage.
- **Async & Queues (`debounce`, `JobQueue`, `pMap`, `retry`, `sleep`):** Fixed `debounce.pending()` staying `true` after `cancel()`, `JobQueue` dropping falsy job values (`0`, `""`, `false`), `pMap` returning empty worker results on `NaN` concurrency or continuing after failure, `retry` throwing `undefined` on negative/`NaN` retries, and `sleep` leaking `AbortSignal` listeners on normal completion.
- **Array & Object (`chunk`, `range`, `groupBy`, `pick`, `omit`, `deepMerge`, `deepClone`):** Guarded `chunk` and `range` against `NaN`/`Infinity` and floating-point precision stalls on very large numbers; prevented `__proto__` prototype mutation in `groupBy`, `pick`, and `omit`; deep-cloned nested plain objects from `source` in `deepMerge`.
- **Format (`camelCase`, `formatBytes`, `mask`, `truncate`, `addComma`, `formatDate`):** Preserved existing camelCase/PascalCase word boundaries in `camelCase` without breaking separator-based inputs; fixed `formatBytes` fractional-byte negative index, `Infinity`, and out-of-range `decimals`; guarded `mask` against `null` options and `truncate`/`addComma`/`formatDate` against invalid inputs.
- **DOM & Storage (`lockScroll`, `copyToClipboard`, `hasClass`, `cookie`, `idb`):** Tracked per-element scroll overflow via `WeakMap` in `lockScroll`; ensured fallback `<textarea>` cleanup on error in `copyToClipboard`; prevented `DOMException` on whitespace class names in `hasClass`; guarded `getCookie` against malformed URI sequences; fixed `idb.transaction` early-completion race condition and `idb.query` sorting before applying `offset`/`limit` (plus `limit <= 0`).
- **Typecheck (`isEmpty`, `isToday`):** Fixed `isEmpty` returning `true` for `Date` and `RegExp` instances and guarded `isToday` against invalid dates.
- **Security (`generateSalt`, `generatePassword`):** Rejected invalid salt lengths (`< 1`, `NaN`, non-finite) with `RangeError` in `generateSalt` instead of returning an empty salt, and normalized invalid lengths in `generatePassword`.
- **CI & Docs:** Added `devlop` branch to GitHub Actions CI triggers, fixed `package.json` description typo, and updated `AGENT.md`.
