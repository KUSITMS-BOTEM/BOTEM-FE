// matchMedia가 없는 환경(jsdom)은 일치하지 않는 것으로 본다
export const matchesMedia = (query: string) =>
  typeof window.matchMedia === "function" && window.matchMedia(query).matches;
