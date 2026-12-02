import Script from "next/script";

type GoogleAnalyticsProps = { gaId: string };

// @next/third-parties의 GoogleAnalytics는 gtag.js(약 180KB)를 preload해 느린 회선에서 첫 화면 JS와 대역을 다툰다.
// 로딩 시점을 바꾸는 옵션이 없어, 페이지 로드가 끝난 뒤 받도록 직접 불러온다
export default function GoogleAnalytics({ gaId }: GoogleAnalyticsProps) {
  return (
    <>
      <Script id="ga-init">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}');`}
      </Script>
      <Script
        id="ga-script"
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="lazyOnload"
      />
    </>
  );
}
