"use client";

import { captureException } from "@/lib/sentryClient";
import { Component, type ComponentType, type ReactNode } from "react";

import Dialog from "@/components/Dialog";
import { LazyLoadError } from "@/utils/retryImport";

type SheetProps = { open: boolean; onClose: () => void };

type LazyLoadBoundaryProps = SheetProps & { children: ReactNode };

// 지연 로딩한 시트의 코드를 받지 못해도 화면 전체가 에러 화면으로 바뀌지 않게, 그 시트만 비우고 열려고 할 때 안내한다
// 코드를 받은 뒤의 렌더 에러는 버그이므로 다시 던져 상위 에러 화면에 맡긴다
export default class LazyLoadBoundary extends Component<LazyLoadBoundaryProps, { error: unknown }> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown) {
    if (error instanceof LazyLoadError) captureException(error);
  }

  render() {
    const { open, onClose, children } = this.props;
    const { error } = this.state;
    if (error === null) return children;
    if (!(error instanceof LazyLoadError)) throw error;
    // 한 번 실패한 지연 로딩은 페이지를 새로 불러오기 전까지 다시 받지 않는다
    return (
      <Dialog
        kind="alert"
        open={open}
        title="화면을 불러오지 못했어요"
        description="새로고침한 뒤 다시 시도해 주세요"
        onConfirm={onClose}
      />
    );
  }
}

// onLoadErrorClose: 시트의 onClose가 닫기가 아닌 동작(종료 확인 등)일 때 실패 안내의 확인에 대신 쓸 닫기
export function withLazyLoadBoundary<P extends SheetProps>(Sheet: ComponentType<P>) {
  return function LazySheet({ onLoadErrorClose, ...props }: P & { onLoadErrorClose?: () => void }) {
    const sheetProps = props as unknown as P;
    return (
      <LazyLoadBoundary open={sheetProps.open} onClose={onLoadErrorClose ?? sheetProps.onClose}>
        <Sheet {...sheetProps} />
      </LazyLoadBoundary>
    );
  };
}
