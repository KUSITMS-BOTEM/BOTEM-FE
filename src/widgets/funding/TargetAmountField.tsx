"use client";

import { formatAmount, formatWon } from "@/utils/formatWon";
import type { ReactNode, Ref } from "react";

import Combobox from "@/components/Combobox";
import ToastMessage from "@/components/ToastMessage";
import { useToast } from "@/hooks/useToast";

const BASE_PRICE_CHIP = { label: "기본 상품 가격", value: "base-price" };
const TOAST_DURATION_MS = 2500;

type TargetAmountFieldProps = {
  ref?: Ref<HTMLInputElement>;
  // 0이면 상한 없이 입력한 값을 그대로 받는다
  price: number;
  // 쉼표 없는 숫자 문자열
  value: string;
  showPriceChip: boolean;
  onChange: (digits: string) => void;
  onPriceChipSelect: () => void;
  onBlur: () => void;
  // 입력 아래 도움말. 토스트가 도움말을 가리지 않게 그 아래에 띄운다
  children?: ReactNode;
};

export default function TargetAmountField({
  ref,
  price,
  value,
  showPriceChip,
  onChange,
  onPriceChipSelect,
  onBlur,
  children,
}: TargetAmountFieldProps) {
  const { toast, showToast } = useToast<true>(TOAST_DURATION_MS);

  return (
    <div className="relative flex w-full flex-col gap-2">
      <Combobox
        ref={ref}
        label="목표 금액"
        suffix="원"
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        chips={showPriceChip ? [BASE_PRICE_CHIP] : undefined}
        onChipSelect={onPriceChipSelect}
        value={value ? formatAmount(Number(value)) : ""}
        onChange={event => {
          const digits = event.target.value.replace(/\D/g, "");
          // 상품 가격보다 큰 목표 금액은 받을 수 없어 가격으로 맞춘다
          const isOverPrice = price > 0 && Number(digits) > price;
          if (isOverPrice) showToast(true);
          onChange(isOverPrice ? String(price) : digits);
        }}
        onBlur={onBlur}
        onKeyDown={event => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      {children}
      <ToastMessage
        show={toast !== null}
        state={false}
        text={`최대 ${formatWon(price)}까지 설정할 수 있어요`}
        // 위 간격 8px는 부모 gap이 비어 있는 status 영역 앞에 이미 만든다
        className="pointer-events-none absolute top-full left-1/2 z-10 -translate-x-1/2 whitespace-nowrap"
      />
    </div>
  );
}
