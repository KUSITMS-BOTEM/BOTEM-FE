// Sentry SDK(약 80KB)를 첫 화면 JS에서 빼려고 동적 import로만 불러온다. 정적 import가 하나라도 남으면 다시 실린다
type SentryClient = typeof import("@/lib/sentryClientInit");

let sentryPromise: Promise<SentryClient> | null = null;

export function loadSentry() {
  sentryPromise ??= import("@/lib/sentryClientInit").then(
    sentry => {
      // 이제 Sentry의 전역 핸들러가 보고하므로 남겨 두면 같은 에러가 두 번 간다
      window.removeEventListener("error", reportEarlyError);
      window.removeEventListener("unhandledrejection", reportEarlyRejection);
      return sentry;
    },
    (error: unknown) => {
      sentryPromise = null;
      throw error;
    },
  );
  return sentryPromise;
}

const reportEarlyError = (event: ErrorEvent) =>
  captureException(event.error ?? event.message, {
    mechanism: { handled: false, type: "onerror" },
  });
const reportEarlyRejection = (event: PromiseRejectionEvent) =>
  captureException(event.reason, { mechanism: { handled: false, type: "onunhandledrejection" } });

// SDK를 받기 전에는 Sentry의 전역 핸들러가 없어, 그 사이의 에러를 직접 보고한다
export function listenEarlyErrors() {
  window.addEventListener("error", reportEarlyError);
  window.addEventListener("unhandledrejection", reportEarlyRejection);
}

// 아직 받지 않았으면 바로 받아서 보고하므로 페이지 로드 전 에러도 남는다
export function captureException(...args: Parameters<SentryClient["captureException"]>) {
  loadSentry()
    .then(sentry => sentry.captureException(...args))
    .catch(() => {});
}

export function captureRouterTransitionStart(
  ...args: Parameters<SentryClient["captureRouterTransitionStart"]>
) {
  sentryPromise?.then(sentry => sentry.captureRouterTransitionStart(...args)).catch(() => {});
}
