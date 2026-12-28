import { putPresignedFile } from "@/apis/putPresignedFile";

const UPLOAD_URL = "https://s3.example.com/upload";
const file = new Blob(["a"], { type: "image/png" });

afterEach(() => vi.unstubAllGlobals());

describe("putPresignedFile", () => {
  it("Content-Type과 추가 헤더만 붙여 PUT한다", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    await putPresignedFile(UPLOAD_URL, file, {
      errorMessage: "실패",
      headers: { "If-None-Match": "*" },
    });

    expect(fetchMock).toHaveBeenCalledWith(UPLOAD_URL, {
      method: "PUT",
      headers: { "Content-Type": "image/png", "If-None-Match": "*" },
      body: file,
    });
  });

  it("응답이 실패면 넘긴 문구로 던진다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    await expect(putPresignedFile(UPLOAD_URL, file, { errorMessage: "실패" })).rejects.toThrow(
      "실패",
    );
  });
});
