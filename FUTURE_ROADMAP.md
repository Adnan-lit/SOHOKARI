# Sohokari — Future Optimization Roadmap

Post-MVP tracks for mobile + web. Items 1–4 below are **done**; remaining items are still deferred.

## 1. Shared contracts package — DONE
- OpenAPI snapshot + `packages/api-types` (`openapi-typescript` codegen).
- Web + Expo consume `@sohokari/api-types`. Regenerate: see `packages/api-types/README.md`.

## 2. Auth upgrade — DONE (web BFF)
- Web: httpOnly cookie BFF (`/api/auth/*`, `/api/proxy`) — no access token in `localStorage`.
- Mobile: SecureStore + refresh queue (unchanged).

## 3. Mobile performance — DONE
- FlashList on key lists; `expo-image` for avatars/portfolio.
- `react-native-maps` replaces WebView Leaflet maps.
- Push token register/clear hardened on login/logout.

## 4. Web performance / SEO — DONE
- SSR/ISR public routes: `/`, `/services`, `/providers/[id]` + `generateMetadata`.
- Dynamic imports for map / chat / admin shells.

## 5. Ship / harden — DONE
- Vercel deploy + env/CORS/cookie docs in `Sohokari_Web/README.md`.
- Smoke checklist + `/api/health` BFF.
- SWC optionalDependency pinned for Linux lockfile hygiene.

## 6. Realtime unification
- One STOMP client abstraction shared conceptually across clients.
- Drop Expo-web polling path, or drop Expo-web entirely once Next.js is the canonical web product.

## 7. Design system
- Shared tokens (color, spacing, type) consumed by Tailwind (web) and RN theme (mobile).
- Desktop layouts stay web-native; mobile keeps native navigation patterns.

## 8. Observability
- Shared error tracking and API latency dashboards across both clients.
- Client release health + booking funnel metrics.

## Optional later
- Turborepo / pnpm workspaces for monorepo tooling.
- Payment provider upgrades (beyond CASH / bKash / Nagad / Rocket records).
