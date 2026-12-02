import EmptyIllustration from "@/components/effects/EmptyIllustration";

export default function FriendsEmptyView() {
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-6 pb-20">
      <EmptyIllustration />
      <div className="flex flex-col items-center gap-2 text-center [letter-spacing:var(--letter-spacing-default)]">
        <h3 className="text-semantic-text-strong [font:var(--semantic-title-medium)]">
          아직 친구가 없어요
        </h3>
        <p className="text-semantic-text-tertiary whitespace-pre-line [font:var(--semantic-label-small-weak)]">
          {"초대링크를 보내 친구를 불러오고\n서로의 위시를 확인해 보세요"}
        </p>
      </div>
    </div>
  );
}
