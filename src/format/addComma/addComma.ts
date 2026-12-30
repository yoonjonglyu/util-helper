function addComma(number: number | string): string {
  if (number === null || number === undefined) return '';
  if (typeof number === 'string' && number.trim() === '') return '';
  const num =
    typeof number === 'string' ? Number(number.replace(/,/g, '').trim()) : number;
  if (typeof num !== 'number' || !Number.isFinite(num)) return String(number);
  return num.toLocaleString();
}

export default addComma;
