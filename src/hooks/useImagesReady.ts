import { useEffect, useState } from "react";

// 앱 안에서 다시 돌아왔을 때 이미 받은 사진을 또 기다리면 스켈레톤이 한 번 깜빡이므로, 받은 URL은 바로 준비된 것으로 본다
const loadedUrls = new Set<string>();

const loadImage = (url: string) =>
  new Promise<void>(resolve => {
    const image = new Image();
    // DOM에 붙지 않은 Image는 브라우저가 낮은 우선순위로 받는다. 기다리는 사진이 곧 첫 화면이라 앞당긴다
    image.fetchPriority = "high";
    // 깨진 사진 하나 때문에 화면 전체가 막히지 않도록 실패도 완료로 친다
    image.onload = image.onerror = () => {
      loadedUrls.add(url);
      resolve();
    };
    image.src = url;
  });

// 한 번 준비되면 재조회로 URL이 바뀌어도 이미 보이던 화면을 다시 스켈레톤으로 가리지 않는다
export const useImagesReady = (urls: string[], timeoutMs: number) => {
  const pendingKey = urls.filter(url => !loadedUrls.has(url)).join("\n");
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!pendingKey || settled) return;
    let cancelled = false;
    const settle = () => {
      if (!cancelled) setSettled(true);
    };
    const timer = setTimeout(settle, timeoutMs);
    Promise.all(pendingKey.split("\n").map(loadImage)).then(settle);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pendingKey, settled, timeoutMs]);

  return settled || pendingKey === "";
};
