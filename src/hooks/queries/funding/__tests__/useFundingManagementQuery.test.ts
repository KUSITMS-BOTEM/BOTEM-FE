import { createElement, type ReactNode } from "react";

import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { fundingService } from "@/apis/funding/fundingService";
import {
  fundingManagementQueryKey,
  useFundingManagementQuery,
} from "@/hooks/queries/funding/useFundingManagementQuery";
import type { OwnerFundingDetailResponse } from "@/types/funding/ownerFundingDetail";

vi.mock("@/apis/funding/fundingService", () => ({
  fundingService: { getFundingManagement: vi.fn() },
}));

const mockManagement = {
  fundingId: 12,
  product: { name: "소니 WH-1000XM5", imageUrl: "", price: 459000, url: "https://x" },
  deadline: "2026-11-30T23:59:59.999999",
  actions: {
    canCloseEarly: false,
    canExtend: true,
    canChangeProduct: false,
    canReissueShareCard: false,
  },
} as OwnerFundingDetailResponse;

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

beforeEach(() => vi.clearAllMocks());

describe("useFundingManagementQuery", () => {
  it("서비스를 펀딩 id로 호출하고 반환 데이터를 돌려준다", async () => {
    vi.mocked(fundingService.getFundingManagement).mockResolvedValue(mockManagement);

    const { result } = renderHook(() => useFundingManagementQuery(12), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fundingService.getFundingManagement).toHaveBeenCalledWith(12);
    expect(result.current.data).toEqual(mockManagement);
  });

  it("enabled가 false면 요청하지 않는다", () => {
    renderHook(() => useFundingManagementQuery(12, { enabled: false }), {
      wrapper: createWrapper(),
    });

    expect(fundingService.getFundingManagement).not.toHaveBeenCalled();
  });

  it("서비스가 실패하면 isError가 true가 된다", async () => {
    vi.mocked(fundingService.getFundingManagement).mockRejectedValue(new Error("fail"));

    const { result } = renderHook(() => useFundingManagementQuery(12), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe("useFundingManagementQuery 폴링", () => {
  const POLL_INTERVAL = 20_000;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    focusManager.setFocused(true);
  });

  afterEach(() => {
    focusManager.setFocused(undefined);
    vi.useRealTimers();
  });

  const renderPolling = async (
    managementState: string,
    { poll = true, deadline = mockManagement.deadline } = {},
  ) => {
    vi.mocked(fundingService.getFundingManagement).mockResolvedValue({
      ...mockManagement,
      managementState,
      deadline,
    } as OwnerFundingDetailResponse);

    const { result } = renderHook(() => useFundingManagementQuery(12, { poll }), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  };

  it.each(["IN_PROGRESS", "NO_PARTICIPANTS"])(
    "poll이 켜져 있고 %s면 20초 뒤 다시 요청한다",
    async state => {
      await renderPolling(state);

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL);

      expect(fundingService.getFundingManagement).toHaveBeenCalledTimes(2);
    },
  );

  it.each(["CLOSED", "TARGET_REACHED"])("%s면 다시 요청하지 않는다", async state => {
    await renderPolling(state);

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL);

    expect(fundingService.getFundingManagement).toHaveBeenCalledTimes(1);
  });

  describe("마감 시각", () => {
    const NOW = Date.parse("2026-12-10T12:00:00+09:00");

    beforeEach(() => vi.setSystemTime(NOW));

    it("poll이 없어도 보탤 수 있는 동안이면 마감 1초 뒤 다시 요청한다", async () => {
      await renderPolling("IN_PROGRESS", { poll: false, deadline: "2026-12-10T12:00:10" });

      // 렌더를 기다리는 동안 시계가 흐르므로 기준 시각으로부터의 절대 시점까지 진행한다
      await vi.advanceTimersByTimeAsync(NOW + 10_999 - Date.now());
      expect(fundingService.getFundingManagement).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(NOW + 11_000 - Date.now());
      expect(fundingService.getFundingManagement).toHaveBeenCalledTimes(2);
    });

    it("poll이 켜져 있으면 20초 폴링보다 먼저 오는 마감에 맞춰 다시 요청한다", async () => {
      await renderPolling("NO_PARTICIPANTS", { deadline: "2026-12-10T12:00:05" });

      await vi.advanceTimersByTimeAsync(6_000);

      expect(fundingService.getFundingManagement).toHaveBeenCalledTimes(2);
    });

    it("이미 마감 상태면 마감 시각이 남아 있어도 다시 요청하지 않는다", async () => {
      await renderPolling("CLOSED", { poll: false, deadline: "2026-12-10T12:00:10" });

      await vi.advanceTimersByTimeAsync(POLL_INTERVAL);

      expect(fundingService.getFundingManagement).toHaveBeenCalledTimes(1);
    });
  });
});

describe("fundingManagementQueryKey", () => {
  it("Swagger 경로 순서대로 펀딩 id별 키를 만든다", () => {
    expect(fundingManagementQueryKey(12)).toEqual(["fundings", 12, "management"]);
    expect(fundingManagementQueryKey(13)).not.toEqual(fundingManagementQueryKey(12));
  });
});
