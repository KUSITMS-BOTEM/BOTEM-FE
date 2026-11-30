// E2E 결과(playwright.config.ts의 CI용 JSON 리포터 출력)를 Actions 요약과 디스코드로 보낸다.
// 형식은 ci.yml의 단위 테스트 알림과 맞춘다. Playwright 이미지에 jq가 없을 수 있어 Node로 만든다.
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const {
  RESULTS_FILE = "e2e-results.json",
  E2E_OUTCOME,
  DISCORD_WEBHOOK_URL,
  BOT_NAME,
  EVENT_NAME,
  PR_TITLE,
  PR_URL,
  HEAD_BRANCH,
  ACTOR,
  RUN_URL,
  GITHUB_STEP_SUMMARY,
} = process.env;

const MAX_LISTED = 5;
const COLOR = { success: 2067276, flaky: 16776960, failure: 15158332, skipped: 16750848 };

// typecheck 실패 등으로 E2E가 돌지 않았으면 결과 파일이 없다
const report = existsSync(RESULTS_FILE) ? JSON.parse(readFileSync(RESULTS_FILE, "utf8")) : null;
const stats = report?.stats ?? { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };

const collectSpecs = (suites, status, found = []) => {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      if (spec.tests.some(test => test.status === status))
        found.push(`${spec.file} › ${spec.title}`);
    }
    collectSpecs(suite.suites, status, found);
  }
  return found;
};

const listSpecs = specs => {
  const shown = specs.slice(0, MAX_LISTED).map(spec => `• ${spec}`);
  if (specs.length > MAX_LISTED) shown.push(`외 ${specs.length - MAX_LISTED}건`);
  return shown.join("\n");
};

const failed = collectSpecs(report?.suites, "unexpected");
// CI는 실패 시 재시도하므로, 재시도로 통과한 간헐 실패도 드러나게 따로 보여준다
const flaky = collectSpecs(report?.suites, "flaky");

let status;
let color;
if (E2E_OUTCOME === "success") {
  status = flaky.length > 0 ? `✅ E2E 통과 (재시도 후 통과 ${flaky.length}건)` : "✅ E2E 통과";
  color = flaky.length > 0 ? COLOR.flaky : COLOR.success;
} else if (E2E_OUTCOME === "failure") {
  status = "❌ E2E 실패";
  color = COLOR.failure;
} else {
  status = "⚠️ E2E 실행 못 함 (설치·타입 검사 등 이전 단계 실패)";
  color = COLOR.skipped;
}

const total = stats.expected + stats.unexpected + stats.flaky + stats.skipped;
const counts = report
  ? `${stats.expected + stats.flaky}/${total} 통과 · 실패 ${stats.unexpected} · 재시도 후 통과 ${stats.flaky} · 건너뜀 ${stats.skipped}`
  : "-";
const isPullRequest = EVENT_NAME === "pull_request";
const title = isPullRequest ? PR_TITLE : `${HEAD_BRANCH} 브랜치 E2E`;
const link = isPullRequest ? PR_URL : RUN_URL;

const fields = [
  { name: "🌿 브랜치", value: `\`${HEAD_BRANCH}\``, inline: true },
  { name: "👤 실행한 사람", value: ACTOR, inline: true },
  { name: "🧪 테스트", value: counts, inline: false },
  ...(failed.length > 0
    ? [{ name: "❌ 실패한 테스트", value: listSpecs(failed), inline: false }]
    : []),
  ...(flaky.length > 0
    ? [{ name: "🔁 재시도 후 통과", value: listSpecs(flaky), inline: false }]
    : []),
  {
    name: "🔗 실행 로그",
    value: `[GitHub Actions에서 보기](${RUN_URL})${failed.length > 0 ? " · 실패 리포트는 Artifacts에서 받기" : ""}`,
    inline: false,
  },
];

if (GITHUB_STEP_SUMMARY) {
  const summary = [`### ${status}`, `- 테스트: ${counts}`];
  if (failed.length > 0) summary.push("- 실패한 테스트:", ...failed.map(spec => `  - ${spec}`));
  if (flaky.length > 0) summary.push("- 재시도 후 통과:", ...flaky.map(spec => `  - ${spec}`));
  appendFileSync(GITHUB_STEP_SUMMARY, `${summary.join("\n")}\n`);
}

if (!DISCORD_WEBHOOK_URL) {
  console.log("웹훅 secret이 없어 디스코드 알림을 건너뜁니다");
  process.exit(0);
}

const response = await fetch(DISCORD_WEBHOOK_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    username: BOT_NAME,
    content: `📢 **[FE] ${status}**`,
    embeds: [{ title, url: link, color, fields, footer: { text: "BOTEM Frontend 💰 E2E" } }],
  }),
});

if (!response.ok) {
  console.error(`디스코드 알림 전송 실패: ${response.status} ${await response.text()}`);
  process.exit(1);
}
