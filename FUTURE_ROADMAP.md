# Sohokari — Future Optimization Roadmap

Post-MVP tracks for mobile + web. Items 2–5 below are **done** and item 1 is partly done; the rest are still deferred.

## 1. Shared contracts package — PARTLY DONE
- `packages/api-types` holds the shared enums, categories and some request/response types, and both apps use it.
- Still to do: `openapi.json` is written by hand and covers 2 endpoints. Generate it from the backend, then replace the response types each app declares itself.

## 2. Auth upgrade — DONE (web BFF)
- Web: httpOnly cookie BFF (`/api/auth/*`, `/api/proxy`) — no access token in `localStorage`.
- Mobile: SecureStore + refresh queue (unchanged).

## 3. Mobile performance — DONE
- FlashList on key lists; `expo-image` for avatars/portfolio.
- `react-native-maps` replaces WebView Leaflet maps.
- Push token register/clear hardened on login/logout.

## 4. Web performance / SEO — DONE
- `/` is static. `/services` and `/providers/[id]` are rendered on the server for each request, with backend responses cached for 30–60 seconds. Provider pages set their own title and description.
- Dynamic imports for map / chat / admin shells.

## 5. Ship / harden — DONE
- Vercel deploy + cookie docs in `Sohokari_Web/README.md`; environment variables in `docs/deploy.md`.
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
