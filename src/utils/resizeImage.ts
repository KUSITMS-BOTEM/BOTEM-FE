// 편지 사진은 120px 안팎의 슬롯(3배 밀도에서 약 500px)에만 보여, 비율이 긴 사진도 흐려지지 않을 크기를 남긴다
const MAX_EDGE_PX = 1080;
const QUALITY = 0.8;

// 줄일 필요가 없거나, 줄이지 못했거나, 결과가 더 크면 원본을 돌려줘 업로드를 막지 않는다.
// 반환한 Blob의 type이 원본과 다를 수 있어 업로드 정보는 반환값에서 읽어야 한다
export async function resizeImage(file: Blob): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = scale < 1 ? canvas.getContext("2d") : null;
    if (context) {
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    }
    bitmap.close();
    if (!context) return file;

    // PNG·WebP는 투명도를 지키려고 WebP로 만든다. WebP를 만들지 못하는 브라우저(Safari)는 PNG를 돌려준다
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    const resized = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, type, QUALITY),
    );
    return resized && resized.size < file.size ? resized : file;
  } catch {
    return file;
  }
}
