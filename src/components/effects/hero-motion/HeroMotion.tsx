"use client";

import FloorShadow from "@/assets/images/hero/floor-shadow.svg?react";
import HeroConfetti from "./HeroConfetti";
import HeroMark from "./HeroMark";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/utils/cn";
import { HERO_ANIMATIONS, HERO_BURST, HERO_KEYFRAMES, HERO_SNOW } from "./heroMotionCss";

const { floorShadow, popRing, popRing2, ballMove, ballSquash } = HERO_ANIMATIONS;
const { sparkle1, sparkle2, sparkle3 } = HERO_ANIMATIONS;

const SPARKLES = [
  { animation: sparkle1.animation, position: "top-[60px] left-[222px]" },
  { animation: sparkle2.animation, position: "top-[90px] left-[66px]" },
  { animation: sparkle3.animation, position: "top-[184px] left-[206px]" },
];

type HeroMotionProps = {
  className?: string;
};

// 마크·공·링·컨페티가 영역 정중앙에 오도록 Figma의 시각 보정(별 중심이 영역 중앙보다 8px 왼쪽, 16px 위)을 되돌려 translate-x-2·translate-y-4로 민다
export default function HeroMotion({ className }: HeroMotionProps) {
  // 서버에서는 줄이는 쪽으로 본다. 모션 감소 사용자에게 애니메이션이 먼저 재생되지 않게 한다
  const playing = !useMediaQuery("(prefers-reduced-motion: reduce)", true);

  return (
    // 공이 Title 바로 밑에서 떨어지기 시작하도록 위쪽만 클리핑을 푼다 (좌우·아래는 그대로 자른다)
    // clip-path는 보이는 것만 자르고 스크롤 영역은 그대로라, 좌우로 튀는 컨페티가 페이지 가로 스크롤을 만들지 않도록 overflow-x-clip을 함께 건다
    <div
      aria-hidden
      className={cn(
        "relative h-77 w-80 shrink-0 overflow-x-clip [clip-path:inset(-100vh_0_0_0)]",
        className,
      )}>
      {playing && (
        <>
          <style>{HERO_KEYFRAMES}</style>
          <div className="absolute inset-0 overflow-hidden">
            {HERO_SNOW.map((confetti, index) => (
              <HeroConfetti key={index} {...confetti} />
            ))}
          </div>
        </>
      )}
      <div className="absolute inset-0 translate-x-2 translate-y-4">
        {playing && (
          <>
            <div
              style={{ animation: floorShadow.animation }}
              className="absolute top-[255px] left-[110px] h-3.5 w-21 origin-center">
              <FloorShadow className="absolute -top-2 -left-2 h-7.5 w-25" />
            </div>
            <div
              style={{ animation: popRing.animation }}
              className="border-base-orange-500 absolute top-[106px] left-[120px] size-16 rounded-full border-3"
            />
            <div
              style={{ animation: popRing2.animation }}
              className="border-base-orange-500 absolute top-[106px] left-[120px] size-16 rounded-full border-2"
            />
          </>
        )}
        <HeroMark playing={playing} />
        {playing && (
          <>
            {SPARKLES.map(({ animation, position }) => (
              <div
                key={position}
                style={{ animation }}
                className={cn(
                  "bg-base-orange-300 absolute size-5 origin-center [clip-path:polygon(50%_0,61.31%_38.69%,100%_50%,61.31%_61.31%,50%_100%,38.69%_61.31%,0_50%,38.69%_38.69%)]",
                  position,
                )}
              />
            ))}
            {HERO_BURST.map((confetti, index) => (
              <HeroConfetti key={index} {...confetti} />
            ))}
            {/* Figma 순서: 이동·회전(바깥) → 눌림(안쪽) */}
            <div
              style={{ animation: ballMove.animation }}
              className="absolute top-[214px] left-[128px] size-12 origin-center">
              <div
                style={{ animation: ballSquash.animation }}
                className="bg-base-orange-500 size-full origin-center rounded-full"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
