import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Demo } from '../Demo';

afterEach(cleanup);

describe('tables with horizontal scroll', () => {
  it.each([
    ['en', ['Errors by row', 'Reconciliation report'], 'Supplier dedup', 'Merges'],
    ['es', ['Errores por fila', 'Reporte de conciliación'], 'Dedup de proveedores', 'Fusiones'],
  ] as const)('are keyboard reachable and labelled (%s)', (lang, labels, tab, merges) => {
    render(<Demo lang={lang} />);
    for (const name of labels) expect(screen.getByRole('region', { name }).getAttribute('tabindex')).toBe('0');
    fireEvent.click(screen.getByRole('tab', { name: tab }));
    expect(screen.getByRole('region', { name: merges }).getAttribute('tabindex')).toBe('0');
  });
});
