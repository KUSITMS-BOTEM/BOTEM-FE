import { render, screen } from "@testing-library/react";

import MountOnOpen from "@/components/MountOnOpen";

const renderMountOnOpen = (open: boolean) => (
  <MountOnOpen open={open}>
    <p>시트 내용</p>
  </MountOnOpen>
);

describe("MountOnOpen", () => {
  it("닫혀 있는 동안에는 자식을 마운트하지 않는다", () => {
    render(renderMountOnOpen(false));

    expect(screen.queryByText("시트 내용")).not.toBeInTheDocument();
  });

  it("처음부터 열려 있으면 바로 마운트한다", () => {
    render(renderMountOnOpen(true));

    expect(screen.getByText("시트 내용")).toBeInTheDocument();
  });

  it("한 번 연 뒤에는 닫아도 마운트를 유지한다", () => {
    const { rerender } = render(renderMountOnOpen(false));

    rerender(renderMountOnOpen(true));
    rerender(renderMountOnOpen(false));

    expect(screen.getByText("시트 내용")).toBeInTheDocument();
  });
});
