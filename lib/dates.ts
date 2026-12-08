import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";

export const WEEK_STARTS_ON = 1 as const;

export function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export function iso(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function parseDate(value: string) {
  return parseISO(value);
}

export function formatLongDate(value: Date | string = new Date()) {
  const date = typeof value === "string" ? parseDate(value) : value;
  return format(date, "EEEE, d MMMM");
}

export function formatFullDate(value: Date | string = new Date()) {
  const date = typeof value === "string" ? parseDate(value) : value;
  return format(date, "d MMMM yyyy");
}

export function formatMonthYear(value: Date | string = new Date()) {
  const date = typeof value === "string" ? parseDate(value) : value;
  return format(date, "MMMM yyyy");
}

export function formatShortDate(value: Date | string) {
  const date = typeof value === "string" ? parseDate(value) : value;
  return format(date, "d MMM");
}

export function formatDayShort(value: Date | string) {
  const date = typeof value === "string" ? parseDate(value) : value;
  return format(date, "EEE");
}

export function formatWeekday(value: Date | string) {
  const date = typeof value === "string" ? parseDate(value) : value;
  return format(date, "EEEE");
}

export function startOfMonthISO(date = new Date()) {
  return format(startOfMonth(date), "yyyy-MM-dd");
}

export function monthKey(date = new Date()) {
  return format(date, "yyyy-MM");
}

export function monthKeyToDate(key: string) {
  return parseISO(`${key}-01`);
}

export function monthLabel(key: string) {
  return format(monthKeyToDate(key), "MMMM yyyy");
}

export function addMonthsToKey(key: string, amount: number) {
  return monthKey(addMonths(monthKeyToDate(key), amount));
}

export function weekDates(anchor: Date = new Date()) {
  const start = startOfWeek(anchor, { weekStartsOn: WEEK_STARTS_ON });
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function weekRangeLabel(anchor: Date = new Date()) {
  const days = weekDates(anchor);
  const first = days[0];
  const last = days[6];
  if (isSameMonth(first, last)) {
    return `${format(first, "d")} – ${format(last, "d MMM yyyy")}`;
  }
  return `${format(first, "d MMM")} – ${format(last, "d MMM yyyy")}`;
}

export function calendarMatrix(anchor: Date) {
  const first = startOfWeek(startOfMonth(anchor), { weekStartsOn: WEEK_STARTS_ON });
  const last = endOfWeek(endOfMonth(anchor), { weekStartsOn: WEEK_STARTS_ON });
  const days: Date[] = [];
  let cursor = first;
  while (cursor <= last) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function daysUntil(value: string, from = new Date()) {
  return differenceInCalendarDays(parseDate(value), from);
}

export function countdownLabel(value: string) {
  const days = daysUntil(value);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 1) return `In ${days} days`;
  return `${Math.abs(days)} days ago`;
}

export function countdownShort(value: string) {
  const days = daysUntil(value);
  if (days === 0) return "Today";
  if (days === 1) return "1 day";
  if (days > 1) return `${days} days`;
  return "Past";
}

export function isWithinNextDays(value: string, days: number, from = new Date()) {
  const diff = daysUntil(value, from);
  return diff >= 0 && diff <= days;
}

export function isEventPast(startDate: string, endDate?: string | null, from = new Date()) {
  return daysUntil(endDate ?? startDate, from) < 0;
}

export function isEventWithinNextDays(
  startDate: string,
  endDate: string | null | undefined,
  days: number,
  from = new Date(),
) {
  return !isEventPast(startDate, endDate, from) && daysUntil(startDate, from) <= days;
}

export function eventCountdownLabel(startDate: string, endDate?: string | null) {
  const starts = daysUntil(startDate);
  const ends = daysUntil(endDate ?? startDate);
  if (starts < 0 && ends >= 0) {
    if (ends === 0) return "Ends today";
    if (ends === 1) return "Ends tomorrow";
    return `Ends in ${ends} days`;
  }
  return countdownLabel(startDate);
}

export function isTodayISO(value: string) {
  return isToday(parseDate(value));
}

export function isSameDayISO(a: string, b: Date | string) {
  const other = typeof b === "string" ? parseDate(b) : b;
  return isSameDay(parseDate(a), other);
}

export function isThisMonth(value: string, month: string) {
  return value.slice(0, 7) === month;
}

export { addDays, format, isSameMonth, parseISO };
