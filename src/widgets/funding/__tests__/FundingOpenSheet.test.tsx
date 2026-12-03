import { useState } from "react";
import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { mockPointer } from "@/__tests__/mockPointer";
import { pickWheelDate } from "@/__tests__/pickWheelDate";
import { usePayoutAccountsQuery } from "@/hooks/queries/payout-account/usePayoutAccountsQuery";
import { useWishesQuery } from "@/hooks/queries/wish/useWishesQuery";
import type { FundingWish } from "@/types/funding/funding";
import type { WishResponse } from "@/types/wish/wish";
import FundingOpenSheet from "@/widgets/funding/FundingOpenSheet";

const { createFunding } = vi.hoisted(() => ({ createFunding: vi.fn() }));
vi.mock("@/hooks/mutations/funding/useCreateFundingMutation", () => ({
  useCreateFundingMutation: () => ({ mutateAsync: createFunding, isPending: false }),
}));
vi.mock("@/hooks/queries/wish/useWishesQuery");
vi.mock("@/hooks/queries/payout-account/usePayoutAccountsQuery", () => ({
  usePayoutAccountsQuery: vi.fn(() => ({ data: [] })),
}));

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/queries/user/useMyProfileQuery", () => ({
  useMyProfileQuery: () => ({ data: { name: "지유" } }),
}));

// jsdom 정적 이미지 처리와 dialog 미구현 API를 단순 대체한다
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

const wish: WishResponse = {
  id: 468,
  productName: "상품468",
  productImageUrl: "https://example.com/468.png",
  price: 468000,
  productUrl: "https://example.com",
  sellerName: "쿠팡 Apple 공식 브랜드관",
  status: "AVAILABLE",
  fundingId: null,
};

const CREATED = {
  fundingId: 77,
  shareKey: "share-key-77",
  type: "NORMAL",
  status: "ACTIVE",
  shareUrl: "https://example.com/share/share-key-77",
  deadline: "2027-12-25T23:59:59.999999",
};

const mockWishes = () =>
  vi.mocked(useWishesQuery).mockReturnValue({
    data: { content: [wish], page: 0, size: 10, totalElements: 1, hasNext: false },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useWishesQuery>);

function Harness({ initialWish }: { initialWish?: FundingWish }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button onClick={() => setOpen(true)}>열기</button>
      <FundingOpenSheet open={open} onClose={() => setOpen(false)} initialWish={initialWish} />
    </>
  );
}

describe("FundingOpenSheet", () => {
  beforeEach(mockWishes);
  beforeEach(() => push.mockClear());
  beforeEach(() => {
    createFunding.mockReset();
  });
  beforeEach(() => {
    mockPointer("coarse");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 13));
  });
  afterEach(() => vi.useRealTimers());

  it("처음에는 펀딩 열기 제목과 위시 선택 화면을 보여준다", () => {
    render(<Harness />);

    expect(screen.getByText("펀딩 열기")).toBeInTheDocument();
    expect(screen.getByText("내 위시에서 고르기")).toBeInTheDocument();
  });

  it("위시를 선택하면 제목이 금액 정보로 바뀌고 목표 금액 입력 화면으로 교체된다", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("button", { name: /상품468/ }));

    expect(await screen.findByText("금액 정보")).toBeInTheDocument();
    expect(screen.queryByText("펀딩 열기")).not.toBeInTheDocument();
    expect(screen.queryByText("내 위시에서 고르기")).not.toBeInTheDocument();
    expect(screen.getByLabelText("목표 금액")).toHaveValue("");
  });

  it("시트를 그만두고 다시 열면 위시 선택부터 다시 시작한다", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
    await screen.findByText("금액 정보");

    await userEvent.click(screen.getByRole("button", { name: "닫기" }));
    await userEvent.click(screen.getByRole("button", { name: "그만두기" }));
    await userEvent.click(screen.getByRole("button", { name: "열기", hidden: true }));

    expect(await screen.findByText("펀딩 열기")).toBeInTheDocument();
    expect(screen.getByText("내 위시에서 고르기")).toBeInTheDocument();
  });

  it("initialWish가 있으면 위시 선택 없이 금액 정보부터 시작한다", () => {
    render(
      <FundingOpenSheet
        open
        onClose={vi.fn()}
        initialWish={{ id: 1, productName: "모자", price: 429000 }}
      />,
    );

    expect(screen.getByText("금액 정보")).toBeInTheDocument();
    expect(screen.queryByText("내 위시에서 고르기")).not.toBeInTheDocument();
    expect(screen.getByLabelText("목표 금액")).toBeInTheDocument();
  });

  it("initialWish로 시작한 시트를 그만두고 다시 열면 입력값 없이 금액 정보부터 시작한다", async () => {
    render(<Harness initialWish={{ id: 1, productName: "모자", price: 429000 }} />);
    await userEvent.type(screen.getByLabelText("목표 금액"), "1000");

    await userEvent.click(screen.getByRole("button", { name: "닫기" }));
    await userEvent.click(screen.getByRole("button", { name: "그만두기" }));
    await userEvent.click(screen.getByRole("button", { name: "열기", hidden: true }));

    expect(await screen.findByText("금액 정보")).toBeInTheDocument();
    expect(screen.queryByText("내 위시에서 고르기")).not.toBeInTheDocument();
    expect(screen.getByLabelText("목표 금액")).toHaveValue("");
  });

  describe("X 버튼 이탈 확인", () => {
    it("initialWish로 시작하면 입력 전이라도 X를 누를 때 Dialog가 뜬다", async () => {
      const onClose = vi.fn();
      render(
        <FundingOpenSheet
          open
          onClose={onClose}
          initialWish={{ id: 1, productName: "모자", price: 429000 }}
        />,
      );

      await userEvent.click(screen.getByRole("button", { name: "닫기" }));

      expect(screen.getByText("펀딩 만들기를 그만둘까요?")).toBeVisible();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("위시를 고르기 전에는 확인 없이 바로 닫는다", async () => {
      const onClose = vi.fn();
      render(<FundingOpenSheet open onClose={onClose} />);

      await userEvent.click(screen.getByRole("button", { name: "닫기" }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.getByText("펀딩 만들기를 그만둘까요?")).not.toBeVisible();
    });

    it("위시를 고른 뒤 X를 누르면 Dialog가 뜨고 시트는 닫히지 않는다", async () => {
      const onClose = vi.fn();
      render(<FundingOpenSheet open onClose={onClose} />);
      await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
      await screen.findByText("금액 정보");

      await userEvent.click(screen.getByRole("button", { name: "닫기" }));

      expect(screen.getByText("펀딩 만들기를 그만둘까요?")).toBeVisible();
      expect(screen.getByText("지금까지 입력한 내용은 저장되지 않아요.")).toBeVisible();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("계속 만들기를 누르면 Dialog만 닫히고 입력값이 남는다", async () => {
      const onClose = vi.fn();
      render(<FundingOpenSheet open onClose={onClose} />);
      await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
      await userEvent.type(await screen.findByLabelText("목표 금액"), "1000");

      await userEvent.click(screen.getByRole("button", { name: "닫기" }));
      await userEvent.click(screen.getByRole("button", { name: "계속 만들기" }));

      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByLabelText("목표 금액")).toHaveValue("1,000");
    });

    it("그만두기를 누르면 시트를 닫는다", async () => {
      const onClose = vi.fn();
      render(<FundingOpenSheet open onClose={onClose} />);
      await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
      await screen.findByText("금액 정보");

      await userEvent.click(screen.getByRole("button", { name: "닫기" }));
      await userEvent.click(screen.getByRole("button", { name: "그만두기" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("금액 정보 → 펀딩 정보 → 계좌 정보 단계", () => {
    const goToAccountStep = async () => {
      render(<Harness />);
      await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
      // 필드 모션이 끝나면 자동 포커스가 걸려 타이핑 도중 포커스를 가져가므로, 먼저 포커스가 옮겨올 때까지 기다린다
      const amount = await screen.findByLabelText("목표 금액");
      await waitFor(() => expect(amount).toHaveFocus(), { timeout: 3000 });
      await userEvent.type(amount, "1000{Enter}");
      await userEvent.click(screen.getByRole("button", { name: "다음" }));
      // 숨겨진 단계의 버튼과 겹치므로 마지막(가장 나중에 마운트된 단계)을 쓴다
      await userEvent.click(await screen.findByRole("button", { name: "마감일 선택해주세요" }));
      await pickWheelDate(userEvent.setup(), { year: 2027, month: 12, day: 25 });
      const story = screen.getByLabelText("사연");
      await waitFor(() => expect(story).toHaveFocus(), { timeout: 3000 });
      await userEvent.type(story, "생일 선물");
      fireEvent.blur(story);
      await userEvent.click(screen.getAllByRole("button", { name: "다음" }).at(-1)!);
    };

    it("금액 정보에서 다음을 누르면 제목이 펀딩 정보로 바뀌고 마감일 입력 화면이 나타난다", async () => {
      render(<Harness />);
      await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
      const amount = await screen.findByLabelText("목표 금액");
      await waitFor(() => expect(amount).toHaveFocus(), { timeout: 3000 });
      await userEvent.type(amount, "1000{Enter}");

      await userEvent.click(screen.getByRole("button", { name: "다음" }));

      expect(await screen.findByText("펀딩 정보")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "마감일 선택해주세요" })).toBeInTheDocument();
    });

    it("펀딩 정보에서 이전을 누르면 금액 정보로 돌아가 입력했던 목표 금액이 남아 있다", async () => {
      await goToAccountStep();
      await userEvent.click((await screen.findAllByRole("button", { name: "이전" })).at(0)!);

      expect(screen.getByText("금액 정보")).toBeInTheDocument();
      expect(screen.getByLabelText("목표 금액")).toHaveValue("1,000");
    });

    it("다음을 누르면 제목이 계좌 정보로 바뀌고 계좌 입력 화면이 나타난다", async () => {
      await goToAccountStep();

      expect(await screen.findByText("계좌 정보")).toBeInTheDocument();
      expect(screen.getByLabelText("계좌번호")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "펀딩 열기" })).toBeInTheDocument();
      expect(usePayoutAccountsQuery).toHaveBeenCalled();
    });

    it("이전을 누르면 펀딩 정보로 돌아오고 입력했던 값이 그대로 남아 있다", async () => {
      await goToAccountStep();
      await userEvent.click((await screen.findAllByRole("button", { name: "이전" })).at(-1)!);

      expect(screen.getByText("펀딩 정보")).toBeInTheDocument();
      expect(screen.getByLabelText("사연")).toHaveValue("생일 선물");
      expect(screen.getByLabelText("목표 금액")).toHaveValue("1,000");
    });

    describe("펀딩 열기 확인 시트", () => {
      const openConfirm = async () => {
        vi.mocked(usePayoutAccountsQuery).mockReturnValue({
          data: [{ accountNumber: "100159014821", bank: "TOSS_BANK", isDefault: true }],
        } as unknown as ReturnType<typeof usePayoutAccountsQuery>);
        await goToAccountStep();
        await userEvent.click(await screen.findByRole("button", { name: "펀딩 열기" }));
        await screen.findByText("이대로 펀딩을 열까요?");
      };

      // 숨겨진 정보 단계의 입력값과 구분하기 위해 확인 시트 안에서만 찾는다
      const confirmSheet = () =>
        within(screen.getByText("이대로 펀딩을 열까요?").closest("dialog") as HTMLElement);

      afterEach(() => {
        vi.mocked(usePayoutAccountsQuery).mockReturnValue({
          data: [],
        } as unknown as ReturnType<typeof usePayoutAccountsQuery>);
      });

      it("펀딩 열기를 누르면 입력한 값이 채워진 확인 시트가 열린다", async () => {
        await openConfirm();

        expect(confirmSheet().getByText("상품468")).toBeInTheDocument();
        expect(confirmSheet().getByText("1,000원")).toBeInTheDocument();
        expect(confirmSheet().getByText("12월 25일")).toBeInTheDocument();
        expect(confirmSheet().getByText("생일 선물")).toBeInTheDocument();
        expect(confirmSheet().getByText("100159014821")).toBeInTheDocument();
      });

      it("미리보기를 누르면 내 닉네임 제목과 입력한 값이 담긴 미리보기가 열린다", async () => {
        await openConfirm();

        await userEvent.click(confirmSheet().getByRole("button", { name: "미리보기" }));

        const preview = within(await screen.findByRole("dialog", { name: "미리보기" }));
        expect(preview.getByText("지유의 펀딩")).toBeInTheDocument();
        expect(preview.getByText("마감 12월 25일 · 목표가 1,000")).toBeInTheDocument();
        expect(preview.getByRole("progressbar", { name: "펀딩 달성률" })).toHaveAttribute(
          "aria-valuenow",
          "60",
        );
      });

      it("펀딩 열기로 개설 요청을 보내고 성공하면 이동 없이 완료 시트를 보여준다", async () => {
        createFunding.mockResolvedValue(CREATED);
        await openConfirm();

        await userEvent.click(confirmSheet().getByRole("button", { name: "펀딩 열기" }));

        expect(createFunding).toHaveBeenCalledWith({
          wishId: 468,
          bank: "TOSS_BANK",
          accountNumber: "100159014821",
          targetAmount: 1000,
          deadline: "2027-12-25",
          story: "생일 선물",
          promise: undefined,
        });
        expect(await screen.findByText("펀딩이 시작됐어요!")).toBeInTheDocument();
        expect(screen.getByText("친구들에게 공유해 볼까요?")).toBeInTheDocument();
        expect(screen.getByText("지유의 펀딩")).toBeInTheDocument();
        expect(screen.queryByText("서프라이즈가 시작됐어요!")).not.toBeInTheDocument();
        expect(push).not.toHaveBeenCalled();
      });

      it("완료 시트를 닫으면 개설한 펀딩 상세로 이동한다", async () => {
        createFunding.mockResolvedValue(CREATED);
        await openConfirm();
        await userEvent.click(confirmSheet().getByRole("button", { name: "펀딩 열기" }));
        const complete = within(
          (await screen.findByText("펀딩이 시작됐어요!")).closest("dialog") as HTMLElement,
        );

        await userEvent.click(complete.getByRole("button", { name: "닫기" }));

        await waitFor(() => expect(push).toHaveBeenCalledWith("/funding/77"));
      });

      it("개설 요청이 끝나기 전에는 펀딩 열기 버튼이 잠겨 더블클릭해도 한 번만 요청한다", async () => {
        await openConfirm();
        const confirmButton = confirmSheet().getByRole("button", { name: "펀딩 열기" });

        await userEvent.dblClick(confirmButton);

        expect(createFunding).toHaveBeenCalledTimes(1);
        expect(confirmButton).toBeDisabled();
      });

      it("개설 요청이 실패하면 펀딩 열기 버튼 잠금이 풀려 다시 누를 수 있다", async () => {
        createFunding.mockRejectedValue(new Error("fail"));
        await openConfirm();
        const confirmButton = confirmSheet().getByRole("button", { name: "펀딩 열기" });

        await userEvent.click(confirmButton);
        await userEvent.click(confirmButton);

        expect(createFunding).toHaveBeenCalledTimes(2);
        expect(push).not.toHaveBeenCalled();
      });

      it("금액 정보를 변경하면 확인 시트에 수정된 목표 금액이 반영되고 그 값으로 요청한다", async () => {
        await openConfirm();
        await userEvent.click(screen.getAllByRole("button", { name: /변경하기/ })[0]);

        await userEvent.type(screen.getAllByLabelText("목표 금액").at(-1)!, "0");
        await userEvent.click(await screen.findByRole("button", { name: "수정 완료" }));

        await waitFor(() => expect(confirmSheet().getByText("10,000원")).toBeInTheDocument());
        await userEvent.click(confirmSheet().getByRole("button", { name: "펀딩 열기" }));
        expect(createFunding).toHaveBeenCalledWith(
          expect.objectContaining({ targetAmount: 10000 }),
        );
      });

      it("펀딩 정보를 변경하면 확인 시트에 수정된 값이 반영된다", async () => {
        await openConfirm();
        await userEvent.click(screen.getAllByRole("button", { name: /변경하기/ })[1]);

        const editButton = await screen.findByRole("button", { name: "수정 완료" });
        expect(editButton).toBeDisabled();
        await userEvent.type(screen.getAllByLabelText("사연").at(-1)!, "!");
        await userEvent.click(editButton);

        await waitFor(() => expect(confirmSheet().getByText("생일 선물!")).toBeInTheDocument());
        expect(screen.queryByRole("button", { name: "수정 완료" })).not.toBeInTheDocument();
      });

      it("계좌를 변경하면 확인 시트에 수정된 계좌번호가 반영된다", async () => {
        await openConfirm();
        await userEvent.click(screen.getAllByRole("button", { name: /변경하기/ })[2]);

        await userEvent.type(screen.getAllByLabelText("계좌번호").at(-1)!, "9");
        await userEvent.click(await screen.findByRole("button", { name: "수정 완료" }));

        await waitFor(() => expect(confirmSheet().getByText("1001590148219")).toBeInTheDocument());
      });

      it("확인 시트에서 수정한 값으로 개설 요청을 보낸다", async () => {
        await openConfirm();
        await userEvent.click(screen.getAllByRole("button", { name: /변경하기/ })[1]);
        await userEvent.type(screen.getAllByLabelText("사연").at(-1)!, "!");
        await userEvent.click(await screen.findByRole("button", { name: "수정 완료" }));
        await waitFor(() => expect(confirmSheet().getByText("생일 선물!")).toBeInTheDocument());

        await userEvent.click(confirmSheet().getByRole("button", { name: "펀딩 열기" }));

        expect(createFunding).toHaveBeenCalledWith(
          expect.objectContaining({ story: "생일 선물!" }),
        );
      });

      it("확인 시트에서 수정하고 그냥 닫으면 입력 단계는 수정 전 값을 유지하고 다시 열어도 수정 전 값으로 요청한다", async () => {
        await openConfirm();
        await userEvent.click(screen.getAllByRole("button", { name: /변경하기/ })[1]);
        await userEvent.type(screen.getAllByLabelText("사연").at(-1)!, "!");
        await userEvent.click(await screen.findByRole("button", { name: "수정 완료" }));
        await waitFor(() => expect(confirmSheet().getByText("생일 선물!")).toBeInTheDocument());

        const dialog = screen.getByText("이대로 펀딩을 열까요?").closest("dialog") as HTMLElement;
        await userEvent.click(confirmSheet().getByRole("button", { name: "닫기" }));
        await waitFor(() => expect(dialog).not.toHaveAttribute("open"));

        await userEvent.click(screen.getByRole("button", { name: "펀딩 열기" }));
        await screen.findByText("이대로 펀딩을 열까요?");
        await userEvent.click(confirmSheet().getByRole("button", { name: "펀딩 열기" }));

        expect(createFunding).toHaveBeenCalledWith(expect.objectContaining({ story: "생일 선물" }));
      });
    });

    it("계좌 단계에 들어가기 전에는 대표 계좌를 조회하지 않는다", async () => {
      vi.mocked(usePayoutAccountsQuery).mockClear();
      render(<Harness />);
      await userEvent.click(screen.getByRole("button", { name: /상품468/ }));
      await screen.findByText("금액 정보");

      expect(usePayoutAccountsQuery).not.toHaveBeenCalled();
    });
  });

  it("open이 false면 위시를 조회하지 않는다", () => {
    vi.mocked(useWishesQuery).mockClear();

    render(<FundingOpenSheet open={false} onClose={vi.fn()} />);

    expect(useWishesQuery).not.toHaveBeenCalled();
  });
});
