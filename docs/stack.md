# Stack do frontend

## Versões (verificadas via npm na December 2026)

- **React** 19.3.1 (`react`, `react-dom`) — mais novo estável.
- **Vite** 8.4.1 + `@vitejs/plugin-react` 6.3.1.
- **TypeScript** 7.0.2 — **nota:** TS7 removeu a option `baseUrl` (error TS5102); usar apenas `paths` (resolvido relativo ao dir do config). Alias `@/*` → `./src/*` em `tsconfig.app.json`.
- **oxlint** 1.96.0 (lint).
- **Vite test → Vitest** 5.1.2 + **jsdom** 31.0.1 (testes unitários de componentes, `environment: 'jsdom'`). **Nota:** Vite `UserConfigExport` não declare a key `test` (error TS2769) → config Vitest em arquivo separado `vitest.config.ts` usando `defineConfig` de `vitest/config`, incluído em `tsconfig.node.json`.
- **react-router-dom** 7.18.7 (roteamento SPA; shadcn/ui não provides rotas).
- **shadcn** 4.24.1 — spec do usuário:
  - style: **Luma** → gerado como `aria-luma` (preset Luma + biblioteca React Aria; `-b base` não trocou a implementation do button, que ainda usa `react-aria-components` primitives).
  - base color: **zync** (edit manual em `components.json`, pois init auto-selecionou `neutral`).
  - theme: **neutral** (já gerado).
  - fonts: **Inter** → `@fontsource-variable/inter` (import no `src/index.css`, `@theme` font-sans = `'Inter Variable'`; dep Geist removida do import mas mantida no `package.json` sem uninstall).
  - icon library: **Lucide** → `lucide-react` 1.88.0 (já gerado).
  - radius: **default** → `--radius: 0.625rem` (já gerado).
  - menu color: **default** (já gerado).
  - menu appearance: **translucent** → `menuAccent: "translucent"` (edit manual em `components.json`, pois init auto-selecionou `subtle`).
- **Tailwind** 4.3.5 + `@tailwindcss/vite` 4.3.5 (plugin no `vite.config.ts`; CSS imports `tailwindcss`, `tw-animate-css`, `shadcn/tailwind.css`, `@fontsource-variable/inter`). Tailwind v4 = CSS-first, sem config file.
- **Node.js** (runtime para vite/vitest/npm).
- `class-variance-authority` 0.7.1, `cn` 0.5.2 (shadcn utils).

## Layout dos componentes

- Alias `@/` → `./src` (tsconfig `paths` + vite `resolve.alias` + vitest.config.ts mirror).
- Componentes shadcn em `src/components/ui/` + `src/lib/utils.ts` (copias escritas; dir literal `@/` gerado pelo CLI **mantido intacto** sem apagar, per usuário).
- `npm run build` = `tsc -b && vite build`; `npm run lint` = `oxlint`; `npm run test` = `vitest`.

## Notas

- Lint: 2 warnings `react(only-export-components)` em `button.tsx` (exporta `buttonVariants` constante alongside components) — 0 errors, harmless.
- CORS backend: `SecurityConfig.kt` allowedOrigins agora inclui `http://localhost:5173` (edit feito); backend roda default port 8080 (sem `server.port` no `application.yaml`).