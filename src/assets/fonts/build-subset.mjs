// Pretendard와 A2Z를 "화면 문구 글자(core)"와 "나머지(rest)" 두 파일로 나눈다. 실행: pnpm build:fonts
// 화면 문구가 많이 바뀌면 다시 실행한다. 안 해도 새 글자는 rest에서 나오므로 깨지지 않는다.
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as fontkit from "fontkit";
import fontverter from "fontverter";
import subsetFont from "subset-font";
import ts from "typescript";

import { remapKernPairs, restoreKern } from "./legacyKern.mjs";
import { renameFont } from "./renameFont.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const upstream = join(root, "node_modules/pretendard/dist/web/static");

// 프로젝트에서 쓰는 굵기만 만든다
const FAMILIES = [
  {
    family: "Pretendard",
    // 서브셋은 OFL상 수정본이라 예약 이름 Pretendard를 쓸 수 없다. tokens의 이름(build-tokens.mjs)과 같아야 한다
    webName: "BotemSans",
    sourcePath: name => join(upstream, `woff2-subset/Pretendard-${name}.subset.woff2`),
    useLocal: true,
    note: " Pretendard를 나눠 이름을 바꾼 수정본. 라이선스: LICENSE.txt",
    weights: [
      { weight: 400, name: "Regular" },
      { weight: 500, name: "Medium" },
      { weight: 600, name: "SemiBold" },
      { weight: 700, name: "Bold" },
      // 900은 펀딩 달성률 숫자(FundingProgressCard)에만 써서 core에 숫자만 담는다.
      // 공백이 core에 없으면 브라우저가 글꼴 크기 기준을 잡으려고 rest까지 내려받는다
      { weight: 900, name: "Black", coreText: " 0123456789%" },
    ],
  },
  {
    family: "A2Z",
    // npm 패키지가 없어 저장소에 둔 서브셋(KS X 1001 한글 2,350자 + 라틴)이 원본이다
    sourcePath: name => join(here, `A2Z/source/A2Z-${name}.woff2`),
    useLocal: false,
    note: "",
    weights: [
      { weight: 500, name: "Medium" },
      { weight: 600, name: "SemiBold" },
      { weight: 700, name: "Bold" },
    ],
  },
];

// 영문·숫자·기호, 문장부호, ₩, 한글 입력 중에 보이는 낱자
const BASE_RANGES = [
  [0x20, 0x7e],
  [0xa0, 0xff],
  [0x2010, 0x203b],
  [0x20a9, 0x20a9],
  [0x3131, 0x318e],
];
const HANGUL_SYLLABLES = [0xac00, 0xd7a3];

// 주석을 빼고 화면에 나올 수 있는 문자열·JSX 텍스트의 글자만 모은다
function collectSourceCodePoints() {
  const src = join(root, "src");
  const files = readdirSync(src, { recursive: true }).filter(
    file => /\.tsx?$/.test(file) && !/__tests__|^stories|^mocks|\.msw\./.test(file),
  );
  const codePoints = new Set();
  const visit = node => {
    const isText =
      ts.isStringLiteralLike(node) ||
      ts.isJsxText(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node);
    if (isText) for (const char of node.text) codePoints.add(char.codePointAt(0));
    ts.forEachChild(node, visit);
  };
  for (const file of files) {
    const text = readFileSync(join(src, file), "utf8");
    visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  }
  return codePoints;
}

function toUnicodeRange(codePoints) {
  const ranges = [];
  for (const codePoint of [...codePoints].sort((a, b) => a - b)) {
    const last = ranges.at(-1);
    if (last && codePoint === last[1] + 1) last[1] = codePoint;
    else ranges.push([codePoint, codePoint]);
  }
  const hex = value => value.toString(16).toUpperCase();
  return ranges
    .map(([from, to]) => (from === to ? `U+${hex(from)}` : `U+${hex(from)}-${hex(to)}`))
    .join(", ");
}

function fontFace({ family, webName = family, useLocal }, { weight, name }, tier, range) {
  const url = `url("./woff2/${family}-${name}.${tier}.woff2") format("woff2")`;
  const src = useLocal ? `\n    local("${family} ${name}"),\n    ${url}` : ` ${url}`;
  return `@font-face {
  font-family: "${webName}";
  font-weight: ${weight};
  font-display: swap;
  src:${src};
  unicode-range: ${range};
}
`;
}

const sourceCodePoints = collectSourceCodePoints();
const isBase = codePoint => BASE_RANGES.some(([from, to]) => codePoint >= from && codePoint <= to);

for (const group of FAMILIES) {
  const { family, webName } = group;
  const dir = join(here, family);
  const faces = [];
  mkdirSync(join(dir, "woff2"), { recursive: true });

  for (const font of group.weights) {
    const label = `${family}-${font.name}`;
    const source = readFileSync(group.sourcePath(font.name));
    const sourceFont = fontkit.create(source);
    const all = sourceFont.characterSet;
    const kernCount = sourceFont.kern?.tables.flatMap(table => table.subtable.pairs).length ?? 0;
    let keptKernCount = 0;
    const wanted = font.coreText
      ? new Set([...font.coreText].map(char => char.codePointAt(0)))
      : null;
    const core = all.filter(codePoint =>
      wanted ? wanted.has(codePoint) : isBase(codePoint) || sourceCodePoints.has(codePoint),
    );
    const coreSet = new Set(core);
    const rest = all.filter(codePoint => !coreSet.has(codePoint));
    assert.equal(core.length + rest.length, all.length, `${label}: 원본 글자가 빠졌다`);

    for (const [tier, codePoints] of [
      ["core", core],
      ["rest", rest],
    ]) {
      const text = String.fromCodePoint(...codePoints);
      let output = await subsetFont(source, text, { targetFormat: "truetype" });
      if (kernCount) output = restoreKern(sourceFont, output);
      if (webName) output = renameFont(output, family, webName);
      output = await fontverter.convert(output, "woff2", "truetype");
      const subset = fontkit.create(output);
      const included = new Set(subset.characterSet);
      assert.ok(
        codePoints.every(codePoint => included.has(codePoint)),
        `${label}.${tier}: 서브셋에 글자가 빠졌다`,
      );
      if (webName) {
        const names = [subset.familyName, subset.fullName, subset.postscriptName].join();
        assert.ok(!names.includes(family), `${label}.${tier}: 예약 글꼴 이름이 남았다`);
      }
      if (kernCount) keptKernCount += remapKernPairs(sourceFont, subset).length;
      writeFileSync(join(dir, `woff2/${label}.${tier}.woff2`), output);
    }
    // 간격 보정은 한 파일 안의 두 글자에만 걸리므로, 쌍이 core와 rest로 갈라지면 사라진다
    assert.equal(keptKernCount, kernCount, `${label}: 글자 간격 보정이 빠졌다`);

    // 겹치는 글자는 나중에 선언한 face가 먼저 쓰이므로 rest → core 순서를 지킨다.
    // rest의 한글은 블록 전체로 적어 CSS를 줄이고, 범위 밖 글자(이모지 등)로는 내려받지 않게 한다
    const [first, last] = HANGUL_SYLLABLES;
    const restRange = [
      toUnicodeRange(rest.filter(codePoint => codePoint < first || codePoint > last)),
      toUnicodeRange(Array.from({ length: last - first + 1 }, (_, index) => first + index)),
    ].join(", ");
    faces.push(
      fontFace(group, font, "rest", restRange),
      fontFace(group, font, "core", toUnicodeRange(core)),
    );
  }

  writeFileSync(
    join(dir, `${family.toLowerCase()}.css`),
    `/* build-subset.mjs가 만든 파일이라 직접 고치지 않는다.${group.note} */\n${faces.join("")}`,
  );
}

copyFileSync(
  join(root, "node_modules/pretendard/dist/LICENSE.txt"),
  join(here, "Pretendard/LICENSE.txt"),
);
