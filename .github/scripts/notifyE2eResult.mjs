// E2E 결과(playwright.config.ts의 CI용 JSON 리포터 출력)를 Actions 요약과 디스코드로 보낸다.
// 형식은 ci.yml의 단위 테스트 알림과 맞춘다. Playwright 이미지에 jq가 없을 수 있어 Node로 만든다.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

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
  COMMENT_FILE,
  MISSING_SHARDS,
} = process.env;

const MAX_LISTED = 5;
const COLOR = { success: 2067276, flaky: 16776960, failure: 15158332, skipped: 16750848 };

// typecheck 실패 등으로 E2E가 돌지 않았으면 결과 파일이 없다
const report = existsSync(RESULTS_FILE) ? JSON.parse(readFileSync(RESULTS_FILE, "utf8")) : null;
const stats = report?.stats ?? { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };

const STATUS_LABEL = {
  expected: "✅ 통과",
  unexpected: "❌ 실패",
  flaky: "🔁 재시도 후 통과",
  skipped: "⏭️ 건너뜀",
};

// 스펙(테스트 하나)마다 파일·제목·상태와 마지막 시도의 걸린 시간을 모은다
const collectRows = (suites, rows = []) => {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        rows.push({
          name: `${spec.file} › ${spec.title}`,
          file: spec.file,
          title: spec.title,
          status: test.status,
          seconds: ((test.results?.at(-1)?.duration ?? 0) / 1000).toFixed(1),
        });
      }
    }
    collectRows(suite.suites, rows);
  }
  return rows;
};

const listSpecs = specs => {
  const shown = specs.slice(0, MAX_LISTED).map(spec => `• ${spec}`);
  if (specs.length > MAX_LISTED) shown.push(`외 ${specs.length - MAX_LISTED}건`);
  return shown.join("\n");
};

const rows = collectRows(report?.suites);
const failed = rows.filter(row => row.status === "unexpected").map(row => row.name);
const flaky = rows.filter(row => row.status === "flaky").map(row => row.name);

let status;
let color;
if (E2E_OUTCOME === "success") {
  status = flaky.length > 0 ? `✅ E2E 통과 (재시도 후 통과 ${flaky.length}건)` : "✅ E2E 통과";
  color = flaky.length > 0 ? COLOR.flaky : COLOR.success;
} else if (E2E_OUTCOME === "failure" && report) {
  // 샤드 job은 설치·타입 검사 실패도 failure라, 리포트 유무로 실행 여부를 가른다
  status = "❌ E2E 실패";
  color = COLOR.failure;
} else {
  status = "⚠️ E2E 실행 못 함 (설치·타입 검사 등 이전 단계 실패)";
  color = COLOR.skipped;
}

// 일부 샤드만 죽으면 남은 결과만으로는 "실패 0건"처럼 보인다. 전부 죽은 경우는 위의 "실행 못 함"이 맡는다
const missingShards = report ? Number(MISSING_SHARDS ?? 0) : 0;
const missingNote = `샤드 ${missingShards}개 실행 못 함 — 아래 수치는 불완전`;
if (missingShards > 0) {
  status = `❌ E2E 실패 (${missingNote})`;
  color = COLOR.failure;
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
    value: `[GitHub Actions에서 보기](${RUN_URL}) · 테스트별 결과는 Summary, 상세 리포트는 Artifacts의 playwright-report`,
    inline: false,
  },
];

// 같은 내용을 Actions 요약과 PR 코멘트 파일(COMMENT_FILE)에 함께 쓴다
{
  const summary = [`### 🎭 ${status}`, `- 테스트: ${counts}`, `- [실행 로그](${RUN_URL})`];
  if (failed.length > 0) summary.push("- 실패한 테스트:", ...failed.map(spec => `  - ${spec}`));
  if (flaky.length > 0) summary.push("- 재시도 후 통과:", ...flaky.map(spec => `  - ${spec}`));
  if (rows.length > 0) {
    const cell = text => String(text).replaceAll("|", "\\|");
    summary.push(
      "",
      "| 파일 | 테스트 | 결과 | 시간(초) |",
      "| --- | --- | --- | ---: |",
      ...rows.map(
        row =>
          `| ${cell(row.file)} | ${cell(row.title)} | ${STATUS_LABEL[row.status] ?? row.status} | ${row.seconds} |`,
      ),
      "",
      "상세 리포트(단계별 로그·실패 스크린샷·trace)는 이 실행의 Artifacts에서 `playwright-report`를 받아 `npx playwright show-report <압축 푼 폴더>`로 연다.",
    );
  }
  const markdown = `${summary.join("\n")}\n`;
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, markdown);
  if (COMMENT_FILE) writeFileSync(COMMENT_FILE, markdown);
}

if (!DISCORD_WEBHOOK_URL) {
  console.log("웹훅 secret이 없어 디스코드 알림을 건너뜁니다");
  process.exit(0);
}

// Dependabot 알림(BOT_NAME 없음)은 디스코드 문구만 쿠리만쥬 말투로 바꾼다. 요약·PR 코멘트는 그대로다
const t = (normal, kurimanju) => (BOT_NAME ? normal : kurimanju);
const discordStatus = t(
  status,
  status
    .replace(/^✅ E2E 통과 \(재시도 후 통과 (\d+)건\)/, "✅ E2E 통과, 다시 맛보니 $1건도 괜찮군.")
    .replace(/^✅ E2E 통과$/, "✅ E2E 통과, 하~ 술술 넘어가는군.")
    .replace(/^❌ E2E 실패/, "❌ E2E 실패, 어째 맛이 이상하군.")
    .replace(/^⚠️ E2E 실행 못 함/, "⚠️ E2E 실행 못 함, 상 차리기도 전에 일이 꼬였군."),
);
const fieldNames = {
  "🌿 브랜치": "🌿 오늘의 자리",
  "👤 실행한 사람": "👤 잔을 든 사람",
  "🧪 테스트": "🧪 전체 시식 결과",
  "❌ 실패한 테스트": "❌ 맛이 간 안주",
  "🔁 재시도 후 통과": "🔁 다시 맛본 결과",
  "🔗 실행 로그": "🔗 주방 기록",
};

const response = await fetch(DISCORD_WEBHOOK_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    username: BOT_NAME || undefined,
    content: `📢 **[FE] ${discordStatus}**`,
    embeds: [
      {
        title,
        url: link,
        color,
        fields: fields.map(field => ({
          ...field,
          name: t(field.name, fieldNames[field.name] ?? field.name),
        })),
        footer: {
          text: t("BOTEM Frontend 💰 E2E", "BOTEM Frontend 💰 하~ 한 상 잘 차렸는지 보자고."),
        },
      },
    ],
  }),
});

if (!response.ok) {
  console.error(`디스코드 알림 전송 실패: ${response.status} ${await response.text()}`);
  process.exit(1);
}
