import { handleWithdrawClick } from "../handleWithdrawClick";

describe("handleWithdrawClick", () => {
  it("탈퇴 실패 시 onFail을 호출한다", () => {
    const mutate = vi.fn((_variables: unknown, options: { onError: () => void }) =>
      options.onError(),
    ) as unknown as Parameters<typeof handleWithdrawClick>[0];
    const onFail = vi.fn();

    handleWithdrawClick(mutate, onFail);

    expect(onFail).toHaveBeenCalled();
  });
});
