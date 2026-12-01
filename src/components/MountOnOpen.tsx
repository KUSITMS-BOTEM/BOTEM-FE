"use client";

import { useState, type ReactNode } from "react";

type MountOnOpenProps = {
  open: boolean;
  children: ReactNode;
};

// next/dynamic 시트는 렌더될 때 코드를 받으므로 처음 열 때까지 마운트하지 않는다. 한 번 열면 닫힘 애니메이션을 위해 계속 둔다
export default function MountOnOpen({ open, children }: MountOnOpenProps) {
  const [hasOpened, setHasOpened] = useState(open);
  if (open && !hasOpened) setHasOpened(true);
  return hasOpened ? children : null;
}
