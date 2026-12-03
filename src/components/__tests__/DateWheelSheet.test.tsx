import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { pickWheelDate } from "@/__tests__/pickWheelDate";
import DateWheelSheet from "@/components/DateWheelSheet";

type Props = Partial<React.ComponentProps<typeof DateWheelSheet>>;

const setup = (props: Props = {}) => {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const view = render(
    <DateWheelSheet
      variant="deadline"
      open
      value=""
      onSelect={onSelect}
      onClose={onClose}
      {...props}
    />,
  );
  return { onSelect, onClose, user: userEvent.setup(), ...view };
};

describe("DateWheelSheet", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 13));
  });

  afterEach(() => vi.useRealTimers());

  it("deadline은 minDate 연도부터 2099년까지 보여준다", () => {
    setup();

    const years = screen.getAllByRole("button", { name: /년$/ }).map(button => button.textContent);

    expect(years[0]).toBe("2026년");
    expect(years.at(-1)).toBe("2099년");
    expect(years).toHaveLength(74);
  });

  it("확인을 누르면 고른 날짜로 onSelect가 호출되고 시트가 닫힌다", async () => {
    const { user, onSelect, onClose } = setup();

    await pickWheelDate(user, { year: 2028, month: 2, day: 29 });

    expect(onSelect).toHaveBeenCalledWith("2028-02-29");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("birth는 윤년 2월이라 29일까지 보여주고, 연도는 BIRTH_YEAR로 고정된다", async () => {
    const { user, onSelect } = setup({ variant: "birth" });

    await pickWheelDate(user, { month: 2, day: 29 });

    expect(onSelect).toHaveBeenCalledWith("2000-02-29");
  });

  it("minDate가 있는 첫 해에서 minDate 이전으로 월을 못 내리고, 연도를 올리면 모든 월이 열린다", async () => {
    const { user } = setup({ minDate: "2026-11-11" });

    expect(screen.queryByRole("button", { name: "10월" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "2027년" }));

    expect(screen.getByRole("button", { name: "1월" })).toBeInTheDocument();
  });

  it("maxDate가 있으면 연도는 maxDate 연도까지, 마지막 달·날은 maxDate까지만 보여준다", async () => {
    const { user } = setup({ minDate: "2026-11-14", maxDate: "2027-01-10" });

    const years = screen.getAllByRole("button", { name: /년$/ }).map(button => button.textContent);
    expect(years).toEqual(["2026년", "2027년"]);

    await user.click(screen.getByRole("button", { name: "2027년" }));

    expect(screen.getByRole("button", { name: "1월" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "2월" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "10일" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "11일" })).not.toBeInTheDocument();
  });

  it("다시 열면 고르던 값이 아니라 현재 value로 되돌아간다", async () => {
    const { user, rerender } = setup({ value: "2026-12-01" });
    await user.click(screen.getByRole("button", { name: "12월" }));
    await user.click(screen.getByRole("button", { name: "20일" }));

    const props = {
      variant: "deadline",
      value: "2026-12-01",
      onSelect: vi.fn(),
      onClose: vi.fn(),
    } as const;
    rerender(<DateWheelSheet {...props} open={false} />);
    rerender(<DateWheelSheet {...props} open />);

    expect(screen.getByRole("button", { name: "1일" })).toHaveAttribute("aria-pressed", "true");
  });

  describe("키보드 조작", () => {
    it("각 열은 이름과 현재 값을 읽어 주는 스핀버튼이다", () => {
      setup({ value: "2026-12-05" });

      const month = screen.getByRole("spinbutton", { name: "월" });
      expect(month).toHaveAttribute("aria-valuenow", "12");
      expect(month).toHaveAttribute("aria-valuetext", "12월");
      expect(screen.getByRole("spinbutton", { name: "연도" })).toHaveAttribute(
        "aria-valuetext",
        "2026년",
      );
      expect(screen.getByRole("spinbutton", { name: "일" })).toHaveAttribute(
        "aria-valuetext",
        "5일",
      );
    });

    // 목의 휠 항목은 button이라 Tab 순서는 실제와 다르다. 열마다 포커스를 직접 옮긴다
    it("위·아래 키로 각 열의 값을 바꾸고 확인으로 고를 수 있다", async () => {
      const { user, onSelect } = setup({ value: "2026-12-05" });

      screen.getByRole("spinbutton", { name: "연도" }).focus();
      await user.keyboard("{ArrowUp}");
      screen.getByRole("spinbutton", { name: "월" }).focus();
      await user.keyboard("{ArrowDown}{ArrowDown}");
      screen.getByRole("spinbutton", { name: "일" }).focus();
      await user.keyboard("{ArrowUp}");
      await user.click(screen.getByRole("button", { name: "확인" }));

      expect(onSelect).toHaveBeenCalledWith("2027-10-06");
    });

    it("PageUp·PageDown은 5칸, Home·End는 처음·끝으로 이동한다", async () => {
      const { user } = setup({ value: "2026-12-10" });
      const day = screen.getByRole("spinbutton", { name: "일" });
      day.focus();

      await user.keyboard("{PageUp}");
      expect(day).toHaveAttribute("aria-valuenow", "15");
      await user.keyboard("{PageDown}{PageDown}");
      expect(day).toHaveAttribute("aria-valuenow", "5");
      await user.keyboard("{End}");
      expect(day).toHaveAttribute("aria-valuenow", "31");
      await user.keyboard("{Home}");
      expect(day).toHaveAttribute("aria-valuenow", "1");
    });

    it("minDate보다 이른 날짜로는 내려가지 않는다", async () => {
      const { user } = setup({ minDate: "2026-11-20", value: "2026-11-21" });
      const day = screen.getByRole("spinbutton", { name: "일" });
      day.focus();

      await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");

      expect(day).toHaveAttribute("aria-valuenow", "20");
    });
  });
});
