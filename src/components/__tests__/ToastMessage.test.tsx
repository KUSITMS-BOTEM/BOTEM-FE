import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import ToastMessage, { shouldDismissToast } from "@/components/ToastMessage";
import { useToast } from "@/hooks/useToast";

describe("ToastMessage", () => {
  it("show가 true면 text가 화면에 보인다", () => {
    render(<ToastMessage show text="문구" />);

    expect(screen.getByText("문구")).toBeInTheDocument();
  });

  it("show가 false면 text가 화면에 보이지 않는다", () => {
    render(<ToastMessage show={false} text="문구" />);

    expect(screen.queryByText("문구")).not.toBeInTheDocument();
  });

  it("state가 true면 success 아이콘(16x16)과 success 색상 클래스가 적용된다", () => {
    const { container } = render(<ToastMessage show text="문구" state />);

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 16 16");
    expect(svg?.closest("span")).toHaveClass("text-semantic-icon-success");
  });

  it("state가 false면 danger 아이콘(24x24)과 danger 색상 클래스가 적용된다", () => {
    const { container } = render(<ToastMessage show text="문구" state={false} />);

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg?.closest("span")).toHaveClass("text-semantic-icon-danger");
  });

  it("state가 없고 withIcon을 전달하면 커스텀 아이콘이 default 색상으로 그대로 렌더된다", () => {
    render(<ToastMessage show text="문구" withIcon={<svg data-testid="custom-icon" />} />);

    const icon = screen.getByTestId("custom-icon");
    expect(icon).toBeInTheDocument();
    expect(icon.closest("span")).toHaveClass("text-semantic-icon-default");
  });

  it("state가 true면 withIcon을 같이 넘겨도 무시되고 강제 체크 아이콘이 렌더된다", () => {
    const { container } = render(
      <ToastMessage show text="문구" state withIcon={<svg data-testid="custom-icon" />} />,
    );

    expect(screen.queryByTestId("custom-icon")).not.toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 16 16");
  });

  it("state와 withIcon이 모두 없으면 아이콘 영역 자체가 렌더되지 않는다", () => {
    const { container } = render(<ToastMessage show text="문구" />);

    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByText("문구").closest("div")?.className).not.toContain("gap-2");
  });

  it("showButton이 true면 buttonText가 버튼으로 렌더되고 클릭 시 onButtonClick이 1번 호출된다", async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();
    render(
      <ToastMessage show text="문구" showButton buttonText="확인" onButtonClick={handleClick} />,
    );

    await user.click(screen.getByRole("button", { name: "확인" }));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("showButton을 생략하면(기본값 false) 버튼이 렌더되지 않는다", () => {
    render(<ToastMessage show text="문구" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("className을 전달하면 기본 클래스와 병합되어 토스트 요소에 적용된다", () => {
    const { container } = render(<ToastMessage show text="문구" className="mt-4" />);

    const toast = container.querySelector(".rounded-2xl") as HTMLElement;
    expect(toast.className).toContain("mt-4");
    expect(toast.className).toContain("w-80");
  });

  it("루트 요소에 role=status가 적용되어 스크린리더가 토스트 등장을 읽을 수 있다", () => {
    const { container } = render(<ToastMessage show text="문구" />);

    expect(container.querySelector('[role="status"]')).toBeInTheDocument();
  });

  it("숨기면서 문구와 버튼을 비워도 사라지는 동안에는 이전 내용을 보여준다", async () => {
    const { rerender } = render(
      <ToastMessage
        show
        text="처리했어요"
        showButton
        buttonText="실행 취소"
        onButtonClick={vi.fn()}
      />,
    );

    rerender(<ToastMessage show={false} text="" />);

    expect(screen.getByText("처리했어요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "실행 취소" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("처리했어요")).not.toBeInTheDocument());
  });

  it("아래로 충분히 밀거나 빠르게 밀 때만 닫는다", () => {
    expect(shouldDismissToast(31, 0)).toBe(true);
    expect(shouldDismissToast(0, 501)).toBe(true);
    expect(shouldDismissToast(30, 500)).toBe(false);
    expect(shouldDismissToast(-40, -600)).toBe(false);
  });
});

describe("ToastMessage 밀어서 닫은 뒤", () => {
  function CopyToast() {
    const { toast, showToast } = useToast<string>(10_000);
    return (
      <>
        <button type="button" onClick={() => showToast("복사했어요")}>
          복사
        </button>
        <ToastMessage show={toast !== null} text={toast ?? ""} />
      </>
    );
  }

  it("같은 문구를 다시 띄우면 다시 보인다", async () => {
    const user = userEvent.setup();
    const pointer = { isPrimary: true, button: 0, pointerId: 1, clientX: 0 };
    const nextFrame = () => new Promise(resolve => setTimeout(resolve, 50));
    render(<CopyToast />);
    await user.click(screen.getByRole("button", { name: "복사" }));

    fireEvent.pointerDown(screen.getByText("복사했어요"), { ...pointer, clientY: 0 });
    await nextFrame();
    fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientY: 100 });
    await nextFrame();
    fireEvent.pointerUp(window, { ...pointer, clientY: 100 });
    await waitFor(() => expect(screen.queryByText("복사했어요")).not.toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "복사" }));

    expect(await screen.findByText("복사했어요")).toBeInTheDocument();
  });
});
