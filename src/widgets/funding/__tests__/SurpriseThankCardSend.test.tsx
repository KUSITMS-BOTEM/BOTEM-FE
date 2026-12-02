import { createElement } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { contributionService } from "@/apis/contribution/contributionService";
import { fundingService } from "@/apis/funding/fundingService";
import type { SurpriseRevealResponse } from "@/types/funding/surprise";
import SurpriseRevealContainer from "@/widgets/funding/SurpriseRevealContainer";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/apis/funding/fundingService", () => ({
  fundingService: { getSurprise: vi.fn(), getSurpriseThankCardFriends: vi.fn() },
}));
vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: { sendThankCard: vi.fn(), getSentThankCard: vi.fn() },
}));
vi.mock("@/components/effects/RevealMotion", () => ({ default: () => null }));
vi.mock("@/widgets/rolling-paper/RollingPaperContainer", () => ({
  default: ({ open, ctaButtons }: { open: boolean; ctaButtons?: React.ReactNode }) =>
    open ? <div role="dialog">{ctaButtons}</div> : null,
}));

// jsdom은 HTMLDialogElement의 showModal/close를 구현하지 않아 open 속성만 토글하도록 대체한다
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

const surprise: SurpriseRevealResponse = {
  fundingId: 9,
  shareKey: "abc123",
  recipientName: "지유",
  organizerName: "민준",
  productName: "무선 헤드폰",
  productImageUrl: "https://example.com/gift.png",
  productUrl: "https://www.coupang.com/vp/products/1",
  productPrice: 300000,
  productChanged: false,
  confirmedAmount: 300000,
  targetAmount: 300000,
  confirmedPercentage: 100,
  deadline: "2026-10-12T00:00:00",
  participantCount: 1,
  messageCount: 1,
  revealAt: "2026-10-13T00:00:00",
  openedAt: "2026-10-13T00:01:00",
  giftChosen: false,
  messages: [],
};

const friendsResponse = (thankCardSent: boolean) => ({
  fundingId: 9,
  friends: [
    {
      contributionId: 11,
      name: "서연",
      profileImageUrl: null,
      organizer: false,
      messageTypes: ["TEXT" as const],
      contributedDate: "2026-10-03",
      thankCardSent,
    },
  ],
});

// 재조회가 끝나지 않는 서버를 흉내 낸다. 두 번째부터의 목록 조회는 영영 응답하지 않는다
const neverResolves = () => new Promise<never>(() => {});

const renderContainer = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(SurpriseRevealContainer, { fundingId: "9" }),
    ),
  );
};

const openFriendsSheet = async () => {
  await userEvent.click(await screen.findByRole("button", { name: "메시지 열어보기" }));
  await userEvent.click(screen.getByRole("button", { name: "감사카드 보내기" }));
  await userEvent.click(await screen.findByRole("button", { name: "서연에게 감사카드 보내기" }));
};

const sendCard = async () => {
  await userEvent.type(await screen.findByRole("textbox", { name: "감사 카드 내용" }), "고마워");
  await userEvent.click(screen.getByRole("button", { name: "보내기" }));
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(fundingService.getSurprise).mockResolvedValue(surprise);
  vi.mocked(fundingService.getSurpriseThankCardFriends).mockResolvedValueOnce(
    friendsResponse(false),
  );
  vi.mocked(contributionService.sendThankCard).mockResolvedValue({} as never);
  vi.mocked(contributionService.getSentThankCard).mockResolvedValue({
    message: "고마워",
    paperColor: "ORANGE",
  } as never);
});

describe("서프라이즈 감사카드 보내기", () => {
  it("보낸 직후 완료 화면은 재조회를 기다리지 않고, '수정' 문구가 아닌 '보냈어요'를 보여준다", async () => {
    vi.mocked(fundingService.getSurpriseThankCardFriends).mockImplementation(neverResolves);
    renderContainer();
    await openFriendsSheet();
    const callsBeforeSend = vi.mocked(fundingService.getSurpriseThankCardFriends).mock.calls.length;

    await sendCard();

    expect(await screen.findByText(/감사 카드를 보냈어요/)).toBeInTheDocument();
    expect(screen.queryByText(/수정했어요/)).not.toBeInTheDocument();
    expect(fundingService.getSurpriseThankCardFriends).toHaveBeenCalledTimes(callsBeforeSend);
  });

  it("보내고 닫은 뒤 바로 다시 열면 재조회 없이 수정 모드(보낸 카드 조회, '수정하기')로 열린다", async () => {
    vi.mocked(fundingService.getSurpriseThankCardFriends).mockImplementation(neverResolves);
    renderContainer();
    await openFriendsSheet();
    await sendCard();
    await screen.findByText(/감사 카드를 보냈어요/);

    // 시트를 닫으면 친구 목록으로 돌아간다
    const sheet = screen.getByRole("dialog", { name: "감사 카드" });
    await userEvent.click(within(sheet).getByRole("button", { name: /닫기/ }));
    await userEvent.click(await screen.findByRole("button", { name: "서연에게 감사카드 보내기" }));

    await waitFor(() => expect(contributionService.getSentThankCard).toHaveBeenCalledWith(9, 11));
    expect(await screen.findByRole("button", { name: "수정하기" })).toBeInTheDocument();
  });
});
