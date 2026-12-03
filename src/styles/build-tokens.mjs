import { register } from "@tokens-studio/sd-transforms";
import StyleDictionary from "style-dictionary";

register(StyleDictionary, { excludeParentKeys: true });

// Figma는 원본 Pretendard를 쓰지만 웹 글꼴은 이름을 바꾼 수정본이다(build-subset.mjs의 webName)
StyleDictionary.registerPreprocessor({
  name: "web-font-family",
  preprocessor: tokens => {
    tokens["Font Family"].Pretendard.value = "BotemSans";
    return tokens;
  },
});

const sd = new StyleDictionary({
  source: ["src/styles/tokens.json"],
  preprocessors: ["tokens-studio", "web-font-family"],
  platforms: {
    css: {
      transformGroup: "tokens-studio",
      transforms: ["name/kebab"],
      files: [
        {
          destination: "src/styles/tokens.css",
          format: "css/variables",
          options: {
            selector: "@theme",
          },
        },
      ],
    },
  },
});

await sd.cleanAllPlatforms();
await sd.buildAllPlatforms();
