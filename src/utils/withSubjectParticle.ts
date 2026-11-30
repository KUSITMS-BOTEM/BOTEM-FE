const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const JONGSEONG_COUNT = 28;
const RIEUL_JONGSEONG_INDEX = 8;

// 숫자는 읽는 소리의 받침으로 판별한다: 영(ㅇ)·일(ㄹ)·이·삼(ㅁ)·사·오·육(ㄱ)·칠(ㄹ)·팔(ㄹ)·구
const DIGIT_JONGSEONG = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0];
// 0으로 끝나는 수는 자릿수로 읽는다: 십(ㅂ)·백(ㄱ)·천(ㄴ)·만(ㄴ) (예: S10 → 에스십)
const TRAILING_ZERO_JONGSEONG = [17, 1, 4, 4];

function digitsJongseongIndex(digits: string): number {
  const trailingZeros = digits.length - digits.replace(/0+$/, "").length;
  if (trailingZeros === 0 || trailingZeros === digits.length) {
    return DIGIT_JONGSEONG[Number(digits[digits.length - 1])];
  }
  return TRAILING_ZERO_JONGSEONG[Math.min(trailingZeros, TRAILING_ZERO_JONGSEONG.length) - 1];
}

// 한글·숫자가 아닌 끝글자(영문 등)는 받침 판별이 불가능해 받침 없음(0)으로 본다
function jongseongIndex(name: string): number {
  const trailingDigits = name.match(/\d+$/)?.[0];
  if (trailingDigits) return digitsJongseongIndex(trailingDigits);
  const code = name.charCodeAt(name.length - 1);
  return code >= HANGUL_START && code <= HANGUL_END ? (code - HANGUL_START) % JONGSEONG_COUNT : 0;
}

function hasBatchim(name: string): boolean {
  return jongseongIndex(name) !== 0;
}

export function withSubjectParticle(name: string): string {
  return `${name}${hasBatchim(name) ? "이" : "가"}`;
}

export function withObjectParticle(name: string): string {
  return `${name}${hasBatchim(name) ? "을" : "를"}`;
}

export function withVocativeParticle(name: string): string {
  return `${name}${hasBatchim(name) ? "아" : "야"}`;
}

// ㄹ 받침은 받침이 없을 때처럼 '로'를 붙인다 (예: 연필로)
export function withDirectionalParticle(name: string): string {
  const index = jongseongIndex(name);
  return `${name}${index === 0 || index === RIEUL_JONGSEONG_INDEX ? "로" : "으로"}`;
}
