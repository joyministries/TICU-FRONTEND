'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { api, mediaUrl } from '@/lib/api';
import { useLiveRefresh } from '@/lib/use-live-refresh';
import {
  SALES_EXPORT_SECTIONS,
  downloadSalesExcel,
  downloadSalesPdf,
  type SalesExportSectionId,
} from '@/lib/sales-export';

type Summary = {
  revenue: number;
  orders: number;
  units: number;
  average_order: number;
};

type MonthRow = Summary & {
  year: number;
  month: number;
  label: string;
};

type YearRow = Summary & { year: number };

type BookRow = {
  id: number;
  title: string;
  author?: string;
  cover_path?: string | null;
  units: number;
  orders: number;
  revenue: number;
  this_month_units: number;
  this_month_revenue: number;
  this_year_units: number;
  this_year_revenue: number;
  last_sold_at?: string | null;
};

type CurrencyRow = {
  currency: string;
  orders: number;
  units: number;
  gross: number;
  revenue_usd: number;
};

type RecentOrder = {
  id: number;
  date: string;
  delivery_email?: string | null;
  customer_email?: string | null;
  customer_name?: string | null;
  currency: string;
  total: number;
  units: number;
  items_count: number;
  payment_method?: string | null;
};

type SalesStats = {
  currency: string;
  timezone: string;
  generated_at: string;
  current_year: number;
  selected_year: number;
  available_years: number[];
  summary: {
    today: Summary;
    this_month: Summary;
    last_month: Summary;
    this_year: Summary;
    last_year: Summary;
    all_time: Summary;
  };
  by_month: MonthRow[];
  by_year: YearRow[];
  top_books: BookRow[];
  by_currency: CurrencyRow[];
  recent_orders: RecentOrder[];
};

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const COVER_FALLBACK =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='38' height='50'><rect width='38' height='50' rx='3' fill='%23f0ece3'/><path d='M11 15.5A2 2 0 0 1 13 13.5h12v23H13a2 2 0 0 0-2 2z' fill='none' stroke='%239a958a' stroke-width='1.4'/><path d='M11 15.5v23' stroke='%239a958a' stroke-width='1.4'/></svg>";

function currentYearSAST() {
  return Number(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg',
      year: 'numeric',
    }).format(new Date())
  );
}

function usd(value: number) {
  return `$${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function num(value: number) {
  return Number(value || 0).toLocaleString('en-US');
}

function money(value: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number(value) || 0);
  } catch {
    return `${currency} ${Number(value || 0).toFixed(2)}`;
  }
}

function shortDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="a-card a-card-pad">
      <div className="a-stat-label">{label}</div>
      <div className="a-stat-value">{value}</div>
      {hint ? <div className="a-hint" style={{ marginTop: 6 }}>{hint}</div> : null}
    </div>
  );
}

export default function AdminSalesPage() {
  const [year, setYear] = useState(currentYearSAST);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<SalesStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'excel' | 'pdf'>('excel');
  const [exportSections, setExportSections] = useState<SalesExportSectionId[]>(
    SALES_EXPORT_SECTIONS.map((section) => section.id)
  );
  const [exportError, setExportError] = useState('');
  const requestId = useRef(0);

  const loadSales = useCallback(
    async (silent = false) => {
      const id = ++requestId.current;
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const res = await api.getSalesStats(year);
        if (id !== requestId.current) return;
        setData(res.data as SalesStats);
        setLastUpdated(new Date());
        setError('');
      } catch (e: any) {
        if (id !== requestId.current) return;
        // Background polls keep the last good report instead of flashing an error.
        if (!silent) setError(e?.message || 'Could not load the sales report.');
      } finally {
        if (id === requestId.current && !silent) setLoading(false);
      }
    },
    [year]
  );

  useEffect(() => {
    void loadSales(false);
  }, [loadSales, reloadKey]);

  useEffect(() => {
    if (!exportOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExportOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen]);

  useLiveRefresh(() => loadSales(true), 10000);

  const handleDownload = () => {
    if (!data) return;
    setExportError('');
    if (exportSections.length === 0) {
      setExportError('Select at least one section to download.');
      return;
    }
    try {
      if (exportFormat === 'excel') downloadSalesExcel(data, exportSections);
      else downloadSalesPdf(data, exportSections);
      setExportOpen(false);
    } catch (e: any) {
      setExportError(e?.message || 'Could not create the download. Please try again.');
    }
  };

  const years = useMemo(() => {
    const available = data?.available_years?.length ? data.available_years : [year];
    return Array.from(new Set([year, ...available])).sort((a, b) => b - a);
  }, [data, year]);

  const yearTotal = useMemo(() => {
    if (!data) return { revenue: 0, orders: 0, units: 0, average_order: 0 };
    return data.by_month.reduce(
      (acc, month) => ({
        revenue: acc.revenue + month.revenue,
        orders: acc.orders + month.orders,
        units: acc.units + month.units,
        average_order: 0,
      }),
      { revenue: 0, orders: 0, units: 0, average_order: 0 }
    );
  }, [data]);

  const maxMonth = useMemo(
    () => Math.max(0, ...(data?.by_month.map((month) => month.revenue) || [0])),
    [data]
  );

  const pageHead = (
    <div className="a-page-head">
      <div>
        <p className="a-eyebrow">Overview</p>
        <h1 className="a-title">Sales</h1>
        <p className="a-subtitle">
          Paid orders only. Revenue normalised to <b>USD</b>; months and years grouped in{' '}
          <b>Africa/Johannesburg</b>.
        </p>
      </div>
      <div className="a-row">
        <span
          className="a-hint"
          title="This report checks for new paid orders automatically while the tab is open."
        >
          {lastUpdated
            ? `Live · updated ${lastUpdated.toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}`
            : 'Live · auto-updating'}
        </span>
        <label className="a-hint" htmlFor="sales-year">Monthly year</label>
        <select
          id="sales-year"
          className="a-input"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          style={{ width: 108 }}
        >
          {years.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <button
          className="a-btn a-btn-primary"
          onClick={() => {
            setExportError('');
            setExportOpen(true);
          }}
          disabled={!data}
          aria-haspopup="dialog"
        >
          Download
        </button>
        <button
          className="a-btn a-btn-secondary"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </div>
  );

  if (!data) {
    return (
      <AdminLayout>
        {pageHead}
        {error ? <div className="a-err">{error}</div> : null}
        <div className="a-card">
          <div className="a-empty">{loading ? 'Loading sales…' : 'No sales data available.'}</div>
        </div>
      </AdminLayout>
    );
  }

  const report = data;

  return (
    <AdminLayout>
      {pageHead}
      {error ? <div className="a-err">{error}</div> : null}

      <div className="a-stats">
        <StatCard
          label="All-time revenue"
          value={usd(report.summary.all_time.revenue)}
          hint={`${num(report.summary.all_time.orders)} paid orders · ${num(report.summary.all_time.units)} books`}
        />
        <StatCard
          label="Current month"
          value={usd(report.summary.this_month.revenue)}
          hint={`${num(report.summary.this_month.orders)} orders · ${num(report.summary.this_month.units)} books · today ${usd(report.summary.today.revenue)}`}
        />
        <StatCard
          label="Previous month"
          value={usd(report.summary.last_month.revenue)}
          hint={`${num(report.summary.last_month.orders)} orders · ${num(report.summary.last_month.units)} books`}
        />
        <StatCard
          label="Current year"
          value={usd(report.summary.this_year.revenue)}
          hint={`${num(report.summary.this_year.orders)} orders · ${num(report.summary.this_year.units)} books`}
        />
        <StatCard
          label="Previous year"
          value={usd(report.summary.last_year.revenue)}
          hint={`${num(report.summary.last_year.orders)} orders · ${num(report.summary.last_year.units)} books`}
        />
        <StatCard
          label="Books sold"
          value={num(report.summary.all_time.units)}
          hint="Paid copies, all time"
        />
        <StatCard
          label="Completed orders"
          value={num(report.summary.all_time.orders)}
          hint="Paid orders, all time"
        />
        <StatCard
          label="Average order"
          value={usd(report.summary.all_time.average_order)}
          hint="All-time average, USD"
        />
      </div>

      <div className="a-card" style={{ marginBottom: 14 }}>
        <div className="a-card-head">
          <span className="a-card-title">Monthly sales — {report.selected_year}</span>
          <span className="a-mono" style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--a-muted)' }}>
            {usd(yearTotal.revenue)} · {num(yearTotal.orders)} orders · {num(yearTotal.units)} books
          </span>
        </div>
        <div className="a-card-pad">
          <div
            role="img"
            aria-label={`Monthly revenue for ${report.selected_year}`}
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 8,
              height: 166,
              padding: '6px 2px 0',
              borderBottom: '1px solid var(--a-line-soft)',
            }}
          >
            {report.by_month.map((month) => {
              const height = month.revenue > 0 && maxMonth > 0
                ? Math.max(4, (month.revenue / maxMonth) * 128)
                : 2;
              return (
                <div
                  key={month.month}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 6,
                  }}
                >
                  <div
                    title={`${month.label}: ${usd(month.revenue)} · ${month.orders} orders`}
                    style={{
                      width: '100%',
                      maxWidth: 38,
                      height,
                      borderRadius: '3px 3px 0 0',
                      background: month.revenue
                        ? 'linear-gradient(180deg, var(--a-gold), #b18f1f)'
                        : 'var(--a-line-soft)',
                    }}
                  />
                  <span className="a-mono" style={{ fontSize: 9, color: 'var(--a-muted)' }}>
                    {MONTHS_SHORT[month.month - 1]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="a-table-scroll" style={{ marginTop: 14 }}>
            <table className="a-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Orders</th>
                  <th>Books</th>
                  <th>Revenue</th>
                  <th>Avg order</th>
                </tr>
              </thead>
              <tbody>
                {report.by_month.map((month) => (
                  <tr key={month.month}>
                    <td>{month.label}</td>
                    <td className="a-mono">{num(month.orders)}</td>
                    <td className="a-mono">{num(month.units)}</td>
                    <td className="a-mono">{usd(month.revenue)}</td>
                    <td className="a-mono">{usd(month.average_order)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="a-grid-2" style={{ alignItems: 'start', marginBottom: 14 }}>
        <div className="a-card">
          <div className="a-card-head">
            <span className="a-card-title">Yearly sales</span>
            <span className="a-hint" style={{ marginLeft: 'auto' }}>Click a year to view its months</span>
          </div>
          {report.by_year.length === 0 ? (
            <div className="a-empty">No paid sales yet.</div>
          ) : (
            <div className="a-table-scroll">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Orders</th>
                    <th>Books</th>
                    <th>Revenue</th>
                    <th>Avg order</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {[...report.by_year].reverse().map((row) => (
                    <tr
                      key={row.year}
                      onClick={() => setYear(row.year)}
                      style={{ cursor: 'pointer' }}
                      title={`View monthly sales for ${row.year}`}
                    >
                      <td className="a-mono">{row.year}</td>
                      <td className="a-mono">{num(row.orders)}</td>
                      <td className="a-mono">{num(row.units)}</td>
                      <td className="a-mono">{usd(row.revenue)}</td>
                      <td className="a-mono">{usd(row.average_order)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="a-btn a-btn-ghost a-btn-sm">View</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="a-card">
          <div className="a-card-head">
            <span className="a-card-title">Currency mix</span>
            <span className="a-hint" style={{ marginLeft: 'auto' }}>Original order currency</span>
          </div>
          {report.by_currency.length === 0 ? (
            <div className="a-empty">No paid sales yet.</div>
          ) : (
            <div className="a-table-scroll">
              <table className="a-table">
                <thead>
                  <tr>
                    <th>Currency</th>
                    <th>Orders</th>
                    <th>Books</th>
                    <th>Gross</th>
                    <th>USD equiv.</th>
                  </tr>
                </thead>
                <tbody>
                  {report.by_currency.map((row) => (
                    <tr key={row.currency}>
                      <td className="a-mono">{row.currency}</td>
                      <td className="a-mono">{num(row.orders)}</td>
                      <td className="a-mono">{num(row.units)}</td>
                      <td className="a-mono">{money(row.gross, row.currency)}</td>
                      <td className="a-mono">{usd(row.revenue_usd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="a-card" style={{ marginBottom: 14 }}>
        <div className="a-card-head">
          <span className="a-card-title">Title performance</span>
          <span className="a-hint" style={{ marginLeft: 'auto' }}>Paid copies, all time</span>
        </div>
        {report.top_books.length === 0 ? (
          <div className="a-empty">No paid sales yet.</div>
        ) : (
          <div className="a-table-scroll">
            <table className="a-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Title</th>
                  <th>Current month</th>
                  <th>Current year</th>
                  <th>All time</th>
                  <th>Revenue</th>
                  <th>Last sale</th>
                </tr>
              </thead>
              <tbody>
                {report.top_books.map((book) => (
                  <tr key={book.id}>
                    <td style={{ width: 54 }}>
                      {book.cover_path ? (
                        <img
                          src={mediaUrl(book.cover_path)}
                          alt=""
                          className="a-thumb"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = COVER_FALLBACK;
                          }}
                        />
                      ) : (
                        <div className="a-thumb" />
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--a-ink)' }}>{book.title}</div>
                      <div className="a-mono" style={{ fontSize: 11, color: 'var(--a-muted)' }}>
                        {book.author || '—'}
                      </div>
                    </td>
                    <td className="a-mono" title={`${usd(book.this_month_revenue)} current month`}>
                      {num(book.this_month_units)}
                    </td>
                    <td className="a-mono" title={`${usd(book.this_year_revenue)} current year`}>
                      {num(book.this_year_units)}
                    </td>
                    <td
                      className="a-mono"
                      title={`${num(book.orders)} completed order${book.orders === 1 ? '' : 's'}`}
                    >
                      {num(book.units)}
                    </td>
                    <td className="a-mono">{usd(book.revenue)}</td>
                    <td className="a-mono" style={{ fontSize: 11 }}>{shortDate(book.last_sold_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="a-card" style={{ marginBottom: 14 }}>
        <div className="a-card-head">
          <span className="a-card-title">Recent completed orders</span>
          <span className="a-hint" style={{ marginLeft: 'auto' }}>Latest 20 paid orders</span>
        </div>
        {report.recent_orders.length === 0 ? (
          <div className="a-empty">No paid orders yet.</div>
        ) : (
          <div className="a-table-scroll">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Delivery email</th>
                  <th>Items</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {report.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <td className="a-mono">#{order.id}</td>
                    <td className="a-mono">{shortDate(order.date)}</td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--a-ink)' }}>
                        {order.customer_name || '—'}
                      </div>
                      <div className="a-mono" style={{ fontSize: 11, color: 'var(--a-muted)' }}>
                        {order.customer_email || '—'}
                      </div>
                    </td>
                    <td className="a-mono" style={{ fontSize: 11 }}>
                      {order.delivery_email || '—'}
                    </td>
                    <td className="a-mono">
                      {num(order.items_count)} / {num(order.units)}
                    </td>
                    <td className="a-mono">{money(order.total, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="a-hint" style={{ marginTop: 12 }}>
        Report generated{' '}
        {new Date(report.generated_at).toLocaleString('en-GB', {
          timeZone: report.timezone,
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}{' '}
        · {report.timezone} · revenue in USD.
      </p>

      {exportOpen ? (
        <div
          className="a-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setExportOpen(false);
          }}
        >
          <div
            className="a-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sales-export-title"
          >
            <div className="a-modal-head">
              <div>
                <p className="a-eyebrow">Sales report</p>
                <h2
                  id="sales-export-title"
                  className="a-card-title"
                  style={{ marginTop: 2 }}
                >
                  Download sales data
                </h2>
              </div>
              <button
                type="button"
                className="a-x"
                onClick={() => setExportOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="a-modal-body">
              {exportError ? <div className="a-err">{exportError}</div> : null}

              <div className="a-field">
                <span className="a-label">Format</span>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'excel', label: 'Excel (.xls)', hint: 'Multi-sheet workbook' },
                      { id: 'pdf', label: 'PDF (.pdf)', hint: 'Print-ready report' },
                    ] as const
                  ).map((option) => {
                    const active = exportFormat === option.id;
                    return (
                      <label
                        key={option.id}
                        style={{
                          flex: '1 1 180px',
                          display: 'flex',
                          gap: 10,
                          alignItems: 'flex-start',
                          padding: '12px 14px',
                          border: `1px solid ${
                            active ? 'var(--a-gold)' : 'var(--a-line)'
                          }`,
                          borderRadius: 10,
                          cursor: 'pointer',
                          background: active ? '#fdf9ec' : '#fff',
                        }}
                      >
                        <input
                          type="radio"
                          name="sales-export-format"
                          value={option.id}
                          checked={active}
                          onChange={() => setExportFormat(option.id)}
                          style={{ marginTop: 2, accentColor: 'var(--a-navy)' }}
                        />
                        <span>
                          <span
                            style={{
                              display: 'block',
                              fontWeight: 600,
                              color: 'var(--a-ink)',
                            }}
                          >
                            {option.label}
                          </span>
                          <span className="a-hint">{option.hint}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="a-field">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 8,
                  }}
                >
                  <span className="a-label" style={{ marginBottom: 0 }}>
                    Data to include
                  </span>
                  <div className="a-row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="a-btn a-btn-ghost a-btn-sm"
                      onClick={() => {
                        setExportError('');
                        setExportSections(SALES_EXPORT_SECTIONS.map((section) => section.id));
                      }}
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      className="a-btn a-btn-ghost a-btn-sm"
                      onClick={() => {
                        setExportError('');
                        setExportSections([]);
                      }}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 8,
                  }}
                >
                  {SALES_EXPORT_SECTIONS.map((section) => {
                    const checked = exportSections.includes(section.id);
                    return (
                      <label
                        key={section.id}
                        style={{
                          display: 'flex',
                          gap: 10,
                          alignItems: 'flex-start',
                          padding: '10px 12px',
                          border: `1px solid ${
                            checked ? 'var(--a-line)' : 'var(--a-line-soft)'
                          }`,
                          borderRadius: 9,
                          cursor: 'pointer',
                          background: checked ? '#fdfcf8' : '#fff',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const nextChecked = e.target.checked;
                            setExportError('');
                            setExportSections((previous) =>
                              nextChecked
                                ? previous.includes(section.id)
                                  ? previous
                                  : [...previous, section.id]
                                : previous.filter((id) => id !== section.id)
                            );
                          }}
                          style={{ marginTop: 2, accentColor: 'var(--a-navy)' }}
                        />
                        <span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: 13,
                              fontWeight: 600,
                              color: 'var(--a-ink)',
                            }}
                          >
                            {section.label}
                          </span>
                          <span className="a-hint">{section.description}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <p className="a-hint" style={{ marginTop: 4 }}>
                Report year: <b>{report.selected_year}</b> · {report.timezone} · Revenue
                normalised to USD.
              </p>
            </div>

            <div className="a-modal-foot">
              <button
                type="button"
                className="a-btn a-btn-secondary"
                onClick={() => setExportOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="a-btn a-btn-primary"
                onClick={handleDownload}
                disabled={exportSections.length === 0}
              >
                {exportFormat === 'excel' ? 'Download Excel' : 'Download PDF'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
