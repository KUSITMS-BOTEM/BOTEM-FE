import { type KeyboardEvent, useState } from "react";
import Picker from "react-mobile-picker";
import {
  BIRTH_YEAR,
  clampDate,
  getDaysInMonth,
  getInitialDate,
  parseDateString,
  toDateString,
} from "@/utils/date/dateString";
import BottomSheet from "@/components/BottomSheet";

// 마감일 년 휠은 minDate 연도부터 이 연도(maxDate가 있으면 그 연도)까지 보여준다
const MAX_DEADLINE_YEAR = 2099;

type DateWheelSheetProps = {
  variant: "birth" | "deadline";
  open: boolean;
  // "YYYY-MM-DD". 비어 있으면 오늘(minDate가 더 늦으면 minDate)로 열린다
  value: string;
  // deadline에서 고를 수 있는 가장 이른 날짜("YYYY-MM-DD"). 없으면 오늘
  minDate?: string;
  // deadline에서 고를 수 있는 가장 늦은 날짜("YYYY-MM-DD"). 없으면 제한 없음
  maxDate?: string;
  // 시트 제목. 없으면 variant에 맞는 기본 제목
  title?: string;
  onSelect: (date: string) => void;
  onClose: () => void;
};

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

const PAGE_STEP = 5;

// 스핀버튼 키 규칙: 위쪽 키가 값을 올린다. iOS VoiceOver의 위·아래 스와이프도 이 키로 들어온다
const getNextIndex = (key: string, index: number, lastIndex: number) => {
  const next = {
    ArrowUp: index + 1,
    ArrowDown: index - 1,
    PageUp: index + PAGE_STEP,
    PageDown: index - PAGE_STEP,
    Home: 0,
    End: lastIndex,
  }[key];
  return next === undefined ? undefined : Math.min(lastIndex, Math.max(0, next));
};

export default function DateWheelSheet({
  variant,
  title,
  open,
  value,
  minDate,
  maxDate,
  onSelect,
  onClose,
}: DateWheelSheetProps) {
  const isBirth = variant === "birth";
  const earliest = isBirth ? undefined : (minDate && parseDateString(minDate)) || new Date();
  const latest = isBirth || !maxDate ? undefined : parseDateString(maxDate);
  const initial = getInitialDate(value, earliest);
  const initialDate = clampDate(
    isBirth ? BIRTH_YEAR : initial.getFullYear(),
    initial.getMonth() + 1,
    initial.getDate(),
    earliest,
    latest,
  );

  const [draft, setDraft] = useState(initialDate);
  const [prevOpen, setPrevOpen] = useState(open);
  // 열 때마다 현재 값으로 되돌린다. 닫을 때 바꾸면 퇴장 모션 중 휠이 튄다
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setDraft(initialDate);
  }

  const year = draft.getFullYear();
  const month = draft.getMonth() + 1;
  const day = draft.getDate();
  const isMinYear = earliest?.getFullYear() === year;
  const isMinMonth = isMinYear && earliest.getMonth() + 1 === month;
  const isMaxYear = latest?.getFullYear() === year;
  const isMaxMonth = isMaxYear && latest.getMonth() + 1 === month;
  const years = earliest
    ? range(earliest.getFullYear(), latest?.getFullYear() ?? MAX_DEADLINE_YEAR)
    : [];
  const months = range(
    isMinYear ? earliest.getMonth() + 1 : 1,
    isMaxYear ? latest.getMonth() + 1 : 12,
  );
  const days = range(
    isMinMonth ? earliest.getDate() : 1,
    isMaxMonth ? latest.getDate() : getDaysInMonth(year, month),
  );

  const pickerValue = { year: String(year), month: String(month), day: String(day) };

  const handleChange = (next: Record<string, string>) =>
    setDraft(clampDate(Number(next.year), Number(next.month), Number(next.day), earliest, latest));

  const columns = [
    ...(isBirth ? [] : [{ name: "year", label: "연도", options: years, unit: "년", value: year }]),
    { name: "month", label: "월", options: months, unit: "월", value: month },
    { name: "day", label: "일", options: days, unit: "일", value: day },
  ];

  const handleColumnKeyDown =
    (name: string, options: number[], value: number) => (event: KeyboardEvent<HTMLDivElement>) => {
      const nextIndex = getNextIndex(event.key, options.indexOf(value), options.length - 1);
      if (nextIndex === undefined) return;
      event.preventDefault();
      handleChange({ ...pickerValue, [name]: String(options[nextIndex]) });
    };

  return (
    <BottomSheet
      open={open}
      title={title ?? (isBirth ? "생일 선택" : "마감일 선택")}
      height="auto"
      onClose={onClose}
      buttons={{
        rightLabel: "확인",
        onRightClick: () => {
          onSelect(toDateString(draft));
          onClose();
        },
      }}>
      <div className="relative w-full">
        <div
          aria-hidden
          className="bg-semantic-fill-neutral-weak pointer-events-none absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 rounded-xl"
        />
        <Picker
          value={pickerValue}
          onChange={handleChange}
          wheelMode="natural"
          // 열에 포커스가 가면 브라우저가 hidden 컨테이너를 스크롤해 휠이 띠에서 어긋난다. clip은 스크롤 자체를 막는다
          style={{ overflow: "clip" }}>
          {columns.map(({ name, label, options, unit, value: columnValue }) => (
            <Picker.Column
              key={name}
              name={name}
              role="spinbutton"
              tabIndex={0}
              aria-label={label}
              aria-valuemin={options[0]}
              aria-valuemax={options.at(-1)}
              aria-valuenow={columnValue}
              aria-valuetext={`${columnValue}${unit}`}
              onKeyDown={handleColumnKeyDown(name, options, columnValue)}
              className="group outline-none">
              {options.map(option => (
                <Picker.Item key={option} value={String(option)} aria-hidden>
                  {({ selected }) => (
                    <span
                      className={
                        selected
                          ? "text-semantic-text-primary group-focus-visible:ring-semantic-border-strong rounded-md px-1 [font:var(--semantic-label-medium-weak)] group-focus-visible:ring-2"
                          : "text-semantic-text-quaternary px-1 [font:var(--semantic-label-medium-weak)]"
                      }>
                      {option}
                      {unit}
                    </span>
                  )}
                </Picker.Item>
              ))}
            </Picker.Column>
          ))}
        </Picker>
      </div>
    </BottomSheet>
  );
}
