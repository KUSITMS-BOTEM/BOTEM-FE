"use client";

import { useRouter } from "next/navigation";

import FundingDetailLoader from "@/widgets/funding/FundingDetailLoader";

type FundingShareContainerProps = {
  shareKey: string;
  isLoggedIn?: boolean;
  surprise?: { revealAt: string | null };
};

export default function FundingShareContainer({
  shareKey,
  isLoggedIn,
  surprise,
}: FundingShareContainerProps) {
  const router = useRouter();

  return (
    <FundingDetailLoader
      shareKey={shareKey}
      onBack={isLoggedIn ? () => router.push("/home") : undefined}
      isLoggedIn={isLoggedIn}
      surprise={surprise}
    />
  );
}
