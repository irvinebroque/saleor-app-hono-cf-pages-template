import { cloudflare } from "@cloudflare/vite-plugin";
import reactPlugin from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    cloudflare(),
    ...reactPlugin().map((plugin) => ({
      ...plugin,
      apply: "build" as const,
      applyToEnvironment(environment: { name: string }) {
        return environment.name === "client";
      },
    })),
  ],
  environments: {
    ssr: {
      esbuild: {
        jsx: "automatic",
        jsxImportSource: "hono/jsx",
      },
    },
    client: {
      esbuild: {
        jsx: "automatic",
        jsxImportSource: "react",
      },
      build: {
        rollupOptions: {
          input: "./client/index.tsx",
          output: {
            entryFileNames: "static/client.js",
          },
        },
      },
    },
  },
  server: {
    port: 3000,
  },
});
