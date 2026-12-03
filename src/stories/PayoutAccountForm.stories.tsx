import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import PayoutAccountForm from "@/widgets/payout-account/PayoutAccountForm";
import type { BankCode } from "@/constants/bank";

const meta: Meta<typeof PayoutAccountForm> = {
  title: "Widgets/PayoutAccount/PayoutAccountForm",
  component: PayoutAccountForm,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: {
      description: {
        component:
          "선물 펀딩 금액을 받을 계좌를 입력하는 영역. 복사한 계좌를 붙여넣으면 계좌번호와 은행이 채워지고, 은행 칸을 누르면 은행 선택 창이 열린다.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof PayoutAccountForm>;

function PayoutAccountFormDemo({
  initialAccountNumber = "",
  initialBank = null,
  animated,
}: {
  initialAccountNumber?: string;
  initialBank?: BankCode | null;
  animated?: boolean;
}) {
  const [accountNumber, setAccountNumber] = useState(initialAccountNumber);
  const [bank, setBank] = useState<BankCode | null>(initialBank);

  return (
    <div className="w-[375px] px-5">
      <PayoutAccountForm
        accountNumber={accountNumber}
        bank={bank}
        onAccountNumberChange={setAccountNumber}
        onBankChange={setBank}
        animated={animated}
      />
    </div>
  );
}

export const Default: Story = {
  render: () => <PayoutAccountFormDemo />,
};

export const Filled: Story = {
  render: () => (
    <PayoutAccountFormDemo
      initialAccountNumber="3333012345678"
      initialBank="KAKAO_BANK"
      animated={false}
    />
  ),
};
