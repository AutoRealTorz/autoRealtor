import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/lib/test-setup.ts"],
    fileParallelism: false,
    env: {
      DATABASE_URL: process.env.DATABASE_URL ?? "file:./dev.db",
      AUTH_SECRET: process.env.AUTH_SECRET ?? "test-secret-for-vitest",
      NEXT_PUBLIC_DEMO_MODE: "true",
      GONDOVA_SEED_FICTIONAL_AGENTS: "true",
    },
  },
});
