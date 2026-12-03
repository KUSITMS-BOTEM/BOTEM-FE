import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/Button";
import DateWheelSheet from "@/components/DateWheelSheet";

const meta: Meta<typeof DateWheelSheet> = {
  title: "Components/DateWheelSheet",
  component: DateWheelSheet,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: { story: { inline: false, height: "720px" } },
  },
};

export default meta;
type Story = StoryObj<typeof DateWheelSheet>;

function DateWheelSheetDemo({ variant }: { variant: "birth" | "deadline" }) {
  const [open, setOpen] = useState(true);
  const [value, setValue] = useState("");

  return (
    <>
      <Button onClick={() => setOpen(true)}>{value || "날짜 선택 열기"}</Button>
      <DateWheelSheet
        variant={variant}
        open={open}
        value={value}
        onSelect={setValue}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export const Birth: Story = {
  render: () => <DateWheelSheetDemo variant="birth" />,
};

export const Deadline: Story = {
  render: () => <DateWheelSheetDemo variant="deadline" />,
};
