export interface Book {
  id: number;
  t: string;
  a: string;
  r: number;
  prices: Record<string, number>; // Price per currency (we set manually)
  f: string;
  cat: string;
  c: string;
}

export interface CartItem {
  id: number;
  quantity: number;
}

export const BOOKS: Book[] = [
  { 
    id: 1, 
    t: 'Maths Made Easy', 
    a: 'Pieter van Wyk', 
    r: 4.4, 
    prices: { USD: 6.54, KES: 650, ZAR: 95, NGN: 4500, GHS: 75, EGP: 180, MAD: 55, TND: 18, XOF: 3200, XAF: 3200, EUR: 6.00, GBP: 5.20 },
    f: 'PDF · EPUB', cat: 'Study', c: 'c3' 
  },
  { 
    id: 2, 
    t: 'Anele and the Moon', 
    a: 'Busi Mthembu', 
    r: 4.8, 
    prices: { USD: 2.69, KES: 280, ZAR: 40, NGN: 1800, GHS: 30, EGP: 70, MAD: 22, TND: 7, XOF: 1300, XAF: 1300, EUR: 2.50, GBP: 2.10 },
    f: 'PDF', cat: 'Kids', c: 'c2' 
  },
  { 
    id: 3, 
    t: 'Habits of Grace', 
    a: 'Joy Mwangi', 
    r: 4.9, 
    prices: { USD: 4.13, KES: 420, ZAR: 60, NGN: 2800, GHS: 48, EGP: 115, MAD: 35, TND: 11, XOF: 2000, XAF: 2000, EUR: 3.80, GBP: 3.30 },
    f: 'PDF · EPUB', cat: 'Faith', c: 'c1' 
  },
  { 
    id: 4, 
    t: 'Sell More Online', 
    a: 'Kagiso Sithole', 
    r: 4.2, 
    prices: { USD: 7.65, KES: 780, ZAR: 110, NGN: 5200, GHS: 90, EGP: 220, MAD: 65, TND: 21, XOF: 3800, XAF: 3800, EUR: 7.00, GBP: 6.10 },
    f: 'PDF', cat: 'Business', c: 'c4' 
  },
  { 
    id: 5, 
    t: 'Rise & Shine', 
    a: 'Tumi Radebe', 
    r: 4.6, 
    prices: { USD: 4.67, KES: 480, ZAR: 70, NGN: 3200, GHS: 55, EGP: 135, MAD: 40, TND: 13, XOF: 2300, XAF: 2300, EUR: 4.30, GBP: 3.70 },
    f: 'PDF · EPUB', cat: 'Faith', c: 'c5' 
  },
  { 
    id: 6, 
    t: 'Science for Curious Kids', 
    a: 'Dr. A. Pillay', 
    r: 4.5, 
    prices: { USD: 3.25, KES: 340, ZAR: 50, NGN: 2200, GHS: 38, EGP: 90, MAD: 28, TND: 9, XOF: 1600, XAF: 1600, EUR: 3.00, GBP: 2.60 },
    f: 'PDF', cat: 'Kids', c: 'c6' 
  },
];

export const CURRENCIES = [
  'USD', 'KES', 'ZAR', 'NGN', 'GHS', 'EGP', 'MAD', 'TND', 'XOF', 'XAF', 'EUR', 'GBP'
] as const;

export type Currency = typeof CURRENCIES[number];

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

export function getBookPrice(book: Book, currency: Currency): number {
  return book.prices[currency] ?? book.prices.USD ?? 0;
}

export function formatMoney(value: number, currency: Currency): string {
  const decimals = ['KES', 'NGN', 'XOF', 'XAF'].includes(currency) ? 0 : 2;
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function getStars(rating: number): string {
  const n = Math.round(rating);
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}