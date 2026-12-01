import { handleLogoutClick } from "../handleLogoutClick";

describe("handleLogoutClick", () => {
  it("로그아웃 실패 시 onFail을 호출한다", () => {
    const mutate = vi.fn((_variables: unknown, options: { onError: () => void }) =>
      options.onError(),
    ) as unknown as Parameters<typeof handleLogoutClick>[0];
    const onFail = vi.fn();

    handleLogoutClick(mutate, onFail);

    expect(onFail).toHaveBeenCalled();
  });
});
