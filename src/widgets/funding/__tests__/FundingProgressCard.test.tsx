import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";

import { getFundingCardColor } from "@/utils/funding/getFundingCardColor";
import FundingProgressCard from "@/widgets/funding/FundingProgressCard";

const BASE = {
  fundingId: 1,
  productImageUrl: "/a.png",
  productName: "에어팟",
  deadline: "2026-11-23",
  percent: 50,
  targetAmount: 1000,
};

const getCard = () => screen.getByRole("region", { name: "에어팟 펀딩 진행 상황" });

describe("FundingProgressCard", () => {
  // 서울 2026-11-16 12:00. 마감일 판단이 실제 시계에 흔들리지 않도록 고정한다
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-16T03:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("달성률이 0이면 첫 보탬 문구와 0%를 보여준다", () => {
    render(<FundingProgressCard {...BASE} percent={0} />);

    expect(screen.getByText("첫 보탬을 기다려요.")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("달성률이 있으면 퍼센트와 구간 문구를 보여준다", () => {
    render(<FundingProgressCard {...BASE} />);

    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("점점 채워지고 있어요.")).toBeInTheDocument();
  });

  it("목표 금액을 천단위 구분해서 보여준다", () => {
    render(<FundingProgressCard {...BASE} targetAmount={123456789} />);

    expect(screen.getByText("목표가 123,456,789원")).toBeInTheDocument();
  });

  it("같은 fundingId로 다시 렌더해도 같은 색을 유지한다", () => {
    const color = getFundingCardColor(1);
    const { rerender } = render(<FundingProgressCard {...BASE} />);
    expect(getCard()).toHaveAttribute("data-color", color);

    rerender(<FundingProgressCard {...BASE} percent={60} />);

    expect(getCard()).toHaveAttribute("data-color", color);
  });

  it("달성률이 0이면 disabled(회색) 색을 쓴다", () => {
    render(<FundingProgressCard {...BASE} percent={0} />);

    expect(getCard()).toHaveAttribute("data-color", "disabled");
  });

  describe("마감 뱃지", () => {
    it("진행 중이면 뱃지가 없다", () => {
      render(<FundingProgressCard {...BASE} />);

      expect(screen.queryByText("마감")).not.toBeInTheDocument();
      expect(screen.queryByText("기간 마감")).not.toBeInTheDocument();
    });

    it("기간이 지나면 기간 마감 뱃지와 D-0을 보여준다", () => {
      render(<FundingProgressCard {...BASE} deadline="2026-11-15" />);

      expect(screen.getByText("기간 마감")).toBeInTheDocument();
      expect(screen.getByText(/D-0$/)).toBeInTheDocument();
    });

    it("기간이 남았어도 목표를 채우면 마감 뱃지를 보여주고 D-day는 유지한다", () => {
      render(<FundingProgressCard {...BASE} percent={100} />);

      expect(screen.getByText("마감")).toBeInTheDocument();
      expect(screen.getByText(/D-7$/)).toBeInTheDocument();
    });
  });

  describe("모인 금액을 공개하는 카드", () => {
    it("마감일·목표가, D-day 뱃지, 모인 금액을 보여준다", () => {
      render(<FundingProgressCard {...BASE} targetAmount={123456789} currentAmount={61728394} />);

      expect(screen.getByText("마감 11월 23일 · 목표가 123,456,789")).toBeInTheDocument();
      expect(screen.getByText("D-7")).toBeInTheDocument();
      expect(screen.getByText("모인 금액")).toBeInTheDocument();
      expect(screen.getByText("61,728,394원")).toBeInTheDocument();
    });

    it("모인 금액이 0원이어도 숨기지 않는다", () => {
      render(<FundingProgressCard {...BASE} percent={0} currentAmount={0} />);

      expect(screen.getByText("0원")).toBeInTheDocument();
    });

    it("기간이 지나면 D-0 뱃지 없이 기간 마감 뱃지만 보여준다", () => {
      render(<FundingProgressCard {...BASE} deadline="2026-11-15" currentAmount={500} />);

      expect(screen.getByText("기간 마감")).toBeInTheDocument();
      expect(screen.queryByText("D-0")).not.toBeInTheDocument();
    });

    it("기간이 남았어도 목표를 채우면 D-day 뱃지 없이 마감 뱃지만 보여준다", () => {
      render(<FundingProgressCard {...BASE} percent={100} currentAmount={1000} />);

      expect(screen.getByText("마감")).toBeInTheDocument();
      expect(screen.queryByText("D-7")).not.toBeInTheDocument();
    });
  });

  it("100% 전에 조기 마감하면 D-day 뱃지 없이 마감 뱃지만 보여준다", () => {
    render(<FundingProgressCard {...BASE} currentAmount={500} closed />);

    expect(screen.getByText("마감")).toBeInTheDocument();
    expect(screen.queryByText("D-7")).not.toBeInTheDocument();
  });

  it("조기 마감 여부와 함께 기간도 지났으면 기간 마감 뱃지를 보여준다", () => {
    render(<FundingProgressCard {...BASE} deadline="2026-11-15" currentAmount={500} closed />);

    expect(screen.getByText("기간 마감")).toBeInTheDocument();
    expect(screen.queryByText("마감")).not.toBeInTheDocument();
  });

  it("모인 금액을 넘기지 않으면 D-day 뱃지 없이 기존 마감일 줄과 목표가를 보여준다", () => {
    render(<FundingProgressCard {...BASE} />);

    expect(screen.getByText("마감 11월 23일 · D-7")).toBeInTheDocument();
    expect(screen.queryByText("D-7")).not.toBeInTheDocument();
    expect(screen.getByText("목표가 1,000원")).toBeInTheDocument();
    expect(screen.queryByText("모인 금액")).not.toBeInTheDocument();
  });

  describe("가로 폭 실측", () => {
    let width = 0;

    beforeEach(() => {
      width = 0;
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
    });

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it("실측 전(서버 렌더)에도 카드를 숨기지 않고 CSS 배율로 그린다", () => {
      const html = renderToString(<FundingProgressCard {...BASE} />);

      expect(html).toContain("transform:scale(var(--card-scale))");
      expect(html).not.toContain("display:none");
    });

    it("마운트되어 폭을 실측하면 폭에 맞춰 카드를 확대한다", () => {
      width = 640;
      render(<FundingProgressCard {...BASE} />);

      expect(getCard()).toHaveStyle({ transform: "scale(2)" });
    });

    it("폭을 실측할 수 없으면(0) 배율 1로 카드를 보여준다", () => {
      render(<FundingProgressCard {...BASE} />);

      expect(getCard()).toHaveStyle({ transform: "scale(1)" });
    });

    it("부모 폭이 바뀌면 배율을 다시 계산하고, 언마운트하면 관찰을 멈춘다", () => {
      let notify = () => {};
      const disconnect = vi.fn();
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            notify = callback;
          }
          observe() {}
          disconnect = disconnect;
        },
      );
      width = 320;
      const { unmount } = render(<FundingProgressCard {...BASE} />);
      expect(getCard()).toHaveStyle({ transform: "scale(1)" });

      width = 480;
      act(() => notify());
      expect(getCard()).toHaveStyle({ transform: "scale(1.5)" });

      unmount();
      expect(disconnect).toHaveBeenCalled();
    });
  });
});
