import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import WishCard from "@/widgets/wish/WishCard";

// 테스트는 next.config를 읽지 않아 원격 이미지 최적화가 에러가 난다. 최적화 여부는 속성으로 확인한다
vi.mock("next/image", () => ({
  default: ({ alt, fill, unoptimized, ...props }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={alt as string}
      data-fill={String(fill)}
      data-unoptimized={String(unoptimized)}
      {...(props as Record<string, string>)}
    />
  ),
}));

const baseProps = {
  productName: "머그컵 세트",
  price: 39000,
  productImageUrl: "/sample.png",
};

describe("WishCard", () => {
  it("상품명과 상품 이미지를 표시한다", () => {
    render(<WishCard {...baseProps} />);

    expect(screen.getByText("머그컵 세트")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "머그컵 세트" })).toBeInTheDocument();
  });

  it("가격을 천 단위 쉼표와 '원'으로 표시한다", () => {
    render(<WishCard {...baseProps} />);

    expect(screen.getByText("39,000원")).toBeInTheDocument();
  });

  it("가격이 0이면 '0원'으로 표시한다", () => {
    render(<WishCard {...baseProps} price={0} />);

    expect(screen.getByText("0원")).toBeInTheDocument();
  });

  it("type이 funding이면 '펀딩 중' 배지를 표시하고 버튼은 없다", () => {
    render(<WishCard {...baseProps} type="funding" />);

    expect(screen.getByText("펀딩 중")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "펀딩 열기" })).not.toBeInTheDocument();
  });

  it("type을 지정하지 않으면 배지와 버튼이 모두 없다", () => {
    render(<WishCard {...baseProps} />);

    expect(screen.queryByText("펀딩 중")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "펀딩 열기" })).not.toBeInTheDocument();
  });

  it("type이 button이면 '펀딩 열기' 버튼을 표시하고 배지는 없다", () => {
    render(<WishCard {...baseProps} type="button" />);

    expect(screen.getByRole("button", { name: "펀딩 열기" })).toBeInTheDocument();
    expect(screen.queryByText("펀딩 중")).not.toBeInTheDocument();
  });

  it("'펀딩 열기' 버튼을 클릭하면 onOpenFunding이 호출된다", async () => {
    const handleOpenFunding = vi.fn();
    const user = userEvent.setup();
    render(<WishCard {...baseProps} type="button" onOpenFunding={handleOpenFunding} />);

    await user.click(screen.getByRole("button", { name: "펀딩 열기" }));

    expect(handleOpenFunding).toHaveBeenCalledTimes(1);
  });

  it("S3 상품 이미지는 최적화하고, 두 이미지가 같은 sizes를 써 한 번만 요청한다", () => {
    const url =
      "https://botem-images.s3.ap-northeast-2.amazonaws.com/product/earphone-headphone/GIFT-10.png";
    const { container } = render(<WishCard {...baseProps} productImageUrl={url} />);

    const [blur, main] = [...container.querySelectorAll("img")];
    expect(blur).toHaveAttribute("data-unoptimized", "false");
    expect(main).toHaveAttribute("data-unoptimized", "false");
    expect(blur?.getAttribute("sizes")).toBe(main?.getAttribute("sizes"));
  });

  it.each([
    ["흐림 배경", 0],
    ["본 이미지", 1],
  ])("%s 최적화가 실패하면 두 이미지 모두 원본으로 바꾼다", (_, index) => {
    const url = "https://botem-images.s3.ap-northeast-2.amazonaws.com/product/1.png";
    const { container, rerender } = render(<WishCard {...baseProps} productImageUrl={url} />);
    const images = () => [...container.querySelectorAll("img")];

    fireEvent.error(images()[index]!);

    images().forEach(image => expect(image).toHaveAttribute("data-unoptimized", "true"));

    // 상품 이미지가 바뀌면 다시 최적화를 시도한다
    rerender(<WishCard {...baseProps} productImageUrl={url.replace("1.png", "2.png")} />);

    images().forEach(image => expect(image).toHaveAttribute("data-unoptimized", "false"));
  });

  it.each([
    ["다른 도메인", "https://picsum.photos/seed/1/400/400"],
    ["상품 폴더 밖", "https://botem-images.s3.ap-northeast-2.amazonaws.com/profile/1.png"],
    ["쿼리가 붙은 주소", "https://botem-images.s3.ap-northeast-2.amazonaws.com/product/1.png?v=2"],
  ])("%s 이미지는 최적화하지 않는다", (_, url) => {
    render(<WishCard {...baseProps} productImageUrl={url} />);

    expect(screen.getByRole("img", { name: "머그컵 세트" })).toHaveAttribute(
      "data-unoptimized",
      "true",
    );
  });
});
