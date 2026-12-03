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
  voice?: LetterVoice;
  largeSticker?: Sticker;
  smallSticker?: Sticker;
  photo?: File;
};
