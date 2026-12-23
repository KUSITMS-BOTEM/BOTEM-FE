// 스펙이 목 데이터(src/mocks)를 import하면 목이 정적 이미지를 import한다. Playwright는 그 바이너리를 JS로 파싱하다 실패하므로
// 이미지 확장자를 빈 이미지 객체로 대신 읽게 한다. 스펙은 이미지 주소를 쓰지 않는다(화면은 Next 서버가 번들한 실제 이미지를 보여준다).
const IMAGE_EXTENSIONS = [".webp", ".png", ".jpg", ".jpeg", ".gif", ".avif"];

for (const extension of IMAGE_EXTENSIONS) {
  require.extensions[extension] = module => {
    module.exports = { src: "/e2e-image-stub", width: 1, height: 1 };
  };
}
