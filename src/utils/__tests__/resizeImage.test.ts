import { resizeImage } from "@/utils/resizeImage";

// jsdom에는 디코딩과 canvas가 없어 둘을 대신한다
const close = vi.fn();
const drawImage = vi.fn();
let output: Blob | null;
let requested: { type?: string; width: number; height: number } | undefined;

const stubBitmap = (width: number, height: number) =>
  vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width, height, close }));

const source = (type: string) => new Blob(["x".repeat(100)], { type });

beforeEach(() => {
  vi.clearAllMocks();
  requested = undefined;
  output = new Blob(["y"], { type: "image/jpeg" });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
    this: HTMLCanvasElement,
    callback,
    type,
  ) {
    requested = { type, width: this.width, height: this.height };
    callback(output);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("resizeImage", () => {
  it("긴 변이 1080px를 넘으면 비율을 유지해 줄인다", async () => {
    stubBitmap(3024, 4032);

    const result = await resizeImage(source("image/jpeg"));

    expect(result).toBe(output);
    expect(requested).toEqual({ type: "image/jpeg", width: 810, height: 1080 });
    expect(close).toHaveBeenCalled();
  });

  it("PNG는 WebP로 만들어 달라고 요청한다", async () => {
    stubBitmap(2000, 1500);

    await resizeImage(source("image/png"));

    expect(requested).toEqual({ type: "image/webp", width: 1080, height: 810 });
  });

  it("긴 변이 1080px 이하면 원본을 돌려준다", async () => {
    stubBitmap(1080, 720);
    const file = source("image/jpeg");

    expect(await resizeImage(file)).toBe(file);
    expect(drawImage).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
  });

  it("결과가 없거나 원본보다 크면 원본을 돌려준다", async () => {
    stubBitmap(3000, 3000);
    const file = source("image/jpeg");

    output = null;
    expect(await resizeImage(file)).toBe(file);

    output = new Blob(["y".repeat(200)], { type: "image/jpeg" });
    expect(await resizeImage(file)).toBe(file);
  });

  it("디코딩에 실패하거나 canvas를 쓸 수 없으면 원본을 돌려준다", async () => {
    const file = source("image/jpeg");

    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("decode")));
    expect(await resizeImage(file)).toBe(file);

    stubBitmap(3000, 3000);
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(await resizeImage(file)).toBe(file);
  });
});
