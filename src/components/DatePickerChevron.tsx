import type { ChevronProps } from "react-day-picker";
import Asset from "@/components/Asset";
import IconLeft from "@/assets/icons/icon-left.svg?react";
import IconRight from "@/assets/icons/icon-right.svg?react";

export default function DatePickerChevron({ orientation }: ChevronProps) {
  const Icon = orientation === "left" ? IconLeft : IconRight;
  return <Asset icon={<Icon aria-hidden />} size="xsmall" />;
}
