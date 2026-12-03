import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { contributionService } from "@/apis/contribution/contributionService";
import { useUndoContributionDecisionsMutation } from "@/hooks/mutations/contribution/useUndoContributionDecisionsMutation";
import { pendingContributionsQueryKey } from "@/hooks/queries/contribution/usePendingContributionsQuery";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { surpriseGiftPreparationQueryKey } from "@/hooks/queries/funding/useSurpriseGiftPreparationQuery";
import { homeFundingsQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";
import type {
  PendingContributionListResponse,
  PendingContributionResponse,
} from "@/types/contribution/contribution";

vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: {
    undoContributionDecisions: vi.fn(),
  },
}));

const setup = () => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper, queryClient, invalidateQueries };
};

const item = (contributionId: number, participatedAt: string): PendingContributionResponse => ({
  contributionId,
  participantName: "하린",
  profileImageUrl: null,
  participatedAt,
  amount: 10000,
});

const seed = (queryClient: QueryClient, contributions: PendingContributionResponse[]) =>
  queryClient.setQueryData(pendingContributionsQueryKey(5), {
    pendingContributionCount: contributions.length,
    contributions,
  });

const cached = (queryClient: QueryClient) =>
  queryClient.getQueryData<PendingContributionListResponse>(pendingContributionsQueryKey(5));

const cachedIds = (queryClient: QueryClient) =>
  cached(queryClient)?.contributions.map(({ contributionId }) => contributionId);

const response = {
  contributions: [{ contributionId: 31, status: "PENDING_CONFIRMATION" as const, changed: true }],
  progress: {
    confirmedPercentage: 55,
    pendingPercentage: 15,
    pendingContributionCount: 1,
    targetReached: false,
  },
};

const variables = { fundingId: 5, contributions: [item(31, "2026-11-20T09:00:00")] };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useUndoContributionDecisionsMutation", () => {
  it("mutate 호출 시 펀딩 id와 요청 본문으로 서비스를 호출한다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockResolvedValue(response);
    const { wrapper } = setup();
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(contributionService.undoContributionDecisions).toHaveBeenCalledWith(5, {
      contributionIds: [31],
    });
    expect(result.current.data).toEqual(response);
  });

  it("성공하면 해당 펀딩의 pending 목록·관리 상세·결과·선물 준비와 홈 펀딩 목록 쿼리를 무효화한다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockResolvedValue(response);
    const { wrapper, invalidateQueries } = setup();
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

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

  it("응답 전에 pending 목록에 항목을 참여 시각·id 오름차순으로 되살리고 건수를 맞춘다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockReturnValue(new Promise(() => {}));
    const { wrapper, queryClient } = setup();
    // 32는 31과 참여 시각이 같아 id로, 33은 시각으로 뒤에 온다
    seed(queryClient, [item(33, "2026-11-21T09:00:00"), item(32, "2026-11-20T09:00:00")]);
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(cachedIds(queryClient)).toEqual([31, 32, 33]));
    expect(cached(queryClient)?.pendingContributionCount).toBe(3);
  });

  it("이미 목록에 있는 항목은 중복해서 넣지 않고, 실패해도 빼지 않는다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockRejectedValue(new Error("실패"));
    const { wrapper, queryClient } = setup();
    seed(queryClient, variables.contributions);
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cachedIds(queryClient)).toEqual([31]);
  });

  it("실패하면 되살린 항목만 빼고, 요청 중에 생긴 다른 변경은 유지한다", async () => {
    let fail!: (error: Error) => void;
    vi.mocked(contributionService.undoContributionDecisions).mockReturnValue(
      new Promise((_resolve, reject) => (fail = reject)),
    );
    const { wrapper, queryClient } = setup();
    seed(queryClient, [item(32, "2026-11-21T09:00:00")]);
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);
    await waitFor(() => expect(cachedIds(queryClient)).toEqual([31, 32]));
    // 그 사이 다른 처리 요청이 32를 뺐다
    seed(queryClient, variables.contributions);
    fail(new Error("실패"));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(cachedIds(queryClient)).toEqual([]);
    expect(cached(queryClient)?.pendingContributionCount).toBe(0);
  });

  it("진행 중인 재조회를 취소해, 늦게 도착한 이전 목록이 되살린 항목을 지우지 않는다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockReturnValue(new Promise(() => {}));
    const { wrapper, queryClient } = setup();
    seed(queryClient, []);
    let arrive!: (data: PendingContributionListResponse) => void;
    const staleFetch = queryClient
      .fetchQuery({
        queryKey: pendingContributionsQueryKey(5),
        queryFn: () => new Promise<PendingContributionListResponse>(resolve => (arrive = resolve)),
      })
      .catch(() => {});
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);
    await waitFor(() => expect(cachedIds(queryClient)).toEqual([31]));
    arrive({ pendingContributionCount: 0, contributions: [] });
    await staleFetch;

    expect(cachedIds(queryClient)).toEqual([31]);
  });

  it("조회한 적 없는 목록은 새로 만들지 않는다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockResolvedValue(response);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(cached(queryClient)).toBeUndefined();
  });

  it("pending 목록 재조회를 기다리지 않고 요청을 끝낸다", async () => {
    vi.mocked(contributionService.undoContributionDecisions).mockResolvedValue(response);
    const { wrapper, invalidateQueries } = setup();
    invalidateQueries.mockImplementation(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it("서비스가 실패해도 서버 값에 맞추도록 쿼리를 무효화한다", async () => {
    const error = new Error("실행 취소 실패");
    vi.mocked(contributionService.undoContributionDecisions).mockRejectedValue(error);
    const { wrapper, invalidateQueries } = setup();
    const { result } = renderHook(() => useUndoContributionDecisionsMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: pendingContributionsQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: homeFundingsQueryKey });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: fundingManagementQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: fundingResultQueryKey(5) });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: surpriseGiftPreparationQueryKey(5),
    });
  });
});
