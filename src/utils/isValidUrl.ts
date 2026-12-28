export const isValidUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// 화면에 쓸 수 있는 이미지 주소만 남긴다
export const toSafeImageUrl = (url: string | null | undefined) =>
  url && isValidUrl(url) ? url : undefined;
