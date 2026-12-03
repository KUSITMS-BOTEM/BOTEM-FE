import type { FunctionComponent, SVGProps } from "react";

import type { Color } from "@/constants/color";
import type { LetterPaperStyle } from "@/constants/letterPaperStyle";

export type Sticker = {
  id: string;
  label: string;
  Icon: FunctionComponent<SVGProps<SVGSVGElement>>;
};

export type LetterVoice = {
  blob: Blob;
  transcript: string;
  durationSeconds: number;
};

export type LetterWriteValues = {
  text: string;
  // 비로그인일 때만 입력받는다
  name: string;
  color: Color;
  paperStyle: LetterPaperStyle;
  // 녹음을 완료했을 때만 있다
  voice?: LetterVoice;
  // 스티커를 붙였을 때만 있다
  largeSticker?: Sticker;
  smallSticker?: Sticker;
  // 사진을 추가했을 때만 있다
  photo?: File;
};
