const COMPANY_NAME = 'RETAMA JAYA ABADI';
const COMPANY_SYSTEM = 'Sistem Inventory Sparepart';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatCurrencyExport(val: number): string {
  if (val >= 1000) {
    return `Rp ${val.toLocaleString('id-ID')}`;
  }
  return String(val);
}

function getTodayFormatted(): string {
  const d = new Date();
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

interface ExportOptions {
  reportTitle?: string;
  periode?: string;
  userName?: string;
  totalRow?: { label: string; values: (string | number | null | undefined)[] };
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((cell) => {
          const value = cell ?? '';
          const str = String(value).replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, `${filename}.csv`);
}

export function exportToExcel(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">';
  html += '<head><meta charset="UTF-8"></head><body>';
  html += '<table border="1">';
  html += '<tr>' + headers.map((h) => `<th style="background:#2563eb;color:white;font-weight:bold;padding:6px;">${escapeHtml(h)}</th>`).join('') + '</tr>';
  for (const row of rows) {
    html += '<tr>' + row.map((cell) => `<td style="padding:4px;">${escapeHtml(String(cell ?? ''))}</td>`).join('') + '</tr>';
  }
  html += '</table></body></html>';

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  downloadFile(blob, `${filename}.xls`);
}

export function exportToCSVWithHeader(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
  options?: ExportOptions,
) {
  const lines: string[] = [];
  lines.push(`# ${COMPANY_NAME}`);
  lines.push(`# ${COMPANY_SYSTEM}`);
  if (options?.reportTitle) lines.push(`# ${options.reportTitle}`);
  lines.push(`# Tanggal Cetak: ${getTodayFormatted()}`);
  if (options?.periode) lines.push(`# Periode: ${options.periode}`);
  if (options?.userName) lines.push(`# User: ${options.userName}`);
  lines.push('#');
  lines.push(headers.join(','));

  for (const row of rows) {
    lines.push(
      row
        .map((cell) => {
          const value = cell ?? '';
          const str = String(value).replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(','),
    );
  }

  if (options?.totalRow) {
    lines.push(
      options.totalRow.values
        .map((cell) => {
          const value = cell ?? '';
          const str = String(value).replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(','),
    );
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  downloadFile(blob, `${filename}.csv`);
}

export function exportToExcelWithHeader(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
  options?: ExportOptions,
) {
  const colCount = headers.length + 1;

  let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">';
  html += '<head><meta charset="UTF-8"></head><body>';
  html += '<table border="1" cellspacing="0" cellpadding="4">';

  // Company header
  html += `<tr><td colspan="${colCount}" style="font-size:16px;font-weight:bold;text-align:center;background:#1e3a5f;color:white;padding:8px;">${escapeHtml(COMPANY_NAME)}</td></tr>`;
  html += `<tr><td colspan="${colCount}" style="font-size:12px;text-align:center;background:#1e3a5f;color:white;padding:4px;">${escapeHtml(COMPANY_SYSTEM)}</td></tr>`;
  html += `<tr><td colspan="${colCount}" style="font-size:14px;font-weight:bold;text-align:center;padding:6px;">${escapeHtml(options?.reportTitle || 'Laporan')}</td></tr>`;
  html += `<tr><td colspan="${colCount}" style="font-size:10px;text-align:center;color:#666;padding:2px;">Tanggal Cetak: ${escapeHtml(getTodayFormatted())}</td></tr>`;
  if (options?.periode) {
    html += `<tr><td colspan="${colCount}" style="font-size:10px;text-align:center;color:#666;padding:2px;">Periode: ${escapeHtml(options.periode)}</td></tr>`;
  }
  if (options?.userName) {
    html += `<tr><td colspan="${colCount}" style="font-size:10px;text-align:center;color:#666;padding:2px;">User: ${escapeHtml(options.userName)}</td></tr>`;
  }
  html += `<tr><td colspan="${colCount}" style="padding:4px;">&nbsp;</td></tr>`;

  // Table headers with "No" column
  const allHeaders = ['No', ...headers];
  html += '<tr>' + allHeaders.map((h) => `<th style="background:#2563eb;color:white;font-weight:bold;padding:6px;border:1px solid #1e40af;">${escapeHtml(h)}</th>`).join('') + '</tr>';

  // Data rows with auto-numbering
  rows.forEach((row, idx) => {
    const cells = [
      `<td style="padding:4px;text-align:center;border:1px solid #d1d5db;">${idx + 1}</td>`,
      ...row.map((cell) => {
        const val = cell ?? '';
        const numVal = Number(val);
        if (!isNaN(numVal) && val !== '' && numVal >= 1000) {
          return `<td style="padding:4px;text-align:right;border:1px solid #d1d5db;">${escapeHtml(formatCurrencyExport(numVal))}</td>`;
        }
        return `<td style="padding:4px;border:1px solid #d1d5db;">${escapeHtml(String(val))}</td>`;
      }),
    ];
    html += `<tr>${cells.join('')}</tr>`;
  });

  // Total row
  if (options?.totalRow) {
    const totalCells = [
      `<td colspan="${options.totalRow.values.length > 0 ? 2 : colCount}" style="padding:6px;font-weight:bold;text-align:right;border:1px solid #1e40af;background:#dbeafe;">${escapeHtml(options.totalRow.label)}</td>`,
      ...options.totalRow.values.slice(options.totalRow.values.length > 0 ? 0 : 0).map((cell) => {
        const val = cell ?? '';
        const numVal = Number(val);
        if (!isNaN(numVal) && val !== '' && numVal >= 1000) {
          return `<td style="padding:6px;font-weight:bold;text-align:right;border:1px solid #1e40af;background:#dbeafe;">${escapeHtml(formatCurrencyExport(numVal))}</td>`;
        }
        return `<td style="padding:6px;font-weight:bold;border:1px solid #1e40af;background:#dbeafe;">${escapeHtml(String(val))}</td>`;
      }),
    ];
    html += `<tr>${totalCells.join('')}</tr>`;
  }

  html += '</table></body></html>';

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  downloadFile(blob, `${filename}.xls`);
}
