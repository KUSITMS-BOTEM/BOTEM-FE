import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/Button";
import FundingContributeSheet from "@/widgets/funding/FundingContributeSheet";

const meta: Meta<typeof FundingContributeSheet> = {
  title: "Widgets/Funding/FundingContributeSheet",
  component: FundingContributeSheet,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: {
      description: {
        component:
          "보탬 금액을 입력하는 시트. 칩은 누를 때마다 금액을 더하고, 남은 금액을 넘기면 토스트로 알리며 다음 버튼을 막는다.",
      },
      story: { inline: false, height: "720px" },
    },
  },
};

export default meta;
type Story = StoryObj<typeof FundingContributeSheet>;

type DemoProps = Pick<
  React.ComponentProps<typeof FundingContributeSheet>,
  "maxAmount" | "recommendedAmount"
>;

function FundingContributeSheetDemo({ maxAmount, recommendedAmount }: DemoProps) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>보태기 열기</Button>
      <FundingContributeSheet
        open={open}
        hostName="지유"
        maxAmount={maxAmount}
        recommendedAmount={recommendedAmount}
        onClose={close}
        onNext={close}
      />
    </>
  );
}

export const WithRecommendedAmount: Story = {
  render: () => <FundingContributeSheetDemo maxAmount={200000} recommendedAmount={20000} />,
};

export const WithoutRecommendedAmount: Story = {
  render: () => <FundingContributeSheetDemo maxAmount={200000} />,
};

// 칩을 누르면 남은 금액을 넘어 토스트가 뜨고 다음 버튼이 막힌다
export const LowRemainingAmount: Story = {
  render: () => <FundingContributeSheetDemo maxAmount={3000} />,
};
