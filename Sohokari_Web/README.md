# Sohokari Web

Dedicated Next.js web frontend for the Sohokari local service marketplace.  
Talks to the same Spring Boot `/api/v1` API as the Expo mobile app via a same-origin BFF (httpOnly cookies).

## Stack
- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- TanStack Query + Zustand
- Axios → `/api/proxy` with credentials (no tokens in `localStorage`)
- STOMP WebSocket chat (gets the current access token from `/api/auth/ws-token`)
- Leaflet maps (dynamically loaded)

## Roles
| Role | Routes |
|------|--------|
| Guest | `/` (static), `/services`, `/providers/[id]` (server-rendered) |
| Customer | `/app/*` |
| Provider | `/provider/*` |
| Admin | `/admin` |

## Setup

```bash
cd Sohokari_Web
cp .env.example .env.local
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

`.env.example` expects the backend to run on this computer, at `http://localhost:8080`. That's also the default when nothing is set. To use a hosted backend, change the addresses in `.env.local`.

- `API_BASE_URL` — backend address for the Next.js server (BFF route handlers and public pages).
- `NEXT_PUBLIC_API_BASE_URL` — backend address for the browser.
- `NEXT_PUBLIC_WS_URL` — live chat. Optional: worked out from `NEXT_PUBLIC_API_BASE_URL`.
- `NEXT_PUBLIC_APP_URL` — canonical site URL (metadata / Open Graph).
- Production needs the first two. On Vercel the build stops without them; elsewhere, requests fail with a clear error instead of going to another backend.
- Backend CORS (`app.cors.allowed-origins`) only matters for direct browser→Spring calls (e.g. WebSocket). REST auth goes same-origin through Next.

### SWC (Linux)

If `next dev` crashes with a bus error after install, reinstall the native binary pinned in `optionalDependencies`:

```bash
npm install @next/swc-linux-x64-gnu@15.5.25 --save-optional
```

Keep it in `package-lock.json` after clean `npm ci`.

## Production deploy (Vercel)

Every environment variable, for all three apps: **[../docs/deploy.md](../docs/deploy.md)**.

1. Import the monorepo; set **Root Directory** to `Sohokari_Web` (repo root must still include `packages/api-types`).
2. Keep the default install and build commands. `@sohokari/api-types` is plain JavaScript and type declarations, so it needs no build.
3. Set env vars (Production + Preview) — see [docs/deploy.md](../docs/deploy.md).
4. On Render, set `APP_CORS_ALLOWED_ORIGINS` to include your exact Vercel HTTPS origin.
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
- `npm test` — unit tests (Vitest)
- `npm run build` — production build
- `npm start` — serve production build

## Related
- Mobile app: `../Sohokari_Frontend`
- Backend: `../Sohokari_Backend`
- Shared types: `../packages/api-types`
- Roadmap status: `../FUTURE_ROADMAP.md`
