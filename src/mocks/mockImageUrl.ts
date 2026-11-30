// faker를 import하면 사진 주소 하나 때문에 faker 전체가 브라우저 목 청크(Lighthouse 측정 빌드 포함)에 실려 직접 만든다
export const mockPicsumUrl = (width: number, height: number) =>
  `https://picsum.photos/seed/${Math.random().toString(36).slice(2, 10)}/${width}/${height}`;
