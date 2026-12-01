"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// 데이터를 받은 뒤에야 제목이 그려지는 페이지가 있어, 그동안 h1이 생기기를 기다린다
const HEADING_WAIT_MS = 3000;

// 열려 있는 시트(<dialog>)의 제목이 아니라 페이지 제목을 읽는다
const findPageHeading = () =>
  [...document.querySelectorAll("h1")].find(heading => !heading.closest("dialog"));

// Next 기본 안내는 문서 제목이 바뀔 때만 읽는데, 모든 페이지가 같은 제목을 써서 이동을 알리지 못한다.
// 문서 제목은 카카오톡 인앱 브라우저 상단에 보여 바꾸지 않고, 새 페이지의 h1을 스크린리더에만 읽어 준다
export default function RouteAnnouncer() {
  const pathname = usePathname();
  const previousPathRef = useRef<string | null>(null);
  const [announcement, setAnnouncement] = useState({ text: "", id: 0 });

  useEffect(() => {
    const previousPath = previousPathRef.current;
    previousPathRef.current = pathname;
    // 첫 진입은 스크린리더가 페이지를 처음부터 읽는다
    if (previousPath === null || previousPath === pathname) return;

    const announce = () => {
      const text = findPageHeading()?.textContent?.trim();
      if (!text) return false;
      setAnnouncement(prev => ({ text, id: prev.id + 1 }));
      return true;
    };
    if (announce()) return;

    const observer = new MutationObserver(() => {
      if (announce()) stop();
    });
    const timer = setTimeout(() => stop(), HEADING_WAIT_MS);
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
    };
    observer.observe(document.body, { childList: true, subtree: true });
    return stop;
  }, [pathname]);

  return (
    <div aria-live="assertive" aria-atomic className="sr-only">
      {/* 같은 제목으로 다시 이동해도 새 노드로 바꿔 끼워 다시 읽게 한다 */}
      <p key={announcement.id}>{announcement.text}</p>
    </div>
  );
}
