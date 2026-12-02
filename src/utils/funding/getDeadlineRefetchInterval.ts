// setInterval 지연은 32비트 정수라 이보다 길면 바로 실행되므로 상한을 둔다. 상한에서 깨면 남은 시간을 다시 계산한다
const MAX_TIMER_DELAY_MS = 2_147_483_647;

// 서버가 마감을 반영한 뒤에 받도록 마감 시각보다 조금 늦게 다시 조회한다
const REFETCH_AFTER_DEADLINE_MS = 1_000;

// 서버 마감 시각은 시간대 표기가 없는 서울 시각이다. 마이크로초(6자리)는 브라우저마다 해석이 달라 밀리초까지만 쓴다
function parseSeoulDateTime(value: string) {
  const match = value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d{1,3})?/);
  return match ? Date.parse(`${match[1]}${match[2] ?? ""}+09:00`) : NaN;
}

// 아직 지나지 않은 마감 시각 중 가장 빠른 때까지 남은 ms. 없으면 false(다시 조회하지 않음)
export function getDeadlineRefetchInterval(
  deadlines: (string | null)[],
  now = Date.now(),
): number | false {
  const remainings = deadlines
    .filter((deadline): deadline is string => deadline !== null)
    .map(deadline => parseSeoulDateTime(deadline) - now)
    .filter(remaining => remaining > 0);
  if (remainings.length === 0) return false;
  return Math.min(Math.min(...remainings) + REFETCH_AFTER_DEADLINE_MS, MAX_TIMER_DELAY_MS);
}

export function hasPassedDeadline(deadlines: (string | null)[], now = Date.now()) {
  return deadlines.some(deadline => deadline !== null && parseSeoulDateTime(deadline) <= now);
}

// 폴링 간격과 마감 재조회 간격 중 먼저 오는 쪽. 둘 다 false면 false
export function shorterRefetchInterval(a: number | false, b: number | false): number | false {
  if (a === false) return b;
  if (b === false) return a;
  return Math.min(a, b);
}
