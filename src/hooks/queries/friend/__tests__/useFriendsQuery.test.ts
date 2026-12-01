import { createElement, type ReactNode } from "react";

import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { friendService } from "@/apis/friend/friendService";
import { friendsQueryKey, useFriendsQuery } from "@/hooks/queries/friend/useFriendsQuery";
import type { FriendResponse } from "@/types/friend/friend";

vi.mock("@/apis/friend/friendService", () => ({
  friendService: { getFriends: vi.fn() },
}));

let queryClient: QueryClient;

const createWrapper = () =>
  function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };

describe("useFriendsQuery", () => {
  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(friendService.getFriends).mockReset();
  });

  it("친구 목록을 조회해 반환한다", async () => {
    const list = { totalCount: 0, upcomingBirthdayFriends: [], friends: [] };
    vi.mocked(friendService.getFriends).mockResolvedValue(list);
    const { result } = renderHook(() => useFriendsQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(list);
  });

  it("friendsQueryKey로 캐시에 저장돼 무효화 키와 같은 키를 쓴다", async () => {
    vi.mocked(friendService.getFriends).mockResolvedValue({
      totalCount: 0,
      upcomingBirthdayFriends: [],
      friends: [],
    });
    const { result } = renderHook(() => useFriendsQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(friendsQueryKey)).toEqual(result.current.data);
  });

  it("enabled가 false면 서비스를 호출하지 않는다", () => {
    renderHook(() => useFriendsQuery(false), { wrapper: createWrapper() });

    expect(friendService.getFriends).not.toHaveBeenCalled();
  });

  it("조회가 실패하면 isError가 되고 전역 에러 안내를 건너뛰도록 표시한다", async () => {
    vi.mocked(friendService.getFriends).mockRejectedValue(new Error("fail"));
    const { result } = renderHook(() => useFriendsQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(queryClient.getQueryCache().find({ queryKey: friendsQueryKey })?.meta).toEqual({
      skipGlobalError: true,
    });
  });
});

describe("useFriendsQuery 마감 재조회", () => {
  // 2026-12-10T12:00:00 서울 시각. 마감 시각은 이 기준 10초 뒤다
  const NOW = new Date("2026-12-10T12:00:00+09:00");
  const DEADLINE = "2026-12-10T12:00:10";

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
    focusManager.setFocused(true);
  });

  afterEach(() => {
    focusManager.setFocused(undefined);
    vi.useRealTimers();
  });

  const renderWithFriend = async (fundingDeadline: string | null) => {
    const friend = { userId: 1, fundingInProgress: true, fundingDeadline } as FriendResponse;
    vi.mocked(friendService.getFriends).mockResolvedValue({
      totalCount: 1,
      upcomingBirthdayFriends: [],
      friends: [friend],
    });
    const { result } = renderHook(() => useFriendsQuery(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  };

  it("친구 펀딩의 마감 시각이 지나면 다시 조회한다", async () => {
    await renderWithFriend(DEADLINE);

    await vi.advanceTimersByTimeAsync(9_000);
    expect(friendService.getFriends).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(friendService.getFriends).toHaveBeenCalledTimes(2);
  });

  it("진행 중인 펀딩이 없으면(fundingDeadline null) 다시 조회하지 않는다", async () => {
    await renderWithFriend(null);

    await vi.advanceTimersByTimeAsync(12_000);
    expect(friendService.getFriends).toHaveBeenCalledTimes(1);
  });
});
