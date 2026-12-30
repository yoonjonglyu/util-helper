function camelCase(input: string = ''): string {
  if (typeof input !== 'string') {
    return '';
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return '';
  }

  const normalized = /[-_\W]/.test(trimmed)
    ? trimmed
    : trimmed
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2');

  return normalized
    .toLowerCase()
    .replace(/[-_\W]+/g, ' ')
    .trim()
    .replace(/\s+(.)(\w*)/g, (_$1, $2, $3) => $2.toUpperCase() + $3)
    .replace(/\s/g, '')
    .replace(/^\w/, (s) => s.toLowerCase());
}
export default camelCase;
