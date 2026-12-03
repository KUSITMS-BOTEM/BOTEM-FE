import { render, screen } from "@testing-library/react";

import ProfileBox from "@/components/ProfileBox";

describe("ProfileBox", () => {
  it("profiles 개수만큼 아바타(svg)를 렌더한다", () => {
    const { container } = render(
      <ProfileBox profiles={[{ color: "orange" }, { color: "lime" }, { color: "pink" }]} />,
    );

    expect(container.querySelectorAll("svg")).toHaveLength(3);
  });

  it("profiles가 비어 있고 extraCount도 없으면 아무것도 렌더하지 않는다", () => {
    const { container } = render(<ProfileBox profiles={[]} notification />);

    expect(container).toBeEmptyDOMElement();
  });

  it("profiles가 비어 있어도 extraCount가 있으면 '+N'을 렌더한다", () => {
    render(<ProfileBox profiles={[]} extraCount={3} />);

    expect(screen.getByText("+3")).toBeInTheDocument();
  });

  it("extraCount가 음수여도 profiles가 있으면 아바타를 렌더하고 인원은 profiles만 센다", () => {
    const { container } = render(<ProfileBox profiles={[{ color: "orange" }]} extraCount={-1} />);

    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(screen.getByText("참여자 1명")).toBeInTheDocument();
  });

  it("extraCount를 전달하지 않으면 '+N'을 숨긴다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }]} />);

    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it("extraCount가 0이면 '+N'을 숨긴다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }]} extraCount={0} />);

    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it("extraCount가 5면 '+5'를 표시한다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }]} extraCount={5} />);

    expect(screen.getByText("+5")).toBeInTheDocument();
  });

  it("extraCount가 99를 넘으면 '+99'로 제한된다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }]} extraCount={100} />);

    expect(screen.getByText("+99")).toBeInTheDocument();
  });

  it("notification이 true면 '새 알림'이 보인다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }]} notification />);

    expect(screen.getByRole("img", { name: "새 알림" })).toBeInTheDocument();
  });

  it("notification 기본값에서는 '새 알림'이 없다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }]} />);

    expect(screen.queryByRole("img", { name: "새 알림" })).not.toBeInTheDocument();
  });

  it("imageUrl이 있는 참여자는 이미지로, 없는 참여자는 색 아이콘으로 그린다", () => {
    const { container } = render(
      <ProfileBox
        profiles={[{ color: "orange", imageUrl: "https://example.com/a.png" }, { color: "lime" }]}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.com/a.png");
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("imageUrl이 카카오 기본 프로필이면 색 아이콘으로 그린다", () => {
    const { container } = render(
      <ProfileBox
        profiles={[
          {
            color: "orange",
            imageUrl: "https://t1.kakaocdn.net/account_images/default_profile.jpeg",
          },
        ]}
      />,
    );

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("스크린 리더에 전체 참여자 수(profiles + extraCount)를 제공한다", () => {
    render(<ProfileBox profiles={[{ color: "orange" }, { color: "lime" }]} extraCount={3} />);

    expect(screen.getByText("참여자 5명")).toBeInTheDocument();
  });
});
