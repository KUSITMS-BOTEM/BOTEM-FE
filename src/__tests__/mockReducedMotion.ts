// jsdom에는 matchMedia가 없어 모션 감소 설정이 필요한 테스트에서 값을 고정한다
export function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}
