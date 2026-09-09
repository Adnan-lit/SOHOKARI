# Sohokari Web

Dedicated Next.js web frontend for the Sohokari local service marketplace.  
Talks to the same Spring Boot `/api/v1` API as the Expo mobile app via a same-origin BFF (httpOnly cookies).

## Stack
- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- TanStack Query + Zustand
- Axios → `/api/proxy` with credentials (no tokens in `localStorage`)
- STOMP WebSocket chat (`/api/auth/ws-token` for short-lived Bearer)
- Leaflet maps (dynamically loaded)

## Roles
| Role | Routes |
|------|--------|
| Guest (SSR) | `/`, `/services`, `/providers/[id]` |
| Customer | `/app/*` |
| Provider | `/provider/*` |
| Admin | `/admin` |

## Setup

```bash
cd Sohokari_Web
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

```
NEXT_PUBLIC_API_BASE_URL=https://sohokari-backend.onrender.com
NEXT_PUBLIC_WS_URL=wss://sohokari-backend.onrender.com/ws
NEXT_PUBLIC_APP_URL=http://localhost:3000
API_BASE_URL=https://sohokari-backend.onrender.com
```

- `API_BASE_URL` — server-only URL used by BFF route handlers and SSR fetches.
- `NEXT_PUBLIC_APP_URL` — canonical site URL (metadata / Open Graph).
- Backend CORS (`app.cors.allowed-origins`) only matters for direct browser→Spring calls (e.g. WebSocket). REST auth goes same-origin through Next.

### SWC (Linux)

If `next dev` crashes with a bus error after install, reinstall the native binary pinned in `optionalDependencies`:

```bash
npm install @next/swc-linux-x64-gnu@15.5.25 --save-optional
```

Keep it in `package-lock.json` after clean `npm ci`.

## Production deploy (Vercel)

1. Import the monorepo; set **Root Directory** to `Sohokari_Web`.
2. Build: `npm run build` (installs from `Sohokari_Web/package.json`; ensure `@sohokari/api-types` is available via `file:../packages/api-types` — include that folder in the Vercel project / use a monorepo install, or publish the package).
3. Set env vars (Production):
   - `NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app`
   - `NEXT_PUBLIC_API_BASE_URL=https://your-backend.example.com`
   - `NEXT_PUBLIC_WS_URL=wss://your-backend.example.com/ws`
   - `API_BASE_URL=https://your-backend.example.com` (same as API, server-only)
4. Backend: set `app.cors.allowed-origins` (or `APP_CORS_ALLOWED_ORIGINS`) to the exact HTTPS web origin.
5. Cookies use `Secure` in production (`NODE_ENV=production`); host on HTTPS.
6. Smoke: open `/api/health` — expect `web: ok` and backend UP.

### Production checklist
- [ ] MongoDB URI / Atlas whitelist
- [ ] JWT secret strength (backend)
- [ ] OpenRouter / AI keys (if used)
- [ ] Firebase / Expo push (mobile)
- [ ] CORS origins match web HTTPS origin
- [ ] Cookie Secure + SameSite=Lax on https
- [ ] `@next/swc-linux-x64-gnu` present after `npm ci` (Linux CI)

### Smoke path (manual)
1. Customer: register/login → `/services` → open provider → book from `/app`
2. Provider: login → accept booking → chat
3. Admin: `/admin` → approve/reject verification
4. Confirm DevTools → Application → Cookies has `sohokari_access` / `sohokari_refresh`; no access/refresh keys in `localStorage`

## Scripts
- `npm run dev` — development server
- `npm run build` — production build
- `npm start` — serve production build

## Related
- Mobile app: `../Sohokari_Frontend`
- Backend: `../Sohokari_Backend`
- Shared types: `../packages/api-types`
- Roadmap status: `../FUTURE_ROADMAP.md`
