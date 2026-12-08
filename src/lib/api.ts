// API Service for TICU Frontend
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002/api';

class ApiService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }));
      throw new Error(error.message || `HTTP ${response.status}`);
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
}

export const api = new ApiService();
export { API_BASE };