# @sohokari/api-types

Shared TypeScript types for Sohokari Web + Expo, generated from `openapi.json`.

## Generate

```bash
cd packages/api-types
npm install
npm run generate
npm run build
```

`build` emits `dist/` (JS + `.d.ts`) consumed by Web and Expo.

`dist/` is **gitignored**. Consumers use `"@sohokari/api-types": "file:../packages/api-types"`. After clone, run `npm install` in `packages/api-types` (or in Web/Frontend) so the package `prepare` script builds `dist/` before imports resolve.

## Refresh from a live backend

```bash
OPENAPI_URL=http://localhost:8080/v3/api-docs npm run fetch-openapi
npm run generate
```

Then reinstall consumers or restart the TypeScript server.
