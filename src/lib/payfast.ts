import { api } from '@/lib/api';

export interface PayFastForm {
  order_id: number;
  payfast_url: string;
  form_fields: Record<string, string>;
  amount_zar: number;
  currency: string;
}

/** Ask the backend for a signed PayFast form for an existing pending order. */
export async function initiatePayFast(orderId: number): Promise<PayFastForm> {
  const res = await api.post<PayFastForm>('/payments/payfast/initiate', { order_id: orderId });
  const data = res?.data;
  if (!data?.payfast_url || !data?.form_fields) {
    throw new Error(res?.error || 'PayFast did not return a payment form.');
  }
  return data;
}

/**
 * Post the signed fields to PayFast. The browser leaves the site, so call
 * this last and do not await anything that must run afterwards.
 */
export function submitPayFastForm(form: PayFastForm) {
  if (typeof document === 'undefined') return;

  const el = document.createElement('form');
  el.method = 'POST';
  el.action = form.payfast_url;
  el.style.display = 'none';
  el.setAttribute('target', '_self');

  // Insertion order matters: PayFast signs the fields in this exact order.
  for (const [name, value] of Object.entries(form.form_fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value ?? '');
    el.appendChild(input);
  }

  document.body.appendChild(el);
  el.submit();
}
