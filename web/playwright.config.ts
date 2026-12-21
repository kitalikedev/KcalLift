import fs from "node:fs";
import { defineConfig } from "@playwright/test";

const SYSTEM_CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const useSystemChrome =
  process.platform === "darwin" && fs.existsSync(SYSTEM_CHROME);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
    ...(useSystemChrome ? { channel: "chrome" } : {}),
  },
  webServer: {
    command: "pnpm start -p 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
