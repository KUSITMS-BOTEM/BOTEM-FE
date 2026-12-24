"use client";

import { useState } from "react";

import { useSearchParams } from "next/navigation";

import { getHomePath } from "@/utils/home/getHomePath";
import MyMenuSheet from "@/widgets/user/MyMenuSheet";

export default function HomeMyMenuSheet() {
  const searchParams = useSearchParams();
  const isOpen = searchParams.get("menu") === "open";
  const [isRestored, setIsRestored] = useState(isOpen);

  const close = () => {
    setIsRestored(false);
    // router.replace는 서버 응답을 기다려 시트가 늦게 닫힌다
    window.history.replaceState(null, "", getHomePath(searchParams, { menu: null }));
  };

  return <MyMenuSheet open={isOpen} onClose={close} slideInOnOpen={!isRestored} />;
}
