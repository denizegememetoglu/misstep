import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: "e2e",
  timeout: 240_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results/artifacts",
  use: { baseURL: `http://127.0.0.1:${PORT}/`, trace: "off", ...devices[process.env.E2E_BROWSER === "firefox" ? "Desktop Firefox" : "Desktop Chrome"] },
  webServer: {
    // Build with base "/" so the preview serves from the root.
    command: `BASE_PATH=/ npm run build && npx vite preview --bypass-lock --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
