const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  if (hundred && rem) return `${ONES[hundred]} Hundred ${twoDigitsToWords(rem)}`;
  if (hundred) return `${ONES[hundred]} Hundred`;
  return twoDigitsToWords(rem);
}

/**
 * Converts a numeric Taka amount into English words using the South Asian (Lakh/Crore) system.
 */
export function numberToTakaWords(rawValue: unknown): string {
  if (rawValue === null || rawValue === undefined || rawValue === '') return '';
  const num = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return '';

  const rounded = Math.round(num * 100) / 100;
  const whole = Math.floor(rounded);
  const paisa = Math.round((rounded - whole) * 100);

  if (whole === 0 && paisa === 0) return '';

  const parts: string[] = [];
  let rem = whole;

  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  if (crore > 0) parts.push(`${crore >= 100 ? threeDigitsToWords(crore) : twoDigitsToWords(crore)} Crore`);

  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);

  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);

  if (rem > 0) parts.push(threeDigitsToWords(rem));

  const takaPart = parts.length > 0 ? `${parts.join(' ')} Taka` : '';
  const paisaPart = paisa > 0 ? `${twoDigitsToWords(paisa)} Paisa` : '';

  if (takaPart && paisaPart) return `${takaPart} and ${paisaPart} Only`;
  if (takaPart) return `${takaPart} Only`;
  return `${paisaPart} Only`;
}
