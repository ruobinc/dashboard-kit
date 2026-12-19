# starter

Dashboard starter built with Next.js (App Router), Tailwind v4, shadcn/ui (Base UI), shadcn/ui charts and TanStack Table. The scaffold comes from `npx shadcn add dashboard-01`.

```bash
npm install
npm run dev   # http://localhost:3000 → /dashboard
```

Settings live in `src/dashboard.config.ts`: `locale` (`"en"` or `"ja"`) and `currency` (ISO 4217, independent of the language).

| Script | What it checks |
|---|---|
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec (`@google/design.md`, pinned) |
| `npm run check:theme` | `globals.css` colors match DESIGN.md; no hard-coded colors in `src/` |
| `npm run build` | Production build (`/qa` returns 404 in production) |
