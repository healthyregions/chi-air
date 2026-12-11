// Date/time formatting helpers. Data is stored in UTC; display in America/Chicago.

// Timestamps in the Parquet datasets are UTC; always display them in Chicago local time,
// regardless of the viewer's own timezone
export const DISPLAY_TZ = 'America/Chicago';

// Static helper function to format dates consistently across DataPanel/Map components
//    short => 02/22/26 10PM
//     long => 10:00 PM, 02/22/26
export const formatDate = ({ timestamp, year=true, format='long', timeZone=DISPLAY_TZ }) => {
  if (!timestamp) {
    return { time:'', date:'', iso: '', utc: undefined };
  }

  const iso = timestamp?.split(' ')?.join('T') + 'Z';
  const utc = new Date(iso);

  // Use 'en-US' to ensure the Month/Day/Year order
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    month: '2-digit',
    day: '2-digit',
    year: '2-digit'
  }).formatToParts(utc);

  // Format: MM/DD/YY (e.g. 02/22/26)
  const date = year ? `${parts.find(p => p.type === 'month').value}/${parts.find(p => p.type === 'day').value}/${parts.find(p => p.type === 'year').value}` : `${parts.find(p => p.type === 'month').value}/${parts.find(p => p.type === 'day').value}`;

  // Format: hhA (e.g. 10PM)
  if (format === 'short') {
    return {
      time: `${parts.find(p => p.type === 'hour').value}${parts.find(p => p.type === 'dayPeriod').value}`,
      date, iso, utc
    };
  }

  // Format: hh:mm A (e.g. 10:00 PM)
  return {
    time: `${parts.find(p => p.type === 'hour').value}:${parts.find(p => p.type === 'minute').value} ${parts.find(p => p.type === 'dayPeriod').value}`,
    date, iso, utc
  };
}

export const fromIso = (d) => new Date(d?.split(' ').join('T') + 'Z');

// Same layout as Date.toUTCString() (e.g. "Fri, 20 Nov 2026 10:00:00 GMT"), but in Chicago
// local time with its zone abbreviation, e.g. "Fri, 20 Nov 2026 04:00:00 CST"
const chicagoTimestampFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: DISPLAY_TZ,
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'short',
});
export const formatChicagoTimestamp = (date) => {
  if (!date || isNaN(date)) {
    return '';
  }
  const p = Object.fromEntries(chicagoTimestampFormat.formatToParts(date).map(({type, value}) => [type, value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year} ${p.hour}:${p.minute}:${p.second} ${p.timeZoneName}`;
};

export const getIsoWeekRange = (year, weekNumber) => {
  // ISO 8601 rule: Week 1 always contains January 4th
  const jan4 = new Date(year, 0, 4);

  // Get Day of the week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
  const dayOfWeek = jan4.getDay();

  // Adjust so Monday is 1 and Sunday is 7
  const isoDayOfWeek = dayOfWeek === 0 ? 7 : dayOfWeek;

  // Find the Monday of Week 1
  const startOfWeek1 = new Date(jan4);
  startOfWeek1.setDate(jan4.getDate() - isoDayOfWeek + 1);

  // Calculate the target week's Monday (Start Date)
  const startDate = new Date(startOfWeek1);
  startDate.setDate(startOfWeek1.getDate() + (weekNumber - 1) * 7);

  // Calculate the target week's Sunday (End Date)
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 6);

  // Optional: Reset time to midnight/end of day if needed
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  return { startDate, endDate };
};
export const formatWeekDate = (v) => {
  if (!v) {return [];}
  const [year, weekNum] = v?.split('-W');

  const {startDate, endDate} = getIsoWeekRange(year, weekNum);

  // Format ISO dates to be more human-readable
  const startOfWeek = startDate.toISOString().split('T')[0];
  const endOfWeek = endDate.toISOString().split('T')[0];
  const shortStartDate = shortDateFormat.format(new Date(startOfWeek));
  const shortEndDate = shortDateFormat.format(new Date(endOfWeek));

  return [shortStartDate, shortEndDate];
};
export const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UCT",
});

// UI dates are shown in Chicago time (data is stored in UTC)
const CHICAGO_TZ = 'America/Chicago';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// e.g. "15 Nov 2026"
export const formatLongDate = (date, timeZone = CHICAGO_TZ) => {
  const parts = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone }).formatToParts(date);
  const get = (t) => parts.find(p => p.type === t)?.value;
  return `${get('day')} ${get('month')} ${get('year')}`;
};

// e.g. "5:00 PM"
export const formatTime = (date) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: CHICAGO_TZ }).format(date);

// Parse "YYYY-MM-DD HH:MM:SS" (UTC) into a Date
export const parseUtcTimestamp = (timestamp) => timestamp ? new Date(timestamp.split(' ').join('T') + 'Z') : undefined;

const isoWeekStart = (year, week) => {
  // ISO 8601: week 1 contains January 4th; weeks start on Monday
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const isoDay = jan4.getUTCDay() || 7;
  return new Date(Date.UTC(year, 0, 4 - isoDay + 1 + (week - 1) * 7));
};

/**
 * Labels for one reading's date, by interval:
 *   primary/secondary: the two lines under a bar (e.g. "5:00" / "PM", "Nov" / "2024")
 *   full: a single-line description (e.g. "5:00 PM, 15 Nov 2026")
 */
export const getDateLabel = (date, averageType) => {
  if (!date) { return { primary: '', secondary: '', full: '' }; }
  const value = String(date);
  if (averageType === 'hour') {
    const utc = parseUtcTimestamp(value);
    const [time, period] = formatTime(utc).split(' ');
    return { primary: time, secondary: period, full: `${time} ${period}, ${formatLongDate(utc)}` };
  } else if (averageType === 'day') {
    const [y, m, d] = value.split(/[- ]/).map(Number);
    return { primary: MONTHS[m - 1], secondary: String(d), full: `${d} ${MONTHS[m - 1]} ${y}` };
  } else if (averageType === 'week') {
    const [y, w] = value.split('-W').map(Number);
    const start = isoWeekStart(y, w);
    return { primary: MONTHS[start.getUTCMonth()], secondary: String(start.getUTCDate()), full: `Week of ${formatLongDate(start, 'UTC')}` };
  } else if (averageType === 'month') {
    const [y, m] = value.split('-').map(Number);
    return { primary: MONTHS[m - 1], secondary: String(y), full: `${MONTHS[m - 1]} ${y}` };
  } else if (averageType === 'season') {
    const [y, season] = value.split('-');
    const name = season ? season.substring(0, 1).toUpperCase() + season.substring(1) : '';
    return { primary: name, secondary: y, full: `${name} ${y}` };
  }
  return { primary: value, secondary: '', full: value };
};

const SEASON_START_MONTH = { winter: 0, spring: 2, summer: 5, fall: 8, autumn: 8 };

/**
 * The calendar day (YYYY-MM-DD) a reading's period starts on, in the UI's timezone
 * for hourly readings. Used to filter readings by a date range.
 */
export const getPeriodStartDay = (date, averageType) => {
  if (!date) { return undefined; }
  const value = String(date);
  const ymd = (d) => d.toISOString().substring(0, 10);
  if (averageType === 'hour') {
    const utc = parseUtcTimestamp(value);
    return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: CHICAGO_TZ }).format(utc);
  } else if (averageType === 'day') {
    return value.substring(0, 10);
  } else if (averageType === 'week') {
    const [y, w] = value.split('-W').map(Number);
    return ymd(isoWeekStart(y, w));
  } else if (averageType === 'month') {
    return `${value.substring(0, 7)}-01`;
  } else if (averageType === 'season') {
    const [y, season] = value.split('-');
    return ymd(new Date(Date.UTC(Number(y), SEASON_START_MONTH[season?.toLowerCase()] ?? 0, 1)));
  }
  return `${value.substring(0, 4)}-01-01`;
};

// "2026-11-01" -> "01 Nov 2026"
export const formatDayLabel = (ymd) => {
  if (!ymd) { return ''; }
  const [y, m, d] = ymd.split('-');
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};

// Default "Explore Over Time" range for an interval, ending at `latestDay` (YYYY-MM-DD)
export const getDefaultExploreRange = (averageType, latestDay) => {
  const end = latestDay ? new Date(`${latestDay}T00:00:00Z`) : new Date();
  const start = new Date(end);
  if (averageType === 'hour') {
    start.setUTCDate(start.getUTCDate() - 1);
  } else if (averageType === 'day') {
    start.setUTCMonth(start.getUTCMonth() - 1);
  } else if (averageType === 'week') {
    start.setUTCDate(start.getUTCDate() - 7 * 12);
  } else if (averageType === 'month') {
    start.setUTCFullYear(start.getUTCFullYear() - 1);
  } else {
    start.setUTCFullYear(start.getUTCFullYear() - 3);
  }
  const ymd = (d) => d.toISOString().substring(0, 10);
  return { start: ymd(start), end: ymd(end) };
};


export const averageTypeOptions = [
  { value: 'hour', label: 'Hourly', adjective: 'hourly' },
  { value: 'day', label: 'Daily', adjective: 'daily' },
  { value: 'week', label: 'Weekly', adjective: 'weekly' },
  { value: 'month', label: 'Monthly', adjective: 'monthly' },
  { value: 'season', label: 'Seasonal', adjective: 'seasonal' },
  { value: 'year', label: 'Yearly', adjective: 'yearly' },
];

