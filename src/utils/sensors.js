// Helpers for looking up sensor locations and their per-metric rows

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
