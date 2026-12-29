import { useState } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import FundingTransferGuideSheet from "@/widgets/funding/FundingTransferGuideSheet";

// 정적 import 이미지는 jsdom에서 문자열이라 next/image가 width 누락 에러를 던진다. 단순 img로 대체한다.
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

// jsdom에 없는 dialog API를 단순 대체한다
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

const ACCOUNT = {
  bank: "TOSS_BANK",
  accountHolder: "김지유",
  accountNumber: "1000-1234-5678",
} as const;

type HarnessProps = {
  onClose?: () => void;
  onComplete?: () => void;
  closeOnComplete?: boolean;
  isPending?: boolean;
};

function Harness({
  onClose,
  onComplete = vi.fn(),
  closeOnComplete = false,
  isPending,
}: HarnessProps) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button onClick={() => setOpen(true)}>열기</button>
      <FundingTransferGuideSheet
        open={open}
        hostName="지유"
        amount={50000}
        account={ACCOUNT}
        isPending={isPending}
        onClose={() => {
          onClose?.();
          setOpen(false);
        }}
        onComplete={() => {
          onComplete();
          if (closeOnComplete) setOpen(false);
        }}
      />
    </>
  );
}

const getComplete = () => screen.getByRole("button", { name: "완료하기" });
const getCheckbox = () => screen.getByRole("checkbox", { name: "송금했어요" });
const getYes = () => screen.getByRole("button", { name: "예" });
// 완료하기 → 확인 Dialog의 '예'
const complete = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(getComplete());
  await user.click(getYes());
};

describe("FundingTransferGuideSheet", () => {
  it("제목에 개설자 이름과 천 단위 쉼표가 들어간 금액을 보여준다", () => {
    render(<Harness />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("지유의 계좌로");
    expect(heading).toHaveTextContent("50,000원");
  });

  it("계좌 카드에 예금주와 은행명·계좌번호를 보여준다", () => {
    render(<Harness />);

    expect(screen.getByText("김지유")).toBeInTheDocument();
    expect(screen.getByText("토스뱅크 1000-1234-5678")).toBeInTheDocument();
  });

  it("계좌복사를 누르면 은행명과 계좌번호를 클립보드에 복사하고 성공 토스트를 띄운다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    await user.click(screen.getByRole("button", { name: "계좌복사" }));

    expect(writeText).toHaveBeenCalledWith("토스뱅크 1000-1234-5678");
    expect(await screen.findByText("계좌번호를 복사했어요")).toBeInTheDocument();
  });

  it("클립보드 쓰기가 실패하면 실패 토스트를 띄운다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));

    await user.click(screen.getByRole("button", { name: "계좌복사" }));

    expect(await screen.findByText("복사하지 못했어요")).toBeInTheDocument();
  });

  it("복사 대기 중 시트를 닫았다 다시 열면 늦게 끝난 복사의 토스트를 띄우지 않는다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    let resolveCopy!: () => void;
    vi.spyOn(navigator.clipboard, "writeText").mockReturnValue(
      new Promise<void>(resolve => (resolveCopy = resolve)),
    );

    await user.click(screen.getByRole("button", { name: "계좌복사" }));
    await user.click(screen.getByRole("button", { name: "뒤로 가기" }));
    await user.click(screen.getByRole("button", { name: "열기" }));
    await act(async () => resolveCopy());

    expect(screen.queryByText("계좌번호를 복사했어요")).not.toBeInTheDocument();
  });

  it("송금했어요를 체크해야 완료하기가 활성화되고 확인까지 누르면 onComplete가 호출된다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);

    expect(getComplete()).toBeDisabled();

    await user.click(getCheckbox());
    expect(getComplete()).toBeEnabled();
    await user.click(getCheckbox());
    expect(getComplete()).toBeDisabled();

    await user.click(getCheckbox());
    await complete(user);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("뒤로가기를 누르면 onClose가 호출되고, 체크한 채 닫았다 다시 열면 체크가 해제돼 있다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await user.click(getCheckbox());

    await user.click(screen.getByRole("button", { name: "뒤로 가기" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "열기" }));
    expect(getCheckbox()).not.toBeChecked();
  });

  it("요청 중(isPending)이면 확인 Dialog의 '예'가 로딩 상태로 잠긴다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness isPending onComplete={onComplete} />);
    await user.click(getCheckbox());
    await user.click(getComplete());

    expect(getYes()).toHaveAttribute("aria-busy", "true");
    expect(getYes()).toBeDisabled();
    await user.click(getYes());
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("완료에 성공해도 부모가 닫기 전까지 '예'의 로딩 상태를 유지한다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(getCheckbox());

    await complete(user);

    expect(getYes()).toHaveAttribute("aria-busy", "true");
    expect(getYes()).toBeDisabled();
  });

  it("완료 후 부모가 닫았다 다시 열면 체크가 해제되고 다시 완료할 수 있다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} closeOnComplete />);
    await user.click(getCheckbox());
    await complete(user);

    await user.click(screen.getByRole("button", { name: "열기" }));
    expect(getCheckbox()).not.toBeChecked();
    expect(getComplete()).toBeDisabled();

    await user.click(getCheckbox());
    await complete(user);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  describe("복사 토스트 표시 시간", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("연속으로 복사하면 마지막 복사 시점부터 2초 동안 보여준다", async () => {
      // user-event는 가짜 타이머에서 멈추므로 클립보드 stub만 먼저 설치하고 클릭은 fireEvent로 한다
      userEvent.setup();
      // 토스트의 퇴장 애니메이션까지 같은 시계로 돌려야 끝난다
      vi.useFakeTimers({
        toFake: [
          "setTimeout",
          "clearTimeout",
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
      render(<Harness />);
      const copy = screen.getByRole("button", { name: "계좌복사" });
      const clickCopy = () => act(async () => void fireEvent.click(copy));

      await clickCopy();
      expect(screen.getByText("계좌번호를 복사했어요")).toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(1500));
      await clickCopy();
      // 첫 복사 기준이었다면 이미 사라졌을 시점이다
      await act(() => vi.advanceTimersByTimeAsync(1500));
      expect(screen.getByText("계좌번호를 복사했어요")).toBeInTheDocument();

      // 남은 표시 시간 500ms와 퇴장 애니메이션을 넘긴다
      await act(() => vi.advanceTimersByTimeAsync(600));
      await act(() => vi.advanceTimersByTimeAsync(500));
      vi.useRealTimers();
      await waitFor(() =>
        expect(screen.queryByText("계좌번호를 복사했어요")).not.toBeInTheDocument(),
      );
    });
  });
});

describe("FundingTransferGuideSheet 송금 확인 Dialog", () => {
  const renderSheet = (onComplete: () => void | Promise<unknown> = vi.fn()) =>
    render(
      <FundingTransferGuideSheet
        open
        hostName="지유"
        amount={50000}
        account={ACCOUNT}
        onClose={vi.fn()}
        onComplete={onComplete}
      />,
    );
  const queryConfirm = () => screen.queryByRole("dialog", { name: "정말 송금하셨나요?" });
  const openConfirm = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(getCheckbox());
    await user.click(getComplete());
  };

  it("완료하기를 누르면 onComplete 대신 확인 Dialog를 띄운다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    renderSheet(onComplete);

    expect(queryConfirm()).not.toBeInTheDocument();
    await openConfirm(user);

    expect(queryConfirm()).toHaveAccessibleDescription(
      /계좌 복사 후 사용하시는 은행으로\s*이동해서 보태주세요/,
    );
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("아니오를 누르면 요청 없이 Dialog만 닫고 다시 열 수 있다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    renderSheet(onComplete);
    await openConfirm(user);

    await user.click(screen.getByRole("button", { name: "아니오" }));

    expect(queryConfirm()).not.toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(getComplete());
    expect(queryConfirm()).toBeInTheDocument();
  });

  it("예를 연속으로 눌러도 onComplete는 한 번만 호출되고, 끝나기 전까지 Dialog를 잠근다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn(() => new Promise<void>(() => {}));
    renderSheet(onComplete);
    await openConfirm(user);

    await user.dblClick(screen.getByRole("button", { name: "예" }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "예" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "아니오" })).toBeDisabled();
    expect(getComplete()).not.toHaveAttribute("aria-busy", "true");
  });

  it("완료에 실패하면 Dialog를 닫고, 다시 확인해 재시도할 수 있다", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn(() => Promise.reject(new Error("실패")));
    renderSheet(onComplete);
    await openConfirm(user);

    await user.click(getYes());
    await waitFor(() => expect(queryConfirm()).not.toBeInTheDocument());
    await complete(user);

    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("확인 Dialog에서 ESC를 누르면 Dialog만 닫고 시트는 닫지 않는다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await openConfirm(user);

    fireEvent(queryConfirm()!, new Event("cancel", { bubbles: true, cancelable: true }));

    expect(queryConfirm()).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("FundingTransferGuideSheet 문구 덮어쓰기", () => {
  const renderSheet = (
    props: { sheetTitle?: string; description?: string; confirmDescription?: string } = {},
  ) =>
    render(
      <FundingTransferGuideSheet
        open
        hostName="지유"
        amount={50000}
        account={ACCOUNT}
        onClose={vi.fn()}
        onComplete={vi.fn()}
        {...props}
      />,
    );

  it("sheetTitle과 description을 주지 않으면 보태기용 기본 문구를 보여준다", () => {
    renderSheet();

    expect(screen.getByText("보태러 가기")).toBeInTheDocument();
    expect(
      screen.getByText(/송금 후 보탬으로 다시 돌아와서\s*완료하기를 눌러야지 보태기가 완료돼요/),
    ).toBeInTheDocument();
  });

  it("confirmDescription을 주면 확인 Dialog의 기본 설명 대신 보여준다", async () => {
    const user = userEvent.setup();
    renderSheet({ confirmDescription: "이동해서 송금해주세요" });
    await user.click(getCheckbox());

    await user.click(getComplete());

    expect(screen.getByRole("dialog", { name: "정말 송금하셨나요?" })).toHaveAccessibleDescription(
      "이동해서 송금해주세요",
    );
  });

  it("sheetTitle과 description을 주면 기본 문구 대신 보여준다", () => {
    renderSheet({
      sheetTitle: "송금하기",
      description: "송금한 뒤 돌아와서\n완료하기를 눌러주세요",
    });

    expect(screen.getByText("송금하기")).toBeInTheDocument();
    expect(screen.getByText(/송금한 뒤 돌아와서\s*완료하기를 눌러주세요/)).toBeInTheDocument();
    expect(screen.queryByText("보태러 가기")).not.toBeInTheDocument();
    expect(screen.queryByText(/보태기가 완료돼요/)).not.toBeInTheDocument();
  });
});
