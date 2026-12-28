"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { cn } from "@/utils/cn";
import FundingCard, { type FundingCardProps } from "@/widgets/home/FundingCard";
import PageIndicator from "@/widgets/home/PageIndicator";

export type FundingCardData = Omit<
  FundingCardProps,
  "className" | "animate" | "highPriorityImage"
> & {
  id: string | number;
};

type FundingCardCarouselProps = {
  cards: FundingCardData[];
  animateOnMount?: boolean;
  className?: string;
};

const SWIPE_OFFSET_PX = 50;
const SWIPE_VELOCITY = 500;
const SLIDE_DISTANCE_PX = 80;

const PEEK_STYLE =
  "pointer-events-none absolute top-1/2 -translate-y-1/2 scale-[0.6991] opacity-29 blur-[8.377px]";

const NAV_BUTTON_STYLE =
  "sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-1/2 focus-visible:z-10 focus-visible:-translate-y-1/2 focus-visible:rounded-full focus-visible:bg-semantic-fill-default focus-visible:px-3 focus-visible:py-2 focus-visible:text-semantic-text-primary focus-visible:shadow-[0_4px_16px_0_var(--color-semantic-shadow-weak)] focus-visible:[font:var(--semantic-label-x-small)]";

type Page = { index: number; direction: number; velocity?: number };

// motion-fallback: card-velocity — duration 기반 스프링은 속도를 무시해, bounce 0.2·0.4초에 해당하는 물리값을 쓴다
const slideTransition = ({ velocity }: Page) =>
  velocity === undefined
    ? ({ duration: 0.4, ease: [0.2, 0, 0, 1] } as const)
    : ({ type: "spring", stiffness: 247, damping: 25, velocity } as const);

const slideVariants = {
  enter: ({ direction }: Page) => ({ x: direction * SLIDE_DISTANCE_PX, opacity: 0 }),
  center: (page: Page) => ({ x: 0, opacity: 1, transition: slideTransition(page) }),
  exit: (page: Page) => ({
    x: -page.direction * SLIDE_DISTANCE_PX,
    opacity: 0,
    transition: slideTransition(page),
  }),
};

export default function FundingCardCarousel({
  cards,
  animateOnMount = false,
  className,
}: FundingCardCarouselProps) {
  const [page, setPage] = useState<Page>({ index: 0, direction: animateOnMount ? 1 : 0 });
  const draggedRef = useRef(false);
  const index = Math.min(page.index, cards.length - 1);
  const current = cards[index];
  const prev = cards[index - 1];
  const next = cards[index + 1];
  const isCarousel = cards.length > 1;

  if (!current) return null;

  const paginate = (step: number, velocity?: number) => {
    const target = index + step;
    if (target < 0 || target >= cards.length) return;
    setPage({ index: target, direction: step, velocity });
  };

  const handleDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    if (offset.x < -SWIPE_OFFSET_PX || velocity.x < -SWIPE_VELOCITY) paginate(1, velocity.x);
    else if (offset.x > SWIPE_OFFSET_PX || velocity.x > SWIPE_VELOCITY) paginate(-1, velocity.x);
  };

  const handleClickCapture = (event: MouseEvent) => {
    if (!draggedRef.current) return;
    event.stopPropagation();
    event.preventDefault();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    paginate(event.key === "ArrowRight" ? 1 : -1);
  };

  return (
    // WAI-ARIA 캐러셀 패턴: 캐러셀 영역에 포커스를 두고 좌우 방향키로 카드를 넘긴다
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="펀딩 카드"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={isCarousel ? 0 : undefined}
      onKeyDown={isCarousel ? handleKeyDown : undefined}
      className={cn("relative flex w-80 flex-col items-center gap-2", className)}>
      <div className="relative flex w-full">
        {prev && (
          <div aria-hidden className={cn(PEEK_STYLE, "left-[-96.86px] origin-left")}>
            <FundingCard {...prev} onClick={undefined} animate={false} />
          </div>
        )}
        {next && (
          <div aria-hidden className={cn(PEEK_STYLE, "right-[-96.86px] origin-right")}>
            <FundingCard {...next} onClick={undefined} animate={false} />
          </div>
        )}
        <AnimatePresence initial={animateOnMount} custom={page} mode="popLayout">
          <motion.div
            key={current.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${cards.length}개 중 ${index + 1}번째`}
            custom={page}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            drag={isCarousel ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onPointerDownCapture={() => (draggedRef.current = false)}
            onDragStart={() => (draggedRef.current = true)}
            onDragEnd={handleDragEnd}
            onClickCapture={handleClickCapture}
            className="w-full touch-pan-y">
            {/* 첫 화면에 처음 보이는 카드가 LCP라 그 카드만 사진을 우선 받는다 */}
            <FundingCard {...current} highPriorityImage={index === 0} />
          </motion.div>
        </AnimatePresence>
        {isCarousel && (
          <>
            <button
              type="button"
              onClick={() => paginate(-1)}
              aria-disabled={!prev}
              className={cn(NAV_BUTTON_STYLE, "focus-visible:left-2")}>
              이전 카드
            </button>
            <button
              type="button"
              onClick={() => paginate(1)}
              aria-disabled={!next}
              className={cn(NAV_BUTTON_STYLE, "focus-visible:right-2")}>
              다음 카드
            </button>
          </>
        )}
      </div>
      {isCarousel && <PageIndicator total={cards.length} current={index + 1} />}
    </div>
  );
}
