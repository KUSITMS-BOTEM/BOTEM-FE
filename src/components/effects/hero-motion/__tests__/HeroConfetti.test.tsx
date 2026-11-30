import { render } from "@testing-library/react";

import HeroConfetti from "@/components/effects/hero-motion/HeroConfetti";
import type { HeroParticle } from "@/components/effects/hero-motion/heroMotionTrack";

const base: HeroParticle = { k: "circle", c: "orange", p: "top-2 left-3 size-4" };
const move = { animation: "move-x 6.8s infinite", keyframes: "" };
const body = { animation: "body-y 6.8s infinite", keyframes: "" };

const renderConfetti = (particle: HeroParticle = base) => {
  const { container } = render(<HeroConfetti particle={particle} move={move} body={body} />);
  const root = container.firstElementChild as HTMLElement;
  const inner = root.firstElementChild as HTMLElement;
  return { root, inner, bit: inner.firstElementChild as HTMLElement };
};

describe("HeroConfetti", () => {
  it("위치 클래스 p가 절대 위치 래퍼에 적용된다", () => {
    const { root } = renderConfetti();

    expect(root).toHaveClass("absolute", "top-2", "left-3", "size-4");
  });

  it("가로 이동은 바깥, 나머지 애니메이션은 안쪽 요소에 걸린다", () => {
    const { root, inner } = renderConfetti();

    expect(root.style.animation).toContain("move-x");
    expect(inner.style.animation).toContain("body-y");
  });

  it("kind=star이면 clip-path가 걸리고 둥근 모양은 아니다", () => {
    const { bit } = renderConfetti({ ...base, k: "star" });

    expect(bit.className).toContain("clip-path");
    expect(bit).not.toHaveClass("rounded-full");
  });

  it("kind=circle이면 둥근 모양에 75% 불투명도가 걸린다", () => {
    expect(renderConfetti().bit).toHaveClass("rounded-full", "opacity-75");
  });

  it("kind=bar이면 작은 둥근 모서리만 있고 불투명도는 걸리지 않는다", () => {
    const { bit } = renderConfetti({ ...base, k: "bar" });

    expect(bit).toHaveClass("rounded-xs");
    expect(bit).not.toHaveClass("opacity-75");
  });

  it.each(["orange", "blue", "lime", "pink"] as const)(
    "color=%s이면 해당 배경색 클래스가 적용된다",
    c => {
      expect(renderConfetti({ ...base, c }).bit).toHaveClass(`bg-base-${c}-500`, "size-full");
    },
  );
});
