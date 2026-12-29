import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { authService } from "@/apis/auth/authService";
import KakaoLoginCTA from "@/widgets/auth/KakaoLoginCTA";

const queryClient = new QueryClient();

const meta: Meta<typeof KakaoLoginCTA> = {
  title: "Widgets/Auth/KakaoLoginCTA",
  component: KakaoLoginCTA,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    controls: { disable: true },
    docs: {
      description: {
        component:
          "첫 화면 하단의 카카오 로그인 영역. 로그인 버튼과, 친구 펀딩은 받은 링크로 바로 보탤 수 있다는 안내 문구를 함께 보여준다.",
      },
    },
  },
  decorators: [
    Story => (
      <QueryClientProvider client={queryClient}>
        <div className="w-[375px]">
          <Story />
        </div>
      </QueryClientProvider>
    ),
  ],
  // 버튼을 눌러도 서버 요청이나 카카오 화면 이동이 일어나지 않도록 응답이 오지 않게 막는다
  beforeEach: () => {
    const original = authService.getKakaoLoginUri;
    authService.getKakaoLoginUri = () => new Promise<never>(() => {});
    return () => {
      authService.getKakaoLoginUri = original;
    };
  },
};

export default meta;
type Story = StoryObj<typeof KakaoLoginCTA>;

export const Default: Story = {};
