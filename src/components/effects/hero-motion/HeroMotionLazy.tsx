"use client";

import dynamic from "next/dynamic";

// 서버 컴포넌트에서는 ssr: false를 쓸 수 없어 클라이언트 래퍼로 감싼다
const HeroMotion = dynamic(() => import("./HeroMotion"), { ssr: false });

export default HeroMotion;
