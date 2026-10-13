import { render, screen } from '@testing-library/react';
import csvA from '../data/branch-a.csv?raw';
import csvB from '../data/branch-b.csv?raw';
import { SUPPLIERS, ALIASES } from '../data/suppliers';
import { dryRun, parseBranchA, parseBranchB, parseDateDMY, parseMoney, reconcile, validate } from '../lib/migrate';
import { dedupe, normalizeName } from '../lib/dedupe';
import { Demo } from '../Demo';

test('parsea fecha dd/mm/yyyy y rechaza imposibles', () => {
  expect(parseDateDMY('05/03/2026')).toBe('2026-03-05');
  expect(parseDateDMY('31/02/2026')).toBe('');
});

test('parsea "$1,234.50"', () => {
  expect(parseMoney('$1,234.50')).toBe(1234.5);
  expect(parseMoney('1234.50')).toBe(1234.5);
  expect(parseMoney('')).toBeNaN();
});

test('las sucursales traen 40 y 35 filas', () => {
  expect(parseBranchA(csvA)).toHaveLength(40);
  expect(parseBranchB(csvB)).toHaveLength(35);
  expect(parseBranchB(csvB)[0].total).toBeGreaterThan(0);
});

test('detecta el folio duplicado, la fila sin cliente y la fecha invalida', () => {
  const a = validate(parseBranchA(csvA));
  expect(a.filter((e) => e.kind === 'duplicate').map((e) => e.folio)).toEqual(['A-0012']);
  expect(a.some((e) => e.kind === 'empty_field' && e.detail === 'customer')).toBe(true);
  const b = validate(parseBranchB(csvB));
  expect(b.filter((e) => e.kind === 'invalid_date')).toHaveLength(1);
});

test('la conciliacion cuadra: insertadas + rechazadas = filas de origen', () => {
  for (const rows of [parseBranchA(csvA), parseBranchB(csvB)]) {
    const d = dryRun(rows);
    const r = reconcile(rows, d.toInsert);
    expect(d.toInsert.length + d.rejected.length).toBe(rows.length);
    expect(r.balanced).toBe(true);
    expect(r.rejectedCount).toBe(d.rejected.length);
  }
});

test('normalizeName iguala los dos nombres del ejemplo', () => {
  expect(normalizeName('Refacciones del Norte, S.A. de C.V.')).toBe(normalizeName('REFACCIONES DEL NORTE SA DE CV'));
  expect(normalizeName('Distribuidora Luna Demo S. de R.L.')).toBe(normalizeName('Distribuidora Luna Demo, S. de R.L.'));
});

test('dedupe fusiona en las tres etapas y elige al proveedor con mas purchases', () => {
  const { survivors, merges } = dedupe(SUPPLIERS, ALIASES);
  expect(merges.filter((m) => m.stage === 'rfc')).toHaveLength(3);
  expect(merges.filter((m) => m.stage === 'name')).toHaveLength(2);
  expect(merges.filter((m) => m.stage === 'alias')).toHaveLength(1);
  expect(survivors).toHaveLength(14);
  // S16 (52 compras) gana a S02 (31)
  expect(merges.find((m) => m.mergedId === 'S02')?.survivorId).toBe('S16');
  expect(survivors.find((s) => s.id === 'S16')?.purchases).toBe(83);
});

test('la interfaz muestra el ensayo y la nota', () => {
  render(<Demo lang="en" />);
  expect(screen.getByTestId('insert')).toBeInTheDocument();
  expect(screen.getByText(/Excel exports are represented as CSV/)).toBeInTheDocument();
});
