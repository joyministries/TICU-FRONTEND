export interface Book {
  id: number;
  t: string;
  a: string;
  r: number;
  p: number;        // Base price in USD
  p_africa?: number; // Optional discounted price for African countries (in USD)
  f: string;
  cat: string;
  c: string;
}

export interface CartItem {
  id: number;
  quantity: number;
}

export const BOOKS: Book[] = [
  { id: 1, t: 'Maths Made Easy', a: 'Pieter van Wyk', r: 4.4, p: 6.54, p_africa: 3.27, f: 'PDF · EPUB', cat: 'Study', c: 'c3' },
  { id: 2, t: 'Anele and the Moon', a: 'Busi Mthembu', r: 4.8, p: 2.69, p_africa: 1.35, f: 'PDF', cat: 'Kids', c: 'c2' },
  { id: 3, t: 'Habits of Grace', a: 'Joy Mwangi', r: 4.9, p: 4.13, p_africa: 2.07, f: 'PDF · EPUB', cat: 'Faith', c: 'c1' },
  { id: 4, t: 'Sell More Online', a: 'Kagiso Sithole', r: 4.2, p: 7.65, p_africa: 3.83, f: 'PDF', cat: 'Business', c: 'c4' },
  { id: 5, t: 'Rise & Shine', a: 'Tumi Radebe', r: 4.6, p: 4.67, p_africa: 2.34, f: 'PDF · EPUB', cat: 'Faith', c: 'c5' },
  { id: 6, t: 'Science for Curious Kids', a: 'Dr. A. Pillay', r: 4.5, p: 3.25, p_africa: 1.63, f: 'PDF', cat: 'Kids', c: 'c6' },
];

// African country codes (ISO 3166-1 alpha-2)
export const AFRICAN_COUNTRIES = [
  'DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CV', 'CM', 'CF', 'TD', 'KM', 'CG', 'CD',
  'CI', 'DJ', 'EG', 'GQ', 'ER', 'SZ', 'ET', 'GA', 'GM', 'GH', 'GN', 'GW', 'KE',
  'LS', 'LR', 'LY', 'MG', 'MW', 'ML', 'MR', 'MU', 'MA', 'MZ', 'NA', 'NE', 'NG',
  'RW', 'ST', 'SN', 'SC', 'SL', 'SO', 'ZA', 'SS', 'SD', 'TZ', 'TG', 'TN', 'UG',
  'ZM', 'ZW'
] as const;

// Currency to country mapping for auto-detection
export const CURRENCY_TO_COUNTRY: Record<string, string> = {
  KES: 'KE',  // Kenya
  ZAR: 'ZA',  // South Africa
  NGN: 'NG',  // Nigeria
  GHS: 'GH',  // Ghana
  EGP: 'EG',  // Egypt
  MAD: 'MA',  // Morocco
  TND: 'TN',  // Tunisia
  XOF: 'SN',  // West African CFA (Senegal)
  XAF: 'CM',  // Central African CFA (Cameroon)
  USD: 'US',  // US (non-African)
  EUR: 'DE',  // EU (non-African)
  GBP: 'GB',  // UK (non-African)
};

export const RATES = {
  USD: 1,
  KES: 129,
  ZAR: 18.2,
  NGN: 1500,  // Nigerian Naira
  GHS: 15.5,  // Ghanaian Cedi
  EGP: 30.9,  // Egyptian Pound
  MAD: 10.1,  // Moroccan Dirham
  TND: 3.1,   // Tunisian Dinar
  XOF: 605,   // West African CFA
  XAF: 605,   // Central African CFA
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

export function isAfricanCurrency(currency: Currency): boolean {
  const country = CURRENCY_TO_COUNTRY[currency];
  return country ? AFRICAN_COUNTRIES.includes(country as any) : false;
}

export function getBookPrice(book: Book, currency: Currency, isAfricanUser = false): number {
  const basePrice = isAfricanUser && book.p_africa ? book.p_africa : book.p;
  return basePrice * RATES[currency];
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