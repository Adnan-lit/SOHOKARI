# Sohokari

Local service marketplace connecting customers with providers (electricians, plumbers, cleaners, and more).

## Monorepo layout

```
SOHOKARI/
  Sohokari_Backend/     # Spring Boot 4 + MongoDB API
  Sohokari_Frontend/    # Expo React Native mobile app
  Sohokari_Web/         # Next.js web app (Customer / Provider / Admin)
  packages/api-types/   # Shared OpenAPI-generated TypeScript types
  FUTURE_ROADMAP.md     # Post-MVP roadmap status
```

## Clients

### Shared API types
```bash
cd packages/api-types
npm install
# optional: OPENAPI_URL=http://localhost:8080/v3/api-docs npm run fetch-openapi
npm run generate
npm run build
```

Consumers: `Sohokari_Web` and `Sohokari_Frontend` depend on `@sohokari/api-types` via `file:../packages/api-types`.
### Mobile (Expo)
```bash
cd Sohokari_Frontend
npm install
npx expo start
```

### Web (Next.js)
```bash
cd Sohokari_Web
cp .env.example .env.local
npm install
npm run dev
```

Auth uses same-origin BFF cookies (`sohokari_access` / `sohokari_refresh`). See `Sohokari_Web/README.md` for Vercel deploy, CORS, and smoke checklist.

**Deploy env (Vercel + Render + Expo):** see [DEPLOY.md](./DEPLOY.md) — backend `https://sohokari-backend.onrender.com`.

Health: `GET /api/health` on the web app proxies backend `/api/v1/health`.

### Backend
```bash
cd Sohokari_Backend
# configure .env / MongoDB, then:
./mvnw spring-boot:run
# or: docker compose up
```

Set `app.cors.allowed-origins` to include your web origin (default: `http://localhost:3000,http://127.0.0.1:3000`). For production, use the exact HTTPS web origin.

## Features
- Role-based apps: Customer, Provider, Admin
- Web BFF httpOnly cookies; mobile JWT in SecureStore
- Booking lifecycle, chat (STOMP), payments/invoices
- AI assistant, smart match, recommendations
- Geo nearby search + web Leaflet / mobile native maps
- Public SSR discovery (`/services`, `/providers/[id]`)
- BN / EN i18n on web

## Future work
See [FUTURE_ROADMAP.md](./FUTURE_ROADMAP.md) — phases 1–5 (contracts, BFF auth, mobile perf, web SEO, ship) are complete; realtime/design-system/observability remain.

Built by Adnan
