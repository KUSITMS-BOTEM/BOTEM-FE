"use client";

import { useEffect, useId, useRef, useState, type SyntheticEvent } from "react";
import { cn } from "@/utils/cn";
import { sheetOpeners } from "@/hooks/useSheetDialog";
import Button from "@/components/Button";
import TextButton from "@/components/TextButton";

type DialogAlertProps = {
  kind: "alert";
  confirmLabel?: string;
  confirmColor?: "brand" | "danger";
  onConfirm: () => void;
};

type DialogConfirmProps = {
  kind: "confirm";
  confirmLabel?: string;
  cancelLabel?: string;
  confirmColor?: "neutral" | "danger";
  direction?: "horizontal" | "vertical";
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  // '아니오'가 화면 이동처럼 닫기와 다른 동작일 때, ESC는 이 콜백으로 닫기만 한다
  onDismiss?: () => void;
};

type DialogProps = (DialogAlertProps | DialogConfirmProps) & {
  open: boolean;
  title: string;
  description?: string;
  className?: string;
};

export default function Dialog({ open, title, description, className, ...props }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const returnRef = useRef<{ from: Element | null; fallback?: HTMLElement }>({ from: null });
  // 닫히는 동안 부모가 문구를 비우거나 바꿔도, 마지막으로 열려 있던 문구를 그대로 보여준다
  const [opened, setOpened] = useState({ title, description });
  if (open && (opened.title !== title || opened.description !== description)) {
    setOpened({ title, description });
  }
  const content = open ? { title, description } : opened;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const reset = () => {
      delete dialog.dataset.closing;
      dialog.inert = false;
    };
    if (open) {
      reset();
      if (!dialog.open) {
        const from = document.activeElement;
        const sheet = from?.closest("dialog");
        returnRef.current = { from, fallback: sheet ? sheetOpeners.get(sheet) : undefined };
        dialog.showModal();
      }
      // 닫히는 중에 다시 열면 showModal()을 건너뛰므로 포커스는 따로 옮긴다
      dialog.focus();
      return;
    }
    if (!dialog.open) return;
    const close = () => {
      dialog.close();
      reset();
      // 연 버튼이 있던 시트가 먼저 닫혀 버튼이 사라졌으면 브라우저가 포커스를 돌려주지 못한다
      const { from, fallback } = returnRef.current;
      if (from && !from.isConnected) fallback?.focus();
    };
    // motion-fallback: dialog-exit — 퇴장 키프레임이 끝난 뒤에 닫는다. 닫히는 동안 버튼을 다시 누를 수 없게 inert
    dialog.dataset.closing = "";
    dialog.inert = true;
    // 로딩 스피너처럼 끝나지 않는 애니메이션까지 기다리지 않도록 퇴장 키프레임만 고른다
    const exits = (dialog.getAnimations?.() ?? []).filter(animation =>
      (animation as CSSAnimation).animationName?.endsWith("-exit"),
    );
    if (exits.length === 0) return close();
    let cancelled = false;
    Promise.allSettled(exits.map(animation => animation.finished)).then(() => {
      if (!cancelled) close();
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // ESC로 브라우저가 직접 닫으면 open prop과 어긋나므로 막고, 취소(alert는 확인) 동작으로 넘긴다
  // isPending 중에는 응답이 올 때까지 닫히면 안 되므로 취소 동작 자체를 무시한다
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (!open) return;
    if (props.kind === "confirm") {
      if (props.isPending) return;
      (props.onDismiss ?? props.onCancel)();
    } else props.onConfirm();
  };

  const isPending = props.kind === "confirm" && props.isPending;
  const isVertical = props.kind === "confirm" && props.direction === "vertical";
  const buttonClassName = isVertical ? "w-full" : "min-w-20 flex-1";
  const confirmButton = (
    <Button
      size="large"
      variant="fill"
      color={props.kind === "confirm" ? props.confirmColor : undefined}
      states={isPending ? "loading" : "default"}
      className={buttonClassName}
      onClick={props.onConfirm}>
      {props.confirmLabel ?? "예"}
    </Button>
  );

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-describedby={content.description ? descriptionId : undefined}
      onCancel={handleCancel}
      className={cn(
        "bg-semantic-fill-default/70 m-auto w-80 flex-col rounded-3xl p-0 shadow-[0_4px_32px_var(--color-semantic-shadow-default)] backdrop-blur-[15px] outline-none open:flex",
        "backdrop:bg-semantic-background-dim",
        // 닫힘 모션은 디자인 TBD라 motion.md 기준(motion-fallback: dialog-exit)을 쓴다. 동작 줄이기 설정에서는 확대 없이 페이드만 남긴다
        "animate-[dialog-enter_calc(var(--duration-move)*1ms)_var(--ease-standard)_calc(var(--delay-stagger)*1ms)_backwards] motion-reduce:[--scale-dialog:1]",
        "backdrop:animate-[dim-enter_calc(var(--duration-move)*1ms)_var(--ease-standard)_backwards]",
        "data-closing:animate-[dialog-exit_calc(var(--duration-exit)*1ms)_var(--ease-exit)_forwards]",
        "data-closing:backdrop:animate-[dim-exit_calc(var(--duration-exit)*1ms)_var(--ease-exit)_forwards]",
        className,
      )}>
      <div className="flex min-h-[102px] w-full flex-col gap-2 px-6 pt-6 pb-2 [letter-spacing:var(--letter-spacing-default)] break-words">
        <h2
          id={titleId}
          className="text-semantic-text-strong whitespace-pre-line [font:var(--semantic-title-small)]">
          {content.title}
        </h2>
        {content.description && (
          <p
            id={descriptionId}
            className="text-semantic-text-secondary whitespace-pre-line [font:var(--semantic-body-medium)]">
            {content.description}
          </p>
        )}
      </div>
      {props.kind === "alert" ? (
        <div className="flex w-full items-center justify-end gap-2 pt-3 pr-5 pb-5 pl-4">
          <TextButton
            size="large"
            color={props.confirmColor ?? "brand"}
            rightIcon={false}
            label={props.confirmLabel ?? "확인"}
            onClick={props.onConfirm}
          />
        </div>
      ) : (
        <div
          className={cn(
            "flex w-full items-center justify-center gap-2 px-4 pt-6 pb-4",
            isVertical && "flex-col",
          )}>
          {/* 세로 배치는 '예'가 위라서, Tab 순서도 화면 순서와 같도록 DOM 순서 자체를 바꾼다 */}
          {isVertical && confirmButton}
          <Button
            size="large"
            variant="ghost"
            disabled={isPending}
            className={buttonClassName}
            onClick={props.onCancel}>
            {props.cancelLabel ?? "아니오"}
          </Button>
          {!isVertical && confirmButton}
        </div>
      )}
    </dialog>
  );
}
