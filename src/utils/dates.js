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
