import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import {asyncBufferFromUrl, cachedAsyncBuffer, parquetMetadataAsync, parquetReadObjects, parquetSchema} from 'hyparquet';
import {compressors} from 'hyparquet-compressors';

dayjs.extend(utc);
dayjs.extend(timezone);

// MINIO => host="http://localhost:9000" bucket_name="chicago-aq"
// AWS S3 => host="s3.us-east-2.amazonaws.com" bucket_name="chicago-aq"
const s3endpoint = process.env.REACT_APP_S3_ENDPOINT_URL;
const bucketName = process.env.REACT_APP_S3_BUCKET_NAME;
const s3prefix = `${s3endpoint}/${bucketName}/current`;

export const CHICAGO_TZ = 'America/Chicago';

// Form label => Parquet dataset name (s3://<bucket>/current/<name>.parquet.brotli)
export const METRIC_DATASETS = {
  'AQI': 'nowcast_aqi',
  'PM2.5': 'clarity_pm25',
  'NO2': 'clarity_no2',
};

// Location properties copied into each exported row / feature
const LOCATION_FIELDS = ['datasourceId', 'name', 'community', 'comarea', 'ward', 'zip'];

// Each metric dataset has columns: type ("hour" | "day" | ... | "year"), date, and one column per sensor datasourceId.
// Date formats per type (all UTC):
//    hour  => "2026-11-20 18:00:00" (the hour STARTING at this time, i.e. 18:00-19:00 UTC; Clarity's startOfPeriod)
//    day   => "2026-11-19"
//    week  => "2026-W46" (ISO week)
//    month => "2026-10"
//    season => "2026-winter" (Dec 2025 - Feb 2026), "2026-spring" (Mar-May), "2026-summer" (Jun-Aug), "2026-fall"/"2026-autumn" (Sep-Nov)
//    year  => "2026"
// NOTE: December is counted toward the *following* year's winter (see clarity-aq-pipeline scripts/*_qa_qc.R)
const SEASON_START_MONTH = { winter: -1, spring: 2, summer: 5, fall: 8, autumn: 8 }; // 0-based, relative to the labeled year

const isoWeekStart = (year, week) => {
  // ISO week 1 is the week containing Jan 4th; weeks start on Monday
  const jan4 = Date.UTC(year, 0, 4);
  const jan4Weekday = (new Date(jan4).getUTCDay() + 6) % 7; // Monday = 0
  return jan4 - jan4Weekday * 86400000 + (week - 1) * 7 * 86400000;
};

const ONE_HOUR = 3600000;

// Returns the [start, end) of the period that a row covers, in epoch ms (UTC)
// Hours are labeled by their start (startOfPeriod), and longer periods are built from those labels, so every period
// is simply the UTC calendar range named by its label (e.g. day "2026-11-19" = 2026-11-19 00:00 to 2026-11-20 00:00 UTC)
export const getPeriodRange = (type, date) => {
  switch (type) {
    case 'hour': {
      const start = Date.parse(date.replace(' ', 'T') + 'Z');
      return [start, start + ONE_HOUR];
    }
    case 'day': {
      const start = Date.parse(`${date}T00:00:00Z`);
      return [start, start + 86400000];
    }
    case 'week': {
      const [year, week] = date.split('-W').map(Number);
      const start = isoWeekStart(year, week);
      return [start, start + 7 * 86400000];
    }
    case 'month': {
      const [year, month] = date.split('-').map(Number);
      return [Date.UTC(year, month - 1, 1), Date.UTC(year, month, 1)];
    }
    case 'season': {
      const [year, season] = date.split('-');
      const startMonth = SEASON_START_MONTH[season?.toLowerCase()];
      if (startMonth === undefined) {
        return [NaN, NaN];
      }
      // Date.UTC handles month=-1 by rolling back to December of the previous year
      return [Date.UTC(Number(year), startMonth, 1), Date.UTC(Number(year), startMonth + 3, 1)];
    }
    case 'year': {
      const year = Number(date);
      return [Date.UTC(year, 0, 1), Date.UTC(year + 1, 0, 1)];
    }
    default: {
      // Unknown granularity: best-effort parse as a single instant
      const start = Date.parse(date);
      return [start, start];
    }
  }
};

// Hourly timestamps are output as ISO 8601 (with offset when localized); other periods keep their label
const formatPeriodDate = (type, date, localize) => {
  if (type !== 'hour') {
    return date;
  }
  const instant = dayjs.utc(date.replace(' ', 'T') + 'Z');
  return localize ? instant.tz(CHICAGO_TZ).format() : instant.format('YYYY-MM-DDTHH:mm:ss[Z]');
};

// Interpret the wall-clock time chosen in a DateTimePicker as either Chicago time or UTC
export const pickerToEpoch = (value, localize) => {
  if (!value) {
    return null;
  }
  const wallClock = value.format('YYYY-MM-DDTHH:mm:ss');
  return (localize ? dayjs.tz(wallClock, CHICAGO_TZ) : dayjs.utc(wallClock)).valueOf();
};

const fetchMetricDataset = async (dataset, sensorIds) => {
  const url = `${s3prefix}/${dataset}.parquet.brotli`;
  const file = cachedAsyncBuffer(await asyncBufferFromUrl({ url }));
  const metadata = await parquetMetadataAsync(file);

  // Not every dataset contains every sensor, so only request columns that actually exist
  const available = new Set(parquetSchema(metadata).children.map(c => c.element.name));
  const sensorColumns = sensorIds.filter(id => available.has(id));
  const rows = await parquetReadObjects({
    file,
    metadata,
    columns: ['type', 'date', ...sensorColumns],
    compressors,
  });
  return { rows, sensorColumns };
};

/**
 * Fetch the requested metrics from the Parquet datasets in S3 and merge them into one record per sensor/period.
 *
 * @param metrics    form labels, e.g. ['AQI', 'PM2.5']
 * @param locations  sensor location objects (from locations.parquet)
 * @param types      form labels, e.g. ['Hour', 'Day']
 * @param start      epoch ms or null (no lower bound)
 * @param end        epoch ms or null (no upper bound)
 * @param localize   output hourly timestamps in America/Chicago instead of UTC
 * @returns {{ columns: string[], records: { location: object, reading: object }[] }}
 */
export const fetchDownloadData = async ({ metrics, locations, types, start, end, localize }) => {
  const datasets = metrics.map(m => METRIC_DATASETS[m]).filter(Boolean);
  const wantedTypes = new Set(types.map(t => t.toLowerCase()));
  const sensorIds = locations.map(l => l.datasourceId);
  const inRange = (type, date) => {
    const [periodStart, periodEnd] = getPeriodRange(type, date);
    // Include any period that overlaps the requested range
    return (start == null || periodEnd > start) && (end == null || periodStart < end);
  };

  const results = await Promise.all(datasets.map(d => fetchMetricDataset(d, sensorIds)));

  // Merge: sensor => "type|date" => { metric values }
  const merged = new Map();
  results.forEach(({ rows, sensorColumns }, i) => {
    const dataset = datasets[i];
    rows.forEach(row => {
      if (!wantedTypes.has(row.type) || !inRange(row.type, row.date)) {
        return;
      }
      sensorColumns.forEach(sensorId => {
        const value = row[sensorId];
        if (value === null || value === undefined || Number.isNaN(value)) {
          return;
        }
        if (!merged.has(sensorId)) {
          merged.set(sensorId, new Map());
        }
        const byPeriod = merged.get(sensorId);
        const key = `${row.type}|${row.date}`;
        if (!byPeriod.has(key)) {
          byPeriod.set(key, { period: row.type, date: formatPeriodDate(row.type, row.date, localize) });
        }
        byPeriod.get(key)[dataset] = value;
      });
    });
  });

  const records = [];
  locations.forEach(location => {
    const byPeriod = merged.get(location.datasourceId);
    if (!byPeriod) {
      return;
    }
    byPeriod.forEach(reading => records.push({ location, reading }));
  });

  return { columns: datasets, records };
};

const csvEscape = (value) => {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

export const toCsv = ({ columns, records }) => {
  const headers = [...LOCATION_FIELDS, 'latitude', 'longitude', 'period', 'date', ...columns];
  const lines = [headers.join(',')];
  records.forEach(({ location, reading }) => {
    lines.push([
      ...LOCATION_FIELDS.map(f => location[f]),
      location.locationLatitude,
      location.locationLongitude,
      reading.period,
      reading.date,
      ...columns.map(c => reading[c]),
    ].map(csvEscape).join(','));
  });
  return lines.join('\n') + '\n';
};

// One Point feature per sensor, with its readings nested in properties
export const toGeoJson = ({ columns, records }) => {
  const features = new Map();
  records.forEach(({ location, reading }) => {
    if (!features.has(location.datasourceId)) {
      features.set(location.datasourceId, {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [location.locationLongitude, location.locationLatitude],
        },
        properties: {
          ...Object.fromEntries(LOCATION_FIELDS.map(f => [f, location[f] ?? null])),
          readings: [],
        },
      });
    }
    features.get(location.datasourceId).properties.readings.push({
      period: reading.period,
      date: reading.date,
      ...Object.fromEntries(columns.map(c => [c, reading[c] ?? null])),
    });
  });
  return JSON.stringify({ type: 'FeatureCollection', features: [...features.values()] });
};

export const saveFile = (contents, filename, mimeType) => {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
