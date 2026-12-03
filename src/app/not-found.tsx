"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// "/"로 보내면 proxy.ts가 로그인 사용자를 /home으로 다시 보낸다.
export default function NotFound() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return null;
}
