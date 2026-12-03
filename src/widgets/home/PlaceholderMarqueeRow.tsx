"use client";

import { motion, useReducedMotion } from "framer-motion";
import Image from "next/image";

import blue14 from "@/assets/images/home-empty/GIFT-14(blue).webp";
import lime1 from "@/assets/images/home-empty/GIFT-1(lime).webp";
import blue26 from "@/assets/images/home-empty/GIFT-26(blue).webp";
import lime28 from "@/assets/images/home-empty/GIFT-28(lime).webp";
import pink36 from "@/assets/images/home-empty/GIFT-36(pink).webp";
import orange45 from "@/assets/images/home-empty/GIFT-45(orange).webp";
import pink61 from "@/assets/images/home-empty/GIFT-61(pink).webp";
import orange63 from "@/assets/images/home-empty/GIFT-63(orange).webp";

// 반복 구간(사진 4장, 약 600px)이 앱 최대 폭(440px)보다 넓어야 흐를 때 빈틈이 없다.
const PHOTOS = {
  right: [lime1, blue14, pink36, orange45],
  left: [pink61, orange63, lime28, blue26],
};
const ITEM_COUNT_PER_SET = PHOTOS.right.length;
const ITEM_SIZE_PX = 142.18;
const ITEM_GAP_PX = 8;
const SPEED_PX_PER_SECOND = 30;
const LOOP_DURATION_SECONDS =
  (ITEM_COUNT_PER_SET * (ITEM_SIZE_PX + ITEM_GAP_PX)) / SPEED_PX_PER_SECOND;

type PlaceholderMarqueeRowProps = {
  direction: "left" | "right";
};

export default function PlaceholderMarqueeRow({ direction }: PlaceholderMarqueeRowProps) {
  const reduceMotion = useReducedMotion();
  const keyframes = direction === "left" ? ["0%", "-50%"] : ["-50%", "0%"];
  const photos = PHOTOS[direction];

  return (
    <motion.div
      className="flex w-max"
      initial={{ x: keyframes[0] }}
      animate={reduceMotion ? undefined : { x: keyframes }}
      transition={{ duration: LOOP_DURATION_SECONDS, ease: "linear", repeat: Infinity }}>
      {[...photos, ...photos].map((photo, index) => (
        // 원본이 이미 작은 webp(장당 5KB 이하)라 다시 인코딩하지 않는다.
        <Image
          key={index}
          src={photo}
          alt=""
          width={142}
          height={142}
          loading="eager"
          unoptimized
          className="bg-base-gray-100 mr-2 size-[142.18px] shrink-0 rounded-3xl"
        />
      ))}
    </motion.div>
  );
}
