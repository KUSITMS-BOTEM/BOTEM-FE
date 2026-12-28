"use client";

import { useRef, type ReactNode } from "react";

import Image, { type StaticImageData } from "next/image";

import { cn } from "@/utils/cn";
import ToastMessage from "@/components/ToastMessage";
import { useImageFileSelect } from "@/hooks/useImageFileSelect";
import IconPlus from "@/assets/icons/icon-plus.svg?react";
import IconRemove from "@/assets/icons/multicolor/sticker-remove.svg?react";

type AssetSlotProps =
  | {
      type: "icon";
      asset?: ReactNode;
      onClick?: () => void;
      onRemove?: () => void;
      active?: boolean;
      label?: string;
      className?: string;
    }
  | {
      type: "photo";
      src?: string | StaticImageData;
      disabled?: boolean;
      active?: boolean;
      onRemove?: () => void;
      onImageChange?: (file: File) => void;
      allowedTypes?: string[];
      maxSizeBytes?: number;
      className?: string;
    };

const EMPTY_SLOT_CLASS = "border border-dashed border-semantic-icon-default";
const ACTIVE_SLOT_CLASS =
  "border-[1.5px] border-solid border-semantic-icon-default bg-semantic-fill-default/70";

export default function AssetSlot(props: AssetSlotProps) {
  return props.type === "icon" ? <IconSlot {...props} /> : <PhotoSlot {...props} />;
}

function IconSlot({
  asset,
  onClick,
  onRemove,
  active = false,
  label = "아이콘",
  className,
}: Extract<AssetSlotProps, { type: "icon" }>) {
  return (
    <div className={cn("relative size-[50px]", className)}>
      <button
        type="button"
        aria-label={`${label} 선택`}
        disabled={!onClick}
        onClick={onClick}
        className={cn(
          "flex size-full items-center justify-center overflow-hidden rounded-lg",
          active && "cursor-pointer transition-transform active:scale-95",
          !asset && (active ? ACTIVE_SLOT_CLASS : EMPTY_SLOT_CLASS),
        )}>
        {asset ?? <IconPlus aria-hidden className="text-semantic-icon-default size-4" />}
      </button>
      {asset && onRemove && (
        <button
          type="button"
          aria-label={`${label} 삭제`}
          onClick={onRemove}
          className="absolute -top-[6.2px] -right-[9.7px] size-5 cursor-pointer transition-transform before:absolute before:-inset-2.5 before:content-[''] active:scale-95">
          <IconRemove aria-hidden className="size-full" />
        </button>
      )}
    </div>
  );
}

function PhotoSlot({
  src,
  disabled = false,
  active = false,
  onRemove,
  onImageChange,
  allowedTypes,
  maxSizeBytes,
  className,
}: Extract<AssetSlotProps, { type: "photo" }>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { errorText, handleFileChange } = useImageFileSelect({
    allowedTypes,
    maxSizeBytes,
    onSelect: file => onImageChange?.(file),
  });

  // 미리보기 URL은 부모가 만들어 src로 내려준다(생성·해제도 부모 몫)
  const imageSrc = src;

  return (
    <>
      <div className={cn("relative size-[120px]", className)}>
        <button
          type="button"
          aria-label="사진 선택"
          disabled={disabled || !!imageSrc}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "relative flex size-full items-center justify-center overflow-hidden rounded-lg transition-transform active:scale-95",
            !disabled && !imageSrc && "cursor-pointer",
            !imageSrc && (active ? ACTIVE_SLOT_CLASS : EMPTY_SLOT_CLASS),
          )}>
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt="선택한 사진"
              fill
              sizes="120px"
              unoptimized={typeof imageSrc === "string"}
              className="object-cover"
            />
          ) : (
            <IconPlus aria-hidden className="text-semantic-icon-default size-7" />
          )}
        </button>
        {imageSrc && onRemove && (
          <button
            type="button"
            aria-label="사진 삭제"
            onClick={onRemove}
            className="absolute -top-[12px] -left-[10px] size-5 cursor-pointer transition-transform before:absolute before:-inset-2.5 before:content-[''] active:scale-95">
            <IconRemove aria-hidden className="size-full" />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        aria-label="사진 파일"
        className="sr-only"
        tabIndex={-1}
        disabled={disabled || !!imageSrc}
        onChange={handleFileChange}
      />
      <ToastMessage show={errorText !== null} text={errorText ?? ""} state={false} />
    </>
  );
}
