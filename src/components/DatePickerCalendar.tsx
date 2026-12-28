import { DayPicker, type ChevronProps } from "react-day-picker";
import { ko } from "react-day-picker/locale";
import { BIRTH_YEAR, getInitialDate, parseDateString, toDateString } from "@/utils/date/dateString";
import Asset from "@/components/Asset";
import IconLeft from "@/assets/icons/icon-left.svg?react";
import IconRight from "@/assets/icons/icon-right.svg?react";

type DatePickerCalendarProps = {
  variant: "birth" | "deadline";
  value: string;
  minDate?: string;
  maxDate?: string;
  onSelect: (date: string) => void;
};

const CLASS_NAMES = {
  months: "relative",
  month_caption: "flex h-5 items-center justify-center",
  caption_label: "text-semantic-text-strong [font:var(--semantic-label-x-small)]",
  nav: "absolute inset-x-0 top-0 flex h-5 items-center justify-between",
  button_previous:
    "text-semantic-icon-primary hover:bg-semantic-fill-neutral-weak flex size-5 cursor-pointer items-center justify-center rounded-full aria-disabled:pointer-events-none aria-disabled:opacity-30",
  button_next:
    "text-semantic-icon-primary hover:bg-semantic-fill-neutral-weak flex size-5 cursor-pointer items-center justify-center rounded-full aria-disabled:pointer-events-none aria-disabled:opacity-30",
  month_grid: "mt-1 border-collapse",
  weekday: "text-semantic-text-quaternary size-5 text-center [font:var(--semantic-subtext-small)]",
  day: "p-0 text-center",
  day_button:
    "text-semantic-text-primary hover:bg-semantic-fill-neutral-weak flex size-5 cursor-pointer items-center justify-center rounded-full [font:var(--semantic-subtext-small)]",
  today: "[&>button]:underline",
  selected:
    "[&>button]:bg-semantic-fill-brand! [&>button]:text-semantic-text-on-fill! [&>button]:cursor-default",
  disabled: "[&>button]:text-semantic-text-quaternary [&>button]:pointer-events-none opacity-40",
  hidden: "invisible",
};

function Chevron({ orientation }: ChevronProps) {
  const Icon = orientation === "left" ? IconLeft : IconRight;
  return <Asset icon={<Icon aria-hidden />} size="xsmall" />;
}

export default function DatePickerCalendar({
  variant,
  value,
  minDate,
  maxDate,
  onSelect,
}: DatePickerCalendarProps) {
  const isBirth = variant === "birth";
  const earliest = (minDate && parseDateString(minDate)) || new Date();
  const latest = maxDate ? parseDateString(maxDate) : undefined;
  const picked = isBirth ? getInitialDate(value) : getInitialDate(value, earliest, latest);
  const selected = isBirth ? new Date(BIRTH_YEAR, picked.getMonth(), picked.getDate()) : picked;
  const disabledDates = isBirth
    ? []
    : [{ before: earliest }, ...(latest ? [{ after: latest }] : [])];

  const handleSelect = (date: Date) => {
    onSelect(toDateString(date));
  };

  return (
    <DayPicker
      mode="single"
      required
      autoFocus
      locale={ko}
      selected={selected}
      onSelect={handleSelect}
      classNames={CLASS_NAMES}
      components={{ Chevron }}
      defaultMonth={selected}
      disabled={disabledDates}
      {...(isBirth
        ? {
            startMonth: new Date(BIRTH_YEAR, 0),
            endMonth: new Date(BIRTH_YEAR, 11),
            // 연도가 없는 값이라 BIRTH_YEAR 기준 요일은 실제와 달라 숨긴다
            hideWeekdays: true,
            formatters: { formatCaption: (month: Date) => `${month.getMonth() + 1}월` },
          }
        : { startMonth: earliest, endMonth: latest })}
    />
  );
}
