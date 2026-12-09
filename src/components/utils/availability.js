export const WEEKDAYS = [
  { key: "Mon", label: "Monday" },
  { key: "Tue", label: "Tuesday" },
  { key: "Wed", label: "Wednesday" },
  { key: "Thu", label: "Thursday" },
  { key: "Fri", label: "Friday" },
  { key: "Sat", label: "Saturday" },
  { key: "Sun", label: "Sunday" },
];

export const timeToMinutes = (value) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

export const formatAvailability = (days, startTime, endTime) => {
  const orderedDays = WEEKDAYS.map(({ key }) => key).filter((day) =>
    days.includes(day),
  );
  return `${orderedDays.join(", ")} • ${startTime}-${endTime}`;
};

export const parseAvailability = (value) => {
  const [dayText, hoursText] = String(value || "").split("•");
  const dayTokens = (dayText || "")
    .split(",")
    .map((day) => day.trim())
    .filter((day) => WEEKDAYS.some(({ key }) => key === day));
  const hours = /^\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*-\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*$/.exec(
    hoursText || "",
  );

  if (!dayTokens.length || !hours) return null;

  return {
    days: [...new Set(dayTokens)],
    startTime: hours[1],
    endTime: hours[2],
  };
};

export const formatAvailabilityForDisplay = (value) => {
  const parsed = parseAvailability(value);
  return parsed
    ? `${parsed.days.join(", ")} • ${parsed.startTime}–${parsed.endTime}`
    : value;
};

export const parseDisplayDate = (value) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value || ""));
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export const formatDisplayDate = (date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1,
  ).padStart(2, "0")}/${date.getFullYear()}`;

export const getWeekdayKey = (date) =>
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][date.getDay()];
