import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import DatePickerPopover from "@/components/DatePickerPopover";
import { LazyLoadError } from "@/utils/retryImport";

// 켜면 달력 코드를 받지 못한 상황이 된다
const calendar = vi.hoisted(() => ({ failsToLoad: false }));

vi.mock("@/components/DatePickerCalendar", async importOriginal => {
  const { default: Calendar } =
    await importOriginal<typeof import("@/components/DatePickerCalendar")>();
  return {
    default: (props: React.ComponentProps<typeof Calendar>) => {
      if (calendar.failsToLoad) throw new LazyLoadError(new Error("chunk"));
      return <Calendar {...props} />;
    },
  };
});

type Props = Partial<React.ComponentProps<typeof DatePickerPopover>>;

const setup = (props: Props = {}) => {
  const onSelect = vi.fn();
  const user = userEvent.setup();
  render(
    <DatePickerPopover
      variant="deadline"
      value=""
      onSelect={onSelect}
      triggerProps={{ id: "date", "aria-labelledby": "date-label" }}
      {...props}>
      아이콘
    </DatePickerPopover>,
  );
  return { onSelect, user, trigger: screen.getByRole("button", { name: "아이콘" }) };
};

describe("DatePickerPopover", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 13));
  });

  afterEach(() => {
    vi.useRealTimers();
    calendar.failsToLoad = false;
    vi.restoreAllMocks();
  });

  it("닫힌 상태에선 달력이 없고, 트리거를 누르면 열리며 aria-expanded가 바뀐다", async () => {
    const { user, trigger } = setup();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("열린 상태에서 트리거를 다시 누르면 닫힌다", async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.click(trigger);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deadline은 value의 날짜가 선택된 상태로 열린다", async () => {
    const { user, trigger } = setup({ value: "2026-11-20" });

    await user.click(trigger);

    expect(await screen.findByRole("gridcell", { selected: true })).toHaveTextContent("20");
  });

  it("birth는 value의 연도가 달라도 같은 월·일이 선택된 채 해당 월로 열린다", async () => {
    const { user, trigger } = setup({ variant: "birth", value: "1999-03-15" });

    await user.click(trigger);

    expect(await screen.findByText("3월")).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { selected: true })).toHaveTextContent("15");
  });

  it("deadline은 날짜를 고르면 onSelect가 YYYY-MM-DD로 호출되고 닫힌다", async () => {
    const { onSelect, user, trigger } = setup();

    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: /11월 20일/ }));

    expect(onSelect).toHaveBeenCalledWith("2026-11-20");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("날짜를 고르면 닫힌 뒤 포커스가 트리거로 돌아온다", async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: /11월 20일/ }));

    expect(trigger).toHaveFocus();
  });

  it("Escape를 누르면 닫히고 포커스가 트리거로 돌아온다", async () => {
    const { user, trigger } = setup();

    await user.click(trigger);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("Escape의 기본 동작을 막아 바깥 시트의 닫기 요청으로 이어지지 않는다", async () => {
    const { user, trigger } = setup();
    await user.click(trigger);

    const notPrevented = fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });

    expect(notPrevented).toBe(false);
  });

  it("birth는 날짜를 고르면 onSelect가 2000-MM-DD로 호출된다", async () => {
    const { onSelect, user, trigger } = setup({ variant: "birth" });

    await user.click(trigger);
    await user.click(await screen.findByRole("button", { name: /11월 15일/ }));

    expect(onSelect).toHaveBeenCalledWith("2000-11-15");
  });

  it("deadline은 value가 없으면 오늘이 선택된 상태로 열린다", async () => {
    const { user, trigger } = setup();

    await user.click(trigger);

    expect(await screen.findByRole("gridcell", { selected: true })).toHaveTextContent("13");
    expect(screen.getByText("2026년 11월")).toBeInTheDocument();
  });

  it("birth는 value가 없으면 오늘의 월·일이 선택된 상태로 열린다", async () => {
    const { user, trigger } = setup({ variant: "birth" });

    await user.click(trigger);

    expect(await screen.findByText("11월")).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { selected: true })).toHaveTextContent("13");
  });

  it("birth는 연도가 없으므로 요일 행을 보여주지 않고 deadline은 보여준다", async () => {
    const birth = setup({ variant: "birth" });
    await birth.user.click(birth.trigger);
    expect(screen.queryByText("월")).not.toBeInTheDocument();
    cleanup();

    const deadline = setup({});
    await deadline.user.click(deadline.trigger);
    expect(await screen.findByText("월")).toBeInTheDocument();
  });

  it("minDate가 오늘보다 늦고 value가 없으면 minDate가 선택된 상태로 열린다", async () => {
    const { user, trigger } = setup({ minDate: "2026-12-05" });

    await user.click(trigger);

    expect(await screen.findByText("2026년 12월")).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { selected: true })).toHaveTextContent("5");
  });

  it("deadline은 maxDate 이후 날짜를 선택할 수 없고 maxDate 다음 달로 넘어갈 수 없다", async () => {
    const { user, trigger } = setup({ maxDate: "2026-11-20" });

    await user.click(trigger);

    expect(await screen.findByRole("button", { name: /11월 20일/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /11월 21일/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /다음/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("birth는 선택된 날짜 이전도 선택할 수 있다", async () => {
    const { user, trigger } = setup({ variant: "birth", value: "1999-03-15" });

    await user.click(trigger);

    expect(await screen.findByRole("button", { name: /3월 14일/ })).toBeEnabled();
  });

  it("disabled면 트리거를 눌러도 열리지 않는다", async () => {
    const { user, trigger } = setup({ disabled: true });

    await user.click(trigger);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("triggerProps가 트리거 버튼에 전달된다", () => {
    const { trigger } = setup();

    expect(trigger).toHaveAttribute("id", "date");
    expect(trigger).toHaveAttribute("aria-labelledby", "date-label");
  });

  it("늦게 받은 달력이 뜨면 선택된 날짜로 포커스가 들어간다", async () => {
    const { user, trigger } = setup({ value: "2026-11-20" });

    await user.click(trigger);

    expect(await screen.findByRole("button", { name: /11월 20일/ })).toHaveFocus();
  });

  it.each(["확인", "Escape"])(
    "달력을 받지 못한 안내를 %s(으)로 닫으면 안내를 치운 뒤 트리거에 포커스를 준다",
    async way => {
      calendar.failsToLoad = true;
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { user, trigger } = setup();
      await user.click(trigger);
      expect(await screen.findByText("화면을 불러오지 못했어요")).toBeInTheDocument();
      // 안내(모달 <dialog>)가 열려 있는 동안 트리거는 inert라 focus()가 무시된다. jsdom은 inert가 없어 순서로 확인한다
      const focus = trigger.focus.bind(trigger);
      const focusedWhileModal: boolean[] = [];
      vi.spyOn(trigger, "focus").mockImplementation(() => {
        focusedWhileModal.push(document.querySelector("dialog") !== null);
        focus();
      });

      if (way === "Escape") await user.keyboard("{Escape}");
      else await user.click(screen.getByRole("button", { name: way }));

      expect(screen.queryByText("화면을 불러오지 못했어요")).not.toBeInTheDocument();
      expect(focusedWhileModal).toEqual([false]);
      expect(trigger).toHaveFocus();
    },
  );
});
