export interface Supplier { id: string; rfc: string; name: string; purchases: number }
export type Stage = 'rfc' | 'name' | 'alias';
export interface Merge { stage: Stage; survivorId: string; mergedId: string; reason: string }

const SUFFIXES = /\b(s a de c v|sa de cv|s de r l|s de rl)\b/g;

/** lowercase, no accents, no punctuation, no "S.A. de C.V." / "S. de R.L." */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\./g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(SUFFIXES, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeGroup(group: Supplier[], stage: Stage, reason: (s: Supplier) => string, merges: Merge[]): Supplier {
  const sorted = [...group].sort((a, b) => b.purchases - a.purchases || a.id.localeCompare(b.id));
  const [survivor, ...rest] = sorted;
  for (const m of rest) merges.push({ stage, survivorId: survivor.id, mergedId: m.id, reason: reason(m) });
  return { ...survivor, purchases: group.reduce((a, s) => a + s.purchases, 0) };
}

function pass(list: Supplier[], keyOf: (s: Supplier) => string | undefined, stage: Stage, reason: (s: Supplier) => string, merges: Merge[]): Supplier[] {
  const groups = new Map<string, Supplier[]>();
  const order: (string | Supplier)[] = [];
  for (const s of list) {
    const k = keyOf(s);
    if (!k) { order.push(s); continue; }
    if (!groups.has(k)) { groups.set(k, []); order.push(k); }
    groups.get(k)!.push(s);
  }
  return order.map((o) => (typeof o === 'string' ? mergeGroup(groups.get(o)!, stage, reason, merges) : o));
}

/**
 * Three stages, in order: exact RFC, normalized name, manual alias.
 * The survivor of each merge is the supplier with more purchases; purchases are consolidated into it.
 * `aliases` maps a normalized alias to the id of the supplier it really is.
 */
export function dedupe(suppliers: Supplier[], aliases: Record<string, string> = {}): { survivors: Supplier[]; merges: Merge[] } {
  const merges: Merge[] = [];
  let list = pass(suppliers, (s) => s.rfc.trim().toUpperCase() || undefined, 'rfc', (s) => `same RFC ${s.rfc.toUpperCase()}`, merges);
  list = pass(list, (s) => normalizeName(s.name) || undefined, 'name', (s) => `same normalized name "${normalizeName(s.name)}"`, merges);

  // Stage 3: manual alias -> target supplier id
  // If the alias target was already merged away in an earlier stage, follow it to its survivor.
  const resolve = (id: string): string => {
    const m = merges.find((x) => x.mergedId === id);
    return m ? resolve(m.survivorId) : id;
  };
  for (const s of [...list]) {
    const rawTarget = aliases[normalizeName(s.name)];
    if (!rawTarget) continue;
    const targetId = resolve(rawTarget);
    const target = list.find((x) => x.id === targetId);
    if (!target || target.id === s.id || !list.some((x) => x.id === s.id)) continue;
    const merged = mergeGroup([target, s], 'alias', () => `manual alias "${normalizeName(s.name)}" -> ${rawTarget}`, merges);
    list = [...list.filter((x) => x.id !== target.id && x.id !== s.id), merged];
  }
  return { survivors: list.sort((a, b) => a.id.localeCompare(b.id)), merges };
}
