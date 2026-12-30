/**
 * Truncates a string to a specified maximum length, appending an ellipsis if needed.
 * @param str The string to truncate.
 * @param maxLength Maximum length including the ellipsis.
 * @param ellipsis The ellipsis string (default: '...').
 */
function truncate(
  str: string,
  maxLength: number,
  ellipsis: string = '...',
): string {
  if (typeof str !== 'string' || str.length === 0) return '';
  if (typeof maxLength !== 'number' || Number.isNaN(maxLength) || maxLength <= 0) {
    return '';
  }
  if (!Number.isFinite(maxLength) || str.length <= maxLength) return str;

  const safeMax = Math.floor(maxLength);
  const ellipsisLen = ellipsis.length;
  if (safeMax <= ellipsisLen) {
    return ellipsis.slice(0, safeMax);
  }

  return `${str.slice(0, safeMax - ellipsisLen)}${ellipsis}`;
}

export default truncate;
