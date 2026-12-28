import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import FundingCardCarousel, { type FundingCardData } from "@/widgets/home/FundingCardCarousel";

const makeCard = (id: number, title: string): FundingCardData => ({
  id,
  title,
  productName: `상품${id}`,
  productImageUrl: "/product.png",
  progress: 50,
  dDay: id,
  targetAmount: 10000,
});

describe("FundingCardCarousel", () => {
  it("cards가 빈 배열이면 아무것도 렌더하지 않는다", () => {
    const { container } = render(<FundingCardCarousel cards={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("카드가 1장이면 페이지 인디케이터가 없다", () => {
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째")]} />);

    expect(screen.queryByRole("img", { name: /페이지 중/ })).not.toBeInTheDocument();
  });

  it("카드가 1장이면 해당 카드의 제목이 보인다", () => {
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째")]} />);

    expect(screen.getByText("첫번째")).toBeInTheDocument();
  });

  it("카드가 2장 이상이면 '{N}페이지 중 1페이지' 인디케이터를 표시한다", () => {
    render(
      <FundingCardCarousel
        cards={[makeCard(1, "첫번째"), makeCard(2, "두번째"), makeCard(3, "세번째")]}
      />,
    );

    expect(screen.getByRole("img", { name: "3페이지 중 1페이지" })).toBeInTheDocument();
  });

  it("첫 카드가 현재 카드이고 다음 카드는 aria-hidden 미리보기로 렌더된다", () => {
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);

    const next = screen.getByText("두번째");
    expect(next.closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByText("첫번째").closest("[aria-hidden='true']")).toBeNull();
  });

  it("첫 카드에서는 이전 미리보기 카드가 없다", () => {
    const { container } = render(
      <FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />,
    );

    expect(container.querySelectorAll("[aria-hidden='true'] article")).toHaveLength(1);
  });

  it("다음 카드 버튼을 누르면 두 번째 카드로 넘어가고 인디케이터가 바뀐다", async () => {
    const user = userEvent.setup();
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);

    await user.click(screen.getByRole("button", { name: "다음 카드" }));

    expect(await screen.findByRole("img", { name: "2페이지 중 2페이지" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "2개 중 2번째" })).toHaveTextContent("두번째");
  });

  it("카드를 넘겨도 카드 DOM을 다시 만들지 않는다", async () => {
    const user = userEvent.setup();
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);
    const first = screen.getByText("첫번째").closest("article");
    const second = screen.getByText("두번째").closest("article");

    await user.click(screen.getByRole("button", { name: "다음 카드" }));

    expect(screen.getByText("첫번째").closest("article")).toBe(first);
    expect(screen.getByText("두번째").closest("article")).toBe(second);
  });

  it("첫 카드에서는 이전 버튼이, 마지막 카드에서는 다음 버튼이 비활성 상태다", async () => {
    const user = userEvent.setup();
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);

    expect(screen.getByRole("button", { name: "이전 카드" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "다음 카드" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "다음 카드" }));

    expect(screen.getByRole("button", { name: "이전 카드" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
    expect(screen.getByRole("button", { name: "다음 카드" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("캐러셀 안에서 오른쪽/왼쪽 화살표 키로 카드를 넘긴다", async () => {
    const user = userEvent.setup();
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);

    screen.getByRole("region", { name: "펀딩 카드" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("img", { name: "2페이지 중 2페이지" })).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("img", { name: "2페이지 중 1페이지" })).toBeInTheDocument();
  });

  it("마지막 카드를 보던 중 카드 수가 줄면 남은 마지막 카드로 보정된다", async () => {
    const user = userEvent.setup();
    const cards = [makeCard(1, "첫번째"), makeCard(2, "두번째"), makeCard(3, "세번째")];
    const { rerender } = render(<FundingCardCarousel cards={cards} />);

    await user.click(screen.getByRole("button", { name: "다음 카드" }));
    await user.click(screen.getByRole("button", { name: "다음 카드" }));
    rerender(<FundingCardCarousel cards={cards.slice(0, 2)} />);

    expect(screen.getByRole("img", { name: "2페이지 중 2페이지" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "2개 중 2번째" })).toHaveTextContent("두번째");
  });

  it("카드가 1장이면 이전/다음 버튼이 없다", () => {
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째")]} />);

    expect(screen.queryByRole("button", { name: "다음 카드" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "이전 카드" })).not.toBeInTheDocument();
  });

  it("마지막 카드에서 다음 카드 버튼을 눌러도 넘어가지 않고 포커스가 유지된다", async () => {
    const user = userEvent.setup();
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);
    const nextButton = screen.getByRole("button", { name: "다음 카드" });

    await user.click(nextButton);
    await user.click(nextButton);

    expect(screen.getByRole("img", { name: "2페이지 중 2페이지" })).toBeInTheDocument();
    expect(nextButton).toHaveFocus();
  });

  it("화살표 키로 카드를 넘길 때 페이지 기본 스크롤을 막는다", () => {
    render(<FundingCardCarousel cards={[makeCard(1, "첫번째"), makeCard(2, "두번째")]} />);

    const notCanceled = fireEvent.keyDown(screen.getByRole("region", { name: "펀딩 카드" }), {
      key: "ArrowRight",
    });

    expect(notCanceled).toBe(false);
  });
});

describe("FundingCardCarousel onClick", () => {
  it("드래그 없이 현재 카드를 클릭하면 그 카드의 onClick을 호출한다", async () => {
    const onClick = vi.fn();
    render(
      <FundingCardCarousel
        cards={[{ ...makeCard(1, "첫번째"), onClick }, makeCard(2, "두번째")]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "첫번째" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("이전·다음 미리보기 카드에는 onClick이 있어도 버튼을 렌더하지 않는다", () => {
    render(
      <FundingCardCarousel
        cards={[
          { ...makeCard(1, "첫번째"), onClick: vi.fn() },
          { ...makeCard(2, "두번째"), onClick: vi.fn() },
        ]}
      />,
    );

    expect(screen.getAllByRole("button", { name: /번째/ })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "두번째" })).not.toBeInTheDocument();
  });
});

describe("FundingCardCarousel 드래그", () => {
  const cards = [makeCard(1, "첫번째"), makeCard(2, "두번째")];
  const pointer = { isPrimary: true, button: 0, pointerId: 1, clientY: 0 };
  const nextFrame = () => new Promise(resolve => setTimeout(resolve, 50));

  const dragTo = async (x: number) => {
    fireEvent.pointerDown(screen.getByText("첫번째"), { ...pointer, clientX: 0 });
    await nextFrame();
    fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientX: x / 4 });
    await nextFrame();
    fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientX: x });
    await nextFrame();
  };

  it("손을 떼지 않아도 일정 거리 이상 끌면 다음 카드로 넘어간다", async () => {
    render(<FundingCardCarousel cards={cards} />);

    await dragTo(-120);

    await waitFor(() =>
      expect(screen.getByRole("img", { name: "2페이지 중 2페이지" })).toBeInTheDocument(),
    );
    fireEvent.pointerUp(window, { ...pointer, clientX: -120 });
  });

  it("빠르게 끌어 넘겨도 카드가 원래 크기보다 커지지 않는다", async () => {
    render(<FundingCardCarousel cards={cards} />);
    const slide = screen.getByText("두번째").closest("article")!.parentElement!;

    await dragTo(-120);
    const scales: number[] = [];
    for (let i = 0; i < 20; i++) {
      await new Promise(resolve => setTimeout(resolve, 20));
      scales.push(Number(/scale\(([-\d.]+)\)/.exec(slide.style.transform)?.[1] ?? 1));
    }
    fireEvent.pointerUp(window, { ...pointer, clientX: -120 });

    expect(Math.max(...scales)).toBeLessThan(1.1);
  });

  it("첫 카드에서 이전 방향으로 끌면 넘어가지 않는다", async () => {
    render(<FundingCardCarousel cards={cards} />);

    await dragTo(120);
    fireEvent.pointerUp(window, { ...pointer, clientX: 120 });
    await nextFrame();

    expect(screen.getByRole("img", { name: "2페이지 중 1페이지" })).toBeInTheDocument();
  });
});

describe("FundingCardCarousel 포커스·두 손가락", () => {
  const cards = [makeCard(1, "첫번째"), makeCard(2, "두번째"), makeCard(3, "세번째")];

  it("카드 버튼에 포커스를 둔 채 넘겨도 방향키로 계속 넘길 수 있다", async () => {
    const user = userEvent.setup();
    render(<FundingCardCarousel cards={cards.map(card => ({ ...card, onClick: vi.fn() }))} />);

    screen.getByRole("button", { name: "첫번째" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");

    expect(screen.getByRole("img", { name: "3페이지 중 3페이지" })).toBeInTheDocument();
  });

  it("넘긴 뒤 두 번째 손가락이 닿아도 같은 제스처로 한 장 더 넘어가지 않는다", async () => {
    render(<FundingCardCarousel cards={cards} />);
    const pointer = { isPrimary: true, button: 0, pointerId: 1, clientY: 0 };
    const nextFrame = () => new Promise(resolve => setTimeout(resolve, 50));
    const move = async (clientX: number) => {
      fireEvent.pointerMove(window, { ...pointer, buttons: 1, clientX });
      await nextFrame();
    };

    fireEvent.pointerDown(screen.getByText("첫번째"), { ...pointer, clientX: 0 });
    await nextFrame();
    await move(-120);
    fireEvent.pointerDown(screen.getByText("두번째"), {
      ...pointer,
      isPrimary: false,
      pointerId: 2,
      clientX: 0,
    });
    await move(-240);
    fireEvent.pointerUp(window, { ...pointer, clientX: -240 });
    await nextFrame();

    expect(screen.getByRole("img", { name: "3페이지 중 2페이지" })).toBeInTheDocument();
  });
});
