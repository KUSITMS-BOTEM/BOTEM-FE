const unquote = (family: string) => family.trim().replace(/^["']|["']$/g, "");

// unicode-range 표기: "U+41, U+AC00-D7A3, U+4??"
function coversCodePoint(unicodeRange: string, codePoint: number) {
  if (!unicodeRange) return true;
  return unicodeRange.split(",").some(part => {
    const [start, end = start] = part.trim().slice(2).split("-");
    return (
      codePoint >= parseInt(start.replace(/\?/g, "0"), 16) &&
      codePoint <= parseInt(end.replace(/\?/g, "F"), 16)
    );
  });
}

// shortcut: @media·@layer 안의 @font-face와 다른 출처의 스타일시트는 보지 않는다. 글꼴을 그렇게 선언하게 되면 넓힌다
function getFontFaceRules() {
  return Array.from(document.styleSheets).flatMap(sheet => {
    try {
      return Array.from(sheet.cssRules).filter(rule => rule instanceof CSSFontFaceRule);
    } catch {
      // 다른 출처의 스타일시트는 규칙을 읽을 수 없다
      return [];
    }
  });
}

// shortcut: 텍스트 노드만 본다(::before·::after의 content, 입력창의 value·placeholder, text-transform으로 바뀐 글자는 제외). 저장하는 카드에 이런 글자가 생기면 넓힌다
function selectUsedRules(node: HTMLElement, rules: CSSFontFaceRule[]) {
  const selected = new Set<CSSFontFaceRule>();
  // unicode-range가 겹치면 뒤에 선언한 규칙이 우선이다
  const latestFirst = [...rules].reverse();

  for (const element of [node, ...node.querySelectorAll("*")]) {
    const text = Array.from(element.childNodes)
      .filter(child => child.nodeType === Node.TEXT_NODE)
      .map(child => child.textContent)
      .join("");
    if (!text) continue;

    const { fontFamily, fontWeight } = getComputedStyle(element);
    for (const family of fontFamily.split(",").map(unquote)) {
      const faces = latestFirst.filter(
        rule => unquote(rule.style.getPropertyValue("font-family")) === family,
      );
      const sameWeight = faces.filter(
        rule => rule.style.getPropertyValue("font-weight") === fontWeight,
      );
      // 같은 굵기가 없으면 브라우저가 대신 고를 굵기를 따지지 않고 모든 굵기를 넣는다
      const candidates = sameWeight.length ? sameWeight : faces;
      // 말줄임표는 DOM 글자에 없어도 그려질 수 있다
      for (const char of new Set(`${text}…`)) {
        const matchedWeights = new Set<string>();
        for (const rule of candidates) {
          const weight = rule.style.getPropertyValue("font-weight");
          const range = rule.style.getPropertyValue("unicode-range");
          if (matchedWeights.has(weight) || !coversCodePoint(range, char.codePointAt(0)!)) continue;
          matchedWeights.add(weight);
          selected.add(rule);
        }
      }
    }
  }

  return rules.filter(rule => selected.has(rule));
}

// 받지 못한 글꼴은 이미지 생성을 막지 않고 대체 글꼴로 그려지게 둔다
async function fetchAsDataUrl(url: string) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function embedSources(rule: CSSFontFaceRule) {
  const baseUrl = rule.parentStyleSheet?.href ?? document.baseURI;
  let cssText = rule.cssText;
  for (const [match, url] of rule.cssText.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const dataUrl = await fetchAsDataUrl(new URL(url, baseUrl).href);
    if (dataUrl) cssText = cssText.replace(match, `url(${dataUrl})`);
  }
  return cssText;
}

/** 노드의 글자를 그리는 데 필요한 @font-face만, 글꼴 파일을 data URL로 넣어 돌려준다 */
export async function getUsedFontCSS(node: HTMLElement) {
  const rules = selectUsedRules(node, getFontFaceRules());
  return (await Promise.all(rules.map(embedSources))).join("\n");
}
