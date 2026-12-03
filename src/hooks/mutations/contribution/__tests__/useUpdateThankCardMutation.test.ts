import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { contributionService } from "@/apis/contribution/contributionService";
import { useUpdateThankCardMutation } from "@/hooks/mutations/contribution/useUpdateThankCardMutation";
import { sentThankCardQueryKey } from "@/hooks/queries/contribution/useSentThankCardQuery";

vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: {
    updateThankCard: vi.fn(),
  },
}));

const UPDATED_CARD = {
  thankCardId: 15,
  contributionId: 31,
  message: "바뀐 메시지",
  paperColor: "BLUE" as const,
  sentAt: "2026-11-19T20:00:00",
  shareUrl: "https://botem.me/thank-cards/abc",
};

const setup = () => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper, queryClient };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useUpdateThankCardMutation", () => {
  it("펀딩 id와 참여 id는 경로 인자로, 메시지와 편지지 색은 body로 나눠 서비스를 호출한다", async () => {
    vi.mocked(contributionService.updateThankCard).mockResolvedValue(UPDATED_CARD);
    const { wrapper } = setup();
    const { result } = renderHook(() => useUpdateThankCardMutation(), { wrapper });

    result.current.mutate({
      fundingId: 5,
      contributionId: 31,
      message: "바뀐 메시지",
      paperColor: "BLUE",
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(contributionService.updateThankCard).toHaveBeenCalledWith(5, 31, {
      message: "바뀐 메시지",
      paperColor: "BLUE",
    });
  });

  it("성공하면 응답 카드를 보낸 감사카드 조회 캐시에 바로 쓴다", async () => {
    vi.mocked(contributionService.updateThankCard).mockResolvedValue(UPDATED_CARD);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useUpdateThankCardMutation(), { wrapper });

    result.current.mutate({
      fundingId: 5,
      contributionId: 31,
      message: "바뀐 메시지",
      paperColor: "BLUE",
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(sentThankCardQueryKey(5, 31))).toEqual(UPDATED_CARD);
  });
});
