import { delay, http, HttpResponse } from "msw";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

export const recommendedProductHandlers = [
  http.get("*/api/recommended-products", async ({ request }) => {
    // 스켈레톤 UI를 눈으로 확인할 수 있게 지연을 둔다
    await delay(1000);
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const page = Number(searchParams.get("page") ?? 0);
    const size = Number(searchParams.get("size") ?? 10);
    const products = category
      ? MOCK_RECOMMENDED_PRODUCTS.filter(product => product.category === category)
      : MOCK_RECOMMENDED_PRODUCTS;
    const data = {
      content: products.slice(page * size, (page + 1) * size),
      page,
      size,
      totalElements: products.length,
      hasNext: (page + 1) * size < products.length,
    };

    return HttpResponse.json({ success: true, data, error: null });
  }),
  http.get("*/api/recommended-products/:productId", async ({ params }) => {
    // 스켈레톤 UI를 눈으로 확인할 수 있게 지연을 둔다
    await delay(1000);
    const product = MOCK_RECOMMENDED_PRODUCTS.find(item => item.id === Number(params.productId));
    if (!product) {
      return HttpResponse.json({
        success: false,
        data: null,
        error: { code: "PRODUCT_001", message: "추천 상품을 찾을 수 없습니다." },
      });
    }

    return HttpResponse.json({ success: true, data: product, error: null });
  }),
];
