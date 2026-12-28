Objective: bring back the admin panel and student portal from `dev` (removed from `main` by a9a53dc on 2026-12-02) without losing anything `main` gained since.
Branch: feat/recuperar-panel (worktree idema-worktrees/recuperar-panel), base origin/main 1419e32. Delivery: single PR to main after local verification; no deploy without explicit approval. Test runner: vitest (`npx vitest run`), `npx tsc -b`, `npm run build`.

## Specs

- S1. Restore the dev work by reverting a9a53dc on top of current main (admin panel under `/admin`, student portal, public catalog from the backend, lead intake), resolving the 9 conflicts: package.json, package-lock.json, src/App.tsx, src/components/cart/CartDrawer.tsx, src/pages/auth/RestablecerPasswordPage.tsx, src/pages/auth/VerificarCorreoPage.tsx, src/pages/programs/CursoDetailPage.tsx, src/services/apiClient.ts, vitest.config.ts.
- S2. Keep every behavior main gained after a9a53dc (commits 3d715ea..1419e32):
  - Culqi checkout: `PagoConTarjeta`, `useCulqi`, `useConceptosTarjeta`, `cargarConceptosTarjeta` in `src/services/pagosApi.ts`; card + Yape; all single courses payable; `matriculaAutomatica` message "Pago aprobado. Un asesor te enviará a tu correo el acceso al aula virtual en un plazo de 24 horas hábiles." when false.
  - Course page and cart open the Culqi checkout ("Pagar con tarjeta o Yape") when a concept exists, and show "Medios de Pago" (Yape/transfer) otherwise; never open `culqiLink` subscription URLs (they are all dead).
  - Recovery of unresolved payments (`buscarOrdenSinResolver`), the account pages `verificar-correo` and `restablecer-password` that main shipped, and Just-0's news link and single WhatsApp number (41546c7).
- S3. In production the site calls the API on the same origin (`/api/v1/...`). Production only defines `VITE_CULQI_PUBLIC_KEY`; `VITE_API_URL` is NOT set, so the API base must default to same-origin (empty string), never `http://localhost:8000`. Local dev may still use `VITE_API_URL` or the Vite proxy.
- S4. The test suites of both sides run and pass (`vitest` config keeps the `@` alias, jsdom, `VITE_CULQI_PUBLIC_KEY: 'pk_test_x'` env and dev's `src/test/setup.ts`); `tsc -b` and `npm run build` pass.
- S5. No deploy, no push to main, no change to the production server in this feature without explicit approval.

## Tasks

- T1 [S1-S4] Resolve conflicts and integrate checkout into dev's catalog-based course page and cart. Route: delegated (context backstop of the parent session). Status: done (uncommitted, staged); tsc/build/eslint green, vitest 233/236 (3 AdminModuleNav failures pre-existing on dev).
- T2 [S5] Local run and visual check, then PR. Route: inline. Status: local check done; PR and deploy pending approval. Commit efee4dd (T1).

## Log

- L1 (2026-12-24, José) "y sobre la version que falta actualizar en la pagina de idema, no esta el panel"
- L2 Earlier context (2026-12-22/23): the panel was never deployed; on 2026-11-05 dev was merged into main without deploying, and on 2026-12-02 Just-0 restored main's content to production (ede3528) to ship two small fixes, keeping dev intact. Dry run of `git revert a9a53dc` on 1419e32: 9 conflicts, 195 files +20188/-483.
- L3 Production web `.env` defines only VITE_CULQI_PUBLIC_KEY (checked 2026-12-24), hence S3.
- L4 (2026-12-28) T1: 9 conflicts resolved and staged. Auth pages use dev's authApi + standalone routes with noindex; nested Layout duplicates removed. Cart/course page use hooks/useCart, usePublicCatalog and main's Culqi checkout. jsdom ^30.1.0 (engine wants node >=22.22.2, local 22.22.1 works). AdminModuleNav.test.tsx fails identically on a9a53dc^ (modules flagged enDesarrollo render without links).
- L5 (2026-12-28) Local run against the production public API (temporary proxy config, removed): course page shows "Pagar con tarjeta o Yape"; /admin redirects to /admin/login "Panel administrativo"; /api/v1/health 200, /auth/me 401 without session. Production DB has 1 staff account (ADMIN_SISTEMA). No public link to /admin in the site footer.
