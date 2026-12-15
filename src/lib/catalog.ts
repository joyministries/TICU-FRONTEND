import { api } from '@/lib/api';

export interface CatalogBook {
  id: number;
  title: string;
  description: string;
  price: number;
  original_price?: number;
  discount_percent?: number;
  discount_amount?: number;
  is_discounted?: boolean;
  currency: string;
  prices: Record<string, number>;
  sale_prices?: Record<string, number>;
  is_new?: boolean;
  new_until?: string | null;
  categories: { id: number; name: string }[];
  created_at: string;
  author: string;
  short_description: string;
  file_path: string;
  cover_path: string;
  format: string;
}

export interface CatalogCategory {
  id: number;
  name: string;
}

const BOOKS_KEY = 'ticu-books-v6';
const CATEGORIES_KEY = 'ticu-categories-v6';
const CACHE_TTL_MS = 5 * 60 * 1000;

let booksInflight: Promise<CatalogBook[]> | null = null;
let categoriesInflight: Promise<CatalogCategory[]> | null = null;

function readCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { t: number; d: T };
    if (!parsed || typeof parsed.t !== 'number' || Date.now() - parsed.t > CACHE_TTL_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed.d;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data }));
  } catch {
    /* quota / private mode — ignore */
  }
}

export function getCachedCatalog(): CatalogBook[] | null {
  const data = readCache<CatalogBook[]>(BOOKS_KEY);
  return Array.isArray(data) && data.length ? data : null;
}

export function getCachedCategories(): CatalogCategory[] | null {
  const data = readCache<CatalogCategory[]>(CATEGORIES_KEY);
  return Array.isArray(data) && data.length ? data : null;
}

// Deduplicate concurrent callers (Hero + Library render together on the
// landing page) into a single network request, then cache the result.
export function getCatalog(): Promise<CatalogBook[]> {
  if (booksInflight) return booksInflight;
  booksInflight = api
    .getBooks({ currency: 'USD', limit: 100 })
    .then((response) => {
      const data = (response.success && Array.isArray(response.data) ? response.data : []) as CatalogBook[];
      if (data.length) writeCache(BOOKS_KEY, data);
      return data;
    })
    .finally(() => {
      booksInflight = null;
    });
  return booksInflight;
}

export function getCategories(): Promise<CatalogCategory[]> {
  if (categoriesInflight) return categoriesInflight;
  categoriesInflight = api
    .getCategories()
    .then((response) => {
      const data = (response.success && Array.isArray(response.data) ? response.data : []) as CatalogCategory[];
      if (data.length) writeCache(CATEGORIES_KEY, data);
      return data;
    })
    .finally(() => {
      categoriesInflight = null;
    });
  return categoriesInflight;
}
