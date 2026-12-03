import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useRecommendedProductsQuery } from "@/hooks/queries/recommended-product/useRecommendedProductsQuery";
import type { RecommendedProductResponse } from "@/types/recommended-product/recommendedProduct";
import RecommendedWishContainer from "@/widgets/recommended-product/RecommendedWishContainer";

vi.mock("@/hooks/queries/recommended-product/useRecommendedProductsQuery", () => ({
  useRecommendedProductsQuery: vi.fn(),
}));

const push = vi.fn();
const back = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, back }),
}));

const mockProducts: RecommendedProductResponse[] = [
  {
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
  },
  {
    id: 5,
    name: "향수",
    imageUrl: "https://example.com/perfume.png",
    price: 89000,
    sellerName: "쿠팡",
    productUrl: "https://link.coupang.com/a/example",
    category: "PERFUME",
    status: "ON_SALE",
    wishId: null,
    fundingId: null,
    fundingInProgress: false,
    deadline: null,
  },
];

const refetch = vi.fn();
const fetchNextPage = vi.fn();

// 감시를 시작하자마자 화면에 보이는 것으로 알린다
class VisibleIntersectionObserver {
  constructor(private callback: IntersectionObserverCallback) {}
  observe() {
    this.callback(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
  // next/link도 같은 전역 observer를 쓰고 해제할 때 unobserve를 호출한다
  unobserve() {}
  disconnect() {}
}

type MockQueryValue = Partial<
  Omit<ReturnType<typeof useRecommendedProductsQuery>, "data"> & {
    pages: RecommendedProductResponse[][];
  }
>;

const mockProductsQuery = ({ pages, ...value }: MockQueryValue) => {
  vi.mocked(useRecommendedProductsQuery).mockReturnValue({
    data: pages && {
      pages: pages.map((content, page) => ({
        content,
        page,
        size: 10,
        totalElements: content.length,
        hasNext: false,
      })),
      pageParams: pages.map((_, page) => page),
    },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch,
    fetchNextPage,
    hasNextPage: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    ...value,
  } as ReturnType<typeof useRecommendedProductsQuery>);
};

describe("RecommendedWishContainer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("IntersectionObserver", VisibleIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("받은 페이지의 상품을 순서대로 이어 보여준다", () => {
    mockProductsQuery({ pages: [[mockProducts[0]!], [mockProducts[1]!]] });

    render(<RecommendedWishContainer />);

    expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual([
      "/wish/recommended/3",
      "/wish/recommended/5",
    ]);
  });

  it("다음 페이지가 있고 목록 끝이 보이면 다음 페이지를 요청한다", () => {
    mockProductsQuery({ pages: [mockProducts], hasNextPage: true });

    render(<RecommendedWishContainer />);

    expect(fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["다음 페이지가 없으면", { hasNextPage: false }],
    ["요청 중이면", { hasNextPage: true, isFetching: true }],
    ["다음 페이지 요청이 실패했으면", { hasNextPage: true, isFetchNextPageError: true }],
  ])("%s 목록 끝이 보여도 요청하지 않는다", (_, value) => {
    mockProductsQuery({ pages: [mockProducts], ...value });

    render(<RecommendedWishContainer />);

    expect(fetchNextPage).not.toHaveBeenCalled();
  });

  it("다음 페이지를 받는 동안 받은 목록 아래에 스켈레톤을 보여준다", () => {
    mockProductsQuery({
      pages: [mockProducts],
      hasNextPage: true,
      isFetching: true,
      isFetchingNextPage: true,
    });

    const { container } = render(<RecommendedWishContainer />);

    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(container.querySelectorAll(".grid-cols-2")).toHaveLength(2);
  });

  it("다음 페이지 요청이 실패하면 목록은 두고 '다시 시도'로 다시 요청한다", async () => {
    const user = userEvent.setup();
    mockProductsQuery({
      pages: [mockProducts],
      hasNextPage: true,
      isError: true,
      isFetchNextPageError: true,
    });

    render(<RecommendedWishContainer />);

    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.queryByText("추천 상품을 불러오지 못했어요")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it("위시에 담은 상품은 펀딩 중이어도 위시 상세로 연결된다", () => {
    mockProductsQuery({
      pages: [
        [
          { ...mockProducts[0]!, wishId: 8 },
          { ...mockProducts[1]!, wishId: 9, fundingId: 4, fundingInProgress: true },
        ],
      ],
    });

    render(<RecommendedWishContainer />);

    expect(screen.getByRole("link", { name: /에어팟 프로 3/ })).toHaveAttribute("href", "/wish/8");
    expect(screen.getByRole("link", { name: /향수/ })).toHaveAttribute("href", "/wish/9");
  });

  it("펀딩 진행 중인 상품에만 '펀딩 중' 뱃지를 보여준다", () => {
    mockProductsQuery({
      pages: [
        [
          mockProducts[0]!,
          { ...mockProducts[1]!, wishId: 9, fundingId: 4, fundingInProgress: true },
        ],
      ],
    });

    render(<RecommendedWishContainer />);

    expect(screen.getAllByText("펀딩 중")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /향수/ })).toHaveTextContent("펀딩 중");
  });

  it("마감돼 완료 전인 펀딩은 fundingId가 남아 있어도 '펀딩 중' 뱃지를 보여주지 않는다", () => {
    mockProductsQuery({
      pages: [[{ ...mockProducts[1]!, wishId: 9, fundingId: 4, fundingInProgress: false }]],
    });

    render(<RecommendedWishContainer />);

    expect(screen.queryByText("펀딩 중")).not.toBeInTheDocument();
  });

  it("각 추천 상품 카드는 해당 상품 상세 경로로 연결된다", () => {
    mockProductsQuery({ pages: [mockProducts] });

    render(<RecommendedWishContainer />);

    expect(screen.getByRole("link", { name: /에어팟 프로 3/ })).toHaveAttribute(
      "href",
      "/wish/recommended/3",
    );
    expect(screen.getByRole("link", { name: /향수/ })).toHaveAttribute(
      "href",
      "/wish/recommended/5",
    );
  });

  it("로딩 중에도 제목과 카테고리 칩은 보여주고 상품 카드 자리에는 스켈레톤을 렌더한다", () => {
    mockProductsQuery({ isLoading: true });

    const { container } = render(<RecommendedWishContainer />);

    expect(container.querySelector(".grid-cols-2")).toBeInTheDocument();

    expect(screen.getByText("이런 선물은 어때요?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "전체" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("조회에 실패하면 안내 문구를 보여주고 '다시 시도'를 누르면 refetch를 호출한다", async () => {
    const user = userEvent.setup();
    mockProductsQuery({ isError: true });

    render(<RecommendedWishContainer />);

    expect(screen.getByText("추천 상품을 불러오지 못했어요")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("카테고리 칩을 누르면 해당 카테고리로 조회하고, '전체'는 카테고리 없이 조회한다", async () => {
    const user = userEvent.setup();
    mockProductsQuery({ pages: [mockProducts] });

    render(<RecommendedWishContainer />);
    expect(useRecommendedProductsQuery).toHaveBeenLastCalledWith(undefined);

    await user.click(screen.getByRole("button", { name: "향수" }));
    expect(useRecommendedProductsQuery).toHaveBeenLastCalledWith("PERFUME");

    await user.click(screen.getByRole("button", { name: "전체" }));
    expect(useRecommendedProductsQuery).toHaveBeenLastCalledWith(undefined);
  });

  it("'찾는 선물이 없어요'를 누르면 위시 요청 페이지로 이동한다", async () => {
    const user = userEvent.setup();
    mockProductsQuery({ pages: [mockProducts] });

    render(<RecommendedWishContainer />);
    await user.click(screen.getByText("찾는 선물이 없어요"));

    expect(push).toHaveBeenCalledWith("/wish/request");
  });

  it("뒤로 가기를 누르면 닫히는 슬라이드가 끝난 뒤 이전 페이지로 돌아간다", async () => {
    mockProductsQuery({ pages: [mockProducts] });
    render(<RecommendedWishContainer />);

    await userEvent.click(screen.getByRole("button", { name: "뒤로 가기" }));

    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
  });
});
