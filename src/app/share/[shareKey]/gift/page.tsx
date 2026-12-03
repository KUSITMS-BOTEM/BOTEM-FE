import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getShareFunding } from "@/app/share/[shareKey]/getShareFunding";
import FundingGiftProofContainer from "@/widgets/funding/FundingGiftProofContainer";

type FundingGiftProofPageProps = {
  params: Promise<{ shareKey: string }>;
};

export default async function FundingGiftProofPage({ params }: FundingGiftProofPageProps) {
  const { shareKey } = await params;
  const funding = await getShareFunding(shareKey);
  if (funding.type === "SURPRISE" && !funding.giftVerification)
    redirect(`/share/${encodeURIComponent(shareKey)}`);
  const isLoggedIn = (await cookies()).get("isLoggedIn")?.value === "true";

  return <FundingGiftProofContainer shareKey={shareKey} isLoggedIn={isLoggedIn} />;
}
