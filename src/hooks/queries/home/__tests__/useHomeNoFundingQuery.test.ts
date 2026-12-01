import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { homeService } from "@/apis/home/homeService";
import { useHomeNoFundingQuery } from "@/hooks/queries/home/useHomeNoFundingQuery";
import type { HomeNoFundingResponse } from "@/types/home/home";

vi.mock("@/apis/home/homeService", () => ({
  homeService: {
    getNoFunding: vi.fn(),
  },
}));

const mockNoFunding: HomeNoFundingResponse = {
  state: "EMPTY",
  nickname: "지유",
  birthdayDday: null,
  wishes: { content: [], page: 0, size: 10, totalElements: 0, hasNext: false },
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

describe("useHomeNoFundingQuery", () => {
  it("펀딩 목록 응답을 기다리지 않고 바로 homeService.getNoFunding을 호출해 데이터를 돌려준다", async () => {
    vi.mocked(homeService.getNoFunding).mockResolvedValue(mockNoFunding);

    const { result } = renderHook(() => useHomeNoFundingQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(homeService.getNoFunding).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual(mockNoFunding);
  });

  it("homeService.getNoFunding이 실패하면 isError가 true가 된다", async () => {
    vi.mocked(homeService.getNoFunding).mockRejectedValue(new Error("conflict"));

    const { result } = renderHook(() => useHomeNoFundingQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
