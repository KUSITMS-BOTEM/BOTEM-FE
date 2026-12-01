import { handleLogoutClick } from "../handleLogoutClick";

describe("handleLogoutClick", () => {
  const replace = vi.fn();

  beforeEach(() => {
    replace.mockClear();
    vi.stubGlobal("location", { ...window.location, replace });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("로그아웃 성공 시 이전 계정의 캐시가 남지 않게 랜딩을 새로 불러온다", () => {
    const mutate = vi.fn((_variables: unknown, options: { onSuccess: () => void }) =>
      options.onSuccess(),
    ) as unknown as Parameters<typeof handleLogoutClick>[0];

    handleLogoutClick(mutate);

    expect(replace).toHaveBeenCalledWith("/");
  });

  it("로그아웃 실패 시 이동하지 않고 onFail을 호출한다", () => {
    const mutate = vi.fn((_variables: unknown, options: { onError: () => void }) =>
      options.onError(),
    ) as unknown as Parameters<typeof handleLogoutClick>[0];
    const onFail = vi.fn();

    handleLogoutClick(mutate, onFail);

    expect(replace).not.toHaveBeenCalled();
    expect(onFail).toHaveBeenCalled();
  });
});
