"use client";

import Star from "@/assets/images/hero/star.svg?react";
import SquareBlue from "@/assets/images/hero/square-blue.svg?react";
import SquareLime from "@/assets/images/hero/square-lime.svg?react";
import SquarePink from "@/assets/images/hero/square-pink.svg?react";
import { HERO_ANIMATIONS } from "./heroMotionCss";
import type { HeroAnimation } from "./heroMotionTrack";

// 별 모양 반짝임 마스크는 CSS mask-image가 URL을 요구해서 public에 둔다
const GLINT_MASK =
  "[mask-image:url(/hero/star-glint.svg)] [mask-size:100%_100%] [mask-repeat:no-repeat]";

type HeroMarkProps = {
  playing: boolean;
};

export default function HeroMark({ playing }: HeroMarkProps) {
  const play = ({ animation }: HeroAnimation) => (playing ? { animation } : undefined);

  return (
    // Figma 순서: 회전(바깥) → 눌림(안쪽)
    <div
      style={play(HERO_ANIMATIONS.markMove)}
      className="absolute top-[78px] left-[79px] h-30 w-33.25 origin-center">
      <div style={play(HERO_ANIMATIONS.markSquash)} className="absolute inset-0 origin-center">
        <div
          style={play(HERO_ANIMATIONS.star)}
          className="absolute top-0 left-[23.55px] h-30 w-[98.64px] origin-center">
          <Star className="size-full" />
        </div>
        {/* 사각형은 화면축 기준으로 눌리고 -38° 기울어져 있다. rotate-* 유틸은 scale보다 먼저 적용돼 transform으로 기울인다 */}
        <div
          style={play(HERO_ANIMATIONS.squareLime)}
          className="absolute top-[105.43px] left-[107.8px] size-[10.852px] origin-center [transform:rotate(-38deg)]">
          <SquareLime className="size-full" />
        </div>
        <div
          style={play(HERO_ANIMATIONS.squarePink)}
          className="absolute top-[11.4px] left-[116.8px] size-[13.705px] origin-center [transform:rotate(-38deg)]">
          <SquarePink className="size-full" />
        </div>
        <div
          style={play(HERO_ANIMATIONS.squareBlue)}
          className="absolute top-[16.37px] left-[3.99px] size-[19.753px] origin-center [transform:rotate(-38deg)]">
          <SquareBlue className="size-full" />
        </div>
        {playing && (
          <div
            className={`absolute top-0 left-[23.55px] h-30 w-[98.64px] overflow-hidden ${GLINT_MASK}`}>
            <div
              style={play(HERO_ANIMATIONS.glint)}
              className="from-base-gray-0/0 via-base-gray-0/75 to-base-gray-0/0 absolute top-[-50px] left-[-106.55px] h-[220px] w-[46px] origin-center [transform:rotate(-22deg)] bg-linear-to-r"
            />
          </div>
        )}
      </div>
    </div>
  );
}
