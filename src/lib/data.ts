export interface Book {
  id: number;
  t: string;
  a: string;
  r: number;
  p: number;
  f: string;
  cat: string;
  c: string;
}

export interface CartItem {
  id: number;
  quantity: number;
}

export const BOOKS: Book[] = [
  { id: 1, t: 'Maths Made Easy', a: 'Pieter van Wyk', r: 4.4, p: 6.54, f: 'PDF · EPUB', cat: 'Study', c: 'c3' },
  { id: 2, t: 'Anele and the Moon', a: 'Busi Mthembu', r: 4.8, p: 2.69, f: 'PDF', cat: 'Kids', c: 'c2' },
  { id: 3, t: 'Habits of Grace', a: 'Joy Mwangi', r: 4.9, p: 4.13, f: 'PDF · EPUB', cat: 'Faith', c: 'c1' },
  { id: 4, t: 'Sell More Online', a: 'Kagiso Sithole', r: 4.2, p: 7.65, f: 'PDF', cat: 'Business', c: 'c4' },
  { id: 5, t: 'Rise & Shine', a: 'Tumi Radebe', r: 4.6, p: 4.67, f: 'PDF · EPUB', cat: 'Faith', c: 'c5' },
  { id: 6, t: 'Science for Curious Kids', a: 'Dr. A. Pillay', r: 4.5, p: 3.25, f: 'PDF', cat: 'Kids', c: 'c6' },
];

export const RATES = {
  USD: 1,
  KES: 129,
  ZAR: 18.2,
  EUR: 0.92,
  GBP: 0.79,
} as const;

export type Currency = keyof typeof RATES;

export const CATEGORIES = ['All', ...Array.from(new Set(BOOKS.map((b) => b.cat)))];

export const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (m) => ESCAPE_MAP[m]);
}

export function formatMoney(value: number, currency: Currency): string {
  const rate = RATES[currency];
  const decimals = currency === 'KES' ? 0 : 2;
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value * rate);
}

export function getStars(rating: number): string {
  const n = Math.round(rating);
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}