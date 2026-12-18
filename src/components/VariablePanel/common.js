import styled from "styled-components";
import Button from "@mui/material/Button";
import {FaInfoCircle} from "react-icons/fa";
import {useSelector} from "react-redux";
import Grid from "@mui/material/Grid";
import {asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects, parquetSchema} from "hyparquet";
import {compressors} from "hyparquet-compressors";
import {createSearchParams} from "react-router-dom";
import centroid from "@turf/centroid";
import {pm2_5Ranges} from "../../config";
import {rowKey} from "../../store/slices/sensorDataSlice";

export const platformName = 'Open Air Chicago';
export const productName = 'OurAir';

// Button with Lexend font
export const LButton = styled(Button)`
    font-family: Lexend,sans-serif;
    text-transform: none;
    color: #005899;
    cursor: pointer;
`;
//Styled <hr />
export const Divider = styled.hr`
    border-color: rgba(65, 182, 230, 1);
    border-width: 1px;
    margin: .5rem 0 0.5rem 0;
`;
// ??
export const TopDivider = styled.hr`
    margin: 4rem 0;
    border: 0;
    border-top: 1px solid #41B6E6;
`;
// Header with Lexend font
export const LHeader = styled.span`
    font-size: clamp(16px, 24px, 32px);
    font-family: Lexend,sans-serif;
    font-weight: 300;
`;
// Label with Lexend font
export const LLabel = styled.span`
    font-family: Lexend,sans-serif;
    box-shadow: none;
    color: rgba(65, 182, 230, 1);
    margin-top: 0.5rem;
`;
// Body text in Space Grotesk font
export const SGBody = styled(Grid)`
    font-family: Space Grotesk,serif;
    font-weight: 300;
    font-style: normal;
    font-size: 14px;
    line-height: 100%;
    letter-spacing: 0%;
`;
// Link text for clickable brand blue
export const LinkText = styled.span`
    color: rgba(0, 88, 153, 1);
    cursor: pointer;
`;
// Clickable tooltip in brand light blue
export const SensorValueLabelTooltip = styled(FaInfoCircle)`
    width: 15px;
    height: 15px;
    margin-left: 0.5rem;
    align-self: center;
    color: rgba(0, 88, 153, 0.5);
    cursor: pointer;
`;
// Static page section for white background
export const WhiteBackground = styled(Grid)`
    margin-top: 2rem;
    margin-bottom: 2rem;
    padding-left: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    padding-right: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    background: #FFFFFF00;
    width: 100%;
    //min-height: 15rem;
`;
// Static page section for gradient blue background
export const GradientBackground = styled.div`
    margin-bottom: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    padding-bottom: 4rem;
    padding-left: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    padding-right: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    background: linear-gradient(
        ${({ $direction }) => $direction || 'to bottom'},
        ${({ $startColor }) => $startColor || '#FFFFFF00'},
        ${({ $endColor }) => $endColor || '#41B6E633'}
    );
    width: 100%;
    //min-height: 20rem;
`;

// Find the AQI category (Good, Moderate, ...) for a value of the given pollutant
export const getRange = (value, parameter) => {
  const v = Number(value);
  if (value === undefined || value === null || Number.isNaN(v)) { return undefined; }
  const rounded = parameter === 'nowcast_aqi' ? Math.round(v) : Math.round(v * 10) / 10;
  return pm2_5Ranges?.find(r => {
    if (parameter === 'nowcast_aqi') {
      return r.aqi_min <= rounded && rounded <= r.aqi_max;
    } else if (parameter === 'clarity_pm25' || parameter === 'mean_pm25') {
      return r.pm25_min <= rounded && rounded <= r.pm25_max;
    } else if (parameter === 'clarity_no2') {
      return r.no2_min <= rounded && rounded <= r.no2_max;
    }
    return false;
  });
};

// Text color for a category: light fills (Good, Moderate) use their darker border color instead
export const getRangeTextColor = (range) => {
  if (!range) { return 'rgba(68, 68, 68, 0.75)'; }
  return ['Good', 'Moderate'].includes(range.label) ? range.border : range.color;
};

export const getUnits = (parameter) => parameter === 'nowcast_aqi' ? 'AQI' : parameter === 'clarity_no2' ? 'ppb' : 'μg/m³';

export const formatValueWithUnits = (value, parameter) => {
  const v = Number(value);
  return `${parameter === 'nowcast_aqi' ? Math.round(v) : v.toFixed(1)} ${getUnits(parameter)}`;
};

// UI dates are shown in Chicago time (data is stored in UTC)
const CHICAGO_TZ = 'America/Chicago';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// e.g. "09 Nov 2026"
export const formatLongDate = (date, timeZone = CHICAGO_TZ) => {
  const parts = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone }).formatToParts(date);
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

// 0-based, relative to the labeled year. December counts toward the following year's winter
// (e.g. "2027-winter" starts Dec 1 2026), matching clarity-aq-pipeline and utils/dataDownload.js
const SEASON_START_MONTH = { winter: -1, spring: 2, summer: 5, fall: 8, autumn: 8 };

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

export const getLocation = (locations, datasourceId) => {
  return locations?.find(s => s.datasourceId === datasourceId);
};

// Given a feature's per-metric rows, find the row for the time selected on the slider
// (or the most recent row if nothing is selected). Rows are matched by date/type rather
// than position, since a feature only holds rows that have been fetched for it.
// NOTE: index 0 is a real selection (the newest hourly row), not "nothing selected"
export const findSelectedRow = (data, selectedTimeIndex) => {
  if (!selectedTimeIndex) {
    return data?.[0];
  }
  return data?.find(r => r?.date === selectedTimeIndex.date && r?.type === selectedTimeIndex.type);
};

// True when nothing is chosen in "Explore Over Time", or the newest hourly reading is
// (row 0 of the Parquet file), so views can say "updated ..." instead of "past average"
export const isLatestTimeIndex = (selectedTimeIndex) =>
  !selectedTimeIndex || (selectedTimeIndex.type === 'hour' && selectedTimeIndex.index === 0);

/*
 * The time shown on the map ("selectedTimeIndex" in the store) is shared by the map, the
 * "Explore Over Time" slider, the sensor bar chart and LastUpdatedDisplay:
 *   null                  -> the latest hourly reading (the default)
 *   { index, date, type } -> one reading; `index` is its row in the selected pollutant's Parquet file
 * Its type always matches the chosen interval (averageType); kept in step by ParquetReaderComponent.
 */

// Hourly readings fetched for a clicked sensor's bar chart (rows 0..N-1 of the file)
export const HOURLY_CHART_ROWS = 30;

// A selectedTimeIndex for one { type, date } reading, or undefined if its row isn't known (yet)
export const toTimeIndex = (row, rows) => {
  const index = row ? rows?.[rowKey(row.type, row.date)] : undefined;
  return Number.isInteger(index) ? { index, date: row.date, type: row.type } : undefined;
};

// Readings of one interval in the dataset's type/date listing, oldest -> newest by when each period
// starts (season labels don't sort chronologically as text: "2027-winter" starts Dec 2026)
export const sortReadings = (metricData, averageType) => (metricData || [])
  .filter(r => r.type === averageType)
  .map(r => ({ date: r.date, type: r.type, day: getPeriodStartDay(r.date, averageType) }))
  .sort((a, b) => String(a.day).localeCompare(String(b.day)) || String(a.date).localeCompare(String(b.date)));

// Given a sensorId + related datasets, extract basic fragments needed by a few different views
export const getMetadata = ({ geojsonData, parameter, datasourceId, selectedTimeIndex }) => {
  // Grab our previously-fetched data to determine some stats
  const feature = geojsonData?.features?.find(f => f?.properties?.datasourceId === datasourceId);
  const latestRow = findSelectedRow(feature?.properties?.metrics?.[parameter]?.data, selectedTimeIndex);
  const latestValue = latestRow?.value;
  return { feature, latestRow, latestValue };
}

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



// Adapter to provide a selector/reducer as a drop-in replacement for useState
export const useSelectorAsState = (selector, reducer, dispatch) => {
  return [ useSelector(selector), (s) => dispatch(reducer(s)) ];
}

// A file that doesn't exist: S3 answers 403 (or 404) and hyparquet reports it as "... failed 403".
// Retrying can't help, so callers stop right away.
const isMissingFileError = (e) => /failed (403|404)\b/.test(e?.message || '');

// Given a url, columns, & start/end index, fetch from a Parquet dataset
const maxRetries = 5;
export const fetchPq = async ({ url, columns, rowStart, rowEnd }) => {
  let retries = 0;
  // Fetch the list of location id, name, coordinates
  while (retries < maxRetries) {
    try {
      return await parquetReadObjects({
        file: await asyncBufferFromUrl({url}),
        columns,
        rowStart,
        rowEnd,
        compressors
      });
    } catch (e) {
      if (isMissingFileError(e)) {
        console.warn(`Warning: ${url} doesn't exist (${e.message}). Not retrying.`);
        return undefined;
      }
      console.warn(`Warning: Failed fetching (${retries}/${maxRetries}) from ${url}. Retrying...`, e);
      retries = retries+1;
    }
  }

  console.error(`ERROR: Failed to fetch Parquet dataset from ${url} after ${maxRetries} retries.`);
};

// Short pollutant name for UI text, e.g. "What is NO₂?"
export const getParamDisplayName = (parameter) =>
  parameter === 'nowcast_aqi' ? 'AQI-PM2.5' : parameter === 'clarity_pm25' ? 'PM2.5' : 'NO₂';

// Column names of a Parquet dataset (reads only the file footer).
// Returns null if the file doesn't exist (e.g. no airnow_no2 is published), or undefined ("unknown")
// if it couldn't be read for another reason, such as a network error, so a sensor isn't wrongly
// reported as not measuring the pollutant.
export const fetchPqColumns = async (url, tries = 3) => {
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const metadata = await parquetMetadataAsync(await asyncBufferFromUrl({url}));
      return parquetSchema(metadata).children.map(c => c.element.name);
    } catch (e) {
      if (isMissingFileError(e)) { return null; }
      console.warn(`Warning: Failed reading columns (${attempt}/${tries}) from ${url}`, e);
    }
  }
  return undefined;
};

export const getBoundariesPath = (key) => {
  switch (key) {
    case 'community':
      return '/geojson/community_areas.geojson';
    case 'zip':
      return '/geojson/chiZipCodes.geojson';
    case 'ward':
      return '/geojson/boundaries_wards_2023_.geojson';
    default:
      console.error('Unrecognized selection key encountered: ' + key)
  }
};

export const getBoundaries = (key) => {
  return fetch(getBoundariesPath(key));
}

export const getFeature = (boundaries, name, key) => {
  return boundaries?.features?.find(b => b?.properties[key] === name);
}

export const flyToCenter = (boundaries, name, key, navigate) => {
  const feature = getFeature(boundaries, name, key);
  if (!feature) {
    console.error('Feature not found:', `${key}=${name}`);
    return;
  }
  const centerPoint = centroid(feature);
  const [lon, lat] = centerPoint?.geometry?.coordinates;
  if (!lon || !lat) {
    console.error(`Failed to navigate to user selection ${key}=${name} - Invalid lon/lat:`, [lon, lat]);
    return;
  }

  navigate({
    pathname: "/map",
    search: createSearchParams({
      lon,
      lat,
      key,
      z: 12
    }).toString()
  });
}

export const locales = [
  {label:'English', short:'Eng', value:'en'},
  {label:'Español', short:'Esp', value:'es'},
  {label:'普通话', short:'中文', value:'zh-CN'},
  {label:'Polski', short:'Pol', value:'pl'}
];

export const getLocaleLabel = (value) => {
  const stripped = value?.replaceAll('/auto/', '');
  return locales?.find(l => stripped === l?.value)?.label || '';
};

