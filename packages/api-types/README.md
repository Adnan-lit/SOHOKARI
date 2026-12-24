# @sohokari/api-types

API types and constants shared by the web and mobile apps. Both use it through `"@sohokari/api-types": "file:../packages/api-types"`. It's plain JavaScript and type declarations, so it needs no install or build before the apps can use it.

| File | Contents |
|---|---|
| `openapi.json` | API description the types are generated from |
| `generated.d.ts` | Generated; don't edit |
| `index.d.ts` | Short names for the generated types, plus shared types such as `Page` |
| `index.js` | The constants `SERVICE_CATEGORIES` and `BOOKING_STATUSES` |

## Change the types

```bash
cd packages/api-types
npm ci
# edit openapi.json, then:
npm run generate
npm run check
```

`check` type-checks the package and tests that the constants match `openapi.json`.

## Replace openapi.json with a running backend's

Start the backend locally with `SPRINGDOC_ENABLED=true` (the docs are off by default, and in production), then:

```bash
OPENAPI_URL=http://localhost:8080/v3/api-docs npm run fetch-openapi
```

The committed file is written by hand and uses some names the backend doesn't have, so `index.d.ts` needs changes after this.
