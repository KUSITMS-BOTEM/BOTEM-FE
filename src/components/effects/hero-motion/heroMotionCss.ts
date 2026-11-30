import { BURST_CONFETTI, HERO_TRACKS, SNOW_CONFETTI } from "./heroMotionData";
import { toCss, type HeroAnimation, type HeroParticle } from "./heroMotionTrack";

export type HeroParticleAnimation = {
  particle: HeroParticle;
  /** 가로 이동은 세로 이동과 타이밍이 달라 바깥 요소에 따로 건다 */
  move: HeroAnimation;
  body: HeroAnimation;
};

const toParticle = (name: string, particle: HeroParticle): HeroParticleAnimation => {
  const { x, y, r, s, o } = particle;
  return {
    particle,
    move: toCss(`${name}-move`, { x }),
    body: toCss(`${name}-body`, { y, r, s, o }),
  };
};

export const HERO_SNOW = SNOW_CONFETTI.map((particle, index) =>
  toParticle(`hero-snow-${index}`, particle),
);
export const HERO_BURST = BURST_CONFETTI.map((particle, index) =>
  toParticle(`hero-burst-${index}`, particle),
);

const { mark, ball, floorShadow, popRing, popRing2, star, glint } = HERO_TRACKS;
const { squareLime, squarePink, squareBlue, sparkle1, sparkle2, sparkle3 } = HERO_TRACKS;

// 마크와 공은 이동·회전(바깥)과 눌림(안쪽)을 다른 요소에 건다
export const HERO_ANIMATIONS = {
  floorShadow: toCss("hero-floor-shadow", floorShadow),
  popRing: toCss("hero-pop-ring", popRing),
  popRing2: toCss("hero-pop-ring-2", popRing2),
  markMove: toCss("hero-mark-move", { r: mark.r, o: mark.o }),
  markSquash: toCss("hero-mark-squash", { sx: mark.sx, sy: mark.sy }),
  star: toCss("hero-star", star),
  squareLime: toCss("hero-square-lime", squareLime),
  squarePink: toCss("hero-square-pink", squarePink),
  squareBlue: toCss("hero-square-blue", squareBlue),
  glint: toCss("hero-glint", glint),
  sparkle1: toCss("hero-sparkle-1", sparkle1),
  sparkle2: toCss("hero-sparkle-2", sparkle2),
  sparkle3: toCss("hero-sparkle-3", sparkle3),
  ballMove: toCss("hero-ball-move", { y: ball.y, r: ball.r, o: ball.o }),
  ballSquash: toCss("hero-ball-squash", { sx: ball.sx, sy: ball.sy }),
};

export const HERO_KEYFRAMES = [
  ...Object.values(HERO_ANIMATIONS),
  ...[...HERO_SNOW, ...HERO_BURST].flatMap(({ move, body }) => [move, body]),
]
  .map(({ keyframes }) => keyframes)
  .join("");
