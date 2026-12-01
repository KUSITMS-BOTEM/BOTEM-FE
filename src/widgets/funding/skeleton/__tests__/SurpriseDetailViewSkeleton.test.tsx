import { type ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";

import SurpriseDetailViewSkeleton from "@/widgets/funding/skeleton/SurpriseDetailViewSkeleton";

vi.mock("@/components/BottomCTA", () => ({
  default: ({ children }: { children: ReactNode }) => (
    <div data-testid="bottom-cta">{children}</div>
  ),
}));
vi.mock("@/components/skeleton/ShimmerBar", () => ({
  default: () => <div data-testid="shimmer" />,
}));

describe("SurpriseDetailViewSkeleton", () => {
  it("불러오는 중으로 노출되고 하단 버튼 자리 1개를 보여준다", () => {
    render(<SurpriseDetailViewSkeleton />);

    expect(screen.getByLabelText("서프라이즈 펀딩 불러오는 중")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(within(screen.getByTestId("bottom-cta")).getAllByTestId("shimmer")).toHaveLength(1);
  });
});
