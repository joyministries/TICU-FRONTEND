'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

interface ReceiptItem {
  id: number;
  title: string;
  author?: string;
  quantity: number;
  price: number | string;
  original_price?: number | string;
  line_total?: number | string;
  line_discount?: number | string;
  discount_amount?: number | string;
  discount_percent?: number | string;
}

interface ReceiptOrder {
  id: number;
  status: string;
  subtotal: number | string;
  tax: number | string;
  total: number | string;
  currency: string;
  created_at: string;
  completed_at?: string | null;
  delivery_email?: string | null;
  payment_method?: string | null;
  payment_reference?: string | null;
  items: ReceiptItem[];
}

function money(value: number | string | undefined, currency: string) {
  const amount = Number(value || 0);
  const code = String(currency || 'USD').toUpperCase();
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-ZA', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Africa/Johannesburg',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function paymentLabel(value?: string | null) {
  if (!value) return 'PayFast';
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function ReceiptPage() {
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const orderId = Number(params?.id);

  useEffect(() => {
    if (authLoading || !user || !Number.isFinite(orderId)) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get<ReceiptOrder>(`/orders/${orderId}`)
      .then((response) => {
        if (cancelled) return;
        if (response.success && response.data) {
          setOrder(response.data);
        } else {
          setError('Could not load this receipt.');
        }
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || 'Could not load this receipt.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, orderId]);

  const receipt = useMemo(() => {
    if (!order) return null;
    const currency = order.currency || 'USD';
    const rows = (order.items || []).map((item) => {
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const unit = Number(item.price) || 0;
      const originalUnit = Number(item.original_price) || unit;
      const lineTotal = Number(item.line_total) || unit * quantity;
      const discount =
        Number(item.line_discount) || Math.max(0, (originalUnit - unit) * quantity);
      return { ...item, quantity, unit, originalUnit, lineTotal, discount };
    });
    const itemsTotal = rows.reduce((sum, row) => sum + row.originalUnit * row.quantity, 0);
    const discountTotal = rows.reduce((sum, row) => sum + row.discount, 0);
    const subtotal = Number(order.subtotal) || rows.reduce((sum, row) => sum + row.lineTotal, 0);
    const tax = Number(order.tax) || 0;
    const total = Number(order.total) || subtotal + tax;
    return { currency, rows, itemsTotal, discountTotal, subtotal, tax, total };
  }, [order]);

  if (authLoading) {
    return <p style={{ color: 'var(--muted)', marginTop: 40 }}>Loading receipt…</p>;
  }

  if (!user) {
    return (
      <div style={{ maxWidth: 720, marginTop: 40 }}>
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>Receipt</h1>
        <p style={{ color: 'var(--muted)' }}>
          Please{' '}
          <Link
            href={`/auth/signin?callback=/auth/receipts/${orderId}`}
            style={{ color: 'var(--sky)' }}
          >
            sign in
          </Link>{' '}
          to view your receipt.
        </p>
      </div>
    );
  }

  if (loading) {
    return <p style={{ color: 'var(--muted)', marginTop: 40 }}>Loading receipt…</p>;
  }

  if (error || !order || !receipt) {
    return (
      <div style={{ maxWidth: 720, marginTop: 40 }}>
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>Receipt</h1>
        <p style={{ color: '#fca5a5' }}>{error || 'Receipt not found.'}</p>
        <Link className="btn ghost" href="/auth/purchases" style={{ marginTop: 18, display: 'inline-flex' }}>
          Back to My Purchases
        </Link>
      </div>
    );
  }

  if (order.status !== 'completed') {
    return (
      <div style={{ maxWidth: 720, marginTop: 40 }}>
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>Receipt</h1>
        <p style={{ color: 'var(--muted)' }}>
          Order #{order.id} is {order.status}. A receipt is available once the payment is confirmed.
        </p>
        <Link className="btn ghost" href="/auth/orders" style={{ marginTop: 18, display: 'inline-flex' }}>
          View my orders
        </Link>
      </div>
    );
  }

  const billedTo =
    [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || user.email;
  const hasDiscount = receipt.discountTotal > 0;

  return (
    <div className="receipt-page">
      <div className="receipt-toolbar no-print">
        <Link className="btn ghost" href="/auth/purchases">
          ← Back to My Purchases
        </Link>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn ghost" href={`/auth/orders`}>
            My Orders
          </Link>
          <button type="button" className="btn" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
        </div>
      </div>

      <article className="receipt">
        <header className="receipt-head">
          <div>
            <p className="receipt-eyebrow">TICU Online Store</p>
            <h1 className="receipt-title">Payment receipt</h1>
            <p className="receipt-subtitle">Team Impact Christian University</p>
          </div>
          <div className="receipt-meta">
            <div>
              Receipt <strong>#R-{String(order.id).padStart(6, '0')}</strong>
            </div>
            <div>
              Order <strong>#{order.id}</strong>
            </div>
            <div>
              Date <strong>{formatDate(order.completed_at || order.created_at)}</strong>
            </div>
          </div>
        </header>

        <section className="receipt-parties">
          <div>
            <p className="receipt-label">Billed to</p>
            <p className="receipt-strong">{billedTo}</p>
            <p>{user.email}</p>
          </div>
          <div>
            <p className="receipt-label">Delivery email</p>
            <p className="receipt-strong">{order.delivery_email || user.email}</p>
            <p>{paymentLabel(order.payment_method)}</p>
          </div>
        </section>

        <div className="receipt-table-wrap">
          <table className="receipt-table">
            <thead>
              <tr>
                <th>Book</th>
                <th className="num">Qty</th>
                <th className="num">Unit price</th>
                {hasDiscount && <th className="num">Discount</th>}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {receipt.rows.map((row) => (
                <tr key={`${order.id}-${row.id}`}>
                  <td>
                    <span className="receipt-book">{row.title}</span>
                    {row.author ? <span className="receipt-author">{row.author}</span> : null}
                  </td>
                  <td className="num">{row.quantity}</td>
                  <td className="num">
                    {row.originalUnit > row.unit ? (
                      <>
                        <s>{money(row.originalUnit, receipt.currency)}</s>{' '}
                        {money(row.unit, receipt.currency)}
                      </>
                    ) : (
                      money(row.unit, receipt.currency)
                    )}
                  </td>
                  {hasDiscount && (
                    <td className="num receipt-discount">
                      {row.discount > 0 ? `-${money(row.discount, receipt.currency)}` : '—'}
                    </td>
                  )}
                  <td className="num">{money(row.lineTotal, receipt.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="receipt-summary">
          <div className="receipt-summary-row">
            <span>Items total</span>
            <span>{money(receipt.itemsTotal, receipt.currency)}</span>
          </div>
          {hasDiscount && (
            <div className="receipt-summary-row receipt-discount">
              <span>Discount</span>
              <span>-{money(receipt.discountTotal, receipt.currency)}</span>
            </div>
          )}
          <div className="receipt-summary-row">
            <span>Subtotal</span>
            <span>{money(receipt.subtotal, receipt.currency)}</span>
          </div>
          <div className="receipt-summary-row">
            <span>Tax</span>
            <span>{money(receipt.tax, receipt.currency)}</span>
          </div>
          <div className="receipt-summary-row receipt-total">
            <span>Total paid</span>
            <span>{money(receipt.total, receipt.currency)}</span>
          </div>
        </div>

        <footer className="receipt-foot">
          <div>
            <p className="receipt-label">Payment</p>
            <p className="receipt-strong">{paymentLabel(order.payment_method)}</p>
            {order.payment_reference ? <p>Reference: {order.payment_reference}</p> : null}
          </div>
          <div>
            <p className="receipt-label">Status</p>
            <p className="receipt-paid">Paid in full</p>
            <p>Thank you for your purchase.</p>
          </div>
        </footer>

        <p className="receipt-note">
          This receipt covers the digital books listed above. Download links are available in My Purchases.
          Questions? Contact admin@ticuonlinestore.com.
        </p>
      </article>

      <style jsx>{`
        .receipt-page {
          max-width: 820px;
          margin: 36px auto 80px;
          padding: 0 16px;
        }
        .receipt-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .receipt {
          background: #fff;
          color: #111827;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          padding: 34px 36px;
          box-shadow: 0 24px 70px rgba(0, 0, 0, 0.28);
        }
        .receipt-head {
          display: flex;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          border-bottom: 3px solid #111827;
          padding-bottom: 18px;
        }
        .receipt-eyebrow {
          margin: 0;
          color: #0369a1;
          font: 700 11px/1 var(--sans);
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }
        .receipt-title {
          margin: 8px 0 2px;
          font: 600 30px/1.05 var(--serif);
          color: #111827;
        }
        .receipt-subtitle {
          margin: 0;
          color: #6b7280;
          font-size: 12.5px;
        }
        .receipt-meta {
          text-align: right;
          color: #4b5563;
          font-size: 12.5px;
          line-height: 1.7;
        }
        .receipt-meta strong {
          color: #111827;
        }
        .receipt-parties {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          padding: 20px 0;
        }
        .receipt-parties p {
          margin: 2px 0;
          font-size: 13px;
          color: #4b5563;
        }
        .receipt-label {
          color: #6b7280 !important;
          font-size: 10.5px !important;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          margin-bottom: 5px !important;
        }
        .receipt-strong {
          color: #111827 !important;
          font-weight: 600;
        }
        .receipt-table-wrap {
          overflow-x: auto;
          margin-top: 6px;
        }
        .receipt-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }
        .receipt-table th {
          background: #f3f4f6;
          color: #4b5563;
          text-align: left;
          font-size: 10.5px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 10px 8px;
          border-bottom: 2px solid #111827;
          white-space: nowrap;
        }
        .receipt-table td {
          padding: 11px 8px;
          border-bottom: 1px solid #e5e7eb;
          vertical-align: top;
        }
        .receipt-table .num {
          text-align: right;
          white-space: nowrap;
        }
        .receipt-book {
          display: block;
          color: #111827;
          font-weight: 600;
        }
        .receipt-author {
          display: block;
          color: #6b7280;
          font-size: 11.5px;
          margin-top: 3px;
        }
        .receipt-table s {
          color: #9ca3af;
        }
        .receipt-discount {
          color: #047857;
        }
        .receipt-summary {
          width: min(340px, 100%);
          margin-left: auto;
          margin-top: 18px;
          font-size: 13px;
        }
        .receipt-summary-row {
          display: flex;
          justify-content: space-between;
          gap: 18px;
          padding: 5px 0;
          color: #4b5563;
        }
        .receipt-summary-row span:last-child {
          color: #111827;
          white-space: nowrap;
        }
        .receipt-total {
          margin-top: 6px;
          padding-top: 12px;
          border-top: 2px solid #111827;
          color: #111827;
          font-weight: 700;
          font-size: 15px;
        }
        .receipt-foot {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-top: 26px;
          padding-top: 18px;
          border-top: 1px solid #e5e7eb;
        }
        .receipt-foot p {
          margin: 2px 0;
          color: #4b5563;
          font-size: 12.5px;
        }
        .receipt-paid {
          color: #047857 !important;
          font-weight: 700;
        }
        .receipt-note {
          margin: 24px 0 0;
          padding-top: 16px;
          border-top: 1px solid #e5e7eb;
          color: #6b7280;
          font-size: 11.5px;
          line-height: 1.6;
        }
        @media (max-width: 620px) {
          .receipt {
            padding: 24px 20px;
          }
          .receipt-parties,
          .receipt-foot {
            grid-template-columns: 1fr;
          }
          .receipt-meta {
            text-align: left;
          }
        }
        @media print {
          :global(header),
          :global(nav),
          :global(footer) {
            display: none !important;
          }
          :global(body) {
            background: #fff !important;
            color: #000 !important;
          }
          .no-print {
            display: none !important;
          }
          .receipt-page {
            max-width: none;
            margin: 0;
            padding: 0;
          }
          .receipt {
            border: none;
            border-radius: 0;
            box-shadow: none;
            padding: 0;
          }
        }
      `}</style>
    </div>
  );
}
