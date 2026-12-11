import {pm2_5Ranges} from "../config";

// Helpers for looking up sensor locations and their per-metric rows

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

export const getLocation = (locations, datasourceId) => {
  return locations?.find(s => s.datasourceId === datasourceId);
};

// Given a feature's per-metric rows, find the row for the time selected on the slider
// (or the most recent row if nothing is selected). Rows are matched by date/type rather
// than position, since a feature only holds rows that have been fetched for it.
// NOTE: index 0 is the app-wide "latest" sentinel (e.g. SensorBarChart resets to it)
export const findSelectedRow = (data, selectedTimeIndex) => {
  if (!selectedTimeIndex?.index) {
    return data?.[0];
  }
  return data?.find(r => r?.date === selectedTimeIndex.date && r?.type === selectedTimeIndex.type);
};

// Given a sensorId + related datasets, extract basic fragments needed by a few different views
export const getMetadata = ({ geojsonData, parameter, datasourceId, selectedTimeIndex }) => {
  // Grab our previously-fetched data to determine some stats
  const feature = geojsonData?.features?.find(f => f?.properties?.datasourceId === datasourceId);
  const latestRow = findSelectedRow(feature?.properties?.metrics?.[parameter]?.data, selectedTimeIndex);
  const latestValue = latestRow?.value;
  return { feature, latestRow, latestValue };
}
