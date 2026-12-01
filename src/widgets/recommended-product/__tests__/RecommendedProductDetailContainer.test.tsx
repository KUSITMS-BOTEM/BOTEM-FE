import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ERROR_MESSAGES } from "@/constants/errorMessages";
import { useErrorDialogStore } from "@/store/errorDialogStore";
import { useWishToastStore } from "@/store/wishToastStore";
import { useAddWishMutation } from "@/hooks/mutations/wish/useAddWishMutation";
import { useRecommendedProductQuery } from "@/hooks/queries/recommended-product/useRecommendedProductQuery";
import { ApiError } from "@/types/api";
import type { RecommendedProductResponse } from "@/types/recommended-product/recommendedProduct";
import RecommendedProductDetailContainer from "@/widgets/recommended-product/RecommendedProductDetailContainer";

vi.mock("@/hooks/queries/recommended-product/useRecommendedProductQuery", () => ({
  useRecommendedProductQuery: vi.fn(),
}));
vi.mock("@/hooks/mutations/wish/useAddWishMutation", () => ({ useAddWishMutation: vi.fn() }));

const replace = vi.fn();
const back = vi.fn();
const notFound = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, back }),
  useParams: () => ({ productId: "3" }),
  notFound: () => notFound(),
}));

const mockProduct: RecommendedProductResponse = {
  id: 3,
  name: "에어팟 프로 3",
  imageUrl: "https://example.com/airpods.png",
  price: 359000,
  sellerName: "쿠팡",
  productUrl: "https://link.coupang.com/a/example",
  category: "EARPHONE_HEADPHONE",
  status: "ON_SALE",
  wishId: null,
  fundingId: null,
  fundingInProgress: false,
  deadline: null,
};

const refetch = vi.fn();
const addWish = vi.fn();

const mockProductQuery = (value: Partial<ReturnType<typeof useRecommendedProductQuery>>) => {
  vi.mocked(useRecommendedProductQuery).mockReturnValue({
    data: undefined,
    error: null,
    isLoading: false,
    refetch,
    ...value,
  } as ReturnType<typeof useRecommendedProductQuery>);
};

const mockAddWishMutation = (value: { isPending?: boolean } = {}) => {
  vi.mocked(useAddWishMutation).mockReturnValue({
    mutate: addWish,
    isPending: false,
    ...value,
  } as unknown as ReturnType<typeof useAddWishMutation>);
};

describe("RecommendedProductDetailContainer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useWishToastStore.setState({ pending: null });
    mockAddWishMutation();
  });

  it("상품이 로드되면 상품명·가격과 '위시에 담기' 버튼을 보여준다", () => {
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByText("에어팟 프로 3")).toBeInTheDocument();
    expect(screen.getByText("359,000원")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "위시에 담기" })).toBeInTheDocument();
  });

  it("판매처를 누르면 상품 페이지를 새 탭으로 연다", async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);
    await user.click(screen.getByRole("button", { name: /판매처/ }));

    expect(open).toHaveBeenCalledWith(mockProduct.productUrl, "_blank", "noopener,noreferrer");
    open.mockRestore();
  });

  it("상품 URL이 http/https가 아니면 판매처 버튼이 비활성화된다", () => {
    mockProductQuery({ data: { ...mockProduct, productUrl: "javascript:alert(1)" } });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByRole("button", { name: /판매처/ })).toBeDisabled();
  });

  it("위시 삭제 직후 이동해 왔으면 삭제 토스트를 보여준다", () => {
    useWishToastStore.setState({ pending: "deleted" });
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByText("위시를 삭제했어요")).toBeInTheDocument();
  });

  it("위시 삭제 직후 상세를 로딩 중이어도 삭제 토스트를 보여준다", () => {
    useWishToastStore.setState({ pending: "deleted" });
    mockProductQuery({ isLoading: true });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByText("위시를 삭제했어요")).toBeInTheDocument();
  });

  it("삭제 이력 없이 진입하면 삭제 토스트가 없다", () => {
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);

    expect(screen.queryByText("위시를 삭제했어요")).not.toBeInTheDocument();
  });

  it("'위시에 담기'를 누르면 해당 상품 id로 addWish를 호출한다", async () => {
    const user = userEvent.setup();
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);
    await user.click(screen.getByRole("button", { name: "위시에 담기" }));

    expect(addWish).toHaveBeenCalledWith({ recommendedProductId: 3 }, expect.any(Object));
  });

  it("담기 요청이 처리 중이면 버튼이 비활성화된다", () => {
    mockProductQuery({ data: mockProduct });
    mockAddWishMutation({ isPending: true });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByRole("button", { name: "위시에 담기" })).toBeDisabled();
  });

  it("누른 뒤에는 요청 상태가 풀려도 화면이 바뀌기 전까지 버튼이 잠겨 있다", async () => {
    const user = userEvent.setup();
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);
    const button = screen.getByRole("button", { name: "위시에 담기" });
    await user.click(button);

    expect(button).toBeDisabled();
  });

  it("isPending이 반영되기 전에 빠르게 연타해도 addWish는 한 번만 호출된다", async () => {
    const user = userEvent.setup();
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);
    const button = screen.getByRole("button", { name: "위시에 담기" });
    await user.dblClick(button);

    expect(addWish).toHaveBeenCalledTimes(1);
  });

  it("담기가 실패하면 잠금이 풀려 다시 시도할 수 있다", async () => {
    const user = userEvent.setup();
    addWish.mockImplementation((_body, options) => options.onError());
    mockProductQuery({ data: mockProduct });

    render(<RecommendedProductDetailContainer />);
    const button = screen.getByRole("button", { name: "위시에 담기" });
    await user.click(button);
    await user.click(button);

    expect(addWish).toHaveBeenCalledTimes(2);
  });

  it("로딩 중이면 스켈레톤만 보이고 CTA 버튼은 렌더하지 않는다", () => {
    mockProductQuery({ isLoading: true });

    render(<RecommendedProductDetailContainer />);

    expect(screen.queryByRole("button", { name: "위시에 담기" })).not.toBeInTheDocument();
  });

  it("상품이 없으면 안내 문구를 보여주고 '다시 시도'를 누르면 refetch를 호출한다", async () => {
    const user = userEvent.setup();
    mockProductQuery({ data: undefined });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByText("상품 정보를 불러오지 못했어요")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("판매 종료 상품이면 재시도 버튼 없이 안내 문구만 보여준다", () => {
    mockProductQuery({ data: { ...mockProduct, status: "DISCONTINUED" } });

    render(<RecommendedProductDetailContainer />);

    expect(screen.getByText("지금은 고를 수 없는 선물이에요")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "위시에 담기" })).not.toBeInTheDocument();
  });

  it("PRODUCT_001 에러면 notFound를 호출한다", () => {
    mockProductQuery({ error: new ApiError("PRODUCT_001", "상품 없음") as never });

    render(<RecommendedProductDetailContainer />);

    expect(notFound).toHaveBeenCalled();
  });

  it("인증 에러(AUTH_*)면 랜딩('/')으로 replace한다", () => {
    mockProductQuery({ error: new ApiError("AUTH_001", "인증 실패") as never });

    render(<RecommendedProductDetailContainer />);

    expect(replace).toHaveBeenCalledWith("/");
  });

  it("그 외 API 에러면 매핑 테이블 메시지로 전역 Dialog를 띄운다", () => {
    mockProductQuery({ error: new ApiError("PRODUCT_002", "상품 조회 실패") as never });

    render(<RecommendedProductDetailContainer />);

    expect(useErrorDialogStore.getState().message).toBe(ERROR_MESSAGES.PRODUCT_002.message);
    useErrorDialogStore.getState().closeErrorDialog();
  });
});
