import { formatMonthDay } from "@/utils/date/dateString";

export const formatBirthdayDisplay = (birthday: string) => {
  const [month, day] = birthday.split("-").map(Number);
  return formatMonthDay(month, day);
};
