import type { Supplier } from '../lib/dedupe';

// Fictional suppliers. RFCs are NOT real or valid: pattern ZZZ0101019Z1 and variants with ZZ.
export const SUPPLIERS: Supplier[] = [
  { id: 'S01', rfc: 'ZZZ0101019Z1', name: 'Aceites del Valle Demo, S.A. de C.V.', purchases: 48 },
  { id: 'S02', rfc: 'ZZZ0202029Z2', name: 'Baleros Orion Demo', purchases: 31 },
  { id: 'S03', rfc: 'ZZZ0303039Z3', name: 'Cables y Conectores Demo', purchases: 12 },
  { id: 'S04', rfc: 'ZZZ0404049Z4', name: 'Refacciones del Norte, S.A. de C.V.', purchases: 64 },
  { id: 'S05', rfc: 'ZZZ0505059Z5', name: 'Distribuidora Luna Demo S. de R.L.', purchases: 22 },
  { id: 'S06', rfc: 'ZZZ0606069Z6', name: 'Lubricantes del Pacifico Demo', purchases: 40 },
  { id: 'S07', rfc: 'ZZZ0707079Z7', name: 'Herramientas Roble Demo', purchases: 17 },
  { id: 'S08', rfc: 'ZZZ0808089Z8', name: 'Frenos y Embragues Demo', purchases: 29 },
  { id: 'S09', rfc: 'ZZZ0909099Z9', name: 'Llantas Sendero Demo', purchases: 35 },
  { id: 'S10', rfc: 'ZZZ1010109Z0', name: 'Baterias Faro Demo', purchases: 26 },
  { id: 'S11', rfc: 'ZZZ1111119Z1', name: 'Pinturas Aurora Demo', purchases: 9 },
  { id: 'S12', rfc: 'ZZZ1212129Z2', name: 'Filtros Cobalto Demo', purchases: 44 },
  { id: 'S13', rfc: 'ZZZ1313139Z3', name: 'Suspensiones Delta Demo', purchases: 15 },
  { id: 'S14', rfc: 'ZZZ1414149Z4', name: 'Lamparas Estrella Demo', purchases: 20 },
  // 3 duplicates by RFC (different spelling of the name)
  { id: 'S15', rfc: 'ZZZ0101019Z1', name: 'ACEITES DEL VALLE DEMO', purchases: 6 },
  { id: 'S16', rfc: 'zzz0202029z2', name: 'Baleros Orión (Demo)', purchases: 52 },
  { id: 'S17', rfc: 'ZZZ0303039Z3', name: 'Cables Conectores Demo SA', purchases: 3 },
  // 2 duplicates by name (RFC captured with a typo or missing)
  { id: 'S18', rfc: 'ZZ0404049Z4', name: 'REFACCIONES DEL NORTE SA DE CV', purchases: 11 },
  { id: 'S19', rfc: '', name: 'Distribuidora Luna Demo, S. de R.L.', purchases: 4 },
  // 1 duplicate by manual alias
  { id: 'S20', rfc: 'ZZ0606069Z6', name: 'Lubripac Demo', purchases: 7 },
];

/** Manual alias table: normalized alias -> supplier id. */
export const ALIASES: Record<string, string> = { 'lubripac demo': 'S06' };
