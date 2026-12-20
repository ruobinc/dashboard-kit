# Third-party material

| What | Source | Commit / version | License | Notes |
|---|---|---|---|---|
| `DESIGN.md` (adapted) | [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md), file `design-md/vercel/DESIGN.md` | `f263c872e7ca1d41581cfee762df0017ce9018cc` | MIT — [licenses/awesome-design-md.LICENSE](licenses/awesome-design-md.LICENSE) | Brand names, gradients and extra accent colors removed; colors renamed to shadcn/ui variables; data colors, Data Presentation and Motion rules added. |
| DESIGN.md format | [google-labs-code/design.md](https://github.com/google-labs-code/design.md) `docs/spec.md` | `326ec860e51fce0241ce4d750df0fe880a374759` | Apache-2.0 | Format followed; no text copied. Linted with `@google/design.md` 0.5.0 (devDependency, pinned). |
| Data colors | Okabe & Ito, "Color Universal Design" (2008) | — | Color values (facts) | Used for `positive`, `negative`, `chart-1`…`chart-5`. |
| `src/assets/fonts/geist-latin-wght-normal.woff2` | Geist by Vercel ([vercel/geist-font](https://github.com/vercel/geist-font)), file taken from the npm package `@fontsource-variable/geist` | 5.3.1 | SIL OFL 1.1 — [public/licenses/geist-font.OFL.txt](public/licenses/geist-font.OFL.txt) | Latin subset, variable weight, unmodified. The license file is copied into every build (`dist/licenses/`), next to the font. |
| Patterns in `scripts/check-package.mjs` | [tableau/tableau-plugin](https://github.com/tableau/tableau-plugin), `src/plugin/skills/tableau-data-app-authoring/scripts/package_twbx.py` | `1f81d89d7f613268a28b927967b601d52a2ac6e6` | Apache-2.0 — [licenses/tableau-plugin.LICENSE.txt](licenses/tableau-plugin.LICENSE.txt) | The regular expressions for external origins, package-relative `fetch()` and secret-looking keys, ported to JavaScript. tableau-plugin itself is not bundled; it is a prerequisite. |
| Color-blindness simulation in `scripts/check-showcase.mjs` | Machado, Oliveira & Fernandes, "A Physiologically-based Model for Simulation of Color Vision Deficiency" (2009) | — | Published matrices (facts) | Deuteranopia and protanopia at severity 1.0. OKLab conversion from Björn Ottosson's public definition. |

npm dependencies (React, Recharts, Base UI, TanStack Table, d3-hierarchy and others) are installed from npm under their own licenses and are not copied into this project.
