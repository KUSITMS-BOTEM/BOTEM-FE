// faker를 import하면 사진 주소 하나 때문에 faker 전체가 브라우저 목 청크(Lighthouse 측정 빌드 포함)에 실려 직접 만든다
export const mockPicsumUrl = (width: number, height: number) =>
  `https://picsum.photos/seed/${Math.random().toString(36).slice(2, 10)}/${width}/${height}`;

// 화면이 사진 주소를 isValidUrl(절대 URL만 허용)로 걸러 상대 경로를 쓸 수 없다. 서버(msw/node)는 origin을 몰라 dev 서버 주소를 쓴다
const MOCK_ORIGIN =
  typeof window === "undefined" ? "http://localhost:3000" : window.location.origin;

// 외부 사진 서버 응답 시간(장당 2~3초)이 Lighthouse LCP를 좌우하지 않게 public/mocks의 정적 파일을 쓴다
export const mockStaticImageUrl = (path: `/mocks/${string}`) => `${MOCK_ORIGIN}${path}`;
