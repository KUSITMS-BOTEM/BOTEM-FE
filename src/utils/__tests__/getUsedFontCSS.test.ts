import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

import { getUsedFontCSS } from "@/utils/getUsedFontCSS";

// jsdom은 @font-face의 unicode-range와 src를 버려서 규칙을 직접 만든다
class FakeFontFaceRule {
  parentStyleSheet: { href: string } | null = null;

  constructor(private readonly descriptors: Record<string, string>) {}

  style = { getPropertyValue: (name: string) => this.descriptors[name] ?? "" };

  get cssText() {
    const body = Object.entries(this.descriptors).map(([name, value]) => `${name}: ${value};`);
    return `@font-face { ${body.join(" ")} }`;
  }
}

const face = (file: string, range: string, weight = "400", family = "Test") =>
  new FakeFontFaceRule({
    "font-family": `"${family}"`,
    "font-weight": weight,
    src: `url("../media/${file}.woff2") format("woff2")`,
    "unicode-range": range,
  });

const setStyleSheets = (...sheets: unknown[]) => {
  Object.defineProperty(document, "styleSheets", { value: sheets, configurable: true });
};
const setRules = (...rules: FakeFontFaceRule[]) => setStyleSheets({ cssRules: rules });

const createNode = (text: string, weight = "400", family = "Test, sans-serif") => {
  const node = document.createElement("div");
  const child = document.createElement("p");
  child.style.fontFamily = family;
  child.style.fontWeight = weight;
  child.textContent = text;
  node.append(child);
  // 문서에 붙지 않은 노드는 브라우저처럼 계산된 스타일이 비어 있다
  document.body.append(node);
  return node;
};

// "가나"는 core 범위, "뷁"은 rest 범위에만 있다. rest 범위는 core의 글자도 포함한다
const REST_RANGE = "U+AC00-D7A3";
const CORE_RANGE = "U+2026, U+AC00, U+B098";

describe("getUsedFontCSS", () => {
  const requestedFiles: string[] = [];
  const server = setupServer();

  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterAll(() => server.close());

  beforeEach(() => {
    requestedFiles.length = 0;
    vi.stubGlobal("CSSFontFaceRule", FakeFontFaceRule);
    // Node 22의 fetch는 Node의 Blob을 돌려줘 jsdom FileReader가 거부한다. 브라우저처럼 같은 Blob이 되게 맞춘다
    vi.spyOn(Response.prototype, "blob").mockImplementation(async function (this: Response) {
      return new Blob([await this.arrayBuffer()]);
    });
    server.use(
      http.get("*/media/:file", ({ params }) => {
        requestedFiles.push(String(params.file).replace(".woff2", ""));
        return HttpResponse.text("font");
      }),
    );
  });

  afterEach(() => {
    server.resetHandlers();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "styleSheets");
  });

  it("글자·패밀리·굵기에 맞는 @font-face만 글꼴을 data URL로 넣어 돌려준다", async () => {
    setRules(
      face("used", CORE_RANGE),
      face("otherRange", "U+41-5A"),
      face("otherWeight", CORE_RANGE, "700"),
      face("otherFamily", CORE_RANGE, "400", "Other"),
    );

    const css = await getUsedFontCSS(createNode("가나"));

    expect(requestedFiles).toEqual(["used"]);
    expect(css.match(/@font-face/g)).toHaveLength(1);
    expect(css).toContain("url(data:");
    expect(css).not.toContain(".woff2");
  });

  it("unicode-range가 겹치면 뒤에 선언한 규칙만 넣는다", async () => {
    setRules(face("rest", REST_RANGE), face("core", CORE_RANGE));

    await getUsedFontCSS(createNode("가나"));

    expect(requestedFiles).toEqual(["core"]);
  });

  it("뒤 규칙에 없는 글자가 있으면 앞 규칙도 선언한 순서대로 넣는다", async () => {
    setRules(face("rest", REST_RANGE), face("core", CORE_RANGE));

    const css = await getUsedFontCSS(createNode("가뷁"));

    expect(requestedFiles.sort()).toEqual(["core", "rest"]);
    expect(css.indexOf(REST_RANGE)).toBeLessThan(css.indexOf(CORE_RANGE));
  });

  it("같은 굵기가 없으면 그 패밀리의 모든 굵기를 넣는다", async () => {
    setRules(face("medium", CORE_RANGE, "500"), face("bold", CORE_RANGE, "700"));

    await getUsedFontCSS(createNode("가나", "400"));

    expect(requestedFiles.sort()).toEqual(["bold", "medium"]);
  });

  it.each([
    ["404 응답", () => new HttpResponse(null, { status: 404 })],
    ["네트워크 실패", () => HttpResponse.error()],
  ])("글꼴을 받지 못해도(%s) 던지지 않고 원래 주소를 둔다", async (_, respond) => {
    server.use(http.get("*/media/:file", respond));
    setRules(face("core", CORE_RANGE));

    const css = await getUsedFontCSS(createNode("가나"));

    expect(css).toContain(`url("../media/core.woff2")`);
  });

  it("글꼴 상대 경로는 스타일시트 주소를 기준으로 푼다", async () => {
    const rule = face("core", CORE_RANGE);
    rule.parentStyleSheet = { href: new URL("/_next/static/chunks/a.css", document.baseURI).href };
    setRules(rule);
    const requestedPaths: string[] = [];
    server.use(
      http.get("*/media/:file", ({ request }) => {
        requestedPaths.push(new URL(request.url).pathname);
        return HttpResponse.text("font");
      }),
    );

    await getUsedFontCSS(createNode("가나"));

    expect(requestedPaths).toEqual(["/_next/static/media/core.woff2"]);
  });

  it("unicode-range의 ? 와일드카드 범위에 든 글자를 찾는다", async () => {
    setRules(face("cyrillic", "U+4??"), face("greek", "U+3??"));

    await getUsedFontCSS(createNode("Ж"));

    expect(requestedFiles).toEqual(["cyrillic"]);
  });

  it("글자가 없으면 빈 문자열을 돌려주고 글꼴을 받지 않는다", async () => {
    setRules(face("core", CORE_RANGE));

    await expect(getUsedFontCSS(createNode(""))).resolves.toBe("");
    expect(requestedFiles).toEqual([]);
  });

  it("규칙을 읽을 수 없는 스타일시트는 건너뛴다", async () => {
    const blocked = {
      get cssRules(): never {
        throw new DOMException("blocked", "SecurityError");
      },
    };
    setStyleSheets(blocked, { cssRules: [face("core", CORE_RANGE)] });

    await getUsedFontCSS(createNode("가나"));

    expect(requestedFiles).toEqual(["core"]);
  });
});
