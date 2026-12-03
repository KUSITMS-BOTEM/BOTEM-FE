import { render } from "@testing-library/react";

import RecommendedWishListSkeleton from "@/widgets/recommended-product/skeleton/RecommendedWishListSkeleton";

describe("RecommendedWishListSkeleton", () => {
  it("제목·칩 자리 없이 카드 자리 4개만 그린다", () => {
    const { container } = render(<RecommendedWishListSkeleton />);

    // 제목과 칩은 컨테이너가 바로 보여주므로 루트가 곧 카드 그리드여야 한다
    expect(container.firstChild).toHaveClass("grid", "grid-cols-2");
    expect(container.firstChild?.childNodes).toHaveLength(4);
  });
});
