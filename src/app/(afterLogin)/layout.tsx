"use client";

import { type ReactNode } from "react";

import { preconnect } from "react-dom";

import { markSessionStarted } from "@/apis/client";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function AfterLoginLayout({ children }: { children: ReactNode }) {
  // 자식 쿼리의 첫 요청보다 먼저 표시해야 해서 effect가 아니라 렌더 중에 부른다(값을 true로만 바꿔 여러 번 불려도 같다)
  markSessionStarted();
  // API 요청이 쿠키를 포함해서 use-credentials가 아니면 미리 연 연결을 재사용하지 못한다
  if (API_BASE_URL) preconnect(API_BASE_URL, { crossOrigin: "use-credentials" });
  useMyProfileQuery();

  return children;
}
