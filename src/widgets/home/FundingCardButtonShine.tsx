import { motion } from "framer-motion";
import { BUTTON_SHINE, play } from "@/widgets/home/fundingCardFxMotion";

type FundingCardButtonShineProps = {
  active: boolean;
};

export default function FundingCardButtonShine({ active }: FundingCardButtonShineProps) {
  return (
    <span
      aria-hidden
      className="absolute -top-[9.58px] -left-[56.84px] flex h-[39.65px] w-[37.26px] items-center justify-center">
      <span className="-rotate-20">
        <motion.span
          {...play(BUTTON_SHINE, active)}
          className="via-semantic-fill-default/55 block h-8 w-7 bg-linear-to-r from-transparent to-transparent"
        />
      </span>
    </span>
  );
}
