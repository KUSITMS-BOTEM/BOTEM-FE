"use client";

import { useMemo, useRef } from "react";

import Image from "next/image";

import { cn } from "@/utils/cn";
import { useImageFileSelect } from "@/hooks/useImageFileSelect";
import ToastMessage from "@/components/ToastMessage";
import IconPlus from "@/assets/icons/icon-plus.svg?react";

type AddImageProps = {
  value: File | null;
  onChange: (file: File) => void;
  label?: string;
  allowedTypes?: string[];
  maxSizeBytes?: number;
  className?: string;
};

export default function AddImage({
  value,
  onChange,
  label = "상품 이미지",
  allowedTypes,
  maxSizeBytes,
  className,
}: AddImageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { errorText, handleFileChange } = useImageFileSelect({
    allowedTypes,
    maxSizeBytes,
    onSelect: onChange,
  });

  const previewUrl = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
  // effect cleanup에서 해제하면 StrictMode의 마운트→정리→마운트에서 memo된 URL이 해제돼 미리보기가 깨진다.
  // 로드가 끝난 img는 URL을 해제해도 화면에 남으므로 로드 시점에 해제한다
  const revokePreviewUrl = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          "bg-semantic-fill-neutral-weak flex items-start justify-between rounded-3xl px-5 py-5",
          className,
        )}>
        <p className="text-semantic-text-tertiary [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-small-weak)]">
          {label}
        </p>
        <button
          type="button"
          aria-label={`${label} 선택`}
          onClick={() => inputRef.current?.click()}
          className="border-semantic-border-primary border-medium relative size-36 shrink-0 cursor-pointer overflow-hidden rounded-3xl border-dashed transition-transform active:scale-95">
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt=""
              fill
              unoptimized
              className="object-cover"
              onLoad={revokePreviewUrl}
              onError={revokePreviewUrl}
            />
          ) : (
            <span className="bg-semantic-fill-default/70 flex size-full items-center justify-center">
              <IconPlus aria-hidden className="size-7" />
            </span>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={allowedTypes?.join(",") ?? "image/*"}
          aria-label={`${label} 파일`}
          className="sr-only"
          // 위 버튼이 파일 선택을 연다. 키보드 탭 순서에 이름 없는 칸이 한 번 더 끼지 않게 뺀다
          tabIndex={-1}
          onChange={handleFileChange}
        />
      </div>
      <ToastMessage show={errorText !== null} text={errorText ?? ""} state={false} />
    </div>
  );
}
