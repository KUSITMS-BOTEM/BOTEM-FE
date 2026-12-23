import { defineConfig, devices } from "@playwright/test";

import "./e2e/stubImageModules";

export default defineConfig({
  testDir: "./e2e",
  // dev 서버는 라우트를 첫 방문 때 컴파일해 CI에선 화면 이동이 기본 5초(테스트 30초)를 넘길 수 있음
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  // CI는 디스코드 알림 요약(.github/scripts/notifyE2eResult.mjs)용 JSON 결과를 함께 남긴다
  reporter: process.env.CI ? [["html"], ["json", { outputFile: "e2e-results.json" }]] : "html",
  use: {
    baseURL: "http://localhost:3100",

    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  webServer: {
    // 로컬 개발 서버(3000)와 겹치지 않는 포트 사용
    command: "pnpm dev --port 3100",
    url: "http://localhost:3100",
    // 실제 백엔드 대신 MSW로 화면 흐름만 검증 (production 빌드에선 무시됨 — src/lib/MswProvider.tsx)
    // 서버 컴포넌트의 Node fetch는 상대 경로를 못 받아 msw/node가 가로채기 전에 Invalid URL로 실패한다(.env가 없는 CI).
    // 목 핸들러는 출처 무관(`*/api/...`)이라 절대 주소면 되고, 연결되지 않는 .test 도메인이라 목에 없는 요청이 운영 백엔드로 나가지 않는다
    env: { NEXT_PUBLIC_MSW_ENABLED: "1", NEXT_PUBLIC_API_BASE_URL: "https://api.botem.test" },
    // 이미 떠 있는 서버는 이 플래그가 켜졌는지 알 수 없어 재사용하지 않음
    reuseExistingServer: false,
  },
});
