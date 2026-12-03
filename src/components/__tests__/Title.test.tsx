import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Title from "@/components/Title";

describe("Title", () => {
  it("title 텍스트가 렌더된다", () => {
    render(<Title title="제목" />);

    expect(screen.getByText("제목")).toBeInTheDocument();
  });

  it("description을 생략하면 렌더되지 않는다", () => {
    render(<Title title="제목" />);

    expect(screen.queryByText("설명")).not.toBeInTheDocument();
  });

  it("description을 전달하면 텍스트가 렌더된다", () => {
    render(<Title title="제목" description="설명" />);

    expect(screen.getByText("설명")).toBeInTheDocument();
  });

  it("showButton을 생략하면 기본값 false로 버튼이 렌더되지 않는다", () => {
    render(<Title title="제목" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("showButton과 buttonLabel을 전달하면 해당 텍스트로 버튼이 렌더된다", () => {
    render(<Title title="제목" showButton buttonLabel="확인" onButtonClick={() => {}} />);

    expect(screen.getByRole("button", { name: "확인" })).toBeInTheDocument();
  });

  it("버튼 클릭 시 onButtonClick이 호출된다", async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();
    render(<Title title="제목" showButton buttonLabel="버튼" onButtonClick={handleClick} />);

    await user.click(screen.getByRole("button", { name: "버튼" }));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("type을 생략하면 기본값 pretendard로 title에 Pretendard 폰트와 font-bold 클래스가 적용된다", () => {
    render(<Title title="제목" />);
    const titleElement = screen.getByText("제목");

    expect(titleElement.className).toContain("--font-family-pretendard");
    expect(titleElement.className).toContain("font-bold");
  });

  it('type="a2z"면 title에 A2Z 폰트와 font-semibold 클래스가 적용된다', () => {
    render(<Title title="제목" type="a2z" />);
    const titleElement = screen.getByText("제목");

    expect(titleElement.className).toContain("--font-family-a2-z");
    expect(titleElement.className).toContain("font-semibold");
    expect(titleElement.className).not.toContain("--font-family-pretendard");
  });

  it("title에 \\n이 포함되면 줄바꿈되어 보이도록 whitespace-pre-line 클래스가 적용된다", () => {
    render(<Title title={"첫째 줄\n둘째 줄"} />);

    expect(screen.getByText(/첫째 줄/).className).toContain("whitespace-pre-line");
  });

  it("titleSize를 생략하면 기본값 24px이 title에 적용된다", () => {
    render(<Title title="제목" />);

    expect(screen.getByText("제목")).toHaveStyle({ fontSize: "24px" });
  });

  it("titleSize를 전달하면 해당 값이 title에 적용된다", () => {
    render(<Title title="제목" titleSize={32} />);

    expect(screen.getByText("제목")).toHaveStyle({ fontSize: "32px" });
  });

  it("descriptionSize를 전달하면 해당 값이 description에 적용된다", () => {
    render(<Title title="제목" description="설명" descriptionSize={12} />);

    expect(screen.getByText("설명")).toHaveStyle({ fontSize: "12px" });
  });

  it("as를 생략하면 제목 태그 없이 렌더되고, h2·h1을 주면 해당 레벨의 제목이 된다", () => {
    const { rerender } = render(<Title title="제목" />);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();

    rerender(<Title as="h2" title="제목" />);
    expect(screen.getByRole("heading", { level: 2, name: "제목" })).toBeInTheDocument();

    rerender(<Title as="h1" title="제목" />);
    expect(screen.getByRole("heading", { level: 1, name: "제목" })).toBeInTheDocument();
  });

  it("className prop이 루트 요소에 기존 클래스와 함께 적용된다", () => {
    const { container } = render(<Title title="제목" className="mt-4" />);
    const root = container.firstChild as HTMLElement;

    expect(root.className).toContain("mt-4");
    expect(root.className).toContain("flex");
  });
});
