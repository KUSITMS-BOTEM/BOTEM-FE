// GitHub 러너는 실행마다 CPU가 달라, 측정 전에 그 러너의 benchmarkIndex를 재고 CPU 감속 배율을 정한다.
// 사용: node .github/scripts/calibrateLighthouseCpu.mjs <lhci 설정> <배율을 넣어 저장할 경로> [샤드 "1/3"]
import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// 로컬 맥에서 Lighthouse 기본값(4배)으로 잰 조건에 맞춘다. 근거: docs/decisions/lighthouse_ci_cpu_calibration_per_run.md
const REFERENCE_BENCHMARK_INDEX = 4600;
const REFERENCE_MULTIPLIER = 4;
const RESULT_DIR = ".lighthouseci";

const [configPath, outputPath, shard] = process.argv.slice(2);
if (!configPath || !outputPath) throw new Error("설정 경로와 저장할 경로를 넘겨야 한다");

const config = JSON.parse(readFileSync(configPath, "utf8"));
const { startServerCommand, startServerReadyPattern, url } = config.ci.collect;

// 첫 측정은 기동 직후라 낮게 튀기도 해 5회 중앙값을 쓴다. 이 결과는 본 측정(lhci collect)이 시작할 때 지워진다
const calibration = {
  startServerCommand,
  startServerReadyPattern,
  url: [new URL("/", url[0]).href],
  numberOfRuns: 5,
  settings: { onlyCategories: ["seo"] },
};
writeFileSync(outputPath, JSON.stringify({ ci: { collect: calibration } }));
execFileSync("pnpm", ["exec", "lhci", "collect", `--config=${outputPath}`], { stdio: "inherit" });

const indexes = readdirSync(RESULT_DIR)
  .filter(file => file.startsWith("lhr-") && file.endsWith(".json"))
  .map(file => JSON.parse(readFileSync(`${RESULT_DIR}/${file}`, "utf8")).environment.benchmarkIndex)
  .sort((a, b) => a - b);
const benchmarkIndex = indexes[Math.floor(indexes.length / 2)];
if (!benchmarkIndex) throw new Error("benchmarkIndex를 읽지 못했다");

const scaled = (REFERENCE_MULTIPLIER * benchmarkIndex) / REFERENCE_BENCHMARK_INDEX;
// 1보다 작으면 실제보다 빠른 CPU로 계산하게 된다
const cpuSlowdownMultiplier = Math.max(1, Number(scaled.toFixed(2)));

config.ci.collect.settings = {
  ...config.ci.collect.settings,
  throttling: { ...config.ci.collect.settings?.throttling, cpuSlowdownMultiplier },
};
// 샤드를 넘기면 그 몫의 URL만 잰다. 번갈아 나눠 job마다 개수를 고르게 한다
if (shard) {
  const [index, total] = shard.split("/").map(Number);
  config.ci.collect.url = url.filter((_, i) => i % total === index - 1);
  if (!config.ci.collect.url.length) throw new Error(`샤드 ${shard}에 잴 URL이 없다`);
}
writeFileSync(outputPath, JSON.stringify(config, null, 2));

const note = `CPU 지표 ${benchmarkIndex} → 감속 ${cpuSlowdownMultiplier}배`;
console.log(`${note} (5회: ${indexes.join(", ")})`);
if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, `LH_CPU_NOTE=${note}\n`);
