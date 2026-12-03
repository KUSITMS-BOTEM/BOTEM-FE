import { renderHook } from "@testing-library/react";

import { fundingService } from "@/apis/funding/fundingService";
import { useContributionRequestBuilder } from "@/hooks/mutations/contribution/useContributionRequestBuilder";
import { resizeImage } from "@/utils/resizeImage";

vi.mock("@/utils/resizeImage", () => ({ resizeImage: vi.fn(async (file: Blob) => file) }));

vi.mock("@/apis/funding/fundingService", () => ({
  fundingService: {
    createRollingPaperAttachmentUploadUrl: vi.fn(),
    uploadRollingPaperAttachment: vi.fn(),
  },
}));

const letter = { text: "축하해", name: "민지", color: "orange", paperStyle: "vividSolid" };

const build = (variables: Parameters<ReturnType<typeof useContributionRequestBuilder>>[0]) =>
  renderHook(() => useContributionRequestBuilder("share-key-5")).result.current(variables);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(fundingService.createRollingPaperAttachmentUploadUrl).mockImplementation(
    async (_id, { attachmentType }) =>
      ({
        attachmentType,
        uploadUrl: `https://s3/${attachmentType}`,
        fileUrl: `https://cdn/${attachmentType}`,
      }) as never,
  );
});

describe("useContributionRequestBuilder", () => {
  it("첨부가 없으면 업로드 없이 편지 본문만 조립한다", async () => {
    const body = await build({ letter, requestKey: "k" });

    expect(fundingService.createRollingPaperAttachmentUploadUrl).not.toHaveBeenCalled();
    expect(body).toMatchObject({ requestKey: "k", paperTemplateCode: "ORANGE_VIVID_SOLID" });
    expect(body.photoUrl).toBeUndefined();
    expect(body).not.toHaveProperty("voiceUrl");
  });

  it("사진을 올리고 photoUrl에 fileUrl을 넣는다", async () => {
    const photo = new File(["p"], "p.png", { type: "image/png" });

    const body = await build({ letter: { ...letter, photo }, requestKey: "k" });

    expect(fundingService.createRollingPaperAttachmentUploadUrl).toHaveBeenCalledWith(
      "share-key-5",
      {
        attachmentType: "PHOTO",
        contentType: "image/png",
        contentLength: 1,
      },
    );
    expect(fundingService.uploadRollingPaperAttachment).toHaveBeenCalledWith(
      "https://s3/PHOTO",
      photo,
    );
    expect(body.photoUrl).toBe("https://cdn/PHOTO");
  });

  it("사진은 축소한 파일의 형식·크기로 URL을 발급받아 올리고 음성은 그대로 올린다", async () => {
    const photo = new File(["original"], "p.png", { type: "image/png" });
    const resized = new Blob(["sm"], { type: "image/webp" });
    const blob = new Blob(["v"], { type: "audio/webm" });
    vi.mocked(resizeImage).mockResolvedValueOnce(resized);

    await build({
      letter: { ...letter, photo, voice: { blob, durationSeconds: 7, transcript: "" } },
      requestKey: "k",
    });

    expect(resizeImage).toHaveBeenCalledExactlyOnceWith(photo);
    expect(fundingService.createRollingPaperAttachmentUploadUrl).toHaveBeenCalledWith(
      "share-key-5",
      { attachmentType: "PHOTO", contentType: "image/webp", contentLength: 2 },
    );
    expect(fundingService.uploadRollingPaperAttachment).toHaveBeenCalledWith(
      "https://s3/PHOTO",
      resized,
    );
    expect(fundingService.uploadRollingPaperAttachment).toHaveBeenCalledWith(
      "https://s3/VOICE",
      blob,
    );
  });

  it("음성을 올리고 URL·길이·자막을 담으며 자막이 비면 null로 보낸다", async () => {
    const blob = new Blob(["v"], { type: "audio/webm" });

    const withText = await build({
      letter: { ...letter, voice: { blob, durationSeconds: 7, transcript: "안녕" } },
      requestKey: "k",
    });
    const withoutText = await build({
      letter: { ...letter, voice: { blob, durationSeconds: 7, transcript: "" } },
      requestKey: "k",
    });

    expect(withText).toMatchObject({
      voiceUrl: "https://cdn/VOICE",
      voiceDurationSeconds: 7,
      voiceTranscript: "안녕",
    });
    expect(withoutText).toMatchObject({ voiceTranscript: null });
  });

  it("업로드 URL 발급이 비었거나 S3 PUT이 실패하면 reject한다", async () => {
    const photo = new File(["p"], "p.png", { type: "image/png" });

    vi.mocked(fundingService.createRollingPaperAttachmentUploadUrl).mockResolvedValueOnce(
      null as never,
    );
    await expect(build({ letter: { ...letter, photo }, requestKey: "k" })).rejects.toThrow();

    vi.mocked(fundingService.uploadRollingPaperAttachment).mockRejectedValueOnce(new Error("fail"));
    await expect(build({ letter: { ...letter, photo }, requestKey: "k" })).rejects.toThrow("fail");
  });
});
