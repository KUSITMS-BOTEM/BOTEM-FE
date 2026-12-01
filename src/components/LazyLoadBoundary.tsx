"use client";

import * as Sentry from "@sentry/nextjs";
import { Component, type ComponentType, type ReactNode } from "react";

import Dialog from "@/components/Dialog";

type SheetProps = { open: boolean; onClose: () => void };

type LazyLoadBoundaryProps = SheetProps & { children: ReactNode };

// 지연 로딩한 시트의 코드를 받지 못해도 화면 전체가 에러 화면으로 바뀌지 않게, 그 시트만 비우고 열려고 할 때 안내한다
export default class LazyLoadBoundary extends Component<
  LazyLoadBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    Sentry.captureException(error);
  }

  render() {
    const { open, onClose, children } = this.props;
    if (!this.state.failed) return children;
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

export function withLazyLoadBoundary<P extends SheetProps>(Sheet: ComponentType<P>) {
  return function LazySheet(props: P) {
    return (
      <LazyLoadBoundary open={props.open} onClose={props.onClose}>
        <Sheet {...props} />
      </LazyLoadBoundary>
    );
  };
}
