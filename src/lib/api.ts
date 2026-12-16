// API Service for TICU Frontend
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://ticu-backend.vercel.app/api';
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

/** Resolve a backend-relative URL (e.g. /api/books/1/download/pdf). */
export function apiUrl(path?: string | null): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * Resolve a stored media path to a usable URL.
 * Uploaded files are stored relative (`/uploads/…`) but served by the API host,
 * not the frontend origin — so they must be prefixed with the API origin.
 * Absolute URLs, data URIs and frontend-public paths (`/ebooks/…`) pass through.
 */
export function mediaUrl(path?: string | null): string {
  if (!path) return '';
  // The old Vercel frontend host now 404s. Rewrite stale absolute cover URLs
  // to a path on the current storefront so cached API responses still render.
  let resolved = path;
  for (const origin of ['https://ticu-frontend.vercel.app', 'https://ticu.vercel.app']) {
    if (resolved.startsWith(`${origin}/`)) {
      resolved = resolved.slice(origin.length);
      break;
    }
  }
  if (/^https?:\/\//i.test(resolved) || resolved.startsWith('data:') || resolved.startsWith('blob:')) return resolved;
  if (resolved.startsWith('/uploads')) return `${API_ORIGIN}${resolved}`;
  // Legacy rows stored covers under /ebooks/covers/… but the files ship in the
  // frontend public/covers folder.
  if (resolved.startsWith('/ebooks/covers/')) return resolved.replace('/ebooks/covers/', '/covers/');
  return resolved;
}

class ApiService {
  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem('ticu-auth-token');
    } catch {
      return null;
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const token = this.getToken();
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      const err = new Error(error.message || `HTTP ${response.status}`) as Error & { status?: number };
      err.status = response.status;
      throw err;
    }

    return response.json();
  }

  // Books
  async getBooks(params?: { currency?: string; search?: string; category_id?: string; limit?: number; offset?: number }) {
    const query = new URLSearchParams();
    if (params?.currency) query.set('currency', params.currency);
    if (params?.search) query.set('search', params.search);
    if (params?.category_id) query.set('category_id', params.category_id);
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.offset) query.set('offset', params.offset.toString());
    // Bump when catalog data changes (prices, discounts, cover paths) so the
    // CDN serves the new payload immediately instead of a stale cached response.
    query.set('v', '6');
    
    return this.request<{ success: boolean; data: any[] }>(`/public/books?${query.toString()}`);
  }

  // Generic GET method
  async get<T>(endpoint: string): Promise<{ success: boolean; data: T }> {
    return this.request(endpoint);
  }

  // Generic POST method
  async post<T>(endpoint: string, data: any): Promise<{ success: boolean; data: T; error?: string }> {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBook(id: number, currency = 'USD') {
    return this.request<{ success: boolean; data: any }>(`/public/books/${id}?currency=${currency}`);
  }

  async getCategories() {
    return this.request<{ success: boolean; data: any[] }>('/public/categories');
  }

  // External Purchase API (for other apps)
  async createPurchase(data: {
    api_key: string;
    books: { book_id: number; quantity: number }[];
    currency?: string;
    customer_email: string;
    customer_name?: string;
    callback_url?: string;
  }) {
    return this.request<{ success: boolean; data: any }>('/external/purchase', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getPurchaseStatus(orderId: number, apiKey: string) {
    return this.request<{ success: boolean; data: any }>(`/external/purchase/${orderId}?api_key=${apiKey}`);
  }

  async paymentWebhook(data: {
    api_key: string;
    order_id: number;
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    payment_reference?: string;
    amount?: number;
  }) {
    return this.request<{ success: boolean; data: any }>('/external/payment/webhook', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ---- Admin: books ----
  async getAdminBooks() {
    return this.request<{ success: boolean; data: any[] }>('/books');
  }

  async getSalesStats(year?: number) {
    return this.request<{ success: boolean; data: any }>(
      `/admin/sales${year ? `?year=${year}` : ''}`
    );
  }

  async createBook(data: Record<string, any>) {
    return this.request<{ success: boolean; data: any }>('/books', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBook(id: number, data: Record<string, any>) {
    return this.request<{ success: boolean; data: any }>(`/books/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteBook(id: number) {
    return this.request<{ success: boolean; message?: string }>(`/books/${id}`, {
      method: 'DELETE',
    });
  }

  // ---- Admin: categories ----
  async createCategory(data: { name: string; description?: string; color?: string; type?: string; icon?: string; sort_order?: number }) {
    return this.request<{ success: boolean; data: any }>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCategory(id: number, data: Record<string, any>) {
    return this.request<{ success: boolean; data: any }>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCategory(id: number) {
    return this.request<{ success: boolean; message?: string }>(`/categories/${id}`, {
      method: 'DELETE',
    });
  }

  // ---- Admin: file upload (multipart) ----
  async uploadFile(file: File): Promise<{ success: boolean; data: { url: string; filename: string; size: number } }> {
    const token = this.getToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/admin/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  }
}

export const api = new ApiService();
export { API_BASE };