import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/Button";
import BottomSheet from "@/components/BottomSheet";

const meta: Meta<typeof BottomSheet> = {
  title: "Components/BottomSheet",
  component: BottomSheet,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: { story: { inline: false, height: "720px" } },
  },
};

export default meta;
type Story = StoryObj<typeof BottomSheet>;

function BottomSheetDemo({ height }: { height: "auto" | "max" }) {
  const [open, setOpen] = useState(true);

  return (
    <>
      <Button onClick={() => setOpen(true)}>바텀시트 열기</Button>
      <BottomSheet
        open={open}
        title="타이틀 최대 한줄"
        height={height}
        buttons={{
          leftLabel: "버튼",
          rightLabel: "버튼",
          onLeftClick: () => setOpen(false),
          onRightClick: () => setOpen(false),
        }}
        onClose={() => setOpen(false)}>
        {height === "max" ? (
          Array.from({ length: 20 }, (_, index) => (
            <p key={index} className="text-semantic-text-secondary w-full py-2">
              내용 {index + 1}
            </p>
          ))
        ) : (
          <p className="text-semantic-text-secondary">내용 영역</p>
        )}
      </BottomSheet>
    </>
  );
}

export const Auto: Story = {
  render: () => <BottomSheetDemo height="auto" />,
};

export const Max: Story = {
  render: () => <BottomSheetDemo height="max" />,
  // 최대 높이를 보려고 글만 채운 예시라 본문에 포커스할 요소가 없다. 시트 본문에 일괄 tabIndex를 주면
  // 버튼·입력이 있는 모든 시트에 빈 Tab 정지가 생겨, 이 예시에서만 스크롤 영역 규칙을 끈다.
  // rules 배열은 전역 설정과 합쳐지지 않고 교체되므로 전역의 색 대비 제외도 다시 적는다
  parameters: {
    a11y: {
      config: {
        rules: [
          { id: "color-contrast", enabled: false },
          { id: "scrollable-region-focusable", enabled: false },
        ],
      },
    },
  },
};
