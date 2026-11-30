import { toCss, type HeroTrack } from "@/components/effects/hero-motion/heroMotionTrack";

const track: HeroTrack = [
  [0, 0.26765, 1],
  [10, 20, 30],
  [0, 1],
];

describe("toCss", () => {
  it("빈 트랙이면 animation과 keyframes가 모두 빈 문자열이다", () => {
    expect(toCss("a", {})).toEqual({ animation: "", keyframes: "" });
  });

  it("시간은 %, 구간 이징은 구간 시작 지점의 animation-timing-function이 된다", () => {
    expect(toCss("a", { r: track }).keyframes).toBe(
      "@keyframes a-r{0%{rotate:10deg;animation-timing-function:linear}" +
        "26.765%{rotate:20deg;animation-timing-function:cubic-bezier(0.45,0,0.55,1)}" +
        "100%{rotate:30deg}}",
    );
  });

  it("트랙마다 6.8초 무한 반복 애니메이션을 만든다", () => {
    expect(toCss("a", { y: track, o: track }).animation).toBe(
      "a-y 6.8s infinite,a-o 6.8s infinite",
    );
  });

  it.each([
    ["x", "translate:10px"],
    ["y", "translate:0 10px"],
    ["s", "scale:10"],
    ["o", "opacity:10"],
  ] as const)("%s 트랙은 %s 선언이 된다", (key, declaration) => {
    expect(toCss("a", { [key]: track }).keyframes).toContain(declaration);
  });

  it("sx와 sy는 scale 하나로 합친다", () => {
    const sy: HeroTrack = [track[0], [1, 2, 3], track[2]];
    const { animation, keyframes } = toCss("a", { sx: track, sy });

    expect(animation).toBe("a-scale 6.8s infinite");
    expect(keyframes).toContain("scale:10 1");
    expect(keyframes).toContain("scale:30 3");
  });

  it("sx만 있으면 세로 배율은 1이다", () => {
    expect(toCss("a", { sx: track }).keyframes).toContain("scale:10 1;");
  });
});
