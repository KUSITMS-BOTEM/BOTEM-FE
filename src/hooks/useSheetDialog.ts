import { type RefObject, useEffect, useState } from "react";

type UseSheetDialogOptions = {
  open: boolean;
  onClose: () => void;
};

// 시트를 연 요소. 시트 위에 뜬 확인 창이 시트보다 늦게 닫힐 때 포커스를 돌려줄 곳이다
export const sheetOpeners = new WeakMap<Element, HTMLElement>();

// open에 맞춰 시트용 <dialog>를 열고, 시트 내용을 그릴지(visible) 돌려준다. 닫을 때는 퇴장 애니메이션이 끝난 뒤 호출부가 dialog.close()를 부른다
export function useSheetDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  { open, onClose }: UseSheetDialogOptions,
) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // showModal()은 내부적으로 다이얼로그에 포커스를 주며 스크롤을 동기적으로 발생시켜,
      // 그 뒤의 focus({ preventScroll: true })로는 이미 일어난 스크롤을 되돌릴 수 없다.
      // 호출 전 스크롤 위치를 저장해두고 그대로 복원한다(시트는 fixed라 스크롤 위치와 무관하게 항상 화면에 붙어 있다).
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      sheetOpeners.set(dialog, document.activeElement as HTMLElement);
      dialog.showModal();
      window.scrollTo(scrollX, scrollY);
      dialog.focus({ preventScroll: true });
    }
    setVisible(open);
  }, [dialogRef, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = (event: Event) => {
      // 내부 <input type="file">에서 파일 선택을 취소해도 cancel이 버블링돼 올라오므로, dialog 자신의 cancel(Esc)만 처리한다
      if (event.target !== dialog) return;
      event.preventDefault();
      onClose();
    };
    // 브라우저가 ESC 남용 방지 규칙 등으로 cancel을 막지 못하고 dialog를 강제로 닫는 경우,
    // open prop과 실제 DOM 상태가 어긋나지 않도록 동기화한다.
    const handleClose = () => {
      if (open) onClose();
    };
    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
    };
  }, [dialogRef, open, onClose]);

  return visible;
}
