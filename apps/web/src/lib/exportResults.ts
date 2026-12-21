function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(columns: string[], rows: unknown[][]): string {
  const header = columns.map(escapeCsvField).join(',');
  const body = rows.map((row) =>
    columns.map((_, idx) => escapeCsvField(row[idx])).join(',')
  );
  return [header, ...body].join('\r\n');
}

export function buildJsonContent(columns: string[], rows: unknown[][]): string {
  const objects = rows.map((row) => {
    const record: Record<string, unknown> = {};
    columns.forEach((col, idx) => {
      record[col] = row[idx] === undefined ? null : row[idx];
    });
    return record;
  });
  return JSON.stringify(objects, null, 2);
}

function triggerFileDownload(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportResultsAsCsv(
  columns: string[],
  rows: unknown[][],
  filename = 'qurio-resultados.csv'
): void {
  const csv = buildCsvContent(columns, rows);
  triggerFileDownload(csv, 'text/csv;charset=utf-8;', filename);
}

export function exportResultsAsJson(
  columns: string[],
  rows: unknown[][],
  filename = 'qurio-resultados.json'
): void {
  const json = buildJsonContent(columns, rows);
  triggerFileDownload(json, 'application/json;charset=utf-8;', filename);
}
