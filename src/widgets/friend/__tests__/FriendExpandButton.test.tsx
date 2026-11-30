import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import FriendExpandButton from "@/widgets/friend/FriendExpandButton";

describe("FriendExpandButton", () => {
  it("접힌 상태면 전체보기 버튼을 보여주고 누르면 onToggle을 한 번 호출한다", async () => {
    const onToggle = vi.fn();
    render(<FriendExpandButton expanded={false} onToggle={onToggle} />);

    const button = screen.getByRole("button", { name: "전체보기" });
    expect(button).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("펼친 상태면 접기 버튼을 보여준다", () => {
    render(<FriendExpandButton expanded onToggle={() => {}} />);

    expect(screen.getByRole("button", { name: "접기" })).toHaveAttribute("aria-expanded", "true");
  });
});
