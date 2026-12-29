import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { contributionService } from "@/apis/contribution/contributionService";
import type { FundingDetailParticipant } from "@/types/funding/fundingDetail";
import { useMyBotem } from "@/widgets/funding/useMyBotem";

vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: { getMyContributions: vi.fn() },
}));

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

const participants = [
  { order: 1, name: "서연", profileImageUrl: null, contributedDate: "2026-11-10" },
  { order: 2, name: "민지", profileImageUrl: null, contributedDate: "2026-11-11" },
] as FundingDetailParticipant[];

const render = (overrides: Partial<Parameters<typeof useMyBotem>[0]> = {}) =>
  renderHook(
    () =>
      useMyBotem({
        shareKey: "share-key-5",
        isGuest: true,
        isMember: false,
        participants,
        ...overrides,
      }),
    { wrapper },
  );

beforeEach(() => {
  vi.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
});

describe("useMyBotem", () => {
  it("내 보탬 조회로 미확인 보탬을 찾아 맨 앞에 보여준다", async () => {
    vi.mocked(contributionService.getMyContributions).mockResolvedValue({
      editable: true,
      contributions: [{ contributionId: 1, participantName: "민지", status: "REJECTED" }],
    } as never);

    const { result } = render({ isMember: true });

    await waitFor(() => expect(result.current.myUnconfirmedCount).toBe(1));
    expect(result.current.hasConfirmedMyBotem).toBe(true);
    expect(result.current.myBotemFriends[0]).toMatchObject({ name: "민지" });
  });

  it("비로그인이면 조회하지 않는다", () => {
    const { result } = render();

    expect(contributionService.getMyContributions).not.toHaveBeenCalled();
    expect(result.current.hasConfirmedMyBotem).toBe(false);
  });
});
