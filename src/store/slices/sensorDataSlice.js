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
    selectSelectedTimeIndex: state => state.selectedTimeIndex,
    selectSensorLocations: state => state.locations,
    selectSelectedSensors: state => state.selectedSensors,
    selectSensorGeojsonData: state => state.geojsonData,
    selectClickedSensor: state => state.clickedSensor,
    selectAverageType: state => state.averageType,
    selectSelectedAreas: state => state.selectedAreas,
    selectSensorParameter: state => state.selectedParameter,
    selectMetricIndex: state => state.metrics?.[state.selectedParameter]?.index,
    selectMetricData: state => state.metrics?.[state.selectedParameter]?.data,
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
  setMetricIndex,
  setMetricData,
  setBreadcrumbs,
  setLegendInfoOpen,
  setSelectedTimeIndex,
  setIsLoading,
} = sensorDataSlice.actions;

// useSelector + a selector to read the state
export const {
  selectSensorLocations,
  selectSelectedSensors,
  selectSensorGeojsonData,
  selectClickedSensor,
  selectAverageType,
  selectSelectedAreas,
  selectSensorParameter,
  selectMetricIndex,
  selectMetricData,
  selectMetrics,
  selectBreadcrumbs,
  selectLegendInfoOpen,
  selectSelectedTimeIndex,
  selectIsLoading,
} = sensorDataSlice.selectors

