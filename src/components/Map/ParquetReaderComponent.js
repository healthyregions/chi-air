import {useCallback, useEffect, useRef} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  setSensorLocations,
  selectSensorLocations,
  setSensorGeojsonData,
  selectSensorParameter,
  setMetricData,
  selectMetricData,
  setMetricIndex, setMetricColumns, selectMetricColumns, selectMetrics, selectClickedSensor, selectMetricIndex, selectAverageType,
  selectSelectedTimeIndex, setIsLoading, selectSensorNetwork,
  setMetricRows, selectMetricRows, setSelectedTimeIndex, rowKey,
} from '../../store/slices/sensorDataSlice';
import {fetchPq, fetchPqColumns, HOURLY_CHART_ROWS, sortReadings, toTimeIndex} from "../VariablePanel/common";
import {getDatasetName, PARAMETERS} from "../../config/sensorNetworks";
import {S3_PREFIX as s3prefix} from "../../utils/s3Config";

// Parameter keys used throughout the UI. The S3 file read for each one depends on
// the selected sensor network (e.g. nowcast_aqi => airnow_aqi for AirNow).
const allMetrics = PARAMETERS;

const ParquetReaderComponent = ({ DEBUG }) => {
  const dispatch = useDispatch();
  const { t } = useTranslation('map');
  const locations = useSelector(selectSensorLocations);
  const clickedSensor = useSelector(selectClickedSensor);
  const selectedParameter = useSelector(selectSensorParameter);
  const metrics = useSelector(selectMetrics);
  const metricData = useSelector(selectMetricData);
  const metricIndex = useSelector(selectMetricIndex);
  const averageType = useSelector(selectAverageType);
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);
  const sensorNetwork = useSelector(selectSensorNetwork);
  const metricColumns = useSelector(selectMetricColumns);
  const metricRows = useSelector(selectMetricRows);
  // Read by the clicked-sensor fetches without re-running them when the columns arrive
  const metricColumnsRef = useRef(metricColumns);
  metricColumnsRef.current = metricColumns;
  // Known not to have this sensor (no column, or no dataset at all): nothing to fetch
  const sensorNotInDataset = useCallback((sensor) => {
    const columns = metricColumnsRef.current;
    return columns !== undefined && !columns?.includes(sensor);
  }, []);

  // Responses that arrive after the user switched networks belong to the old
  // network and must not be stored under the new network's metrics
  const networkRef = useRef(sensorNetwork);
  networkRef.current = sensorNetwork;
  const isCurrentNetwork = useCallback((network) => networkRef.current === network, []);

  // Awareness of current dataset
  // TODO: Only fetch new data if we don't already have it?
  // const mean_pm25 = metricData?.['mean_pm25']?.data;
  // const nowcast_aqi = metricData?.['nowcast_aqi']?.data;

  const setLoading = useCallback((s) => {
    dispatch(setIsLoading(s))
  }, [dispatch])

  useEffect(() => {
    // Fetch index JSON file for each metric
    // This will tell us the first occurrence of each type (e.g. "hour", "day", etc)
    const startTime = new Date().getTime();
    allMetrics.forEach(metric_name => {
      const dataset = getDatasetName(sensorNetwork, metric_name);
      fetch(`${s3prefix}/${dataset}.index.json`)
        .then(async index_file_json => {
          if (!index_file_json.ok) {
            throw new Error(`HTTP ${index_file_json.status}`);
          }
          const respJson = await index_file_json.json();
          if (!isCurrentNetwork(sensorNetwork)) { return; }
          dispatch(setMetricIndex({ parameter: metric_name, index: respJson }));
          const endTime = new Date().getTime();
          console.log(`Finished locating first rows for ${dataset}: ${endTime - startTime}ms`);
        })
        .catch(e => console.warn(`Warning: Failed fetching index for ${dataset}`, e));
    });
  }, [dispatch, setLoading, sensorNetwork, isCurrentNetwork]);

  useEffect(() => {
    // Which sensors the selected dataset has a column for. Not every sensor reports every
    // pollutant (and some network / pollutant pairs have no dataset), so the sensor panel
    // uses this to say "doesn't measure ..." instead of showing the sensor as offline.
    const dataset = getDatasetName(sensorNetwork, selectedParameter);
    fetchPqColumns(`${s3prefix}/${dataset}.parquet.brotli`).then(columns => {
      if (!isCurrentNetwork(sensorNetwork)) { return; }
      dispatch(setMetricColumns({ parameter: selectedParameter, columns }));
    });
  }, [dispatch, selectedParameter, sensorNetwork, isCurrentNetwork]);

  useEffect(() => {
    // Fetch the list of location id, name, coordinates for all sensors
    // (the store splits these up by sensor network using sourceType)
    const startTime = new Date().getTime();
    fetchPq({
      url: `${s3prefix}/locations.parquet.brotli`,
    }).then(l => {
      dispatch(
        setSensorLocations(
          l?.filter(loc => loc?.currentSourceId)
        )
      );
      const endTime = new Date().getTime();
      console.log(`Finished fetching sensor locations: ${endTime - startTime}ms`);
    });
  }, [dispatch, setLoading]);

  useEffect(() => {
    // Fetch initial metric data for the map
    const startTime = new Date().getTime();
    setLoading(true);
    fetchPq({
      url: `${s3prefix}/${getDatasetName(sensorNetwork, selectedParameter)}.parquet.brotli`,
      rowStart: 0,
      rowEnd: 2,
    }).then(data => {
      if (!isCurrentNetwork(sensorNetwork)) { return; }
      dispatch(setMetricData({ parameter: selectedParameter, data }));
      const endTime = new Date().getTime();
      console.log(`Finished fetching initial map data: ${endTime - startTime}ms`);
    }).finally(() => {
      setLoading(false);
    });
  }, [dispatch, locations, selectedParameter, setLoading, sensorNetwork, isCurrentNetwork]);

  useEffect(() => {
    // Fetch initial timestamp for the historical slider
    const startTime = new Date().getTime();
    setLoading(true);
    fetchPq({
      url: `${s3prefix}/${getDatasetName(sensorNetwork, selectedParameter)}.parquet.brotli`,
      columns: ['type', 'date']
    }).then(data => {
      if (!isCurrentNetwork(sensorNetwork)) { return; }
      dispatch(setMetricData({ parameter: selectedParameter, data }));
      // This is every row of the file, in order: remember each reading's row number
      if (data) {
        dispatch(setMetricRows({
          parameter: selectedParameter,
          rows: Object.fromEntries(data.map((r, i) => [rowKey(r.type, r.date), i])),
        }));
      }

      const endTime = new Date().getTime();
      console.log(`Finished fetching historical timestamps: ${endTime - startTime}ms`);
    }).finally(() => {
      setLoading(false);
    });
  }, [dispatch, selectedParameter, setLoading, sensorNetwork, isCurrentNetwork]);

  useEffect(() => {
    if (!clickedSensor || sensorNotInDataset(clickedSensor)){
      // No sensor clicked (or it doesn't report this pollutant)? No-op
      return;
    }
    /*if (metricData?.filter(r => r.type === 'hour')?.length < 20) {
      console.log(`Already have ~24hrs of data for ${clickedSensor}. Using cached data.`);
      return;
    }*/
    // Fetch ~24hrs graph data for the graph when a sensor is clicked
    const startTime = new Date().getTime();
    setLoading(true);
    fetchPq({
      url: `${s3prefix}/${getDatasetName(sensorNetwork, selectedParameter)}.parquet.brotli`,
      columns: ['type', 'date', clickedSensor],
      rowStart: 0,
      rowEnd: HOURLY_CHART_ROWS
    }).then(data => {
      if (!isCurrentNetwork(sensorNetwork)) { return; }
      dispatch(setMetricData({ parameter: selectedParameter, data }));
      const endTime = new Date().getTime();
      console.log(`Finished fetching ~24hr clicked sensor data: ${endTime - startTime}ms`);
    }).finally(() => {
      setLoading(false);
    });
  }, [dispatch, clickedSensor, selectedParameter, setLoading, sensorNetwork, isCurrentNetwork, sensorNotInDataset]);

  useEffect(() => {
    // Keep the time shown on the map in step with the chosen interval (averageType), so the map,
    // the "Explore Over Time" slider, the sensor bar chart and LastUpdatedDisplay all agree:
    //  - hourly with nothing chosen shows the latest reading (selectedTimeIndex = null)
    //  - any other interval shows its newest reading until another one is chosen
    //  - a chosen reading keeps its date when the pollutant changes; its row number is looked up
    //    again, since every Parquet file has its own rows (or falls back to the newest reading)
    if (!metricRows) {
      // Type/date listing not loaded yet - this effect re-runs when it arrives
      return;
    }
    const current = selectedTimeIndex?.type === averageType ? toTimeIndex(selectedTimeIndex, metricRows) : undefined;
    if (current) {
      if (current.index !== selectedTimeIndex.index) { dispatch(setSelectedTimeIndex(current)); }
      return;
    }
    if (averageType === 'hour') {
      if (selectedTimeIndex) { dispatch(setSelectedTimeIndex(null)); }
      return;
    }
    const readings = sortReadings(metricData, averageType);
    const newest = toTimeIndex(readings[readings.length - 1], metricRows);
    if (newest) { dispatch(setSelectedTimeIndex(newest)); }
  }, [dispatch, averageType, selectedTimeIndex, metricRows, metricData]);

  // Row (in the selected pollutant's file) of the reading shown on the map, once it is known
  const selectedRow = selectedTimeIndex ? metricRows?.[rowKey(selectedTimeIndex.type, selectedTimeIndex.date)] : undefined;
  useEffect(() => {
    // Fetch every sensor's value for the reading shown on the map. Exactly one row: the map and
    // charts only ever show readings that were asked for, never neighbouring rows fetched along with them.
    // IMPORTANT: without a valid row, rowStart/rowEnd would be undefined/NaN and
    // hyparquet would read *every row and every sensor column* of the file
    if (!Number.isInteger(selectedRow) || selectedRow < 0) {
      return;
    }

    const startTime = new Date().getTime();
    setLoading(true);
    fetchPq({
      url: `${s3prefix}/${getDatasetName(sensorNetwork, selectedParameter)}.parquet.brotli`,
      rowStart: selectedRow,
      rowEnd: selectedRow + 1,
    }).then(data => {
      if (!isCurrentNetwork(sensorNetwork)) { return; }
      dispatch(setMetricData({ parameter: selectedParameter, data }));
      const endTime = new Date().getTime();
      console.log(`Finished fetching ${selectedParameter} map data for row ${selectedRow} (${data?.[0]?.date}): ${endTime - startTime}ms`);
    }).finally(() => {
      setLoading(false);
    });
  }, [dispatch, selectedRow, selectedParameter, setLoading, sensorNetwork, isCurrentNetwork]);

  useEffect(() => {
    // The sensor panel's chart shows the chosen interval; hourly readings are fetched above
    if (!clickedSensor || averageType === 'hour' || sensorNotInDataset(clickedSensor)) {
      // No sensor clicked (or it doesn't report this pollutant)? No-op
      return;
    }
    // FIXME: this is volatile - data can change in between fetches, hard to keep track of by index
    // FIXME: May need to update index file whenever new data is fetched
    /*if (metricData?.filter(r => r.type === 'hour')?.length < 20) {
      console.log(`Already have ~24hrs of data for ${clickedSensor}. Using cached data.`);
      return;
    }*/

    // Determine row indices for target data: rows for each averageType are contiguous,
    // so this type ends where the next type (by starting row) begins
    const rowStart = metricIndex?.[averageType];
    if (!Number.isInteger(rowStart) || rowStart < 0) {
      // Index file not loaded yet - this effect re-runs when metricIndex arrives
      return;
    }
    const nextStarts = Object.values(metricIndex).filter(v => Number.isInteger(v) && v > rowStart);
    const rowEnd = nextStarts.length ? Math.min(...nextStarts) : undefined;
    const dataset = getDatasetName(sensorNetwork, selectedParameter);
    console.log(`Fetching from ${rowStart} to ${rowEnd ?? 'end'} from ${s3prefix}/${dataset}.parquet.brotli`)

    // Fetch metric for the Historical Trends graph with the given parameters
    const startTime = new Date().getTime();
    setLoading(true);
    fetchPq({
      url: `${s3prefix}/${dataset}.parquet.brotli`,
      columns: ['type', 'date', clickedSensor],
      rowStart,
      rowEnd,
    }).then(data => {
      if (!isCurrentNetwork(sensorNetwork)) { return; }
      dispatch(setMetricData({ parameter: selectedParameter, data }));
      const endTime = new Date().getTime();
      console.log(`Finished fetching initial map data: ${endTime - startTime}ms`);
    }).finally(() => {
      setLoading(false);
    });
  }, [dispatch, clickedSensor, selectedParameter, metricIndex, averageType, setLoading, sensorNetwork, isCurrentNetwork, sensorNotInDataset]);
  //
  // useEffect(() => {
  //   // FIXME: Determine row indices for target data
  //   const rowStart = metricIndex[averageType];
  //   const rowEnd = Object.keys(metricIndex).find(key => metricIndex[key]);
  //   console.log(metricIndex);
  //   console.log(`Fetching from ${rowStart} to ${rowEnd} from ${s3prefix}/${selectedParameter}.parquet.brotli`)
  //
  //   // Fetch metric for the Historical Trends graph with the given parameters
  //   const startTime = new Date().getTime();
  //   fetchPq({
  //     url: `${s3prefix}/${selectedParameter}.parquet.brotli`,
  //     columns: ['type', 'date', clickedSensor],
  //     rowStart,
  //   }).then(data => {
  //     dispatch(setMetricData({ parameter: selectedParameter, data }));
  //     const endTime = new Date().getTime();
  //     console.log(`Finished fetching initial map data: ${endTime - startTime}ms`);
  //   });
  // }, [dispatch, clickedSensor, selectedParameter, metricIndex, averageType]);

  useEffect(() => {
    // Skip rendering if we don't have enough data
    if (!locations?.length || !metricData?.length) { return; }
    const startTime = new Date().getTime();

    // metrics[*].data holds a row for every timestamp in the file (from the slider's
    // type/date fetch), but sensor values only exist for the few rows we've actually
    // fetched. Only copy rows that carry values - copying every row for every sensor
    // creates millions of objects and crashes the tab ("Aw, Snap").
    const rowsWithValues = allMetrics.reduce((acc, metric) => ({
      ...acc,
      [metric]: (metrics?.[metric]?.data || []).filter(d => Object.keys(d).length > 2),
    }), {});

    const geojsonData = {
      type: 'FeatureCollection',
      features: locations?.filter(l => !!l?.currentSourceId && !!l?.datasourceId)?.map((location) => {
        return {
          type: 'Feature',
          geometry: {
            type: "Point",
            coordinates: [
              location.locationLongitude,
              location.locationLatitude
            ],
          },
          // Ensure this is valid GeoJSON format
          properties: {
            ...location,
            metrics: allMetrics.reduce((acc, metric) => ({
              ...acc,
              [metric]: {
                index: metrics?.[metric]?.index,
                data: rowsWithValues[metric]
                  .filter(d => d[location.datasourceId] !== undefined)
                  .map(d => ({
                    type: d.type,
                    date: d.date,
                    // null = no reading for this hour: keep it null so it shows as offline
                    // (Number(null) is 0, which would display as "0 AQI / Good")
                    value: d[location.datasourceId] === null ? null : Number(d[location.datasourceId]),
                  }))
              }
            }), {}),
          },
        }
      }) || [],
    };

    dispatch(setSensorGeojsonData(geojsonData));

    const endTime = new Date().getTime();
    console.log(`Finished building GeoJSON (${geojsonData.features.length} features): ${endTime - startTime}ms`);
  }, [dispatch, locations, metricData, metrics]);

  if (!metricData) return <>{t('loading')}</>;

  return (
    DEBUG ? <>
      <h3>Parquet Data:</h3>
      <ul>
        {metricData[selectedParameter].map((record, index) => (
          <li key={index}>{/* Render your data here, e.g., record.columnName */}</li>
        ))}
      </ul>
    </> : <></>
  );
};

export default ParquetReaderComponent;
