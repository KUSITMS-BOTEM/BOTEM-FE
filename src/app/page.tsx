import BusinessFooter from "@/components/BusinessFooter";
import HeroMotionLazy from "@/components/effects/hero-motion/HeroMotionLazy";
import Logo from "@/components/Logo";
import Title from "@/components/Title";
import KakaoLoginCTA from "@/widgets/auth/KakaoLoginCTA";

export default function Home() {
  return (
    <>
      {/* body가 상단 safe-area만큼 패딩을 가져 min-h-dvh만 쓰면 CTA가 그만큼 아래로 밀려 iOS 하단 툴바와 겹친다 */}
      <div className="flex min-h-[calc(100dvh_-_env(safe-area-inset-top)_-_var(--app-top-offset,0px))] flex-col">
        <header className="flex h-16 w-full items-center px-5 py-2.5">
          <Logo />
        </header>
        <main className="flex flex-1 flex-col gap-2 px-5">
          <Title
            type="a2z"
            as="h1"
            title={"갖고 싶은 걸 등록하면\n친구들이 보태줘요"}
            className="h-[131px]"
          />
          <div className="flex flex-1 items-center justify-center">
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
