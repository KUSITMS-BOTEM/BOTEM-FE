import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { contributionService } from "@/apis/contribution/contributionService";
import { useDecideContributionsMutation } from "@/hooks/mutations/contribution/useDecideContributionsMutation";
import { pendingContributionsQueryKey } from "@/hooks/queries/contribution/usePendingContributionsQuery";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { surpriseGiftPreparationQueryKey } from "@/hooks/queries/funding/useSurpriseGiftPreparationQuery";
import { homeFundingsQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";

vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: {
    decideContributions: vi.fn(),
  },
}));

const setup = () => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper, invalidateQueries, queryClient };
};

const pendingList = (...ids: number[]) => ({
  pendingContributionCount: ids.length,
  contributions: ids.map(contributionId => ({
    contributionId,
    participantName: "하린이",
    profileImageUrl: null,
    participatedAt: "2026-11-18T11:20:00",
    amount: 45000,
  })),
});

const response = {
  contributions: [{ contributionId: 31, status: "CONFIRMED" as const, changed: true }],
  progress: {
    confirmedPercentage: 55,
    pendingPercentage: 15,
    pendingContributionCount: 1,
    targetReached: false,
  },
};

const variables = { fundingId: 5, contributionIds: [31, 32], decision: "CONFIRM" as const };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useDecideContributionsMutation", () => {
  it("mutate 호출 시 펀딩 id와 요청 본문으로 서비스를 호출한다", async () => {
    vi.mocked(contributionService.decideContributions).mockResolvedValue(response);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDecideContributionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(contributionService.decideContributions).toHaveBeenCalledWith(5, {
      contributionIds: [31, 32],
      decision: "CONFIRM",
    });
    expect(result.current.data).toEqual(response);
  });

  it("성공하면 해당 펀딩의 pending 목록·관리 상세·결과·선물 준비와 홈 펀딩 목록 쿼리를 무효화한다", async () => {
    vi.mocked(contributionService.decideContributions).mockResolvedValue(response);
    const { wrapper, invalidateQueries } = setup();
    const { result } = renderHook(() => useDecideContributionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: pendingContributionsQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: homeFundingsQueryKey });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: fundingManagementQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: fundingResultQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: surpriseGiftPreparationQueryKey(5),
    });
  });

  it("pending 목록 재조회를 기다리지 않고 성공한다", async () => {
    vi.mocked(contributionService.decideContributions).mockResolvedValue(response);
    const { wrapper, invalidateQueries } = setup();
    invalidateQueries.mockImplementation(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useDecideContributionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("응답이 오기 전에 처리한 참여를 pending 목록 캐시에서 뺀다", async () => {
    vi.mocked(contributionService.decideContributions).mockReturnValue(new Promise(() => {}));
    const { wrapper, queryClient } = setup();
    queryClient.setQueryData(pendingContributionsQueryKey(5), pendingList(31, 32, 33));
    const { result } = renderHook(() => useDecideContributionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() =>
      expect(queryClient.getQueryData(pendingContributionsQueryKey(5))).toEqual(pendingList(33)),
    );
  });

  it("서비스가 실패하면 pending 목록을 이전 값으로 되돌리고 쿼리를 무효화한다", async () => {
    const error = new Error("입금 처리 실패");
    vi.mocked(contributionService.decideContributions).mockRejectedValue(error);
    const { wrapper, invalidateQueries, queryClient } = setup();
    queryClient.setQueryData(pendingContributionsQueryKey(5), pendingList(31, 32, 33));
    const { result } = renderHook(() => useDecideContributionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
    expect(queryClient.getQueryData(pendingContributionsQueryKey(5))).toEqual(
      pendingList(31, 32, 33),
    );
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: pendingContributionsQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: homeFundingsQueryKey });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: fundingManagementQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: fundingResultQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: surpriseGiftPreparationQueryKey(5),
    });
  });
});
