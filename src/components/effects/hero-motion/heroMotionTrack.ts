import { HERO_EASES } from "./heroMotionData";

/** [시간 0~1 비율, 값, 구간별 HERO_EASES 인덱스(값 개수 - 1)] */
export type HeroTrack = readonly [times: number[], values: number[], eases: number[]];

/** x·y는 px, r은 deg, s·sx·sy는 배율, o는 opacity */
export type HeroTrackSet = Partial<Record<"x" | "y" | "r" | "s" | "sx" | "sy" | "o", HeroTrack>>;

export type HeroParticle = {
  k: "star" | "circle" | "bar";
  c: "orange" | "blue" | "lime" | "pink";
  /** 위치·크기 Tailwind 클래스 */
  p: string;
} & Pick<HeroTrackSet, "x" | "y" | "r" | "s" | "o">;

export type HeroAnimation = {
  /** style의 animation 값 */
  animation: string;
  /** animation이 가리키는 @keyframes 선언 */
  keyframes: string;
};

export const HERO_DURATION = 6.8;

const CSS_PROPERTY = {
  x: ["translate", (value: number) => `${value}px`],
  y: ["translate", (value: number) => `0 ${value}px`],
  r: ["rotate", (value: number) => `${value}deg`],
  s: ["scale", (value: number) => `${value}`],
  o: ["opacity", (value: number) => `${value}`],
} as const;

type CssTrack = {
  key: string;
  property: string;
  track: HeroTrack;
  values: string[];
};

const toEasing = (index: number) => {
  const ease = HERO_EASES[index];
  return ease === "linear" ? ease : `cubic-bezier(${ease.join(",")})`;
};

const toKeyframes = (name: string, { property, track: [times, , eases], values }: CssTrack) => {
  const stops = values.map((value, index) => {
    // 이징은 이 지점에서 다음 지점까지의 구간에 적용된다
    const easing =
      index < eases.length ? `;animation-timing-function:${toEasing(eases[index])}` : "";
    return `${Number((times[index] * 100).toFixed(3))}%{${property}:${value}${easing}}`;
  });
  return `@keyframes ${name}{${stops.join("")}}`;
};

/**
 * 트랙 묶음을 CSS 애니메이션으로 바꾼다. name은 문서 전체에서 겹치지 않아야 한다.
 * x와 y는 둘 다 translate를 써서 한 요소에 함께 넣을 수 없고, sx와 sy는 타이밍이 같아야 한다
 */
export function toCss(name: string, { sx, sy, ...tracks }: HeroTrackSet): HeroAnimation {
  const cssTracks: CssTrack[] = (
    Object.entries(tracks) as [keyof typeof CSS_PROPERTY, HeroTrack][]
  ).flatMap(([key, track]) => {
    // 입자는 없는 트랙을 undefined로 넘긴다
    if (!track) return [];
    const [property, format] = CSS_PROPERTY[key];
    return { key, property, track, values: track[1].map(format) };
  });

  const scale = sx ?? sy;
  if (scale) {
    const values = scale[1].map((_, index) => `${sx?.[1][index] ?? 1} ${sy?.[1][index] ?? 1}`);
    cssTracks.push({ key: "scale", property: "scale", track: scale, values });
  }

  return {
    animation: cssTracks.map(({ key }) => `${name}-${key} ${HERO_DURATION}s infinite`).join(","),
    keyframes: cssTracks.map(track => toKeyframes(`${name}-${track.key}`, track)).join(""),
  };
}
