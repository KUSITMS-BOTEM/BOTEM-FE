"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { cn } from "@/utils/cn";
import Asset from "@/components/Asset";
import Satets from "@/components/Satets";
import MenuDropdown, { type MenuDropdownItem } from "@/widgets/home/MenuDropdown";
import IconPlus from "@/assets/icons/icon-plus.svg?react";

type FloatingButtonProps = {
  items: MenuDropdownItem[];
  onSelect?: (item: MenuDropdownItem, index: number) => void;
  className?: string;
};

// motion-fallback: menu
const MENU_ENTER = { duration: 0.2, ease: [0.2, 0, 0, 1] } as const;
const MENU_EXIT = { duration: 0.2, ease: [0.3, 0, 0.8, 0.15] } as const;

export default function FloatingButton({ items, onSelect, className }: FloatingButtonProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // dim이 화면을 덮는 메뉴라 Escape로도 닫는다. 메뉴 항목에 있던 포커스는 연 버튼으로 돌려준다
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const handleSelect = (item: MenuDropdownItem, index: number) => {
    onSelect?.(item, index);
    setOpen(false);
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="dim"
            aria-hidden
            className="bg-semantic-background-dim fixed inset-0 z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto flex w-full items-center justify-end px-5 pb-5",
          "max-w-app",
          className,
        )}>
        <button
          ref={buttonRef}
          type="button"
          aria-label={open ? "추가 메뉴 닫기" : "추가 메뉴 열기"}
          aria-expanded={open}
          onClick={() => setOpen(prev => !prev)}
          className={cn(
            "group pointer-events-auto relative flex size-12 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95",
            open ? "bg-semantic-fill-neutral-weak" : "bg-semantic-fill-neutral",
          )}>
          <Satets color={open ? "black" : "white"} className="rounded-full" />
          <Asset
            icon={<IconPlus />}
            size="small"
            className={cn(
              "relative z-10 transition-transform",
              open ? "text-semantic-icon-default rotate-45" : "text-semantic-icon-on-fill",
            )}
          />
        </button>
        {/* motion-fallback: menu */}
        <MotionConfig reducedMotion="user">
          {/* 퇴장 중인 메뉴는 마지막 props로 남으므로, 바깥에서 inert를 걸어 키보드 입력까지 막는다 */}
          <div className="contents" inert={!open}>
            <AnimatePresence>
              {open && (
                <motion.div
                  key="menu"
                  className="pointer-events-auto absolute right-5 bottom-full mb-3 origin-bottom-right"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1, transition: MENU_ENTER }}
                  exit={{ opacity: 0, scale: 0.95, transition: MENU_EXIT }}>
                  <MenuDropdown items={items} onSelect={handleSelect} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MotionConfig>
      </div>
    </>
  );
}
