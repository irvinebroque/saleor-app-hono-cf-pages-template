# Saleor App Hono Cloudflare Workers Template

A lightweight Saleor app template leveraging Hono's ultrafast routing capabilities (under 14kB) and [Cloudflare Workers](https://developers.cloudflare.com/workers/) with [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) for deployment.

## Overview

This template provides a foundation for building Saleor apps using the Hono framework on Cloudflare Workers, configured with the [`cf` CLI](https://developers.cloudflare.com/cf/) and [`cloudflare.config.ts`](https://developers.cloudflare.com/cf/projects/cloudflare-config/):

- **Backend**: Hono-powered API routes (`/api/manifest`, `/api/register`, `/api/webhooks/*`) running on Cloudflare Workers
- **Frontend**: Single Page Application (SPA) for Saleor Dashboard that uses React, bundled via the [Cloudflare Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/) and served via Workers Static Assets
- **Storage**: Multi-tenant Saleor Auth Persistence Layer (APL) backed by Cloudflare KV

## Project Structure

```
├── src/                    # Hono application and API routes
│   ├── api/                # Saleor manifest, registration, and webhook handlers
│   └── cloudflare-kv-apl.ts
├── client/                 # Dashboard SPA components
├── public/                 # Static assets
├── cloudflare.config.ts    # Typed Cloudflare Workers configuration
├── vite.config.ts          # Vite + Cloudflare Vite plugin configuration
└── package.json            # Project dependencies and scripts
```

## Prerequisites

- Node.js (22.18+ / LTS version recommended)
- pnpm package manager
- Cloudflare account
- Saleor instance

## Installation

1. Clone the repository
2. Install dependencies:
```bash
pnpm install
```
3. (Optional) Install the [`cf` CLI](https://developers.cloudflare.com/cf/) globally (or run it locally via `pnpm exec cf` / `npx cf`):
```bash
npm install --global cf
```

## Development

Start the local development server (runs `cf dev` with the Cloudflare Vite plugin and local KV emulation):
```bash
pnpm run dev
```

The app will be available at `http://localhost:3000`:
- `http://localhost:3000/` — Welcome page with the Saleor manifest URL
- `http://localhost:3000/api/manifest` — Saleor app manifest JSON
- `http://localhost:3000/app` — Saleor Dashboard React SPA

## Cloudflare Workers Configuration

This template is pre-configured with `cloudflare.config.ts` for the Hono Worker entrypoint, Workers Static Assets routing, and the `saleor_app_apl` KV binding.

> [!TIP]
> Starting from another project without a Cloudflare configuration file? Run `cf init .` (or `cf deploy`) to let `cf` automatically detect supported frameworks or built static assets and generate `cloudflare.config.ts`. To convert an existing project with `wrangler.toml` or `wrangler.jsonc`, run `cf migrate`.

```ts
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.tsx" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "saleor-app-hono-template",
    entrypoint,
    compatibilityDate: "2026-01-01",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      runWorkerFirst: ["/", "/app", "/api/*"],
    },
    env: {
      APL: bindings.text("cloudflare-kv"),
      saleor_app_apl: bindings.kv(),
    },
  },
});
```

> [!TIP]
> If you rename the `saleor_app_apl` binding in `cloudflare.config.ts`, update its usages in `src/bindings.ts` and `src/saleor-app.ts` as well.

**Important Configuration Notes**:
- On your first `cf deploy`, `bindings.kv()` automatically provisions a Cloudflare KV namespace for `saleor_app_apl`. To bind an existing KV namespace instead, pass its ID: `bindings.kv({ id: "YOUR_KV_ID" })`
- The KV binding is accessible in your code as `context.env.saleor_app_apl` (with generated types in `.cloudflare/types/`)
- `assets.runWorkerFirst: ["/", "/app", "/api/*"]` ensures Hono handles server and API routes first while Workers Static Assets serves `/static/*` directly
- It's safe to commit KV namespace IDs to your repository
- For sensitive data like API keys, declare `bindings.secret()` in `cloudflare.config.ts` and upload values with `cf deploy --secrets-file <PATH>` (or `.dev.vars` locally) instead of hardcoding secrets

## Cloudflare KV APL

This project implements a custom [APL (Auth Persistence Layer)](https://docs.saleor.io/developer/extending/apps/architecture/apl) that stores and retrieves app data from Cloudflare KV. The APL handles:

- **Authentication tokens**: Securely stores app tokens per Saleor instance
- **App configuration**: Persists app settings in Cloudflare KV
- **Multi-tenant support**: Manages data for multiple Saleor instances

The APL implementation follows Saleor's official specification while using Cloudflare KV as the storage backend.

You can check it in `src/cloudflare-kv-apl.ts`.

### Cloudflare KV Structure

The app uses the following KV structure:
```
{saleor_api_url} -> Authentication data
```

## Deployment

### Cloudflare Workers (Recommended)

Sign in to Cloudflare and deploy the Worker and static assets in a single step:
```bash
cf auth login
pnpm run deploy
```

`pnpm run deploy` runs `cf deploy`, which builds both the Hono Worker and the React SPA client bundle, automatically provisions the `saleor_app_apl` KV namespace if no `id` is specified, and deploys to Cloudflare Workers.

You can also automate deployments using [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) (Git integration) or CI/CD (see [Use `cf` in CI](https://developers.cloudflare.com/cf/ci/)):
```bash
npx cf build
npx cf deploy --prebuilt --mode production
```
Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as secrets in your CI provider.

### Cloudflare Pages

If you are maintaining an existing Cloudflare Pages deployment using Wrangler and `@hono/vite-cloudflare-pages`, configure `wrangler.toml` in the root of your project with your app name and Cloudflare KV namespace ID:

```toml
name = "saleor-app-hono"
compatibility_date = "2024-01-08"

[[kv_namespaces]]
binding = "saleor_app_apl"
id = "YOUR_KV_ID"
```

> [!TIP]
> If you update `binding` in `kv_namespaces`, you must also update all usages in the app's codebase.

**Important Configuration Notes**:
- Replace `YOUR_KV_ID` with your actual Cloudflare KV namespace ID
- The KV binding will be accessible in your code as `context.env.saleor_app_apl`
- It's safe to commit KV namespace IDs to your repository
- For sensitive data like API keys, use Cloudflare secrets instead of storing them in `wrangler.toml`

Deploy to Cloudflare Pages with Wrangler:
```bash
wrangler pages deploy
```

To migrate an existing Wrangler-based project to `cloudflare.config.ts` and Cloudflare Workers, run `cf migrate`.

## License

BSD-3-Clause
