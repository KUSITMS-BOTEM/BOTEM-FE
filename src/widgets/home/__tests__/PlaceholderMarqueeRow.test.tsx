import { render } from "@testing-library/react";

import PlaceholderMarqueeRow from "@/widgets/home/PlaceholderMarqueeRow";

// 정적 import 이미지는 jsdom에서 문자열이라 next/image가 width 누락 에러를 던진다. 단순 img로 대체한다.
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

const renderImages = (direction: "left" | "right") =>
  Array.from(
    render(<PlaceholderMarqueeRow direction={direction} />).container.querySelectorAll("img"),
  );

const getSources = (direction: "left" | "right") =>
  renderImages(direction).map(image => image.getAttribute("src"));

describe("PlaceholderMarqueeRow", () => {
  it.each(["left", "right"] as const)(
    "%s 줄은 서로 다른 사진 4장을 같은 순서로 두 번 이어 붙인다",
    direction => {
      const sources = getSources(direction);

      expect(sources).toHaveLength(8);
      expect(new Set(sources).size).toBe(4);
      expect(sources.slice(4)).toEqual(sources.slice(0, 4));
    },
  );

  it("left 줄과 right 줄의 사진이 겹치지 않는다", () => {
    const left = getSources("left");
    const right = getSources("right");

    expect(left.filter(source => right.includes(source))).toEqual([]);
  });

  it("모든 사진을 장식 이미지로 둔다", () => {
    renderImages("right").forEach(image => expect(image).toHaveAttribute("alt", ""));
  });
});
