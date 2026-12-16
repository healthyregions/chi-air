import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_SENSOR_NETWORK, SENSOR_NETWORKS } from '../../config/sensorNetworks';

// Key for one reading (row) of a metric dataset: rows are unique by type + date
export const rowKey = (type, date) => `${type}_${date}`;

const emptyMetrics = {
  clarity_no2: {
    index: { hour: -1, day: -1, week: -1, month: -1, season: -1, year: -1 },
    data: []
  },
  clarity_pm25: {
    index: { hour: -1, day: -1, week: -1, month: -1, season: -1, year: -1 },
    data: []
  },
  nowcast_aqi: {
    index: { hour: -1, day: -1, week: -1, month: -1, season: -1, year: -1 },
    data: []
  },
};

// Sensors still being set up are published with names like "Testing AQCGXTHQ". Hide them everywhere
// (map, area lists, search) until they're given a real name.
const isTestingSensor = (location) => /^testing\b/i.test((location?.name || '').trim());

// The locations file can list a sensor more than once (e.g. an old row is kept after its device is
// swapped), which draws it twice and repeats it in lists. Keep one row per sensor: the row for its
// current device, then the one with the most filled-in fields.
const dedupeLocations = (locations = []) => {
  const filled = (l) => Object.values(l || {}).filter(v => v !== null && v !== undefined && v !== '').length;
  const score = (l) => (l?.sourceId === l?.currentSourceId ? 1000 : 0) + filled(l);
  const byId = new Map();
  locations.forEach(l => {
    const kept = byId.get(l?.datasourceId);
    if (!kept || score(l) > score(kept)) { byId.set(l?.datasourceId, l); }
  });
  return [...byId.values()];
};

// Split the full locations list into one list per sensor network
const groupLocationsByNetwork = (locations = []) =>
  Object.keys(SENSOR_NETWORKS).reduce((acc, network) => ({
    ...acc,
    [network]: locations.filter(l => l?.sourceType === SENSOR_NETWORKS[network].sourceType),
  }), {});

// A shared link (?location=...) can name a sensor from another network (e.g. AirNow). Whichever arrives
// last (the sensor or the locations list), switch to that sensor's network so its data is shown.
// A sensor clicked in the UI is always in the selected network, so this is a no-op for clicks.
const withClickedSensorNetwork = (state) => {
  const isInNetwork = (network) => state.locationsByNetwork?.[network]?.some(l => l.datasourceId === state.clickedSensor);
  if (!state.clickedSensor || isInNetwork(state.sensorNetwork)) { return state; }
  const network = Object.keys(state.locationsByNetwork || {}).find(isInNetwork);
  if (!network) {
    // Once locations are loaded, a sensor that isn't in any network (hidden, or an unknown id from an
    // old link) can't be shown: clear it so the panel doesn't open empty.
    const loaded = Object.values(state.locationsByNetwork || {}).some(l => l?.length > 0);
    return loaded ? { ...state, clickedSensor: null } : state;
  }
  return {
    ...state,
    sensorNetwork: network,
    locations: state.locationsByNetwork[network],
    // Anything loaded so far belongs to the previous network
    metrics: emptyMetrics,
    geojsonData: { type: 'FeatureCollection', features: [] },
    selectedTimeIndex: null,
  };
};

const initialState = {
  // Fetch / cached server data
  sensorNetwork: DEFAULT_SENSOR_NETWORK,
  locationsByNetwork: groupLocationsByNetwork([]),
  // Locations for the selected sensor network
  locations: [],
  // Metrics for the selected sensor network, keyed by parameter (see config/sensorNetworks.js)
  metrics: emptyMetrics,
  geojsonData: {
    type: 'FeatureCollection',
    features: []
  },

  // User selections
  breadcrumbs: ['root'],
  selectedTimeIndex: null,  // { index, date, type } once a time is chosen on the slider
  selectedAreas: {
    community: [],
    zip: [],
    ward: [],
  },
  isLoading: true,
  selectedSensors: [],
  selectedParameter: 'nowcast_aqi',
  clickedSensor: undefined,
  averageType: 'hour',
  // Legend: "How do I interpret this?" expanded
  legendInfoOpen: false,
};

export const sensorDataSlice = createSlice({
  name: 'sensors',
  initialState,
  reducers: {
    setIsLoading: (state, action) => ({
      ...state,
      isLoading: action.payload
    }),
    setSelectedTimeIndex: (state, action) => ({
      ...state,
      selectedTimeIndex: action.payload
    }),
    setBreadcrumbs: (state, action) => ({
      ...state,
      breadcrumbs: action.payload
    }),
    setMetricIndex: (state, action) => ({
      ...state,
      metrics: {
        ...state.metrics,
        [action.payload.parameter]: {
          ...state.metrics[action.payload.parameter],
          index: action.payload.index
        },
      }
    }),
    // Row number of every reading in the dataset, keyed by rowKey(type, date) (see rowKey below).
    // Built from the full type/date listing, so it doesn't depend on the order rows were fetched in.
    setMetricRows: (state, action) => ({
      ...state,
      metrics: {
        ...state.metrics,
        [action.payload.parameter]: {
          ...state.metrics?.[action.payload.parameter],
          rows: action.payload.rows
        },
      }
    }),
    // Sensor columns in the dataset (null = no dataset published for this network / pollutant)
    setMetricColumns: (state, action) => ({
      ...state,
      metrics: {
        ...state.metrics,
        [action.payload.parameter]: {
          ...state.metrics?.[action.payload.parameter],
          columns: action.payload.columns
        },
      }
    }),
    setMetricData: (state, action) => ({
      ...state,
      metrics: {
        ...state.metrics,
        [action.payload.parameter]: {
          ...state.metrics?.[action.payload.parameter],
          data: Object.values(
            [...(state.metrics?.[action.payload.parameter]?.data || []), ...(action.payload.data || [])].reduce((acc, row) => {
              // 1. Create a unique string key from the two columns
              const compositeKey = `${row.type}_${row.date}`;

              // 2. Merge the current row into the existing data for that key
              acc[compositeKey] = {
                ...(acc[compositeKey] || {}),
                ...row
              };

              return acc;
            }, {})
          )
        },
      }
    }),
    setSensorNetwork: (state, action) => {
      if (!SENSOR_NETWORKS[action.payload] || action.payload === state.sensorNetwork) {
        return state;
      }
      // Sensor IDs, metric rows and row indices all differ between networks,
      // so drop everything tied to the previous network
      return {
        ...state,
        sensorNetwork: action.payload,
        locations: state.locationsByNetwork?.[action.payload] || [],
        metrics: emptyMetrics,
        geojsonData: { type: 'FeatureCollection', features: [] },
        selectedTimeIndex: null,
        selectedSensors: [],
        clickedSensor: undefined,
        selectedAreas: { community: [], zip: [], ward: [] },
      };
    },
    setSensorParameter: (state, action) => ({
      ...state,
      selectedParameter: action.payload,
    }),
    setSelectedAreas: (state, action) => ({
      ...state,
      selectedAreas: {
        ...action.payload,
      }
    }),
    setAverageType: (state, action) => ({
      ...state,
      averageType: action.payload
    }),
    setLegendInfoOpen: (state, action) => ({
      ...state,
      legendInfoOpen: action.payload
    }),
    setClickedSensor: (state, action) => withClickedSensorNetwork({
      ...state,
      clickedSensor: action.payload
    }),
    setSelectedSensors: (state, action) => ({
      ...state,
      selectedSensors: [
        ...action.payload
      ]
    }),
    addSensorsToSelection: (state, action) => ({
      ...state,
      selectedSensors: [
        ...state.selectedSensors,
        ...action.payload
      ]
    }),
    removeSensorsFromSelection: (state, action) => ({
      ...state,
      selectedSensors: [
        ...state.selectedSensors.filter(s => !action.payload?.includes(s))
      ]
    }),
    // Accepts locations for every network; only the selected network's are exposed as `locations`
    setSensorLocations: (state, action) => {
      const locationsByNetwork = groupLocationsByNetwork(
        dedupeLocations((action.payload || []).filter(l => !isTestingSensor(l)))
      );
      return withClickedSensorNetwork({
        ...state,
        locationsByNetwork,
        locations: locationsByNetwork[state.sensorNetwork] || [],
      });
    },
    setSensorGeojsonData: (state, action) => {
      const missingRows = (action.payload?.features || [])?.filter(newFeature =>
        !state.geojsonData.features.find(existingFeature =>
          newFeature?.properties?.datasourceId === existingFeature?.properties?.datasourceId
        )
      );
      const mergedRows = state.geojsonData.features?.map(existingFeature => {
        const newData = action.payload?.features?.find(newFeature =>
          newFeature?.properties?.datasourceId === existingFeature?.properties?.datasourceId
        )
        return {
          ...existingFeature,
          ...newData
        }
      });
      const features = [...mergedRows, ...missingRows];

      return {
        ...state,
        geojsonData: {
          type: "FeatureCollection",
          features
        },
      };
    },
  },
  selectors: {
    selectSelectedTimeIndex: state => state.selectedTimeIndex,
    selectSensorLocations: state => state.locations,
    selectClarityLocations: state => state.locationsByNetwork?.clarity,
    selectSensorNetwork: state => state.sensorNetwork,
    selectSelectedSensors: state => state.selectedSensors,
    selectSensorGeojsonData: state => state.geojsonData,
    selectClickedSensor: state => state.clickedSensor,
    selectAverageType: state => state.averageType,
    selectSelectedAreas: state => state.selectedAreas,
    selectSensorParameter: state => state.selectedParameter,
    selectMetricIndex: state => state.metrics?.[state.selectedParameter]?.index,
    selectMetricData: state => state.metrics?.[state.selectedParameter]?.data,
    // undefined until the dataset's type/date listing has loaded
    selectMetricRows: state => state.metrics?.[state.selectedParameter]?.rows,
    // undefined until known; null if the dataset doesn't exist
    selectMetricColumns: state => state.metrics?.[state.selectedParameter]?.columns,
    selectMetrics: state => state.metrics,
    selectBreadcrumbs: state => state.breadcrumbs,
    selectLegendInfoOpen: state => state.legendInfoOpen,
    selectIsLoading: state => state.isLoading,
  }
});

// useDispatch + an action to update the state
export const {
  setSensorLocations,
  //setSensorValuesMeanPm25,
  addSensorsToSelection,
  removeSensorsFromSelection,
  setSensorGeojsonData,
  setSelectedSensors,
  setClickedSensor,
  setAverageType,
  setSelectedAreas,
  setSensorParameter,
  setSensorNetwork,
  setMetricIndex,
  setMetricData,
  setMetricRows,
  setMetricColumns,
  setBreadcrumbs,
  setLegendInfoOpen,
  setSelectedTimeIndex,
  setIsLoading,
} = sensorDataSlice.actions;

// useSelector + a selector to read the state
export const {
  selectSensorLocations,
  selectClarityLocations,
  selectSensorNetwork,
  selectSelectedSensors,
  selectSensorGeojsonData,
  selectClickedSensor,
  selectAverageType,
  selectSelectedAreas,
  selectSensorParameter,
  selectMetricIndex,
  selectMetricData,
  selectMetricRows,
  selectMetricColumns,
  selectMetrics,
  selectBreadcrumbs,
  selectLegendInfoOpen,
  selectSelectedTimeIndex,
  selectIsLoading,
} = sensorDataSlice.selectors

