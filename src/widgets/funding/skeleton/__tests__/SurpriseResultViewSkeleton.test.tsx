import { render, screen } from "@testing-library/react";

import SurpriseResultViewSkeleton from "@/widgets/funding/skeleton/SurpriseResultViewSkeleton";

describe("SurpriseResultViewSkeleton", () => {
  it("불러오는 중인 영역(aria-busy)으로 노출된다", () => {
    render(<SurpriseResultViewSkeleton />);

    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
  });
});
