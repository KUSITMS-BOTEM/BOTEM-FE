import { render } from "@testing-library/react";

import FundingProgressCardSkeleton from "@/widgets/funding/skeleton/FundingProgressCardSkeleton";

describe("FundingProgressCardSkeleton", () => {
  it("absolute 자식을 가두는 자체 relative·비율 래퍼를 가진다", () => {
    const { container } = render(<FundingProgressCardSkeleton />);

    expect(container.firstChild).toHaveClass("relative", "aspect-320/401");
  });

  it("보조 기술에서 숨겨진다", () => {
    const { container } = render(<FundingProgressCardSkeleton />);

    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});
