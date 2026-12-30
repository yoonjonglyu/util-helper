/**
 * Formats a given number of bytes into a human-readable string (e.g. 1.25 MB).
 * @param bytes Number of bytes to format.
 * @param decimals Decimal places to keep (default: 2).
 */
function formatBytes(bytes: number, decimals: number = 2): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }

  const k = 1024;
  const dm =
    typeof decimals === 'number' && Number.isFinite(decimals)
      ? Math.min(100, Math.max(0, Math.floor(decimals)))
      : 2;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const safeIndex = Math.max(0, Math.min(i, sizes.length - 1));

  return `${parseFloat((bytes / Math.pow(k, safeIndex)).toFixed(dm))} ${sizes[safeIndex]}`;
}

export default formatBytes;
