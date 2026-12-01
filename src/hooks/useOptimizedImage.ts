"use client";

import { useState } from "react";

import { OPTIMIZED_PRODUCT_IMAGE_PREFIX } from "@/constants/productImage";

// next/image에 펼쳐 넣는다. 설정하지 않은 주소를 최적화하면 렌더 중 에러가 나고, remotePatterns는 쿼리 문자열도 허용하지 않는다
// 최적화가 실패하면(Vercel 변환 한도를 넘으면 402) 원본을 다시 받는다
export function useOptimizedImage(imageUrl: string) {
  const [failedImageUrl, setFailedImageUrl] = useState<string>();

  return {
    unoptimized:
      !imageUrl.startsWith(OPTIMIZED_PRODUCT_IMAGE_PREFIX) ||
      imageUrl.includes("?") ||
      failedImageUrl === imageUrl,
    onError: () => setFailedImageUrl(imageUrl),
  };
}
