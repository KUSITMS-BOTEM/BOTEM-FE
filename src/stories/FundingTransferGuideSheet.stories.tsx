import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/Button";
import FundingTransferGuideSheet from "@/widgets/funding/FundingTransferGuideSheet";

const meta: Meta<typeof FundingTransferGuideSheet> = {
  title: "Widgets/Funding/FundingTransferGuideSheet",
  component: FundingTransferGuideSheet,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: {
      description: {
        component:
          "송금할 계좌를 안내하는 시트. '송금했어요'를 체크해야 완료하기를 누를 수 있고, 확인 Dialog에서 '예'를 눌러 완료한다.",
      },
      story: { inline: false, height: "720px" },
    },
  },
};

export default meta;
type Story = StoryObj<typeof FundingTransferGuideSheet>;

type DemoProps = Pick<
  React.ComponentProps<typeof FundingTransferGuideSheet>,
  "sheetTitle" | "description" | "confirmDescription"
>;

function FundingTransferGuideSheetDemo(props: DemoProps) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>송금 안내 열기</Button>
      <FundingTransferGuideSheet
        open={open}
        hostName="지유"
        amount={20000}
        account={{ bank: "TOSS_BANK", accountHolder: "김지유", accountNumber: "100012345678" }}
        onClose={close}
        onComplete={close}
        {...props}
      />
    </>
  );
}

export const Default: Story = {
  render: () => <FundingTransferGuideSheetDemo />,
};

// 서프라이즈 주최자가 받는 사람에게 송금할 때 바꿔 쓰는 문구
export const SurpriseTransfer: Story = {
  render: () => (
    <FundingTransferGuideSheetDemo
      sheetTitle="송금하기"
      description={"송금한 뒤 돌아와서\n완료하기를 눌러주세요"}
      confirmDescription={"계좌 복사 후 사용하시는 은행으로\n이동해서 송금해주세요"}
    />
  ),
};
