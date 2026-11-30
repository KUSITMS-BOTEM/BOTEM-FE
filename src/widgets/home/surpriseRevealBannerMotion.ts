import type { Easing, Transition } from "framer-motion";

const FIGMA_SPRING: Easing = t =>
  1 - Math.exp(-t * 7.6657) * (Math.cos(t * 6.7605) + 1.1339 * Math.sin(t * 6.7605));

export const CARD_BANNER_MOTION = {
  slot: {
    initial: { height: 0 },
    animate: { height: "auto" },
    transition: { delay: 0.2, duration: 0.6, ease: FIGMA_SPRING } satisfies Transition,
  },
  card: {
    initial: { opacity: 0, y: -40 },
    animate: { opacity: 1, y: 0 },
    transition: {
      opacity: { delay: 0.2, duration: 0.4, ease: "easeOut" },
      y: { delay: 0.2, duration: 0.6, ease: FIGMA_SPRING },
    } satisfies Transition,
  },
};
