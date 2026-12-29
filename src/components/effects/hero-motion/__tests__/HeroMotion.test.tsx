import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";

import HeroMotion from "@/components/effects/hero-motion/HeroMotion";
import { BURST_CONFETTI, SNOW_CONFETTI } from "@/components/effects/hero-motion/heroMotionData";
import { mockReducedMotion } from "@/__tests__/mockReducedMotion";

afterEach(() => vi.unstubAllGlobals());

// 컨페티 조각과 공은 배경색 + size-full을 함께 가진다. 공(rounded-full, opacity-75 없음)은 1개
const CONFETTI_BIT = '[class*="bg-base-"][class*="size-full"]';
const RING = ".rounded-full.border-3, .rounded-full.border-2";
const GLINT = '[class*="star-glint"]';

describe("HeroMotion", () => {
  it("루트가 aria-hidden이다", () => {
    const { container } = render(<HeroMotion />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("className prop이 루트에 병합된다", () => {
    const { container } = render(<HeroMotion className="custom-hero" />);

    expect(container.firstElementChild).toHaveClass("custom-hero", "relative");
  });

  it("모션 감소가 꺼져 있으면 눈·폭죽 컨페티가 데이터 개수만큼 렌더된다", () => {
    mockReducedMotion(false);
    const { container } = render(<HeroMotion />);

    const total = SNOW_CONFETTI.length + BURST_CONFETTI.length;
    expect(container.querySelectorAll(CONFETTI_BIT)).toHaveLength(total + 1);
  });

  it("모션 감소가 꺼져 있으면 팝 링 2개가 있다", () => {
    mockReducedMotion(false);
    const { container } = render(<HeroMotion />);

    expect(container.querySelectorAll(RING)).toHaveLength(2);
  });

  it("요소가 참조하는 애니메이션의 @keyframes가 모두 선언된다", () => {
    mockReducedMotion(false);
    const { container } = render(<HeroMotion />);

    const css = container.querySelector("style")?.textContent ?? "";
    const names = [...container.querySelectorAll<HTMLElement>("[style]")].flatMap(
      element => element.style.animation.match(/hero-[\w-]+/g) ?? [],
    );
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(css).toContain(`@keyframes ${name}{`);
  });

  it("모션 감소가 켜져 있으면 컨페티·링·반짝임·애니메이션 없이 마크만 남는다", () => {
    mockReducedMotion(true);
    const { container } = render(<HeroMotion />);

    expect(container.querySelectorAll(CONFETTI_BIT)).toHaveLength(0);
    expect(container.querySelectorAll(RING)).toHaveLength(0);
    expect(container.querySelector(GLINT)).not.toBeInTheDocument();
    expect(container.querySelector("style, [style*='animation']")).not.toBeInTheDocument();
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("서버 렌더에서는 설정을 알 수 없어 애니메이션 없이 그린다", () => {
    mockReducedMotion(false);

    expect(renderToString(<HeroMotion />)).not.toContain("<style");
  });
});
