import {
  HERO_ANIMATIONS,
  HERO_BURST,
  HERO_KEYFRAMES,
  HERO_SNOW,
} from "@/components/effects/hero-motion/heroMotionCss";
import { BURST_CONFETTI, SNOW_CONFETTI } from "@/components/effects/hero-motion/heroMotionData";

const confetti = [...HERO_SNOW, ...HERO_BURST];
const animations = [
  ...Object.values(HERO_ANIMATIONS),
  ...confetti.flatMap(({ move, body }) => [move, body]),
];
const rules = animations.flatMap(({ keyframes }) => keyframes.split("@keyframes ").slice(1));

describe("heroMotionCss", () => {
  it("눈·폭죽 목록이 원본 데이터와 개수와 순서가 같다", () => {
    expect(HERO_SNOW.map(({ particle }) => particle)).toEqual(SNOW_CONFETTI);
    expect(HERO_BURST.map(({ particle }) => particle)).toEqual(BURST_CONFETTI);
  });

  it("컨페티의 바깥 요소에는 가로 이동만 들어간다", () => {
    for (const { move } of confetti) {
      expect(move.animation).toMatch(/^hero-[\w-]+-move-x 6\.8s infinite$/);
    }
  });

  it("컨페티의 안쪽 요소에는 세로 이동이 들어가고 가로 이동은 없다", () => {
    for (const { body } of confetti) {
      expect(body.animation).toContain("-body-y ");
      expect(body.animation).not.toContain("-body-x ");
    }
  });

  it("크기 값이 없는 눈 컨페티는 크기 애니메이션을 만들지 않는다", () => {
    for (const { particle, body } of HERO_SNOW) {
      expect(particle.s).toBeUndefined();
      expect(body.animation).not.toContain("-body-s ");
    }
  });

  it.each(["mark", "ball"] as const)(
    "%s은 이동·회전·투명도와 눌림이 서로 다른 애니메이션이다",
    name => {
      const move = HERO_ANIMATIONS[`${name}Move`].keyframes;
      const squash = HERO_ANIMATIONS[`${name}Squash`].keyframes;

      expect(move).toContain("rotate:");
      expect(move).toContain("opacity:");
      expect(move).not.toContain("{scale:");
      expect(squash).toContain("{scale:");
      expect(squash).not.toContain("rotate:");
      expect(squash).not.toContain("opacity:");
    },
  );

  it("전체 style 문자열에 모든 애니메이션의 keyframes가 들어 있다", () => {
    for (const { keyframes } of animations) expect(HERO_KEYFRAMES).toContain(keyframes);
  });

  it("@keyframes 이름이 겹치지 않는다", () => {
    const names = rules.map(rule => rule.slice(0, rule.indexOf("{")));

    expect(new Set(names).size).toBe(names.length);
  });

  it("지점이 겹치지 않고 시간 순서대로다 (겹치면 앞 지점이 덮여 사라진다)", () => {
    for (const rule of rules) {
      const stops = [...rule.matchAll(/([\d.]+)%\{/g)].map(match => Number(match[1]));

      expect(stops).toEqual([...new Set(stops)].sort((a, b) => a - b));
    }
  });
});
