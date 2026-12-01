import { handleWithdrawClick } from "../handleWithdrawClick";

describe("handleWithdrawClick", () => {
  const replace = vi.fn();

  beforeEach(() => {
    replace.mockClear();
    vi.stubGlobal("location", { ...window.location, replace });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("탈퇴 성공 시 이전 계정의 캐시가 남지 않게 랜딩을 새로 불러온다", () => {
    const mutate = vi.fn((_variables: unknown, options: { onSuccess: () => void }) =>
      options.onSuccess(),
    ) as unknown as Parameters<typeof handleWithdrawClick>[0];

    handleWithdrawClick(mutate);

    expect(replace).toHaveBeenCalledWith("/");
  });

  it("탈퇴 실패 시 이동하지 않고 onFail을 호출한다", () => {
    const mutate = vi.fn((_variables: unknown, options: { onError: () => void }) =>
      options.onError(),
    ) as unknown as Parameters<typeof handleWithdrawClick>[0];
    const onFail = vi.fn();

    handleWithdrawClick(mutate, onFail);

    expect(replace).not.toHaveBeenCalled();
    expect(onFail).toHaveBeenCalled();
  });
});
