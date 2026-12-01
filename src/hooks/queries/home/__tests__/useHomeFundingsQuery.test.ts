import { createElement, type ReactNode } from "react";

import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { homeService } from "@/apis/home/homeService";
import { useHomeFundingsQuery } from "@/hooks/queries/home/useHomeFundingsQuery";
import type { HomeFundingCardResponse, HomeFundingListResponse } from "@/types/home/home";

vi.mock("@/apis/home/homeService", () => ({
  homeService: {
    getFundings: vi.fn(),
  },
}));

const mockFundingList: HomeFundingListResponse = {
  fundingCards: [],
  activeFundingCount: 0,
  canOpenFunding: true,
};

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useHomeFundingsQuery", () => {
  it("homeService.getFundings를 호출하고 반환 데이터를 돌려준다", async () => {
    vi.mocked(homeService.getFundings).mockResolvedValue(mockFundingList);

    const { result } = renderHook(() => useHomeFundingsQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(homeService.getFundings).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual(mockFundingList);
  });

  it("homeService.getFundings가 실패하면 isError가 true가 된다", async () => {
    vi.mocked(homeService.getFundings).mockRejectedValue(new Error("network"));

    const { result } = renderHook(() => useHomeFundingsQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe("useHomeFundingsQuery 마감 재조회", () => {
  // 2026-12-10T12:00:00 서울 시각. 마감 시각은 이 기준 10초 뒤다
  const NOW = new Date("2026-12-10T12:00:00+09:00");
  const DEADLINE = "2026-12-10T12:00:10";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
    focusManager.setFocused(true);
  });

  afterEach(() => {
    focusManager.setFocused(undefined);
    vi.useRealTimers();
  });

  const renderWithCard = async (card: Partial<HomeFundingCardResponse>) => {
    vi.mocked(homeService.getFundings).mockResolvedValue({
      ...mockFundingList,
      fundingCards: [{ deadline: DEADLINE, ...card } as HomeFundingCardResponse],
    });
    const { result } = renderHook(() => useHomeFundingsQuery(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  };

  it("진행 중 카드의 마감 시각이 지나면 다시 조회한다", async () => {
    await renderWithCard({ cardType: "IN_PROGRESS" });

    await vi.advanceTimersByTimeAsync(9_000);
    expect(homeService.getFundings).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(homeService.getFundings).toHaveBeenCalledTimes(2);
  });

  it("조기 마감돼 CLOSED_UNOPENED인 카드는 원래 마감 시각이 남아 있어도 다시 조회하지 않는다", async () => {
    await renderWithCard({ cardType: "CLOSED_UNOPENED" });

    await vi.advanceTimersByTimeAsync(12_000);
    expect(homeService.getFundings).toHaveBeenCalledTimes(1);
  });
});
