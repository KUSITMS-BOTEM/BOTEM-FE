// 렌더 측정용 React DevTools MCP 도구 등록(/perf 「렌더 측정」). React보다 먼저 실행돼야 해서 맨 위에 둔다.
// 운영 빌드에서는 분기째 제거된다(docs/decisions/react_devtools_mcp_instrumentation_client.md)
if (process.env.NODE_ENV === "development") {
  // import 문은 조건부로 못 쓰고 import()는 비동기라 react-dom보다 늦을 수 있어 require를 쓴다
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("react-devtools-cdt-mcp/register");
}

import * as Sentry from "@sentry/nextjs";

import { sentryBaseOptions } from "@/lib/sentry";

// 백엔드 CORS가 sentry-trace·baggage 헤더를 허용하기 전에 API 도메인을 넣으면 모든 API 요청이 preflight에서 막힌다.
// 비어 있으면 옵션을 넘기지 않아 SDK 기본값(같은 도메인만)으로 동작한다.
const traceTargets = process.env.NEXT_PUBLIC_SENTRY_TRACE_TARGETS?.split(",")
  .map(target => target.trim())
  .filter(Boolean);

Sentry.init({
  ...sentryBaseOptions,
  ...(traceTargets?.length ? { tracePropagationTargets: traceTargets } : {}),
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
