import { type ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";

import FundingDetailViewSkeleton from "@/widgets/funding/skeleton/FundingDetailViewSkeleton";

vi.mock("@/components/BottomCTA", () => ({
  default: ({ children }: { children: ReactNode }) => (
    <div data-testid="bottom-cta">{children}</div>
  ),
}));
vi.mock("@/components/skeleton/ShimmerBar", () => ({
  default: () => <div data-testid="shimmer" />,
}));

const getHeaderPlaceholders = () =>
  within(screen.getByRole("main").firstElementChild as HTMLElement).getAllByTestId("shimmer");

describe("FundingDetailViewSkeleton", () => {
  it("기본(guest)은 불러오는 중으로 노출되고 하단 버튼 자리 1개를 보여준다", () => {
    render(<FundingDetailViewSkeleton />);

    expect(screen.getByLabelText("펀딩 불러오는 중")).toHaveAttribute("aria-busy", "true");
    expect(within(screen.getByTestId("bottom-cta")).getAllByTestId("shimmer")).toHaveLength(1);
  });

  it("owner는 하단 버튼 자리가 없다", () => {
    render(<FundingDetailViewSkeleton variant="owner" />);

    expect(screen.queryByTestId("bottom-cta")).not.toBeInTheDocument();
  });

  it("showBack이면 뒤로가기 자리와 하단 버튼 자리가 하나씩 늘어난다", () => {
    const { rerender } = render(<FundingDetailViewSkeleton />);
    const baseCount = getHeaderPlaceholders().length;

    rerender(<FundingDetailViewSkeleton showBack />);

    expect(getHeaderPlaceholders()).toHaveLength(baseCount + 1);
    expect(within(screen.getByTestId("bottom-cta")).getAllByTestId("shimmer")).toHaveLength(2);
  });
});
