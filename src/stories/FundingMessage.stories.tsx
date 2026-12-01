import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FundingMessage from "@/widgets/funding/FundingMessage";

const STORY = "올해 생일에는 오래 갖고 싶었던 헤드폰을 선물받고 싶어요";
const PLEDGE = "선물해 주면 매일 잘 쓰면서 후기도 들려줄게요";

const meta = {
  title: "Widgets/Funding/FundingMessage",
  component: FundingMessage,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "펀딩의 사연과 공약을 보여주는 말풍선. 둘 다 있으면 5초 간격으로 번갈아 보여주고, 모션 줄이기를 켠 사용자에게는 함께 나열한다. 둘 다 없으면 아무것도 그리지 않는다.",
      },
    },
  },
  decorators: [
    Story => (
      <div className="w-[335px] pt-2">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FundingMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StoryAndPledge: Story = {
  args: { story: STORY, pledge: PLEDGE },
};

export const StoryOnly: Story = {
  args: { story: STORY },
};

// 길이가 다른 두 문구는 긴 쪽에 박스 높이를 맞춘다
export const DifferentLengths: Story = {
  args: { story: `${STORY}. ${STORY}. ${STORY}.`, pledge: "고마워요" },
};
