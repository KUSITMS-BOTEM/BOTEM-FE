import { defineConfig, devices } from "@playwright/test";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./e2e",
  // dev 서버는 라우트를 첫 방문 때 컴파일해 CI에선 화면 이동이 기본 5초(테스트 30초)를 넘길 수 있음
  timeout: 60_000,
  expect: { timeout: 15_000 },
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  // CI는 디스코드 알림 요약(.github/scripts/notifyE2eResult.mjs)용 JSON 결과를 함께 남긴다
  reporter: process.env.CI ? [["html"], ["json", { outputFile: "e2e-results.json" }]] : "html",
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: "http://localhost:3100",

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    // 로컬 개발 서버(3000)와 겹치지 않는 포트 사용
    command: "pnpm dev --port 3100",
    url: "http://localhost:3100",
    // 실제 백엔드 대신 MSW로 화면 흐름만 검증 (production 빌드에선 무시됨 — src/providers/MswProvider.tsx)
    // 서버 컴포넌트의 Node fetch는 상대 경로를 못 받아 msw/node가 가로채기 전에 Invalid URL로 실패한다(.env가 없는 CI).
    // 목 핸들러는 출처 무관(`*/api/...`)이라 절대 주소면 되고, 연결되지 않는 .test 도메인이라 목에 없는 요청이 운영 백엔드로 나가지 않는다
    env: { NEXT_PUBLIC_MSW_ENABLED: "1", NEXT_PUBLIC_API_BASE_URL: "https://api.botem.test" },
    // 이미 떠 있는 서버는 이 플래그가 켜졌는지 알 수 없어 재사용하지 않음
    reuseExistingServer: false,
  },
});
