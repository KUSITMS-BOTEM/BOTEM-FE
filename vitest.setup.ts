/// <reference types="vitest/globals" />

import "@testing-library/jest-dom/vitest";

// jsdom에는 ResizeObserver가 없어 이를 쓰는 컴포넌트를 렌더하면 "ResizeObserver is not defined"로 실패한다
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = globalThis.ResizeObserver ?? ResizeObserverStub;

// jsdom에는 IntersectionObserver가 없어 이를 쓰는 컴포넌트를 렌더하면 throw한다
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.IntersectionObserver =
  globalThis.IntersectionObserver ??
  (IntersectionObserverStub as unknown as typeof IntersectionObserver);

// jsdom의 포인터 캡처는 fireEvent로 만든 포인터를 활성 상태로 보지 않아 NotFoundError를 던진다. 캡처 동작은 브라우저에서 확인한다
if (typeof Element !== "undefined") {
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
}

// jsdom은 HTMLDialogElement의 showModal/close를 구현하지 않아 open 속성만 토글한다. 개별 테스트가 vi.fn으로 덮어써도 된다
// node 환경 테스트에는 DOM이 없다
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// 날짜 휠 피커는 jsdom에서 조작할 수 없어 버튼으로 대체한다. 실제 휠 동작은 브라우저에서 확인한다
vi.mock("react-mobile-picker", () => import("@/__tests__/mockMobilePicker"));

// 완료 시트는 열리면 저장 이미지를 미리 만든다. jsdom은 그림을 그리지 못하는데 노드마다 스타일 복제만 몇 초씩 돌아 테스트가 시간 초과된다
vi.mock("html-to-image", () => ({
  toSvg: () => Promise.reject(new Error("jsdom에서는 이미지를 만들 수 없다")),
}));

// 병렬 실행 부하로 느려질 때 findBy·waitFor가 기본 1초에 먼저 실패하지 않게 한다. node 환경 테스트에는 DOM이 없다
if (typeof document !== "undefined") {
  const { configure } = await import("@testing-library/react");
  configure({ asyncUtilTimeout: 3000 });
}
