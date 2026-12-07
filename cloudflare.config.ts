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
