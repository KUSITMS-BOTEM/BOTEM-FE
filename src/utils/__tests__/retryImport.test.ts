import { retryImport } from "../retryImport";

describe("retryImport", () => {
  it("처음에 성공하면 한 번만 부른다", async () => {
    const load = vi.fn().mockResolvedValue("module");

    await expect(retryImport(load, 2, 0)).resolves.toBe("module");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("실패하면 다시 불러 성공한 값을 돌려준다", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("network")).mockResolvedValue("module");

    await expect(retryImport(load, 2, 0)).resolves.toBe("module");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("재시도 횟수를 다 쓰면 마지막 에러를 던진다", async () => {
    const load = vi.fn().mockRejectedValue(new Error("network"));

    await expect(retryImport(load, 2, 0)).rejects.toThrow("network");
    expect(load).toHaveBeenCalledTimes(3);
  });
});
