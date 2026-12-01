import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/Button";
import MyBotemSheet, { type MyBotemSheetFriend } from "@/widgets/funding/MyBotemSheet";

const meta: Meta<typeof MyBotemSheet> = {
  title: "Widgets/Funding/MyBotemSheet",
  component: MyBotemSheet,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: {
      description: {
        component:
          "공유 화면에서 참여자가 자기 보탬을 확인하는 시트. 내 보탬을 목록 맨 위에 두고 확인 상태를 알려주며, 마감 전에는 수정할 수 있다.",
      },
      story: { inline: false, height: "720px" },
    },
  },
};

export default meta;
type Story = StoryObj<typeof MyBotemSheet>;

const OTHERS: MyBotemSheetFriend[] = [
  { id: 0, name: "이동현", contributedAt: "2026-10-13T09:30:00" },
  { id: 1, name: "김민영", contributedAt: "2026-10-10T18:20:00" },
];

const MINE: MyBotemSheetFriend = {
  id: 2,
  name: "김서진",
  contributedAt: "2026-10-09T12:00:00",
  isMine: true,
};

type DemoProps = Pick<
  React.ComponentProps<typeof MyBotemSheet>,
  "unconfirmedCount" | "friends" | "isClosed"
>;

function MyBotemSheetDemo({ unconfirmedCount, friends, isClosed }: DemoProps) {
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>내 보탬 확인 열기</Button>
      <MyBotemSheet
        open={open}
        unconfirmedCount={unconfirmedCount}
        friends={friends}
        ownerName="지유"
        isClosed={isClosed}
        onClose={close}
        onEditClick={close}
      />
    </>
  );
}

export const Unconfirmed: Story = {
  render: () => (
    <MyBotemSheetDemo
      unconfirmedCount={1}
      friends={[...OTHERS, { ...MINE, isConfirmed: false }]}
      isClosed={false}
    />
  ),
};

export const Rejected: Story = {
  render: () => (
    <MyBotemSheetDemo
      unconfirmedCount={1}
      friends={[...OTHERS, { ...MINE, isConfirmed: false, isRejected: true }]}
      isClosed={false}
    />
  ),
};

export const Confirmed: Story = {
  render: () => (
    <MyBotemSheetDemo
      unconfirmedCount={0}
      friends={[...OTHERS, { ...MINE, isConfirmed: true }]}
      isClosed={false}
    />
  ),
};

export const Closed: Story = {
  render: () => (
    <MyBotemSheetDemo
      unconfirmedCount={0}
      friends={[...OTHERS, { ...MINE, isConfirmed: true }]}
      isClosed
    />
  ),
};

export const NoFriends: Story = {
  render: () => <MyBotemSheetDemo unconfirmedCount={0} friends={[]} isClosed={false} />,
};
