import ConfettiBit from "@/components/effects/ConfettiBit";
import { cn } from "@/utils/cn";
import type { HeroParticleAnimation } from "./heroMotionCss";
import type { HeroParticle } from "./heroMotionTrack";

const COLOR: Record<HeroParticle["c"], string> = {
  orange: "bg-base-orange-500",
  blue: "bg-base-blue-500",
  lime: "bg-base-lime-500",
  pink: "bg-base-pink-500",
};

type HeroConfettiProps = HeroParticleAnimation;

export default function HeroConfetti({ particle, move, body }: HeroConfettiProps) {
  const { k, c, p } = particle;

  return (
    <div className={cn("absolute", p)} style={{ animation: move.animation }}>
      <div className="size-full origin-center" style={{ animation: body.animation }}>
        <ConfettiBit kind={k} className={cn("size-full", COLOR[c])} />
      </div>
    </div>
  );
}
