import { setupWorker } from "msw/browser";

import { handlers } from "./handlers";
import { requireAccessTokenHandler } from "./requireAccessTokenHandler";

// 서버 컴포넌트 요청(mocks/server.ts)은 원래 토큰 없이 나가므로 브라우저 측정 빌드에만 건다
const lighthouseHandlers =
  process.env.NEXT_PUBLIC_MSW_LIGHTHOUSE === "1" ? [requireAccessTokenHandler] : [];

export const worker = setupWorker(...lighthouseHandlers, ...handlers);
