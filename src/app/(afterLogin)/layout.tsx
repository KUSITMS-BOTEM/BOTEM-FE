"use client";

import { type ReactNode } from "react";

import { markSessionStarted } from "@/apis/client";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";

export default function AfterLoginLayout({ children }: { children: ReactNode }) {
  // 자식 쿼리의 첫 요청보다 먼저 표시해야 해서 effect가 아니라 렌더 중에 부른다(값을 true로만 바꿔 여러 번 불려도 같다)
  markSessionStarted();
  useMyProfileQuery();

  return children;
}
