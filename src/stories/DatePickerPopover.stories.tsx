import { useId, useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Asset from "@/components/Asset";
import DatePickerPopover from "@/components/DatePickerPopover";
import IconCalendar from "@/assets/icons/icon-calendar.svg?react";

const meta: Meta<typeof DatePickerPopover> = {
  title: "Components/DatePickerPopover",
  component: DatePickerPopover,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: { story: { height: "320px" } },
  },
};

export default meta;
type Story = StoryObj<typeof DatePickerPopover>;

function DatePickerPopoverDemo({
  variant,
  disabled,
}: {
  variant: "birth" | "deadline";
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const labelId = useId();

  return (
    // 트리거의 클릭 영역이 가장 가까운 relative 조상까지 넓어진다
    <div className="border-semantic-border-default relative flex w-[320px] items-center justify-between rounded-xl border p-4">
      <span id={labelId}>{value || "날짜를 선택해주세요"}</span>
      <DatePickerPopover
        variant={variant}
        value={value}
        disabled={disabled}
        onSelect={setValue}
        triggerProps={{ "aria-labelledby": labelId }}>
        <Asset icon={<IconCalendar aria-hidden />} size="small" />
      </DatePickerPopover>
    </div>
  );
}

export const Birth: Story = {
  render: () => <DatePickerPopoverDemo variant="birth" />,
};

export const Deadline: Story = {
  render: () => <DatePickerPopoverDemo variant="deadline" />,
};

export const Disabled: Story = {
  render: () => <DatePickerPopoverDemo variant="birth" disabled />,
};
