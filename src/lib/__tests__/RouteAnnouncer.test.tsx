import { act, render } from "@testing-library/react";

import RouteAnnouncer from "@/lib/RouteAnnouncer";

let pathname = "/home";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const setup = () => {
  const view = render(<RouteAnnouncer />);
  const navigate = (next: string) => {
    pathname = next;
    view.rerender(<RouteAnnouncer />);
  };
  const region = () => view.container.querySelector('[aria-live="assertive"]');
  return { navigate, region };
};

const setHeading = (text: string) => {
  document.body.querySelectorAll(":scope > h1").forEach(heading => heading.remove());
  const heading = document.createElement("h1");
  heading.textContent = text;
  document.body.append(heading);
};

describe("RouteAnnouncer", () => {
  beforeEach(() => {
    pathname = "/home";
    document.body.querySelectorAll("h1").forEach(heading => heading.remove());
  });

  it("첫 진입에서는 아무것도 읽지 않는다", () => {
    setHeading("홈");
    const { region } = setup();

    expect(region()).toHaveTextContent("");
  });

  it("경로가 바뀌면 새 페이지의 h1을 읽는다", () => {
    const { navigate, region } = setup();

    setHeading("민재의 펀딩");
    navigate("/funding/12");

    expect(region()).toHaveTextContent("민재의 펀딩");
  });

  it("h1이 나중에 그려지면 그려진 뒤에 읽는다", async () => {
    const { navigate, region } = setup();

    navigate("/funding/12");
    expect(region()).toHaveTextContent("");
    await act(async () => setHeading("민재의 펀딩"));

    expect(region()).toHaveTextContent("민재의 펀딩");
  });

  it("열려 있는 시트의 제목이 아니라 페이지 제목을 읽는다", () => {
    const { navigate, region } = setup();
    const dialog = document.createElement("dialog");
    dialog.innerHTML = "<h1>입금 확인</h1>";
    document.body.prepend(dialog);
    setHeading("민재의 펀딩");

    navigate("/funding/12");

    expect(region()).toHaveTextContent("민재의 펀딩");
    dialog.remove();
  });
});
