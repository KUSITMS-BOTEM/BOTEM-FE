import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import ChipGroup from "@/components/ChipGroup";
import { RECOMMENDED_PRODUCT_CATEGORIES } from "@/constants/recommendedProductCategory";

const CATEGORY_ITEMS = [{ value: "ALL", label: "전체" }, ...RECOMMENDED_PRODUCT_CATEGORIES];

function ControlledChipGroup({ value, onChange, ...props }: ComponentProps<typeof ChipGroup>) {
  const [selected, setSelected] = useState(value);

  return (
    <ChipGroup
      {...props}
      value={selected}
      onChange={next => {
        setSelected(next);
        onChange(next);
      }}
    />
  );
}

const meta = {
  title: "Components/ChipGroup",
  component: ChipGroup,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "하나만 선택하는 Chip 목록입니다. 넘치면 가로로 스크롤하며, 터치·트랙패드 스와이프와 마우스 드래그를 지원합니다. 드래그를 끝낸 지점의 Chip은 선택되지 않습니다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    items: { control: "object" },
    value: { control: false },
    onChange: { control: false },
    className: { control: "text" },
  },
  args: {
    items: CATEGORY_ITEMS.slice(0, 3),
    value: "ALL",
    onChange: () => {},
  },
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  render: args => <ControlledChipGroup {...args} />,
} satisfies Meta<typeof ChipGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Scrollable: Story = {
  args: {
    items: CATEGORY_ITEMS,
  },
};
