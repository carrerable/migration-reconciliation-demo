import { useMemo, useState } from 'react';
import type { Lang } from './i18n';
import { Shell, Tabs } from './ui/Shell';
import { Frame } from './ui/Frame';
import csvA from './data/branch-a.csv?raw';
import csvB from './data/branch-b.csv?raw';
import { SUPPLIERS, ALIASES } from './data/suppliers';
import { dryRun, parseBranchA, parseBranchB, reconcile, validate } from './lib/migrate';
import { dedupe } from './lib/dedupe';

const T = {
  en: {
    eyebrow: 'Case study / data migration', title: 'Data migration: legacy exports to auditable JSON',
    lead: 'Two legacy exports with different formats become one normalized, reconciled dataset. Rows with errors are documented, not invented.',
    tabs: { mig: 'Migration', dedup: 'Supplier dedup' },
    mapping: 'Mapping rules', a: 'Branch A', b: 'Branch B',
    ruleA: 'folio, fecha dd/mm/yyyy, cliente, total 1234.50', ruleB: 'Order No, Date ISO, Customer, Amount "$1,234.50"',
    note: 'Rows with errors are documented, not invented.', note2: 'Excel exports are represented as CSV in this demo.',
    errors: 'Errors by row', none: 'No errors', dry: 'Dry run', insert: 'To insert', rejected: 'Rejected',
    rec: 'Reconciliation report', source: 'Source', dest: 'Destination', rows: 'Rows', total: 'Sum of totals', diff: 'Difference', missing: 'Missing folios',
    json: 'Normalized JSON (preview, first 3)', download: 'Download JSON', balanced: 'Balanced: inserted + rejected = source',
    mergesH: 'Merges', stage: 'Stage', survivor: 'Survivor', merged: 'Merged', reason: 'Reason', before: 'Before', after: 'After',
    dedupNote: 'Three stages in order: exact RFC, normalized name, manual alias. The survivor is the supplier with more purchases. RFCs are fictional.',
  },
  es: {
    eyebrow: 'Caso de estudio / migración de datos', title: 'Migración de datos: exportes heredados a JSON auditable',
    lead: 'Dos exportes heredados con formatos distintos se vuelven un solo conjunto normalizado y conciliado. Las filas con error se documentan, no se inventan.',
    tabs: { mig: 'Migración', dedup: 'Dedup de proveedores' },
    mapping: 'Reglas de mapeo', a: 'Sucursal A', b: 'Sucursal B',
    ruleA: 'folio, fecha dd/mm/aaaa, cliente, total 1234.50', ruleB: 'Order No, Date ISO, Customer, Amount "$1,234.50"',
    note: 'Las filas con error se documentan, no se inventan.', note2: 'En esta demo los exportes de Excel se representan como CSV.',
    errors: 'Errores por fila', none: 'Sin errores', dry: 'Ensayo (dry-run)', insert: 'Por insertar', rejected: 'Rechazadas',
    rec: 'Reporte de conciliación', source: 'Origen', dest: 'Destino', rows: 'Filas', total: 'Suma de totales', diff: 'Diferencia', missing: 'Folios faltantes',
    json: 'JSON normalizado (vista previa, primeros 3)', download: 'Descargar JSON', balanced: 'Cuadra: insertadas + rechazadas = origen',
    mergesH: 'Fusiones', stage: 'Etapa', survivor: 'Sobreviviente', merged: 'Fusionado', reason: 'Motivo', before: 'Antes', after: 'Después',
    dedupNote: 'Tres etapas en orden: RFC exacto, nombre normalizado, alias manual. Sobrevive el proveedor con más compras. Los RFC son ficticios.',
  },
};

const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Demo({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [tab, setTab] = useState<'mig' | 'dedup'>('mig');
  const data = useMemo(() => {
    const rows = [...parseBranchA(csvA), ...parseBranchB(csvB)];
    const errors = validate(rows.filter((r) => r.sourceFile === 'branch-a.csv')).concat(validate(rows.filter((r) => r.sourceFile === 'branch-b.csv')));
    const dry = [dryRun(rows.filter((r) => r.sourceFile === 'branch-a.csv')), dryRun(rows.filter((r) => r.sourceFile === 'branch-b.csv'))];
    const toInsert = dry.flatMap((d) => d.toInsert);
    const rejected = dry.flatMap((d) => d.rejected);
    const reasons = Object.assign({}, ...dry.map((d) => d.reasons)) as Record<string, string[]>;
    const rec = (file: string) => reconcile(rows.filter((r) => r.sourceFile === file), toInsert.filter((r) => r.sourceFile === file));
    return { rows, errors, toInsert, rejected, reasons, recs: [['branch-a.csv', rec('branch-a.csv')], ['branch-b.csv', rec('branch-b.csv')]] as const };
  }, []);
  const dd = useMemo(() => dedupe(SUPPLIERS, ALIASES), []);

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data.toInsert, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'normalized.json'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Shell lang={lang} eyebrow={t.eyebrow} title={t.title} lead={t.lead}>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'mig', label: t.tabs.mig }, { id: 'dedup', label: t.tabs.dedup }]} />
      {tab === 'mig' && (
        <>
          <Frame tl="MAP 01">
            <h2>{t.mapping}</h2>
            <div className="grid">
              <div className="card"><div className="label">{t.a} / branch-a.csv</div><p>{t.ruleA}</p></div>
              <div className="card"><div className="label">{t.b} / branch-b.csv</div><p>{t.ruleB}</p></div>
            </div>
            <p className="note" style={{ marginTop: 'var(--s-3)' }}>{t.note} {t.note2}</p>
          </Frame>

          <Frame tl="ERR 02">
            <h2>{t.errors}</h2>
            {data.errors.length === 0 ? <p>{t.none}</p> : (
              <div className="tablewrap" tabIndex={0} role="region" aria-label={t.errors}><table>
                <thead><tr><th>File</th><th>Row</th><th>Folio</th><th>Kind</th><th>Detail</th></tr></thead>
                <tbody>{data.errors.map((e, i) => (
                  <tr key={i}><td>{e.sourceFile}</td><td>{e.sourceRow}</td><td>{e.folio || '-'}</td><td><span className="chip bad">{e.kind}</span></td><td>{e.detail}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </Frame>

          <Frame tl="DRY 03">
            <h2>{t.dry}</h2>
            <div className="grid">
              <div className="card"><div className="num" data-testid="insert">{data.toInsert.length}</div><div className="label">{t.insert}</div></div>
              <div className="card"><div className="num" data-testid="rejected">{data.rejected.length}</div><div className="label">{t.rejected}</div></div>
            </div>
            <pre style={{ marginTop: 'var(--s-3)' }}>{data.rejected.map((r) => `${r.sourceFile}#${r.sourceRow}  ${(data.reasons[`${r.sourceFile}#${r.sourceRow}`] ?? []).join('; ')}`).join('\n')}</pre>
          </Frame>

          <Frame tl="REC 04">
            <h2>{t.rec}</h2>
            <div className="tablewrap" tabIndex={0} role="region" aria-label={t.rec}><table>
              <thead><tr><th>File</th><th>{t.source} {t.rows}</th><th>{t.dest} {t.rows}</th><th>{t.rejected}</th><th>{t.source} {t.total}</th><th>{t.dest} {t.total}</th><th>{t.diff}</th><th>{t.missing}</th></tr></thead>
              <tbody>{data.recs.map(([f, r]) => (
                <tr key={f}><td>{f}</td><td>{r.sourceCount}</td><td>{r.destCount}</td><td>{r.rejectedCount}</td><td>{money(r.sourceTotal)}</td><td>{money(r.destTotal)}</td><td>{money(r.totalDiff)}</td><td>{r.missingFolios.join(', ') || '-'}</td></tr>
              ))}</tbody>
            </table></div>
            <p className="note">{data.recs.every(([, r]) => r.balanced) ? t.balanced : '!'}</p>
          </Frame>

          <Frame tl="JSON 05">
            <h2>{t.json}</h2>
            <pre>{JSON.stringify(data.toInsert.slice(0, 3), null, 2)}</pre>
            <button className="btn primary" onClick={download}>{t.download}</button>
          </Frame>
        </>
      )}
      {tab === 'dedup' && (
        <Frame tl="DUP 06">
          <h2>{t.mergesH}</h2>
          <p className="note">{t.dedupNote}</p>
          <div className="grid" style={{ margin: 'var(--s-3) 0' }}>
            <div className="card"><div className="num">{SUPPLIERS.length}</div><div className="label">{t.before}</div></div>
            <div className="card"><div className="num" data-testid="survivors">{dd.survivors.length}</div><div className="label">{t.after}</div></div>
          </div>
          <div className="tablewrap" tabIndex={0} role="region" aria-label={t.mergesH}><table>
            <thead><tr><th>{t.stage}</th><th>{t.survivor}</th><th>{t.merged}</th><th>{t.reason}</th></tr></thead>
            <tbody>{dd.merges.map((m) => (
              <tr key={m.mergedId}><td><span className="chip accent">{m.stage}</span></td><td>{m.survivorId}</td><td>{m.mergedId}</td><td>{m.reason}</td></tr>
            ))}</tbody>
          </table></div>
        </Frame>
      )}
    </Shell>
  );
}
