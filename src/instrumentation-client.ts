// 렌더 측정용 React DevTools MCP 도구 등록(/perf 「렌더 측정」). React보다 먼저 실행돼야 해서 맨 위에 둔다.
// 운영 빌드에서는 분기째 제거된다(docs/decisions/react_devtools_mcp_instrumentation_client.md)
if (process.env.NODE_ENV === "development") {
  // import 문은 조건부로 못 쓰고 import()는 비동기라 react-dom보다 늦을 수 있어 require를 쓴다
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-devtools-cdt-mcp/register");
}

import { captureRouterTransitionStart, listenEarlyErrors, loadSentry } from "@/lib/sentryClient";

listenEarlyErrors();

const startSentry = () => loadSentry().catch(() => {});

// 첫 화면 JS와 대역을 다투지 않게 페이지 로드가 끝난 뒤 받는다. Safari는 requestIdleCallback이 없을 수 있다
const scheduleSentry = () =>
  "requestIdleCallback" in window ? requestIdleCallback(startSentry) : setTimeout(startSentry, 1);

if (document.readyState === "complete") scheduleSentry();
else window.addEventListener("load", scheduleSentry, { once: true });

export const onRouterTransitionStart = captureRouterTransitionStart;
