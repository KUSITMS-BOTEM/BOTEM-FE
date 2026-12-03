import { render, screen } from "@testing-library/react";

import MyProfileSkeleton from "@/widgets/user/skeleton/MyProfileSkeleton";

describe("MyProfileSkeleton", () => {
  it("프로필을 불러오는 중임을 상태 영역으로 알린다", () => {
    render(<MyProfileSkeleton />);

    expect(screen.getByRole("status")).toHaveTextContent("내 프로필을 불러오는 중이에요");
  });
});
