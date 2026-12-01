import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import RollingPaperWheel from "@/widgets/rolling-paper/RollingPaperWheel";

const COLORS = ["orange", "pink", "lime", "blue"] as const;
const STYLES = ["vividSolid", "colorDot", "whiteDot", "dotGrid", "solid"] as const;
const NAMES = ["민지", "하린", "도윤", "서준", "지우", "예린", "현우", "수아"];

const LETTERS = NAMES.map((name, index) => ({
  style: STYLES[index % STYLES.length],
  color: COLORS[index % COLORS.length],
  text: `${index + 1}번째 편지. 지유야 생일 축하해! 올해도 같이 많이 웃자`,
  senderName: name,
  hasVoiceMessage: true,
  hidePhotoSlot: true,
  hideEmptyIconSlots: true,
}));

const VOICES = NAMES.map(name => ({
  url: "https://cdn.example.com/mock-voice.wav",
  durationSeconds: 8,
  transcript: "지유야 생일 정말 축하해!",
  senderName: name,
}));

const meta = {
  title: "Widgets/RollingPaper/RollingPaperWheel",
  component: RollingPaperWheel,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "편지지와 프로필이 함께 도는 롤링페이퍼 휠. 세로 드래그·위아래 방향키·위아래 편지지 탭으로 넘긴다. 가운데 편지지를 탭하거나 Enter를 누르면 확대되며 프로필이 숨고, 음성이 있는 편지는 Voice Player가 올라온다. 바깥을 탭하거나 Esc를 누르면 닫힌다.\n\n편지가 5개 미만이면 양 끝에서 멈추고, 5개를 넘으면 슬롯 5개를 돌려 쓰며 전체를 순환한다. 부모를 꽉 채우므로(`absolute inset-0`) 부모에 `relative`와 크기가 필요하다. 예시 음성 주소는 실제 파일이 아니라 소리가 나지 않는다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    letters: { control: "object", description: "편지 목록" },
    voices: {
      control: "object",
      description: "`letters`와 같은 순서의 음성. 음성이 없는 편지는 `null`",
    },
  },
  args: {
    letters: LETTERS.slice(0, 5),
    voices: VOICES.slice(0, 5),
  },
  decorators: [
    Story => (
      <div className="relative h-[720px] w-[360px] overflow-hidden">
        <Story />
      </div>
    ),
  ],
  // 편지 수가 바뀌면 휠 위치를 처음부터 다시 잡는다
  render: args => <RollingPaperWheel key={args.letters.length} {...args} />,
} satisfies Meta<typeof RollingPaperWheel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SingleLetter: Story = {
  args: { letters: LETTERS.slice(0, 1), voices: VOICES.slice(0, 1) },
  parameters: { docs: { description: { story: "편지가 1개면 드래그해도 움직이지 않는다." } } },
};

export const ThreeLetters: Story = {
  args: { letters: LETTERS.slice(0, 3), voices: VOICES.slice(0, 3) },
  parameters: { docs: { description: { story: "5개 미만은 순환 없이 양 끝에서 멈춘다." } } },
};

export const ManyLetters: Story = {
  args: { letters: LETTERS, voices: VOICES },
  parameters: {
    docs: { description: { story: "5개를 넘으면 슬롯 5개를 돌려 쓰며 8개를 순환한다." } },
  },
};

export const Expanded: Story = {
  parameters: {
    docs: {
      description: { story: "Enter로 가운데 편지지를 확대해 Voice Player가 올라온 상태." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const wheel = canvas.getByRole("group");
    wheel.focus();
    // 등장 모션이 끝나기 전의 입력은 무시되므로 열릴 때까지 다시 누른다
    await waitFor(
      async () => {
        await userEvent.keyboard("{Enter}");
        await expect(canvas.getByTestId("voice-player")).toHaveAttribute("aria-hidden", "false");
      },
      { timeout: 5000 },
    );
  },
};
