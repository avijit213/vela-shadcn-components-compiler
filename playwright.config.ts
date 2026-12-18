import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e/specs",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:5701",
    headless: true,
  },
  webServer: [
    {
      command: "pnpm -C e2e/app dev --port 5701",
      url: "http://localhost:5701",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "pnpm -C examples/dashboard dev --port 5702",
      url: "http://localhost:5702",
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
