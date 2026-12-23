import { createElement, type ReactElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render as rtlRender, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

import type { OwnerFundingDetailResponse } from "@/types/funding/ownerFundingDetail";
import FundingDetailContainer from "@/widgets/funding/FundingDetailContainer";

const push = vi.fn();
const back = vi.fn();
const replace = vi.fn();
const notFound = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, back, replace, prefetch: vi.fn() }),
  notFound: () => notFound(),
}));

// 로그인 뮤테이션은 QueryClient가 필요하므로 대체한다
vi.mock("@/hooks/mutations/auth/useKakaoLoginUriMutation", () => ({
  useKakaoLoginUriMutation: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/hooks/queries/contribution/useMyContributionsQuery", () => ({
  useMyContributionsQuery: () => ({ data: undefined, isPending: false }),
}));
vi.mock("@/hooks/mutations/contribution/useAccessGuestContributionMutation", () => ({
  useAccessGuestContributionMutation: () => ({
    mutate: vi.fn(),
    isPending: false,
    error: null,
    reset: vi.fn(),
  }),
}));
vi.mock("@/hooks/queries/user/useMyProfileQuery", () => ({
  useMyProfileQuery: () => ({ data: { name: "민지" } }),
}));

// 관리 상세 훅이 이 모듈의 폴링 간격 상수를 쓰므로 나머지 export는 원본을 유지한다
vi.mock("@/hooks/queries/funding/useFundingDetailQuery", async importOriginal => {
  const { FUNDING_DETAIL } = await import("@/widgets/funding/__tests__/fixtures/fundingDetail");
  return {
    ...(await importOriginal<typeof import("@/hooks/queries/funding/useFundingDetailQuery")>()),
    useFundingDetailQuery: () => ({
      data: FUNDING_DETAIL,
      isError: false,
      isFetchedAfterMount: true,
      refetch: vi.fn(),
    }),
  };
});

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: { alt: string } & Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...(props as Record<string, string>)} />
  ),
}));

vi.mock("@/hooks/queries/user/useMyProfileQuery", () => ({
  useMyProfileQuery: () => ({ data: { name: "민지" } }),
}));

const ownerDetail: OwnerFundingDetailResponse = {
  fundingId: 1,
  shareKey: "share-key-1",
  type: "BIRTHDAY",
  title: "지유의 생일",
  celebrantName: "지유",
  story: "헤드폰을 바꾸고 싶어요.",
  promise: null,
  product: {
    name: "소니 WH-1000XM5",
    imageUrl: "https://image.example.com/product.jpg",
    price: 459000,
    url: "https://shop.example.com/product",
  },
  productChanged: false,
  productChangedAt: null,
  targetAmount: 459000,
  deadline: "2099-11-30T23:59:59.999999",
  revealAt: null,
  remainingDays: 7,
  confirmedAmount: 206550,
  confirmedPercentage: 45,
  pendingPercentage: 15,
  pendingContributionCount: 2,
  targetReached: false,
  extended: false,
  earlyClosedAt: null,
  giftPreparedAt: null,
  participantCount: 1,
  participants: [
    {
      contributionId: 31,
      order: 1,
      name: "하린",
      profileImageUrl: null,
      status: "PENDING_CONFIRMATION",
      participatedAt: "2026-11-20T14:03:12",
      thankCardSent: false,
      thankCardSentAt: null,
    },
  ],
  messageCount: 3,
  managementState: "IN_PROGRESS",
  actions: {
    canCloseEarly: true,
    canExtend: false,
    canChangeProduct: true,
    canReissueShareCard: true,
  },
};

const server = setupServer(
  http.get("*/api/fundings/:fundingId/management", () =>
    HttpResponse.json({ success: true, data: ownerDetail, error: null }),
  ),
);

beforeAll(() => server.listen());
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

const useSurpriseResponse = () =>
  server.use(
    http.get("*/api/fundings/:fundingId/management", () =>
      HttpResponse.json({
        success: true,
        data: { ...ownerDetail, type: "SURPRISE", title: "지유의 펀딩" },
        error: null,
      }),
    ),
  );

const render = (ui: ReactElement) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return rtlRender(ui, { wrapper });
};

describe("FundingDetailContainer", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it("서프라이즈 펀딩 상세는 '{닉네임}의 서프라이즈 펀딩' 제목과 확인 대기 안내를 보여준다", async () => {
    useSurpriseResponse();
    render(<FundingDetailContainer fundingId="1" friendId="7" />);

    expect(
      await screen.findByRole("heading", { name: /지유의\s서프라이즈 펀딩/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("확인 대기 2건이 있어요")).toBeInTheDocument();
  });

  it("되돌아갈 히스토리가 있으면 뒤로가기는 이전 화면으로 돌아간다", async () => {
    vi.spyOn(window.history, "length", "get").mockReturnValue(3);
    useSurpriseResponse();
    render(<FundingDetailContainer fundingId="1" friendId="7" />);

    await userEvent.click(await screen.findByRole("button", { name: "뒤로가기" }));

    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(push).not.toHaveBeenCalled();
  });

  it("친구 id 없이 열어도 서프라이즈 펀딩이면 서프라이즈 개설자 화면으로 보여준다", async () => {
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json({
          success: true,
          data: { ...ownerDetail, type: "SURPRISE" },
          error: null,
        }),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    expect(await screen.findByRole("heading", { name: /서프라이즈 펀딩/ })).toBeInTheDocument();
  });

  it("마감된 펀딩 상세는 뒤로가기 버튼이 있고, 누르면 이전 화면으로 돌아간다", async () => {
    vi.spyOn(window.history, "length", "get").mockReturnValue(3);
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json({
          success: true,
          data: { ...ownerDetail, managementState: "CLOSED", remainingDays: null },
          error: null,
        }),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    await userEvent.click(await screen.findByRole("button", { name: "뒤로가기" }));

    await waitFor(() => expect(back).toHaveBeenCalled());
  });

  it("마감된 내 생일 펀딩은 결과 팡을 연 뒤에만 '롤링페이퍼 보기'를 누를 수 있다", async () => {
    const closed = { ...ownerDetail, managementState: "CLOSED", remainingDays: null };
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json({ success: true, data: closed, error: null }),
      ),
      http.get("*/api/fundings/:fundingId/result", () =>
        HttpResponse.json({
          success: true,
          data: { resultOpenedAt: "2026-11-25T10:00:00" },
          error: null,
        }),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    const button = await screen.findByRole("button", { name: "롤링페이퍼 보기" });
    await waitFor(() => expect(button).toBeEnabled());
  });

  it.each([
    [
      "선물 준비를 마치고 공개 시각이 지났으면 누를 수 있다",
      "2026-11-20T10:00:00",
      "2000-01-01T00:00:00",
      true,
    ],
    ["공개 시각 전이면 누를 수 없다", "2026-11-20T10:00:00", "2099-01-01T00:00:00", false],
    ["선물 준비 전이면 누를 수 없다", null, "2000-01-01T00:00:00", false],
  ])(
    "마감된 서프라이즈 개설자 화면의 '롤링페이퍼 보기'는 %s",
    async (_, giftPreparedAt, revealAt, enabled) => {
      server.use(
        http.get("*/api/fundings/:fundingId/management", () =>
          HttpResponse.json({
            success: true,
            data: {
              ...ownerDetail,
              type: "SURPRISE",
              managementState: "CLOSED",
              remainingDays: null,
              pendingContributionCount: 0,
              giftPreparedAt,
              revealAt,
            },
            error: null,
          }),
        ),
      );
      render(<FundingDetailContainer fundingId="1" />);

      const button = await screen.findByRole("button", { name: "롤링페이퍼 보기" });
      if (enabled) expect(button).toBeEnabled();
      else expect(button).toBeDisabled();
    },
  );

  it("화면을 켜 둔 채 공개 시각이 지나면 '롤링페이퍼 보기'를 누를 수 있게 된다", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-11-24T23:59:00+09:00"));
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json({
          success: true,
          data: {
            ...ownerDetail,
            type: "SURPRISE",
            managementState: "CLOSED",
            remainingDays: null,
            pendingContributionCount: 0,
            giftPreparedAt: "2026-11-20T10:00:00",
            revealAt: "2026-11-25T00:00:00",
          },
          error: null,
        }),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);
    const button = await screen.findByRole("button", { name: "롤링페이퍼 보기" });
    expect(button).toBeDisabled();

    await act(() => vi.advanceTimersByTimeAsync(62_000));

    expect(button).toBeEnabled();
  });

  it("진행 중인 서프라이즈 개설자 화면에는 '롤링페이퍼 보기'가 없다", async () => {
    useSurpriseResponse();
    render(<FundingDetailContainer fundingId="1" />);

    await screen.findByRole("heading", { name: /서프라이즈 펀딩/ });
    expect(screen.queryByRole("button", { name: "롤링페이퍼 보기" })).not.toBeInTheDocument();
  });

  it("마감된 펀딩의 결과가 아직 열 수 없는 409(FUNDING_005)여도 화면은 그대로 두고 버튼에 안내 문구를 보여준다", async () => {
    const closed = { ...ownerDetail, managementState: "CLOSED", remainingDays: null };
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json({ success: true, data: closed, error: null }),
      ),
      http.get("*/api/fundings/:fundingId/result", () =>
        HttpResponse.json(
          {
            success: false,
            data: null,
            error: { code: "FUNDING_005", message: "펀딩이 마감된 후 결과를 확인할 수 있습니다." },
          },
          { status: 409 },
        ),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    const button = await screen.findByRole("button", { name: "홈에서 펑! 터뜨려 주세요" });
    expect(button).toBeDisabled();
  });

  it("되돌아갈 히스토리가 없으면 뒤로가기는 친구 프로필로 이동한다", async () => {
    useSurpriseResponse();
    render(<FundingDetailContainer fundingId="1" friendId="7" />);

    await userEvent.click(await screen.findByRole("button", { name: "뒤로가기" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/friends/7"));
    expect(back).not.toHaveBeenCalled();
  });

  it("되돌아갈 히스토리가 없고 친구 id도 없으면 뒤로가기는 홈으로 이동한다", async () => {
    render(<FundingDetailContainer fundingId="1" />);

    await userEvent.click(await screen.findByRole("button", { name: "뒤로가기" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/home"));
    expect(back).not.toHaveBeenCalled();
  });

  it("친구 id가 있어도 일반 펀딩이면 서프라이즈 화면이 아니다", async () => {
    render(<FundingDetailContainer fundingId="1" friendId="7" />);

    expect(await screen.findByRole("heading", { name: "지유의 생일" })).toBeInTheDocument();
    expect(screen.queryByText(/서프라이즈 펀딩/)).not.toBeInTheDocument();
  });

  it("일반 펀딩 개설자도 확인 대기가 있으면 안내 Tooltip을 보여준다", async () => {
    render(<FundingDetailContainer fundingId="1" />);

    expect(await screen.findByText("확인 대기 2건이 있어요")).toBeInTheDocument();
  });

  it("친구 id가 없는 일반 펀딩도 뒤로가기가 있고, 누르면 이전 화면으로 돌아간다", async () => {
    vi.spyOn(window.history, "length", "get").mockReturnValue(3);
    render(<FundingDetailContainer fundingId="1" />);

    await userEvent.click(await screen.findByRole("button", { name: "뒤로가기" }));

    await waitFor(() => expect(back).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
  });

  it("친구 id가 없으면 펀딩 주인 화면으로 관리 상세를 불러오는 동안 스켈레톤을 보여준다", () => {
    render(<FundingDetailContainer fundingId="1" />);

    expect(screen.getByLabelText("펀딩 불러오는 중")).toHaveAttribute("aria-busy", "true");
  });

  it("펀딩 주인 화면은 관리 상세의 제목·달성률을 보여주고 툴팁은 없다", async () => {
    render(<FundingDetailContainer fundingId="1" />);

    expect(await screen.findByRole("heading", { name: "지유의 생일" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "45");
    expect(screen.queryByText("나도 민재님께 보태볼까요?")).not.toBeInTheDocument();
  });

  it("관리 상세를 불러오지 못하면 안내와 다시 시도를 보여주고, 다시 시도하면 화면이 나온다", async () => {
    server.use(
      http.get(
        "*/api/fundings/:fundingId/management",
        () => HttpResponse.json({}, { status: 500 }),
        {
          once: true,
        },
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    expect(await screen.findByText("펀딩 정보를 불러오지 못했어요")).toBeInTheDocument();
    // 실패 화면에서도 페이지 제목이 읽히고 뒤로 나갈 수 있어야 한다
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { level: 1, name: "펀딩 상세" }),
    );
    expect(screen.getByRole("button", { name: "뒤로가기" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

    expect(await screen.findByRole("heading", { name: "지유의 생일" })).toBeInTheDocument();
  });

  it.each([
    [403, "FUNDING_003", "개설자가 아닌"],
    [404, "FUNDING_002", "없거나 취소된"],
  ])("%s %s(%s 펀딩)면 재시도 안내 대신 notFound를 호출한다", async (status, code) => {
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json(
          { success: false, data: null, error: { code, message: "", detail: null } },
          { status },
        ),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    await waitFor(() => expect(notFound).toHaveBeenCalled());
  });

  it("그 밖의 조회 실패는 notFound를 호출하지 않는다", async () => {
    server.use(
      http.get("*/api/fundings/:fundingId/management", () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);

    expect(await screen.findByText("펀딩 정보를 불러오지 못했어요")).toBeInTheDocument();
    expect(notFound).not.toHaveBeenCalled();
  });

  // 한 번도 받지 못한 쿼리는 재조회 때 pending으로 돌아가 스켈레톤이 뜨므로, 빈 응답으로 성공한 경우만 안내 화면이 남는다
  it("빈 응답 뒤 다시 시도로 재조회하는 동안 버튼을 로딩 상태로 잠근다", async () => {
    let release!: () => void;
    const retryPending = new Promise<void>(resolve => {
      release = resolve;
    });
    server.use(
      http.get(
        "*/api/fundings/:fundingId/management",
        () => HttpResponse.json({ success: true, data: null, error: null }),
        { once: true },
      ),
    );
    render(<FundingDetailContainer fundingId="1" />);
    expect(await screen.findByText("펀딩 정보를 불러오지 못했어요")).toBeInTheDocument();

    server.use(
      http.get("*/api/fundings/:fundingId/management", async () => {
        await retryPending;
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    const retryButton = screen.getByRole("button", { name: "다시 시도" });
    await userEvent.click(retryButton);

    await waitFor(() => expect(retryButton).toHaveAttribute("aria-busy", "true"));
    expect(retryButton).toBeDisabled();
    release();
  });
});
