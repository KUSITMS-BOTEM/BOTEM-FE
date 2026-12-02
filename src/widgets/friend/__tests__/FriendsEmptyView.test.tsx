import { render, screen } from "@testing-library/react";

import FriendsEmptyView from "@/widgets/friend/FriendsEmptyView";

describe("FriendsEmptyView", () => {
  it("친구가 없다는 제목과 초대를 권하는 안내를 보여준다", () => {
    render(<FriendsEmptyView />);

    expect(screen.getByRole("heading", { name: "아직 친구가 없어요" })).toBeInTheDocument();
    expect(screen.getByText(/초대링크를 보내/)).toHaveTextContent(
      "초대링크를 보내 친구를 불러오고 서로의 위시를 확인해 보세요",
      { normalizeWhitespace: true },
    );
  });
});
