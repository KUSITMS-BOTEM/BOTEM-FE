import Button from "@/components/Button";
import IconDown from "@/assets/icons/icon-down.svg?react";
import IconUp from "@/assets/icons/icon-up.svg?react";

type FriendExpandButtonProps = {
  expanded: boolean;
  onToggle: () => void;
};

export default function FriendExpandButton({ expanded, onToggle }: FriendExpandButtonProps) {
  return (
    <Button
      variant="ghost"
      rightIcon={expanded ? <IconUp /> : <IconDown />}
      aria-expanded={expanded}
      className="w-full"
      onClick={onToggle}>
      {expanded ? "접기" : "전체보기"}
    </Button>
  );
}
