export interface Row {
  sourceFile: string;
  sourceRow: number; // 1-based, header excluded
  folio: string;
  date: string; // ISO yyyy-mm-dd, or '' when the source date is invalid
  rawDate: string;
  customer: string;
  total: number;
}

/** Minimal CSV reader: handles quoted fields with commas and doubled quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.some((c) => c !== '')) rows.push(row); }
  return rows;
}

function validIso(y: number, m: number, d: number): boolean {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** dd/mm/yyyy -> yyyy-mm-dd, or '' if impossible. */
export function parseDateDMY(s: string): string {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());
  if (!m) return '';
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return validIso(y, mo, d) ? `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '';
}

export function parseDateIso(s: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return '';
  return validIso(Number(m[1]), Number(m[2]), Number(m[3])) ? s.trim() : '';
}

/** "$1,234.50" -> 1234.5 (NaN when unreadable) */
export function parseMoney(s: string): number {
  const n = Number(s.replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && s.trim() !== '' ? n : NaN;
}

export function parseBranchA(csv: string, sourceFile = 'branch-a.csv'): Row[] {
  return parseCsv(csv).slice(1).map((c, i) => ({
    sourceFile, sourceRow: i + 1, folio: (c[0] ?? '').trim(), rawDate: c[1] ?? '', date: parseDateDMY(c[1] ?? ''),
    customer: (c[2] ?? '').trim(), total: parseMoney(c[3] ?? ''),
  }));
}

export function parseBranchB(csv: string, sourceFile = 'branch-b.csv'): Row[] {
  return parseCsv(csv).slice(1).map((c, i) => ({
    sourceFile, sourceRow: i + 1, folio: (c[0] ?? '').trim(), rawDate: c[1] ?? '', date: parseDateIso(c[1] ?? ''),
    customer: (c[2] ?? '').trim(), total: parseMoney(c[3] ?? ''),
  }));
}

export type ErrorKind = 'duplicate' | 'empty_field' | 'invalid_date';
export interface RowError { sourceFile: string; sourceRow: number; folio: string; kind: ErrorKind; detail: string }

/** Errors per row. The first occurrence of a folio is kept; later ones are duplicates. */
export function validate(rows: Row[]): RowError[] {
  const seen = new Set<string>();
  const errors: RowError[] = [];
  for (const r of rows) {
    const base = { sourceFile: r.sourceFile, sourceRow: r.sourceRow, folio: r.folio };
    if (!r.folio) errors.push({ ...base, kind: 'empty_field', detail: 'folio' });
    else if (seen.has(r.folio)) errors.push({ ...base, kind: 'duplicate', detail: `folio ${r.folio} already seen` });
    else seen.add(r.folio);
    if (!r.customer) errors.push({ ...base, kind: 'empty_field', detail: 'customer' });
    if (Number.isNaN(r.total)) errors.push({ ...base, kind: 'empty_field', detail: 'total' });
    if (!r.date) errors.push({ ...base, kind: 'invalid_date', detail: `date "${r.rawDate}"` });
  }
  return errors;
}

export interface DryRun { toInsert: Row[]; rejected: Row[]; reasons: Record<string, string[]> }

/** Rows with errors are documented, not invented: they are rejected with their reasons, never "fixed". */
export function dryRun(rows: Row[]): DryRun {
  const errors = validate(rows);
  const key = (e: { sourceFile: string; sourceRow: number }) => `${e.sourceFile}#${e.sourceRow}`;
  const reasons: Record<string, string[]> = {};
  for (const e of errors) (reasons[key(e)] ??= []).push(`${e.kind}: ${e.detail}`);
  const toInsert: Row[] = [];
  const rejected: Row[] = [];
  for (const r of rows) (reasons[key(r)] ? rejected : toInsert).push(r);
  return { toInsert, rejected, reasons };
}

export interface Reconciliation {
  sourceCount: number; destCount: number; rejectedCount: number;
  sourceTotal: number; destTotal: number; totalDiff: number;
  missingFolios: string[]; balanced: boolean;
}

const cents = (n: number) => Math.round(n * 100) / 100;

export function reconcile(source: Row[], dest: Row[]): Reconciliation {
  const destKeys = new Set(dest.map((r) => `${r.sourceFile}#${r.sourceRow}`));
  const missing = source.filter((r) => !destKeys.has(`${r.sourceFile}#${r.sourceRow}`));
  const sum = (rs: Row[]) => cents(rs.reduce((a, r) => a + (Number.isNaN(r.total) ? 0 : r.total), 0));
  const sourceTotal = sum(source);
  const destTotal = sum(dest);
  return {
    sourceCount: source.length, destCount: dest.length, rejectedCount: missing.length,
    sourceTotal, destTotal, totalDiff: cents(sourceTotal - destTotal),
    missingFolios: missing.map((r) => r.folio || `(row ${r.sourceRow})`),
    balanced: dest.length + missing.length === source.length,
  };
}
