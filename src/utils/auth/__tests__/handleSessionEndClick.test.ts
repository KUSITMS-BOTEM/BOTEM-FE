import { handleSessionEndClick } from "../handleSessionEndClick";

describe("handleSessionEndClick", () => {
  it("요청이 실패하면 onFail을 호출한다", () => {
    const onFail = vi.fn();

    handleSessionEndClick((_variables, options) => options.onError(), onFail);

    expect(onFail).toHaveBeenCalled();
  });
});
