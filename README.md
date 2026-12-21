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
`Sohokari_Web` and `Sohokari_Frontend` use `packages/api-types` through a `file:` dependency. It has no build step, so there's nothing to install first. To change the types, see its [README](./packages/api-types/README.md).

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
npm ci
npm run dev
```

Auth uses same-origin BFF cookies (`sohokari_access` / `sohokari_refresh`). See `Sohokari_Web/README.md` for Vercel deploy, CORS, and smoke checklist.

**Deploying (Render, Vercel, EAS):** see [docs/deploy.md](./docs/deploy.md).

Health: `GET /api/health` on the web app proxies backend `/api/v1/health`.

### Backend
```bash
cd Sohokari_Backend
cp .env.example .env   # then fill it in
./mvnw spring-boot:run
# or: docker compose up
```

Tests: `./mvnw test`. To check the packaged app end to end (needs `mongod`): `./mvnw -DskipTests package && python3 e2e/check.py`.

Set `app.cors.allowed-origins` to include your web origin (default: `http://localhost:3000,http://127.0.0.1:3000`). For production, use the exact HTTPS web origin.

## Features
- Role-based apps: Customer, Provider, Admin
- Web BFF httpOnly cookies; mobile JWT in SecureStore
- Booking lifecycle, chat (STOMP), payments/invoices
- AI assistant, smart match, recommendations
- Geo nearby search + web Leaflet / mobile native maps
- Public SSR discovery (`/services`, `/providers/[id]`)
- Bengali / English toggle on signed-in web pages (partly translated)

## Future work
See [FUTURE_ROADMAP.md](./FUTURE_ROADMAP.md) for what's done and what's left.

Built by Adnan
