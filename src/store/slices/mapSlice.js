import { createSlice } from "@reduxjs/toolkit";
import { generateQuantileBins } from "../../utils/generateQuantileBins";

// Map display state: the selected base variable + overlays, the tract-level GeoJSON
// those variables are drawn from, and which map panels are open.
export const INITIAL_STATE = {
  storedGeojson: {
    type: "FeatureCollection",
    features: [],
  },
  mapParams: {
    bins: [],
    overlay: "community_areas",
    overlays: ["community_areas"],
  },
  panelState: {
    history: false, // "Explore Over Time" opens from the button by the legend
    info: true,
    key: window.innerWidth > 768,
  },
  use3d: false,
};

export const mapSlice = createSlice({
  name: 'map',
  initialState: INITIAL_STATE,
  reducers: {
    loadDataAndBins: (state, action) => {
      const geojsonData = action.payload.geojsonData;
      const bins = action.payload.bins
        ? action.payload.bins
        : generateQuantileBins(
          geojsonData,
          state.mapParams.colorScale,
          state.mapParams.accessor,
          state.mapParams
        );
      return {
        ...state,
        storedGeojson: geojsonData,
        mapParams: {
          ...state.mapParams,
          bins,
        },
      };
    },
    changeVariable: (state, action) => {
      if (!action.payload?.params) {
        // Clear the selected variable, keeping bins/colors/overlays
        return {
          ...state,
          mapParams: {
            ...INITIAL_STATE.mapParams,
            bins: state.mapParams.bins,
            colorScale: state.mapParams.colorScale,
            overlay: state.mapParams.overlay,
            overlays: state.mapParams.overlays,
          },
        };
      }
      const bins = action.payload.params.bins
        ? action.payload.params.bins
        : generateQuantileBins(
          state.storedGeojson,
          action.payload.params.colorScale || state.mapParams.colorScale,
          { ...state.mapParams, ...action.payload.params }["accessor"],
          action.payload.params
        );
      return {
        ...state,
        mapParams: {
          ...state.mapParams,
          ...action.payload.params,
          overlay: action.payload.params.custom === "aq_grid" ? "aq" : "community_areas",
          bins,
          useCustom: false,
        },
        use3d: false,
      };
    },
    setPanelState: (state, action) => ({
      ...state,
      panelState: {
        ...state.panelState,
        ...action.payload,
      },
    }),
    setMapParams: (state, action) => ({
      ...state,
      mapParams: {
        ...state.mapParams,
        ...action.payload,
      },
    }),
  },
  selectors: {
    selectStoredGeojson: state => state.storedGeojson,
    selectMapParams: state => state.mapParams,
    selectPanelState: state => state.panelState,
    selectUse3d: state => state.use3d,
  },
});

export const {
  loadDataAndBins,
  changeVariable,
  setPanelState,
  setMapParams,
} = mapSlice.actions;

export const {
  selectStoredGeojson,
  selectMapParams,
  selectPanelState,
  selectUse3d,
} = mapSlice.selectors;
