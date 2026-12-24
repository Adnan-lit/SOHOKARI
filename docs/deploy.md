# Deploying Sohokari

Every environment variable, by name, and where to set it. Keep real values in each host's dashboard, never in the repo. Each app's `.env.example` shows the format.

## Backend (Render)

Root directory: `Sohokari_Backend`. Render builds the `Dockerfile` there.

| Variable | Needed | What it does |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string. `SPRING_DATA_MONGODB_URI` also works, and wins if both are set |
| `JWT_SECRET` | Yes | Signs sign-in tokens. At least 32 bytes: `openssl rand -base64 48`. Changing it ends every session |
| `FIREBASE_CREDENTIALS_JSON` | Yes, unless `APP_FIREBASE_ENABLED=false` | Service-account JSON for push notifications, on one line |
| `APP_FIREBASE_ENABLED` | No | `false` turns push notifications off |
| `APP_CORS_ALLOWED_ORIGINS` | In production | Exact web origins, separated by commas. Live chat on the web needs it. Default: localhost only |
| `OPENROUTER_API_KEY` | For the AI assistant | The app starts without it, but AI requests fail |
| `CLOUDINARY_URL` | In production | Where uploads go: `cloudinary://<api_key>:<api_secret>@<cloud_name>`, from an API key used only by Sohokari. Without it, files are saved on the server's disk, which Render wipes on every redeploy and sleep. Set it before deploying a version that uses it |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` | Only for the first admin | Creates an admin at startup if there is none. Remove both after the first login |
| `SPRINGDOC_ENABLED` | No | `true` serves the API docs at `/v3/api-docs` and `/swagger-ui.html`. Off by default, so leave it unset in production |

## Web (Vercel)

Root directory: `Sohokari_Web`, with files outside it included in the build, because the app uses `packages/api-types`. The default install and build commands work.

| Variable | Needed | What it does |
|---|---|---|
| `API_BASE_URL` | Yes | Backend address used by the Next.js server |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Backend address used in the browser |
| `NEXT_PUBLIC_WS_URL` | No | Live chat address, `wss://<backend>/ws`. Worked out from the one above if empty |
| `NEXT_PUBLIC_APP_URL` | In production | The site's own address, used for link previews |

Set them for Production and Preview. There's no built-in backend address: if neither of the first two is set, the build stops with `API_BASE_URL is not set`, and Vercel keeps the previous deployment live. `NEXT_PUBLIC_*` values are built into the pages, so redeploy after changing one.

## Mobile (EAS)

| Variable | What it does |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Backend address |
| `EXPO_PUBLIC_WS_URL` | Live chat address: `wss://<backend>/ws` |

Both are built into the app, so a change needs a new build.

## Check after a deploy

- `GET /api/health` on the web app shows `web: ok` and the backend as `UP`. The free Render plan can take a couple of minutes to wake up.
- Sign in on the web, open a chat and send a message.
