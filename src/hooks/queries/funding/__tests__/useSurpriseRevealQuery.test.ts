import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { fundingService } from "@/apis/funding/fundingService";
import {
  surpriseRevealQueryKey,
  useSurpriseRevealQuery,
} from "@/hooks/queries/funding/useSurpriseRevealQuery";
import type { SurpriseRevealResponse } from "@/types/funding/surprise";

vi.mock("@/apis/funding/fundingService", () => ({
  fundingService: { getSurprise: vi.fn() },
}));

// 훅은 응답을 가공하지 않고 그대로 돌려주므로 비교에 필요한 값만 둔다
const surprise = { fundingId: 22 } as SurpriseRevealResponse;

const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

const wrapperFor = (queryClient: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useSurpriseRevealQuery", () => {
  it("서비스를 펀딩 id로 호출하고 받은 데이터를 돌려준다", async () => {
    vi.mocked(fundingService.getSurprise).mockResolvedValue(surprise);

    const { result } = renderHook(() => useSurpriseRevealQuery(22), {
      wrapper: wrapperFor(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fundingService.getSurprise).toHaveBeenCalledWith(22);
    expect(result.current.data).toEqual(surprise);
  });

  it("서비스가 실패하면 isError가 true가 된다", async () => {
    vi.mocked(fundingService.getSurprise).mockRejectedValue(new Error("실패"));

    const { result } = renderHook(() => useSurpriseRevealQuery(22), {
      wrapper: wrapperFor(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it("실패해도 화면이 잠금·notFound·재시도로 직접 안내하도록 전역 안내를 건너뛰게 표시한다", async () => {
    vi.mocked(fundingService.getSurprise).mockRejectedValue(new Error("실패"));
    const queryClient = createQueryClient();

    const { result } = renderHook(() => useSurpriseRevealQuery(22), {
      wrapper: wrapperFor(queryClient),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(
      queryClient.getQueryCache().find({ queryKey: surpriseRevealQueryKey(22) })?.meta,
    ).toEqual({ skipGlobalError: true });
  });

  it("enabled가 false면 조회하지 않는다", () => {
    renderHook(() => useSurpriseRevealQuery(22, false), {
      wrapper: wrapperFor(createQueryClient()),
    });

    expect(fundingService.getSurprise).not.toHaveBeenCalled();
  });

  it("쿼리 키는 Swagger 경로 순서를 따른다", () => {
    expect(surpriseRevealQueryKey(22)).toEqual(["fundings", 22, "surprise"]);
  });
});
