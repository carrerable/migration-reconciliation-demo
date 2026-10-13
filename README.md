# Data migration — legacy exports to auditable JSON, reconciled

## Screenshots

![The demo running in the browser (desktop, fictional data).](docs/screenshots/demo-1440.webp)

> Public mini-demo with fictional data. The full product is private; access on request: carrerabernal@gmail.com

## Live demo

https://carrerable.github.io/migration-reconciliation-demo/

## What it demonstrates

- Two legacy exports with different formats (dates `dd/mm/yyyy` vs ISO, amounts `1234.50` vs `"$1,234.50"`) mapped to one common record, keeping `sourceFile` and `sourceRow` for traceability.
- Row validation (duplicate folio, empty field, invalid date), a dry run and a reconciliation report: source rows, destination rows, sum of totals and missing folios.
- Rows with errors are documented, not invented.
- Supplier deduplication in three ordered stages (exact RFC, normalized name, manual alias), each merge with its reason.

Excel exports are represented as CSV in this demo.

## What is fictional and what is real

All rows, customers and suppliers are fictional, and the RFCs are not valid (`ZZZ0101019Z1` pattern). The approach (traceable normalization, dry run, reconciliation) is the real one; the code is written from scratch.

## Run locally

```bash
npm ci && npm run dev
```

Add `?lang=es` for Spanish.

## Tests

```bash
npm test
```

## How it was built

Code written with Claude Code under my specs and code review; I designed the behavior, wrote the acceptance tests and verified the result.

## Case study

https://carrerable.github.io/en/projects/data-migration-pipeline/

## License

MIT
