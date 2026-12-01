import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { contributionService } from "@/apis/contribution/contributionService";
import { useSendThankCardMutation } from "@/hooks/mutations/contribution/useSendThankCardMutation";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { surpriseThankCardFriendsQueryKey } from "@/hooks/queries/funding/useSurpriseThankCardFriendsQuery";

vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: {
    sendThankCard: vi.fn(),
  },
}));

const setup = () => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return { wrapper, queryClient, invalidateQueries };
};

const variables = {
  fundingId: 5,
  contributionId: 31,
  message: "고마워",
  paperColor: "PINK" as const,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useSendThankCardMutation", () => {
  it("mutate 호출 시 펀딩 id와 참여 id는 경로 인자로, 메시지와 편지지 색은 body로 나눠 서비스를 호출한다", async () => {
    vi.mocked(contributionService.sendThankCard).mockResolvedValue({} as never);
    const { wrapper } = setup();
    const { result } = renderHook(() => useSendThankCardMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(contributionService.sendThankCard).toHaveBeenCalledWith(5, 31, {
      message: "고마워",
      paperColor: "PINK",
    });
  });

  it("성공하면 두 캐시의 해당 참여만 thankCardSent: true로 바꾸고 재조회하지 않는다", async () => {
    vi.mocked(contributionService.sendThankCard).mockResolvedValue({} as never);
    const { wrapper, queryClient, invalidateQueries } = setup();
    queryClient.setQueryData(fundingManagementQueryKey(5), {
      participants: [
        { contributionId: 31, thankCardSent: false },
        { contributionId: 32, thankCardSent: false },
      ],
    });
    queryClient.setQueryData(surpriseThankCardFriendsQueryKey(5), {
      friends: [
        { contributionId: 31, thankCardSent: false },
        { contributionId: 32, thankCardSent: false },
      ],
    });
    const { result } = renderHook(() => useSendThankCardMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(fundingManagementQueryKey(5))).toEqual({
      participants: [
        { contributionId: 31, thankCardSent: true },
        { contributionId: 32, thankCardSent: false },
      ],
    });
    expect(queryClient.getQueryData(surpriseThankCardFriendsQueryKey(5))).toEqual({
      friends: [
        { contributionId: 31, thankCardSent: true },
        { contributionId: 32, thankCardSent: false },
      ],
    });
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("전송 전에 시작된 조회가 false로 늦게 돌아와도 갱신한 값을 덮지 않는다", async () => {
    vi.mocked(contributionService.sendThankCard).mockResolvedValue({} as never);
    const { wrapper, queryClient } = setup();
    const key = fundingManagementQueryKey(5);
    queryClient.setQueryData(key, { participants: [{ contributionId: 31, thankCardSent: false }] });
    let finishStaleFetch!: () => void;
    const staleFetch = queryClient
      .fetchQuery({
        queryKey: key,
        staleTime: 0,
        queryFn: () =>
          new Promise(resolve => {
            finishStaleFetch = () =>
              resolve({ participants: [{ contributionId: 31, thankCardSent: false }] });
          }),
      })
      .catch(() => undefined);
    const { result } = renderHook(() => useSendThankCardMutation(), { wrapper });

    result.current.mutate(variables);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    finishStaleFetch();
    await staleFetch;

    expect(queryClient.getQueryData(key)).toEqual({
      participants: [{ contributionId: 31, thankCardSent: true }],
    });
  });

  it("캐시가 없으면 새로 만들지 않는다", async () => {
    vi.mocked(contributionService.sendThankCard).mockResolvedValue({} as never);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useSendThankCardMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(fundingManagementQueryKey(5))).toBeUndefined();
  });

  it("서비스가 실패하면 isError가 true가 되고 쿼리를 무효화하지 않는다", async () => {
    const error = new Error("감사 카드 전송 실패");
    vi.mocked(contributionService.sendThankCard).mockRejectedValue(error);
    const { wrapper, invalidateQueries } = setup();
    const { result } = renderHook(() => useSendThankCardMutation(), { wrapper });

    result.current.mutate(variables);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
    expect(invalidateQueries).not.toHaveBeenCalled();
  });
});
