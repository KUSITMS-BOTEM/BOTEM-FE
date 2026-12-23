import BusinessFooter from "@/components/BusinessFooter";
import HeroMotionLazy from "@/components/effects/hero-motion/HeroMotionLazy";
import Logo from "@/components/Logo";
import Title from "@/components/Title";
import KakaoLoginCTA from "@/widgets/auth/KakaoLoginCTA";

export default function Home() {
  return (
    <>
      {/* layout.tsx body의 상단 패딩과 짝: 빼지 않으면 CTA가 iOS 하단 툴바와 겹치고, dvh는 툴바 접힘에 따라 변해 svh로 고정한다 */}
      <div className="flex h-[calc(100svh_-_env(safe-area-inset-top)_-_var(--app-top-offset,0px))] flex-col">
        <header className="flex h-16 w-full items-center px-5 py-2.5">
          <Logo />
        </header>
        <main className="flex min-h-0 flex-1 flex-col gap-2 px-5">
          <Title
            type="a2z"
            as="h1"
            title={"갖고 싶은 걸 등록하면\n친구들이 보태줘요"}
            className="h-[131px]"
          />
          {/* 래퍼가 min-height면 히어로(고정 308px)가 래퍼를 키워 min-h-0이 소용없으므로 래퍼 높이를 고정하고 여기서 줄어들게 한다 */}
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <HeroMotionLazy />
          </div>
        </main>
        <KakaoLoginCTA />
      </div>
      <div className="px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <BusinessFooter />
      </div>
    </>
  );
}
