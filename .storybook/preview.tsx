import type { Preview } from "@storybook/nextjs-vite";

import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    backgrounds: {
      options: {
        light: { name: "Light", value: "#FFFFFF" },
        dark: { name: "Dark", value: "#333333" },
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: "error",
      // 색 대비는 브랜드·시맨틱 토큰을 바꿔야 해서 디자인 결정으로 넘겼다 (docs/decisions/a11y_color_contrast_excluded.md)
      config: { rules: [{ id: "color-contrast", enabled: false }] },
    },
  },
  initialGlobals: {
    backgrounds: { value: "white" },
  },
};

export default preview;
