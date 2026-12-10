import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  // Fetch / cached server data
  locations: [],
  metrics: {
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
  },
  geojsonData: {
    type: 'FeatureCollection',
    features: []
  },

  // User selections
  breadcrumbs: ['root'],
  selectedAreas: {
    community: [],
    zip: [],
    ward: [],
  },
  selectedSensors: [],
  selectedParameter: 'nowcast_aqi',
  clickedSensor: undefined,
  averageType: 'hour',
  locale: undefined,

  // "Explore Over Time": while open, the map shows readings for exploreDate
  // (a date of the current averageType) instead of the latest hour
  exploreOpen: false,
  exploreDate: undefined,
  // { start, end } as YYYY-MM-DD; undefined uses a default range for the interval
  exploreRange: undefined,

  // Legend: "How do I interpret this?" expanded
  legendInfoOpen: false,
};

export const sensorDataSlice = createSlice({
  name: 'sensors',
  initialState,
  reducers: {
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
    setMetricData: (state, action) => ({
      ...state,
      metrics: {
        ...state.metrics,
        [action.payload.parameter]: {
          ...state.metrics?.[action.payload.parameter],
          data: Object.values(
            [...state.metrics?.[action.payload.parameter]?.data, ...action.payload.data].reduce((acc, row) => {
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
    setLocale: (state, action) => ({
      ...state,
      locale: action.payload
    }),
    setAverageType: (state, action) => ({
      ...state,
      averageType: action.payload,
      // Dates and ranges belong to an interval, so start fresh
      exploreDate: undefined,
      exploreRange: undefined,
    }),
    setExploreOpen: (state, action) => ({
      ...state,
      exploreOpen: action.payload,
      exploreDate: action.payload ? state.exploreDate : undefined,
    }),
    setExploreDate: (state, action) => ({
      ...state,
      exploreDate: action.payload
    }),
    setLegendInfoOpen: (state, action) => ({
      ...state,
      legendInfoOpen: action.payload
    }),
    setExploreRange: (state, action) => ({
      ...state,
      exploreRange: action.payload
    }),
    setClickedSensor: (state, action) => ({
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
    setSensorLocations: (state, action) => ({
        ...state,
        locations: action.payload,
    }),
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
    selectSensorLocations: state => state.locations,
    selectSelectedSensors: state => state.selectedSensors,
    selectSensorGeojsonData: state => state.geojsonData,
    selectClickedSensor: state => state.clickedSensor,
    selectAverageType: state => state.averageType,
    selectLocale: state=> state.locale,
    selectSelectedAreas: state => state.selectedAreas,
    selectSensorParameter: state => state.selectedParameter,
    selectMetricIndex: state => state.metrics?.[state.selectedParameter]?.index,
    selectMetricData: state => state.metrics?.[state.selectedParameter]?.data,
    selectMetrics: state => state.metrics,
    selectBreadcrumbs: state => state.breadcrumbs,
    selectExploreOpen: state => state.exploreOpen,
    selectExploreDate: state => state.exploreDate,
    selectExploreRange: state => state.exploreRange,
    selectLegendInfoOpen: state => state.legendInfoOpen,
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
  setLocale,
  setSelectedAreas,
  setSensorParameter,
  setMetricIndex,
  setMetricData,
  setBreadcrumbs,
  setExploreOpen,
  setExploreDate,
  setExploreRange,
  setLegendInfoOpen,
} = sensorDataSlice.actions;

// useSelector + a selector to read the state
export const {
  selectSensorLocations,
  selectSelectedSensors,
  selectSensorGeojsonData,
  selectClickedSensor,
  selectAverageType,
  selectLocale,
  selectSelectedAreas,
  selectSensorParameter,
  selectMetricIndex,
  selectMetricData,
  selectMetrics,
  selectBreadcrumbs,
  selectExploreOpen,
  selectExploreDate,
  selectExploreRange,
  selectLegendInfoOpen,
} = sensorDataSlice.selectors

