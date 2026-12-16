// Sales report export helpers for the admin sales page.
// Excel (SpreadsheetML 2003) and PDF are generated in the browser with no extra dependencies.

export type SalesBucket = {
  revenue: number;
  orders: number;
  units: number;
  average_order: number;
};

export type SalesMonthRow = SalesBucket & {
  year: number;
  month: number;
  label: string;
};

export type SalesYearRow = SalesBucket & { year: number };

export type SalesBookRow = {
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

export type SalesCurrencyRow = {
  currency: string;
  orders: number;
  units: number;
  gross: number;
  revenue_usd: number;
};

export type SalesRecentOrder = {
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

export type SalesStats = {
  currency: string;
  timezone: string;
  generated_at: string;
  current_year: number;
  selected_year: number;
  available_years: number[];
  summary: {
    today: SalesBucket;
    this_month: SalesBucket;
    last_month: SalesBucket;
    this_year: SalesBucket;
    last_year: SalesBucket;
    all_time: SalesBucket;
  };
  by_month: SalesMonthRow[];
  by_year: SalesYearRow[];
  top_books: SalesBookRow[];
  by_currency: SalesCurrencyRow[];
  recent_orders: SalesRecentOrder[];
};

export type SalesExportSectionId =
  | 'summary'
  | 'monthly'
  | 'yearly'
  | 'currency'
  | 'titles'
  | 'orders';

export const SALES_EXPORT_SECTIONS: Array<{
  id: SalesExportSectionId;
  label: string;
  description: string;
}> = [
  { id: 'summary', label: 'Summary', description: 'Today, month, year and all-time totals' },
  { id: 'monthly', label: 'Monthly sales', description: 'Month-by-month for the selected year' },
  { id: 'yearly', label: 'Yearly sales', description: 'Annual totals for every year' },
  { id: 'currency', label: 'Currency mix', description: 'Orders and revenue by original currency' },
  { id: 'titles', label: 'Title performance', description: 'Units and revenue per book' },
  { id: 'orders', label: 'Recent orders', description: 'Latest completed orders' },
];

type ExportColumnType = 'text' | 'int' | 'usd' | 'amount';

type ExportColumn = {
  header: string;
  type?: ExportColumnType;
  width?: number;
};

type ExportSection = {
  key: SalesExportSectionId;
  sheetName: string;
  title: string;
  subtitle: string;
  columns: ExportColumn[];
  rows: Array<Array<string | number | null>>;
};

function round2(value: number) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function defaultColumnWidth(type: ExportColumnType = 'text') {
  switch (type) {
    case 'int':
      return 1;
    case 'usd':
      return 1.4;
    case 'amount':
      return 1.2;
    default:
      return 2.2;
  }
}

function isRightAligned(type: ExportColumnType = 'text') {
  return type !== 'text';
}

function shortDate(value: string | null | undefined, timeZone: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return date.toLocaleDateString('en-GB', {
      timeZone: timeZone || 'Africa/Johannesburg',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
}

function formatGenerated(report: SalesStats, now: Date) {
  const timeZone = report.timezone || 'Africa/Johannesburg';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function buildExportSections(
  report: SalesStats,
  selected: SalesExportSectionId[],
  now: Date
): ExportSection[] {
  const selectedSet = new Set(selected);
  const timeZone = report.timezone || 'Africa/Johannesburg';
  const generated = formatGenerated(report, now);
  const meta = `Paid orders only · Revenue normalised to USD · ${timeZone} · Generated ${generated}`;
  const withMeta = (text: string) => `${text} · ${meta}`;
  const sections: ExportSection[] = [];
  const push = (section: ExportSection) => {
    if (selectedSet.has(section.key)) sections.push(section);
  };

  const summaryRows: Array<Array<string | number | null>> = [
    [
      'Today',
      report.summary.today.orders,
      report.summary.today.units,
      round2(report.summary.today.revenue),
      round2(report.summary.today.average_order),
    ],
    [
      'Current month',
      report.summary.this_month.orders,
      report.summary.this_month.units,
      round2(report.summary.this_month.revenue),
      round2(report.summary.this_month.average_order),
    ],
    [
      'Previous month',
      report.summary.last_month.orders,
      report.summary.last_month.units,
      round2(report.summary.last_month.revenue),
      round2(report.summary.last_month.average_order),
    ],
    [
      'Current year',
      report.summary.this_year.orders,
      report.summary.this_year.units,
      round2(report.summary.this_year.revenue),
      round2(report.summary.this_year.average_order),
    ],
    [
      'Previous year',
      report.summary.last_year.orders,
      report.summary.last_year.units,
      round2(report.summary.last_year.revenue),
      round2(report.summary.last_year.average_order),
    ],
    [
      'All time',
      report.summary.all_time.orders,
      report.summary.all_time.units,
      round2(report.summary.all_time.revenue),
      round2(report.summary.all_time.average_order),
    ],
  ];
  push({
    key: 'summary',
    sheetName: 'Summary',
    title: 'Summary',
    subtitle: withMeta('Period totals'),
    columns: [
      { header: 'Period', type: 'text', width: 1.8 },
      { header: 'Orders', type: 'int', width: 1 },
      { header: 'Books', type: 'int', width: 1 },
      { header: 'Revenue (USD)', type: 'usd', width: 1.4 },
      { header: 'Average order (USD)', type: 'usd', width: 1.5 },
    ],
    rows: summaryRows,
  });

  const monthTotals = report.by_month.reduce(
    (acc, month) => ({
      orders: acc.orders + month.orders,
      units: acc.units + month.units,
      revenue: acc.revenue + month.revenue,
    }),
    { orders: 0, units: 0, revenue: 0 }
  );
  const monthlyRows: Array<Array<string | number | null>> = report.by_month.map((month) => [
    month.label,
    month.orders,
    month.units,
    round2(month.revenue),
    round2(month.average_order),
  ]);
  monthlyRows.push([
    'Total',
    monthTotals.orders,
    monthTotals.units,
    round2(monthTotals.revenue),
    monthTotals.orders ? round2(monthTotals.revenue / monthTotals.orders) : 0,
  ]);
  push({
    key: 'monthly',
    sheetName: 'Monthly',
    title: `Monthly sales — ${report.selected_year}`,
    subtitle: withMeta(`Grouped in ${timeZone}`),
    columns: [
      { header: 'Month', type: 'text', width: 1.8 },
      { header: 'Orders', type: 'int', width: 1 },
      { header: 'Books', type: 'int', width: 1 },
      { header: 'Revenue (USD)', type: 'usd', width: 1.4 },
      { header: 'Average order (USD)', type: 'usd', width: 1.5 },
    ],
    rows: monthlyRows,
  });

  const yearlyRows: Array<Array<string | number | null>> = [...report.by_year]
    .sort((a, b) => b.year - a.year)
    .map((row) => [
      row.year,
      row.orders,
      row.units,
      round2(row.revenue),
      round2(row.average_order),
    ]);
  push({
    key: 'yearly',
    sheetName: 'Yearly',
    title: 'Yearly sales',
    subtitle: withMeta('All years with paid orders'),
    columns: [
      { header: 'Year', type: 'int', width: 1 },
      { header: 'Orders', type: 'int', width: 1 },
      { header: 'Books', type: 'int', width: 1 },
      { header: 'Revenue (USD)', type: 'usd', width: 1.4 },
      { header: 'Average order (USD)', type: 'usd', width: 1.5 },
    ],
    rows: yearlyRows,
  });

  const currencyRows: Array<Array<string | number | null>> = report.by_currency.map((row) => [
    row.currency,
    row.orders,
    row.units,
    round2(row.gross),
    round2(row.revenue_usd),
  ]);
  push({
    key: 'currency',
    sheetName: 'Currency',
    title: 'Currency mix',
    subtitle: withMeta('Original order currency'),
    columns: [
      { header: 'Currency', type: 'text', width: 1 },
      { header: 'Orders', type: 'int', width: 1 },
      { header: 'Books', type: 'int', width: 1 },
      { header: 'Gross', type: 'amount', width: 1.3 },
      { header: 'USD equivalent', type: 'usd', width: 1.4 },
    ],
    rows: currencyRows,
  });

  const titleRows: Array<Array<string | number | null>> = report.top_books.map((book) => [
    book.id,
    book.title,
    book.author || '—',
    book.this_month_units,
    book.this_year_units,
    book.units,
    book.orders,
    round2(book.revenue),
    shortDate(book.last_sold_at, timeZone),
  ]);
  push({
    key: 'titles',
    sheetName: 'Titles',
    title: 'Title performance',
    subtitle: withMeta('Paid copies, all time'),
    columns: [
      { header: 'ID', type: 'int', width: 0.7 },
      { header: 'Title', type: 'text', width: 2.8 },
      { header: 'Author', type: 'text', width: 1.8 },
      { header: 'Current month', type: 'int', width: 1.1 },
      { header: 'Current year', type: 'int', width: 1.1 },
      { header: 'All-time units', type: 'int', width: 1.2 },
      { header: 'Orders', type: 'int', width: 0.9 },
      { header: 'Revenue (USD)', type: 'usd', width: 1.3 },
      { header: 'Last sale', type: 'text', width: 1.2 },
    ],
    rows: titleRows,
  });

  const orderRows: Array<Array<string | number | null>> = report.recent_orders.map((order) => [
    `#${order.id}`,
    shortDate(order.date, timeZone),
    order.customer_name || '—',
    order.customer_email || '—',
    order.delivery_email || '—',
    order.items_count,
    order.units,
    order.currency,
    round2(order.total),
  ]);
  push({
    key: 'orders',
    sheetName: 'Recent orders',
    title: 'Recent completed orders',
    subtitle: withMeta('Latest 20 paid orders'),
    columns: [
      { header: 'Order', type: 'text', width: 0.8 },
      { header: 'Date', type: 'text', width: 1.1 },
      { header: 'Customer', type: 'text', width: 1.8 },
      { header: 'Customer email', type: 'text', width: 2 },
      { header: 'Delivery email', type: 'text', width: 2 },
      { header: 'Items', type: 'int', width: 0.7 },
      { header: 'Units', type: 'int', width: 0.7 },
      { header: 'Currency', type: 'text', width: 0.8 },
      { header: 'Total', type: 'amount', width: 1.1 },
    ],
    rows: orderRows,
  });

  return sections;
}

// ── Excel (SpreadsheetML) ────────────────────────────────────────────────────

function escapeXml(value: unknown) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function excelCell(value: string | number | null, styleId?: string) {
  const style = styleId ? ` ss:StyleID="${styleId}"` : '';
  if (value === null || value === undefined || value === '') return `<Cell${style}/>`;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<Cell${style}><Data ss:Type="Number">${value}</Data></Cell>`;
  }
  return `<Cell${style}><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;
}

const EXCEL_STYLES = `
  <Style ss:ID="Default" ss:Name="Normal">
    <Alignment ss:Vertical="Top"/>
    <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#151517"/>
  </Style>
  <Style ss:ID="title">
    <Font ss:FontName="Calibri" ss:Size="15" ss:Bold="1" ss:Color="#151517"/>
  </Style>
  <Style ss:ID="sub">
    <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#6D7280"/>
  </Style>
  <Style ss:ID="head">
    <Alignment ss:Vertical="Center"/>
    <Borders>
      <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D8D2C4"/>
    </Borders>
    <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#151517"/>
    <Interior ss:Color="#F0ECE3" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="headRight">
    <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
    <Borders>
      <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D8D2C4"/>
    </Borders>
    <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#151517"/>
    <Interior ss:Color="#F0ECE3" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="int">
    <Alignment ss:Horizontal="Right"/>
    <NumberFormat ss:Format="0"/>
  </Style>
  <Style ss:ID="money">
    <Alignment ss:Horizontal="Right"/>
    <NumberFormat ss:Format="#,##0.00"/>
  </Style>
`;

function buildWorksheet(section: ExportSection) {
  const columns = section.columns.length ? section.columns : [{ header: '', type: 'text' as const }];
  const mergeAcross = columns.length > 1 ? ` ss:MergeAcross="${columns.length - 1}"` : '';

  const widths = columns.map((col) => {
    const weight = col.width ?? defaultColumnWidth(col.type);
    return Math.max(64, Math.min(280, Math.round(weight * 72)));
  });

  const rows: string[] = [];
  rows.push(
    `<Row ss:Height="22"><Cell ss:StyleID="title"${mergeAcross}><Data ss:Type="String">${escapeXml(section.title)}</Data></Cell></Row>`
  );
  rows.push(
    `<Row><Cell ss:StyleID="sub"${mergeAcross}><Data ss:Type="String">${escapeXml(section.subtitle)}</Data></Cell></Row>`
  );
  rows.push('<Row/>');

  const headerCells = columns.map((col) =>
    excelCell(col.header, isRightAligned(col.type) ? 'headRight' : 'head')
  );
  rows.push(`<Row ss:Height="20">${headerCells.join('')}</Row>`);

  for (const row of section.rows) {
    const cells = columns.map((col, index) => {
      const value = row[index] ?? null;
      let style: string | undefined;
      if (col.type === 'int') style = 'int';
      else if (col.type === 'usd' || col.type === 'amount') style = 'money';
      return excelCell(value, style);
    });
    rows.push(`<Row>${cells.join('')}</Row>`);
  }

  const columnsXml = widths.map((width) => `<Column ss:Width="${width}"/>`).join('');
  const safeName = escapeXml(section.sheetName.replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31));
  return `<Worksheet ss:Name="${safeName}"><Table>${columnsXml}${rows.join('')}</Table></Worksheet>`;
}

function buildWorkbookXml(sections: ExportSection[]) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<?mso-application progid="Excel.Sheet"?>\n' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ' +
    'xmlns:o="urn:schemas-microsoft-com:office:office" ' +
    'xmlns:x="urn:schemas-microsoft-com:office:excel" ' +
    'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" ' +
    'xmlns:html="http://www.w3.org/TR/REC-html40">\n' +
    `<Styles>${EXCEL_STYLES}</Styles>` +
    sections.map(buildWorksheet).join('') +
    '</Workbook>'
  );
}

// ── PDF ──────────────────────────────────────────────────────────────────────

type PdfColor = [number, number, number];

const PDF_PAGE_W = 842; // A4 landscape, points
const PDF_PAGE_H = 595;
const PDF_MARGIN_L = 36;
const PDF_MARGIN_R = 36;
const PDF_MARGIN_T = 34;
const PDF_CONTENT_W = PDF_PAGE_W - PDF_MARGIN_L - PDF_MARGIN_R;
const PDF_CONTENT_BOTTOM = PDF_PAGE_H - 46;

const PDF_INK: PdfColor = [0.08, 0.08, 0.09];
const PDF_BODY: PdfColor = [0.25, 0.27, 0.31];
const PDF_MUTED: PdfColor = [0.43, 0.45, 0.5];
const PDF_LINE: PdfColor = [0.9, 0.89, 0.85];
const PDF_HEADER_BG: PdfColor = [0.94, 0.93, 0.9];
const PDF_NAVY: PdfColor = [0.06, 0.11, 0.17];

function pdfSafe(value: unknown) {
  return String(value ?? '')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/\u00B7/g, '-')
    .replace(/\u2022/g, '-')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfString(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function charWidth(ch: string, bold: boolean) {
  if (ch === ' ') return 0.28;
  if ("iljtfrI.,:;'|!".includes(ch)) return 0.28;
  if ('mwMW@'.includes(ch)) return 0.86;
  if (ch >= 'A' && ch <= 'Z') return 0.66;
  if (ch >= '0' && ch <= '9') return 0.56;
  if (ch === '%') return 0.88;
  return bold ? 0.56 : 0.52;
}

function measureText(text: string, size: number, bold = false) {
  let width = 0;
  for (const ch of text) width += charWidth(ch, bold);
  return width * size;
}

function wrapText(value: string, maxWidth: number, size: number, bold = false) {
  const text = pdfSafe(value);
  if (!text) return [''];
  const words = text.split(' ').filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measureText(candidate, size, bold) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) {
      lines.push(line);
      line = '';
    }
    if (measureText(word, size, bold) <= maxWidth) {
      line = word;
      continue;
    }
    // Break a single very long word (e.g. an email address) across lines.
    let chunk = '';
    for (const ch of word) {
      if (chunk && measureText(chunk + ch, size, bold) > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    line = chunk;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function formatCellForPdf(value: string | number | null | undefined, type: ExportColumnType = 'text') {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'int') {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : String(value);
  }
  if (type === 'usd') {
    const n = Number(value);
    return Number.isFinite(n)
      ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : String(value);
  }
  if (type === 'amount') {
    const n = Number(value);
    return Number.isFinite(n)
      ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : String(value);
  }
  return String(value);
}

class PdfBuilder {
  private pages: string[][] = [];
  private current: string[] = [];
  private y = PDF_MARGIN_T;
  private pageNumber = 0;

  constructor(private footerLabel: string) {
    this.addPage();
  }

  private addPage() {
    if (this.current.length) this.pages.push(this.current);
    this.current = [];
    this.pageNumber += 1;
    this.y = PDF_MARGIN_T;
    const footerY = PDF_PAGE_H - 20;
    this.text(this.footerLabel, PDF_MARGIN_L, footerY, { size: 7, color: PDF_MUTED });
    this.text(`Page ${this.pageNumber}`, PDF_PAGE_W - PDF_MARGIN_R, footerY, {
      size: 7,
      color: PDF_MUTED,
      align: 'right',
    });
  }

  private ensureSpace(height: number) {
    if (this.y + height > PDF_CONTENT_BOTTOM) this.addPage();
  }

  private colorCommand(color: PdfColor, stroke = false) {
    return `${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} ${
      stroke ? 'RG' : 'rg'
    }`;
  }

  private text(
    value: string,
    x: number,
    topY: number,
    opts: {
      size?: number;
      bold?: boolean;
      color?: PdfColor;
      align?: 'left' | 'right' | 'center';
    } = {}
  ) {
    const safe = pdfSafe(value);
    if (!safe) return;
    const size = opts.size ?? 8.5;
    const bold = opts.bold ?? false;
    const width = measureText(safe, size, bold);
    let drawX = x;
    if (opts.align === 'right') drawX = x - width;
    else if (opts.align === 'center') drawX = x - width / 2;
    const baseline = PDF_PAGE_H - (topY + size * 0.8);
    const font = bold ? 'F2' : 'F1';
    const color = opts.color ?? PDF_INK;
    this.current.push(
      this.colorCommand(color),
      `BT /${font} ${size} Tf 1 0 0 1 ${drawX.toFixed(2)} ${baseline.toFixed(
        2
      )} Tm (${escapePdfString(safe)}) Tj ET`
    );
  }

  private rect(x: number, topY: number, width: number, height: number, color: PdfColor) {
    const y = PDF_PAGE_H - topY - height;
    this.current.push(
      this.colorCommand(color),
      `${x.toFixed(2)} ${y.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f`
    );
  }

  private line(
    x1: number,
    topY1: number,
    x2: number,
    topY2: number,
    color: PdfColor,
    width = 0.5
  ) {
    const y1 = PDF_PAGE_H - topY1;
    const y2 = PDF_PAGE_H - topY2;
    this.current.push(
      this.colorCommand(color, true),
      `${width.toFixed(2)} w`,
      `${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
    );
  }

  drawReportHeader(report: SalesStats, now: Date) {
    this.text('TICU ONLINE STORE', PDF_MARGIN_L, this.y, {
      size: 7.5,
      bold: true,
      color: PDF_MUTED,
    });
    this.y += 11;
    this.text(`Sales Report - ${report.selected_year}`, PDF_MARGIN_L, this.y, {
      size: 20,
      bold: true,
      color: PDF_NAVY,
    });
    this.y += 28;
    this.text(
      `Generated ${formatGenerated(report, now)} · ${report.timezone} · Revenue normalised to USD`,
      PDF_MARGIN_L,
      this.y,
      { size: 8, color: PDF_MUTED }
    );
    this.y += 16;
    this.line(PDF_MARGIN_L, this.y, PDF_PAGE_W - PDF_MARGIN_R, this.y, PDF_LINE, 1);
    this.y += 14;
  }

  drawSectionHeading(title: string, subtitle?: string) {
    this.ensureSpace(64);
    this.text(title, PDF_MARGIN_L, this.y, { size: 12, bold: true, color: PDF_NAVY });
    this.y += 16;
    if (subtitle) {
      this.text(subtitle, PDF_MARGIN_L, this.y, { size: 7.5, color: PDF_MUTED });
      this.y += 11;
    }
    this.y += 2;
  }

  drawTable(columns: ExportColumn[], rows: Array<Array<string | number | null>>) {
    const fontSize = 8;
    const lineHeight = fontSize + 2;
    const padX = 5;
    const padY = 4;

    const weights = columns.map((col) => col.width ?? defaultColumnWidth(col.type));
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0) || 1;
    const widths = weights.map((weight) => (weight / totalWeight) * PDF_CONTENT_W);
    const xs: number[] = [];
    let cursorX = PDF_MARGIN_L;
    for (const width of widths) {
      xs.push(cursorX);
      cursorX += width;
    }

    const drawHeader = () => {
      const headerLines = columns.map((col, index) =>
        wrapText(col.header, widths[index] - padX * 2, fontSize, true)
      );
      const lineCount = Math.max(1, ...headerLines.map((lines) => lines.length));
      const headerHeight = lineCount * lineHeight + padY * 2;
      this.ensureSpace(headerHeight + 16);
      const top = this.y;
      this.rect(PDF_MARGIN_L, top, PDF_CONTENT_W, headerHeight, PDF_HEADER_BG);
      headerLines.forEach((lines, index) => {
        const right = isRightAligned(columns[index].type);
        const textX = right ? xs[index] + widths[index] - padX : xs[index] + padX;
        lines.forEach((line, lineIndex) => {
          this.text(line, textX, top + padY + lineIndex * lineHeight, {
            size: fontSize,
            bold: true,
            color: PDF_INK,
            align: right ? 'right' : 'left',
          });
        });
      });
      this.line(PDF_MARGIN_L, top, PDF_MARGIN_L + PDF_CONTENT_W, top, PDF_LINE, 0.5);
      this.line(
        PDF_MARGIN_L,
        top + headerHeight,
        PDF_MARGIN_L + PDF_CONTENT_W,
        top + headerHeight,
        PDF_LINE,
        0.8
      );
      this.y = top + headerHeight;
    };

    drawHeader();

    if (!rows.length) {
      this.text('No data available for this section.', PDF_MARGIN_L + padX, this.y + padY, {
        size: fontSize,
        color: PDF_MUTED,
      });
      this.y += lineHeight + padY * 2 + 6;
      return;
    }

    for (const row of rows) {
      const cellLines = columns.map((col, index) => {
        const display = formatCellForPdf(row[index], col.type);
        return wrapText(display, widths[index] - padX * 2, fontSize, false);
      });
      const lineCount = Math.max(1, ...cellLines.map((lines) => lines.length));
      const rowHeight = lineCount * lineHeight + padY * 2;

      if (this.y + rowHeight > PDF_CONTENT_BOTTOM) {
        this.addPage();
        drawHeader();
      }

      const top = this.y;
      cellLines.forEach((lines, index) => {
        const right = isRightAligned(columns[index].type);
        const textX = right ? xs[index] + widths[index] - padX : xs[index] + padX;
        lines.forEach((line, lineIndex) => {
          this.text(line, textX, top + padY + lineIndex * lineHeight, {
            size: fontSize,
            color: PDF_BODY,
            align: right ? 'right' : 'left',
          });
        });
      });
      this.line(
        PDF_MARGIN_L,
        top + rowHeight,
        PDF_MARGIN_L + PDF_CONTENT_W,
        top + rowHeight,
        PDF_LINE,
        0.5
      );
      this.y = top + rowHeight;
    }
    this.y += 12;
  }

  finish() {
    if (this.current.length) this.pages.push(this.current);

    const objects: string[] = [];
    const addObject = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObject('');
    const pagesId = addObject('');
    const regularFontId = addObject(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    );
    const boldFontId = addObject(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'
    );
    const pageIds: number[] = [];

    for (const page of this.pages) {
      const stream = page.join('\n');
      const contentId = addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
      const pageId = addObject(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PDF_PAGE_W} ${PDF_PAGE_H}] ` +
          `/Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> >> ` +
          `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] =
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] ` +
      `/Count ${pageIds.length} >>`;

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [];
    objects.forEach((body, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    });

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) {
      pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    }
    pdf +=
      `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i += 1) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
}

// ── Downloads ────────────────────────────────────────────────────────────────

function dateStamp(now: Date) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function triggerDownload(data: BlobPart, filename: string, mime: string) {
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSalesExcel(
  report: SalesStats,
  selected: SalesExportSectionId[],
  now = new Date()
) {
  const sections = buildExportSections(report, selected, now);
  if (!sections.length) throw new Error('Select at least one section to download.');
  const xml = buildWorkbookXml(sections);
  triggerDownload(
    xml,
    `ticu-sales-${report.selected_year}-${dateStamp(now)}.xls`,
    'application/vnd.ms-excel;charset=utf-8'
  );
}

export function downloadSalesPdf(
  report: SalesStats,
  selected: SalesExportSectionId[],
  now = new Date()
) {
  const sections = buildExportSections(report, selected, now);
  if (!sections.length) throw new Error('Select at least one section to download.');
  const pdf = new PdfBuilder(`TICU Online Store - Sales Report ${report.selected_year}`);
  pdf.drawReportHeader(report, now);
  for (const section of sections) {
    pdf.drawSectionHeading(section.title, section.subtitle);
    pdf.drawTable(section.columns, section.rows);
  }
  triggerDownload(
    pdf.finish(),
    `ticu-sales-${report.selected_year}-${dateStamp(now)}.pdf`,
    'application/pdf'
  );
}
