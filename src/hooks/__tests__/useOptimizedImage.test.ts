import { act, renderHook } from "@testing-library/react";

import { OPTIMIZED_PRODUCT_IMAGE_PREFIX } from "@/constants/productImage";
import { useOptimizedImage } from "@/hooks/useOptimizedImage";

const PRODUCT_IMAGE = `${OPTIMIZED_PRODUCT_IMAGE_PREFIX}1.png`;

const renderOptimizedImage = (imageUrl: string) =>
  renderHook(url => useOptimizedImage(url), { initialProps: imageUrl });

describe("useOptimizedImage", () => {
  it("S3의 product/ 경로 이미지는 최적화한다", () => {
    const { result } = renderOptimizedImage(PRODUCT_IMAGE);

    expect(result.current.unoptimized).toBe(false);
  });

  it.each([
    ["다른 도메인", "https://example.com/product/1.png"],
    ["같은 버킷의 다른 경로", "https://botem-images.s3.ap-northeast-2.amazonaws.com/profile/1.png"],
    ["쿼리 문자열이 있는 주소", `${PRODUCT_IMAGE}?v=2`],
    ["빈 문자열", ""],
  ])("%s는 원본을 쓴다", (_label, imageUrl) => {
    const { result } = renderOptimizedImage(imageUrl);

    expect(result.current.unoptimized).toBe(true);
  });

  it("최적화한 이미지를 받지 못하면 원본으로 바꾼다", () => {
    const { result } = renderOptimizedImage(PRODUCT_IMAGE);

    act(() => result.current.onError());

    expect(result.current.unoptimized).toBe(true);
  });

  it("실패한 뒤 주소가 바뀌면 새 이미지는 다시 최적화한다", () => {
    const { result, rerender } = renderOptimizedImage(PRODUCT_IMAGE);
    act(() => result.current.onError());

    rerender(`${OPTIMIZED_PRODUCT_IMAGE_PREFIX}2.png`);

    expect(result.current.unoptimized).toBe(false);
  });
});
