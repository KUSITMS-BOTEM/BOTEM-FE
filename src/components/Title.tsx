import { cn } from "@/utils/cn";
import Button from "@/components/Button";

type TitleFontType = "pretendard" | "a2z";

type TitleBaseProps = {
  type?: TitleFontType;
  // 페이지에 다른 제목(Header)이 없어 이 문구가 페이지 제목일 때만 h1로 둔다. 시트(dialog) 안의 제목은 h2
  as?: "p" | "h1" | "h2";
  title: string;
  description?: string;
  titleSize?: number;
  descriptionSize?: number;
  className?: string;
};

type TitleProps = TitleBaseProps &
  (
    | { showButton: true; buttonLabel: string; onButtonClick: () => void }
    | { showButton?: false; buttonLabel?: never; onButtonClick?: never }
  );

export default function Title({
  type = "pretendard",
  as: TitleTag = "p",
  title,
  description,
  titleSize = 24,
  descriptionSize = 15,
  showButton = false,
  buttonLabel,
  onButtonClick,
  className,
}: TitleProps) {
  return (
    <div className={cn("flex w-full flex-col items-start gap-4 pt-2 pb-5", className)}>
      <div className="flex w-full flex-col items-start gap-2">
        <TitleTag
          style={{ fontSize: titleSize }}
          className={cn(
            "text-semantic-text-strong w-full [line-height:var(--line-height-default)] [letter-spacing:var(--letter-spacing-default)] whitespace-pre-line",
            type === "pretendard"
              ? "[font-family:var(--font-family-pretendard)] font-bold"
              : "[font-family:var(--font-family-a2-z)] font-semibold",
          )}>
          {title}
        </TitleTag>
        {description && (
          <p
            style={{ fontSize: descriptionSize }}
            className="text-semantic-text-secondary w-full [font-family:var(--font-family-pretendard)] [line-height:var(--line-height-default)] font-normal [letter-spacing:var(--letter-spacing-default)] whitespace-pre-line">
            {description}
          </p>
        )}
      </div>
      {showButton && (
        <Button color="neutral" variant="stroke" size="small" onClick={onButtonClick}>
          {buttonLabel}
        </Button>
      )}
    </div>
  );
}
