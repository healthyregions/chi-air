// Sensor networks offered by the "Select sensor network" dropdown.
//
// The pollutant dropdown always uses the same three parameter keys
// (nowcast_aqi, clarity_pm25, clarity_no2) so that labels, legends and color
// scales stay the same for every network. Each network maps those keys to the
// dataset files it reads from S3 (`${dataset}.parquet.brotli` / `${dataset}.index.json`).
export const SENSOR_NETWORKS = {
  clarity: {
    label: 'Open Air',
    sourceType: 'CLARITY_NODE',
    datasets: {
      nowcast_aqi: 'nowcast_aqi',
      clarity_pm25: 'clarity_pm25',
      clarity_no2: 'clarity_no2',
    },
  },
  airnow: {
    label: 'AirNow',
    sourceType: 'AIRNOW',
    datasets: {
      nowcast_aqi: 'airnow_aqi',
      clarity_pm25: 'airnow_pm25',
      clarity_no2: 'airnow_no2',
    },
  },
};

export const DEFAULT_SENSOR_NETWORK = 'clarity';

// The parameter keys shown in the pollutant dropdown
export const PARAMETERS = Object.keys(SENSOR_NETWORKS[DEFAULT_SENSOR_NETWORK].datasets);

// Dataset file name for a pollutant on the given network
export const getDatasetName = (network, parameter) =>
  SENSOR_NETWORKS[network]?.datasets?.[parameter] ?? parameter;
