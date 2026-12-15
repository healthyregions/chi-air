// general imports, state
import {useState, useEffect, useRef, useCallback, useMemo} from "react";
import {useDispatch, useSelector} from "react-redux";
import styled from "styled-components";

// deck GL and helper function import
import { MapView, FlyToInterpolator } from "@deck.gl/core";
import {GeoJsonLayer, IconLayer, LineLayer, ScatterplotLayer, TextLayer} from "@deck.gl/layers";
import destination from "@turf/destination";
import { fitBounds } from "@math.gl/web-mercator";
import MapboxGLMap, {Popup} from "react-map-gl";
import { DataFilterExtension, FillStyleExtension } from "@deck.gl/extensions";

// component, action, util, and config import
import MapTooltipContent from "./MapTooltipContent";
import { scaleColor } from "../../utils";
import {
  colors,
  chicagoBounds,
  parsedOverlays,
  pm2_5Ranges
} from "../../config";
import * as SVG from "../../config/svg";
import "mapbox-gl/dist/mapbox-gl.css";
import { useChivesData } from "../../hooks/useChivesData";
import { useChivesWorkerQuery } from "../../hooks/useChivesWorkerQuery";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { useControl, useMap } from "react-map-gl";
import MapOverlayTooltipContent from "./MapOverlayTooltipContent";

import {
  selectFilterValues,
  selectMapParams,
  selectPanelState,
  selectUse3d, setPanelState
} from "../../store/slices/legacyStoreSlice";
import MapMarkerPopup from "./MapMarkerPopup";
import {
  selectClickedSensor, selectSelectedAreas,
  selectSelectedSensors, selectSelectedTimeIndex,
  selectSensorGeojsonData, selectSensorParameter,
  setClickedSensor
} from "../../store/slices/sensorDataSlice";
import {useSearchParams} from "react-router-dom";
import {findSelectedRow, getBoundariesPath, getFeature} from "../VariablePanel/common";
import useMediaQuery from "@mui/material/useMediaQuery";
import {useTranslation} from "react-i18next";

function DeckGLOverlay(props) {
  const overlay = useControl(() => new MapboxOverlay(props));
  overlay?.setProps(props);

  // WORKAROUND: in interleaved mode, deck.gl draws into Mapbox's WebGL canvas, and luma.gl
  // attaches to it with autoResize disabled. Its cached drawing-buffer size is never updated
  // when Mapbox resizes the canvas (window resize, or browser zoom changing devicePixelRatio),
  // so deck computes the wrong CSS-to-device pixel ratio and the layers render scaled/offset
  // from the basemap. Keep luma's size in sync with Mapbox's canvas on every map resize.
  // Still present in deck.gl 9.4 / luma.gl 9.4 - remove once fixed upstream.
  const { current: mapRef } = useMap();
  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map || !overlay) return;

    const syncCanvasSize = () => {
      const canvasContext = overlay._deck?.device?.canvasContext;  // private API, see above
      const canvas = map.getCanvas();
      if (!canvasContext || !canvas) return;
      if (canvasContext.drawingBufferWidth === canvas.width
        && canvasContext.drawingBufferHeight === canvas.height
        && canvasContext.cssWidth === canvas.clientWidth
        && canvasContext.cssHeight === canvas.clientHeight) {
        return;
      }
      // Assign fields directly: setDrawingBufferSize() would also write canvas.width/height,
      // which reallocates (and clears) Mapbox's drawing buffer
      Object.assign(canvasContext, {
        cssWidth: canvas.clientWidth,
        cssHeight: canvas.clientHeight,
        devicePixelWidth: canvas.width,
        devicePixelHeight: canvas.height,
        drawingBufferWidth: canvas.width,
        drawingBufferHeight: canvas.height,
      });
      map.triggerRepaint();
    };

    syncCanvasSize();
    map.on('resize', syncCanvasSize);
    // Initial load / style changes can recreate deck after this effect runs
    map.on('load', syncCanvasSize);
    return () => {
      map.off('resize', syncCanvasSize);
      map.off('load', syncCanvasSize);
    };
  }, [mapRef, overlay]);

  return null;
}

const MAPBOX_ACCESS_TOKEN = process.env.REACT_APP_MAPBOX_TOKEN;


// const getRightMargin = () =>
//   window.innerWidth * 0.15 < 250 ? 260 : window.innerWidth * 0.15 + 10;

// component styling
const MapContainer = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  transition: 250ms all;
  background: ${colors.white};
  overflow: hidden;
  @media (max-width: 600px) {
    div.mapboxgl-ctrl-geocoder {
      display: none;
    }
    width: 100%;
  }
  @media (max-width: 599.98px) {
    /* Fill the space above the DataPanel (see #mainContainer in index.css) */
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    height: auto;
  }
  @media (max-width: 768px) {
    div.mapboxgl-ctrl-bottom-right {
      transform: translateY(-60px);
    }
    div.mapboxgl-ctrl-bottom-left {
      transform: translate(30px, -60px);
    }
  }
`;


const HoverDiv = styled.div`
  background: ${colors.white};
  padding: 20px;
  color: ${colors.black};
  box-shadow: 0px 0px 5px rgba(0, 0, 0, 0.7);
  border-radius: 0 15px 15px 15px;
  h3 {
    margin: 5px 0;
  }
  hr {
    margin: 5px 0;
  }
  max-width: 50ch;
  line-height: 1.5;
  table {
    border-collapse: collapse;
  }
  table tr:nth-of-type(even) {
    background: ${colors.chicagoLightBlue};
  }
  table tr td {
    padding: 2px 0;
  }
  table tr td:nth-of-type(1) {
    padding-right: 10px;
  }
`;

const MapButtonContainer = styled.div`
  position: absolute;
  right: ${({ $infoPanel }) => $infoPanel ? "0.75em" : "0.75em"};
  bottom: 0;
  z-index: 10;
  transition: 250ms all;
  @media (max-width: 1000px) {
    right: ${({ $infoPanel }) => ($infoPanel ? "35%" : "0.75em")};
  }
  @media (max-width: 768px) {
    bottom: 100px;
  }
  @media (max-width: 400px) {
    transform: scale(0.75) translate(20%, 20%);
  }
  @media (max-width: 600px) {
    right: 0.75em;
  }
`;

const NavInlineButtonGroup = styled.div`
  margin-bottom: 10px;
  border-radius: 4px;
  overflow: hidden;
  -moz-box-shadow: 0 0 2px rgba(0, 0, 0, 0.1);
  -webkit-box-shadow: 0 0 2px rgba(0, 0, 0, 0.1);
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.1);
`;

const NavInlineButton = styled.button`
  width: 29px;
  height: 29px;
  padding: 5px;
  display: block;
  fill: rgb(60, 60, 60);
  background-color: ${({ $isActive }) => $isActive ? colors.lightblue : colors.buttongray};
  outline: none;
  border: none;
  transition: 250ms all;
  cursor: pointer;
  :after {
    opacity: ${({ $shareNotification }) => ($shareNotification ? 1 : 0)};
    content: "Map Link Copied to Clipboard!";
    background: ${colors.buttongray};
    -moz-box-shadow: 0 0 2px rgba(0, 0, 0, 0.1);
    -webkit-box-shadow: 0 0 2px rgba(0, 0, 0, 0.1);
    box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.1);
    border-radius: 4px;
    position: absolute;
    transform: translate(-120%, -25%);
    padding: 5px;
    width: 150px;
    pointer-events: none;
    max-width: 50vw;
    transition: 250ms all;
  }
  svg {
    transition: 250ms all;
    transform: ${({ $tilted }) => ($tilted ? "rotate(30deg)" : "none")};
  }
`;

/*const GeocoderContainer = styled.div`
  position: fixed;
  left: 130px;
  top: 7px;
  z-index: 500;
  width: 230px;
  height: 45px;
  @media (max-width: 600px) {
    display: none;
  }
`;*/


function MapSection({ mapRef, handlePanMap: handlePanMapProp = (viewState) => {}, setViewStateFn = () => {}, bounds, geoids = [], showSearch = true, showCustom = false }) {
  const dispatch = useDispatch();
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const { t } = useTranslation('map');
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);

  // Target of the camera flight in progress, if any. Cleared on moveend.
  // Lets the ResizeObserver below restart a flight that a resize interrupted.
  const flyTargetRef = useRef(null);
  const handlePanMap = useCallback((viewState) => {
    handlePanMapProp(viewState);
    // Set after starting the flight: flyTo stops any earlier flight first,
    // and that fires the moveend that clears the previous target.
    flyTargetRef.current = viewState;
  }, [handlePanMapProp]);

  const [searchParams, setSearchParams] = useSearchParams();
  const lon = searchParams.get('lon');
  const lat = searchParams.get('lat');
  const zoom = searchParams.get('z');
  const selectedParameter = useSelector(selectSensorParameter);
  const geojsonData = useSelector(selectSensorGeojsonData);
  const selectedSensors = useSelector(selectSelectedSensors);
  const clickedSensor = useSelector(selectClickedSensor);
  const selectedAreas = useSelector(selectSelectedAreas);

  // fetch pieces of state from store
  const { storedGeojson } = useChivesData();
  const panelState = useSelector(selectPanelState);
  const mapParams = useSelector(selectMapParams);
  const filterValues = useSelector(selectFilterValues);
  const use3d = useSelector(selectUse3d);

  const isSensorOffline = (latest) => {
    return !latest || latest === "None" || latest === "NaN" || Number.isNaN(latest);
  }

  const bins = pm2_5Ranges.map(r => {
    if (selectedParameter === 'nowcast_aqi') {
      return r.aqi_max;
    } else if (selectedParameter === 'clarity_pm25' || selectedParameter === 'mean_pm25') {
      return r.pm25_max;
    } else if (selectedParameter === 'clarity_no2') {
      return r.no2_max;
    } else {
      console.error('Unsupported metric name: ' + selectedParameter)
      return undefined
    }
  });

  // component state elements
  // hover and highlight geographies
  const [hoverInfo, setHoverInfo] = useState({
    x: null,
    y: null,
    object: null,
  });
  const [hoverGeog, /*etHoverGeog*/] = useState(null);
  const [overlayHover, setOverlayHover] = useState({
    x: null,
    y: null,
    object: null,
  });
  const [censorPopupFeature, setCensorPopupFeature] = useState(null);

  // AQ monitoring stations as stickers (similar to ChiVes community stickers)
  /*const [stickers, setStickers] = useState([]);
  useEffect( () => {
    loadStickers('/content/stickers.json').then(s => setStickers(s))
  }, []);
  const mapStickers = useMemo(() =>
    stickers?.map((sticker, index) => (
      <Marker
        key={`marker-${index}`}
        longitude={sticker.long||sticker.longitude}
        latitude={sticker.lat||sticker.latitude}
        anchor="bottom"
        color={sticker.color}
        offset={[7, 8]}
        onClick={e => {
          // If we let the click event propagates to the map, it will immediately close the popup
          // with `closeOnClick: true`
          //e.originalEvent.stopPropagation();
          setPopupInfo(null);
          setPopupInfo(sticker);
        }}
      >
        <MapMarkerPin size={32} imgSrc={sticker?.icon} imgAlt={sticker?.title} />
      </Marker>
    )), [stickers]);*/


  const [popupInfo, setPopupInfo] = useState(null);

  const hoverRef = useRef();
  const hoverCcRef = useRef();
  const viewRef = useRef(null);
  const mapContainerRef = useRef(null);
  // map view location
  const [viewState, setViewState] = useState({
    latitude: +lat || bounds.latitude,
    longitude: +lon || bounds.longitude,
    zoom: +zoom || bounds.zoom,
    bearing: 0,
    pitch: 0,
  });

  const mapIsTilted =
    viewRef.current?.bearing !== 0 || viewRef.current?.pitch !== 0;

  useEffect(() => {
    setViewState(bounds);
    handlePanMap(bounds);
  }, [bounds]); //eslint-disable-line

  const sensorLayers = useMemo(() => [
    new GeoJsonLayer({
    id: "sensors",
    data: {
      ...geojsonData,
      features: geojsonData?.features?.filter(f =>
        !selectedSensors?.includes(f.properties['datasourceId']) && clickedSensor !== f.properties['datasourceId']
      )
    },
    pickable: true,
    stroked: true,
    filled: true,
    extruded: false,
    // TODO: show value on each sensor point
    // getText: f => {
    //   const data = f.properties.metrics?.[selectedParameter]?.data;
    //   const value = findSelectedRow(data, selectedTimeIndex)?.value;
    //   return !value? '' : Number(value)?.toFixed(selectedParameter?.includes('aqi') ? 0 : 1);
    // },
    // pointType: 'circle+text',
    // getTextSize: 12,
    // textFontFamily: 'Lexend',
    getFillColor: (feature) => {
      if (selectedSensors?.length > 0) {
        return [250, 250, 250];
      }
      // Detect loading state, display soft colors while loading
      const data = feature.properties.metrics?.[selectedParameter]?.data;
      if (!data?.length) {
        return [229, 238, 245];
      }
      const latest = findSelectedRow(data, selectedTimeIndex)?.value;
      if (isSensorOffline(latest)) {
        //return [79, 143, 197];
        return [200, 200, 200];
      }

      if (clickedSensor === feature.properties['datasourceId']) {
        return scaleColor(latest, bins, pm2_5Ranges.map(r => r.borderComponents));
      }
      return scaleColor(latest, bins, pm2_5Ranges.map(r => r.colorComponents));
    },
    opacity: selectedSensors?.length > 0 ? 0.15 : .85,
    getPointRadius: 400,
    getLineWidth: 35,
    getLineColor: (feature) => {
      // Detect loading state, display soft colors while loading
      const data = feature.properties.metrics?.[selectedParameter]?.data;
      if (!data?.length) {
        return [79, 143, 197];
      }
      const latest = findSelectedRow(data, selectedTimeIndex)?.value;
      if (isSensorOffline(latest)) {
        return [229, 238, 245];
        //return [68, 68, 68];
      }

      if (clickedSensor === feature.properties['datasourceId']) {
        return scaleColor(latest, bins, pm2_5Ranges.map(r => r.colorComponents));
      }
      return scaleColor(latest, bins, pm2_5Ranges.map(r => r.borderComponents));
    },
    pointRadiusUnits: 'meters',
    visible: true,
    onClick: (feature) => {
      const properties = feature?.object?.properties;
      const id = properties?.['datasourceId'];
      //dispatch(addSensorsToSelection([id]));
      dispatch(setClickedSensor(id));

      // Select the clicked sensor, set the sensor ID as a URL querystring parameter
      id && dispatch(setClickedSensor(id)) && setSearchParams({ location: id });

      // Open the DataPanel, since its contents have updated
      id && dispatch(setPanelState({ info: true }));

      // For mobile, close the Legend & zoom in on the clicked point
      if (!largeScreen) {
        id && dispatch(setPanelState({ key: false }));

        const lon = properties?.['locationLongitude'];
        const lat = properties?.['locationLatitude'];
        const z = 7;
        id && setSearchParams({ lon, lat, z, key: 'sensor' });
      }
    },
    beforeId: "water",
    onHover: (info, event) => setHoverInfo({
      x: null,
      y: null,
      object: {
        popupTitle: "{datasourceId}",
        popupContent: `{"id": "datasourceId"}`
      }
    }),
  }),
  new GeoJsonLayer({
    id: "selected-sensors",
    data: {
      ...geojsonData,
      features: geojsonData?.features?.filter(f =>
        selectedSensors?.includes(f.properties?.datasourceId) && clickedSensor !== f.properties?.datasourceId
      )
    },
    pickable: true,
    stroked: true,
    filled: true,
    extruded: true,
    // TODO: show value on each sensor point
    // getText: f => {
    //   const data = f.properties.metrics?.[selectedParameter]?.data;
    //   const value = findSelectedRow(data, selectedTimeIndex)?.value;
    //   return !value? '' : Number(value)?.toFixed(selectedParameter?.includes('aqi') ? 0 : 1);
    // },
    // pointType: 'circle+text',
    // getTextSize: 12,
    // textFontFamily: 'Lexend',
    getFillColor: (feature) => {
      // Detect loading state, display soft colors while loading
      const data = feature.properties.metrics?.[selectedParameter]?.data;
      if (!data?.length) {
        return [79, 143, 197];
      }
      const latest = findSelectedRow(data, selectedTimeIndex)?.value;
      if (isSensorOffline(latest)) {
        //return [79, 143, 197];
        return [100, 100, 100];
      }

      if (clickedSensor === feature.properties['datasourceId']) {
        return scaleColor(latest, bins, pm2_5Ranges.map(r => r.borderComponents));
      }
      return scaleColor(latest, bins, pm2_5Ranges.map(r => r.colorComponents));
    },
    opacity: 0.85,
    getPointRadius: 400,
    getLineWidth: 35,
    getLineColor: (feature) => {
      // Detect loading state, display soft colors while loading
      const data = feature.properties.metrics?.[selectedParameter]?.data;
      if (!data?.length) {
        return [229, 238, 245];
      }
      const latest = findSelectedRow(data, selectedTimeIndex)?.value;
      if (isSensorOffline(latest)) {
        //return [229, 238, 245];
        //return [68, 68, 68];
        return [200, 200, 200];
      }

      if (clickedSensor === feature.properties['datasourceId']) {
        return scaleColor(latest, bins, pm2_5Ranges.map(r => r.colorComponents));
      }
      return scaleColor(latest, bins, pm2_5Ranges.map(r => r.borderComponents));
    },
    pointRadiusUnits: 'meters',
    visible: true,
    onClick: (feature) => {
      const id = feature?.object?.properties?.['datasourceId'];
      //dispatch(removeSensorsFromSelection([id]));
      dispatch(setClickedSensor(id));
      id && dispatch(setClickedSensor(id)) && setSearchParams({ location: id });
    },
    beforeId: "water",
    onHover: (info, event) => {setHoverInfo({x:null, y:null, object:{
        popupTitle: "{datasourceId}",
        popupContent: `{"id": "datasourceId"}`
      }})}
  }),
  new GeoJsonLayer({
    id: "clicked-sensor",
    data: {
      ...geojsonData,
      // Empty until the clicked sensor's feature is loaded (e.g. right after a ?location= link switches networks)
      features: clickedSensor ? [
        geojsonData?.features?.find(f =>
          f.properties['datasourceId'] && f.properties['datasourceId'] === clickedSensor)
      ].filter(Boolean) : []
    },
    pickable: true,
    stroked: true,
    filled: true,
    extruded: false,
    // TODO: show value on each sensor point
    // getText: f => {
    //   const data = f.properties.metrics?.[selectedParameter]?.data;
    //   const value = findSelectedRow(data, selectedTimeIndex)?.value;
    //   return !value? '' : Number(value)?.toFixed(selectedParameter?.includes('aqi') ? 0 : 1);
    // },
    // pointType: 'circle+text',
    // getTextSize: 12,
    // textFontFamily: 'Lexend',
    getFillColor: (feature) => {
      // Detect loading state, display soft colors while loading
      const data = feature.properties.metrics?.[selectedParameter]?.data;
      if (!data?.length) {
        return [79, 143, 197];
      }
      const latest = findSelectedRow(data, selectedTimeIndex)?.value;
      if (isSensorOffline(latest)) {
        return [200, 200, 200];
      }

      if (clickedSensor === feature.properties['datasourceId']) {
        return scaleColor(latest, bins, pm2_5Ranges.map(r => r.colorComponents));
      }
      return scaleColor(latest, bins, pm2_5Ranges.map(r => r.borderComponents));
    },
    opacity: 0.85,
    getPointRadius: 400,
    getLineWidth: 100,
    getLineColor: (feature) => {
      // Detect loading state, display soft colors while loading
      const data = feature.properties.metrics?.[selectedParameter]?.data;
      if (!data?.length) {
        return [229, 238, 245];
      }
      const latest = findSelectedRow(data, selectedTimeIndex)?.value;
      if (isSensorOffline(latest)) {
        return [100,100,100];
      }

      if (clickedSensor === feature.properties['datasourceId']) {
        return scaleColor(latest, bins, pm2_5Ranges.map(r => r.borderComponents));
      }
      return scaleColor(latest, bins, pm2_5Ranges.map(r => r.colorComponents));
    },
    pointRadiusUnits: 'meters',
    visible: true,
    onClick: (feature) => {
      const id = feature?.object?.properties?.['datasourceId'];
      //dispatch(removeSensorsFromSelection([id]));
      dispatch(setClickedSensor(id));
      id && dispatch(setClickedSensor(id)) && setSearchParams({ location: id });
    },
    beforeId: "water",
    onHover: (info, event) => {setHoverInfo({x:null, y:null, object:{
        popupTitle: "{datasourceId}",
        popupContent: `{"id": "datasourceId"}`
      }})}
  }),
  ], [dispatch, selectedTimeIndex, clickedSensor, geojsonData, selectedSensors, setSearchParams, selectedParameter, bins, largeScreen]);

  useEffect(() => {
    setViewStateFn(setViewState);
  }, []); //eslint-disable-line

  useEffect(() => {
    mapContainerRef.current.addEventListener("contextmenu", (event) => {
      event.preventDefault();
    });
  }, []);

  // Mapbox only resizes its canvas on window resize, but on mobile the map
  // container also changes height when the DataPanel opens/closes beside it.
  // Keep the same geographic center across the resize, so opening/closing
  // the panel doesn't shift what the user is looking at. Skip that while the
  // camera is animating (e.g. flying to a clicked sensor, which also opens the
  // panel): setCenter would cancel the animation.
  useEffect(() => {
    let refly;
    const observer = new ResizeObserver(() => {
      const map = mapRef?.current;
      if (!map) return;
      if (map.isMoving()) {
        map.resize();
        // flyTo keeps aiming at the screen point that was the center when it
        // started, so a resize mid-flight lands the target off-center. Once
        // the resizing settles, restart the flight toward the same target.
        clearTimeout(refly);
        refly = setTimeout(() => {
          if (flyTargetRef.current && mapRef?.current?.isMoving()) {
            handlePanMap(flyTargetRef.current);
          }
        }, 50);
        return;
      }
      const center = map.getCenter();
      map.resize();
      map.setCenter(center);
    });
    observer.observe(mapContainerRef.current);
    return () => {
      clearTimeout(refly);
      observer.disconnect();
    };
  }, [mapRef, handlePanMap]);

  useEffect(() => {
    let handler = (e) => {
      if (hoverRef.current && !hoverRef.current.contains(e.target)) {
        setHoverInfo({ x: null, y: null, object: null });
      }
    };
    document.addEventListener("mousedown", handler);
  });
  const GetMapView = useCallback(() => {
    try {
      const currView = viewRef.current;
      return currView || { ...viewState };
    } catch {
      return { ...viewState };
    }
  }, [viewState, viewRef]);

  const deckRef = useRef({
    deck: {
      viewState: {
        MapView: {
          ...viewState,
        },
      },
    },
  });
  const { queryViewport } = useChivesWorkerQuery(deckRef);

  const handleMapClick = ({ x, y, object }, overlay) => {
    if (overlay?.popupContent) {
      // Overlay point was clicked - show overlay popup, hide census tract popup
      //setHoverGeog(null);
      //setHoverInfo({ x: null, y: null, object: null });
      setOverlayHover({x, y, object: object.properties, overlay: overlay});
    } else if (object?.properties?.geoid) {
      // Non-point map section was clicked - hide overlay popup, show census tract popup
      setOverlayHover({ x: null, y: null, object: null, overlay: null });
      //setHoverGeog(object.properties.geoid);
      //setHoverInfo({x, y, object: object.properties});
    } else if (!object?.properties) {
      // User clicked outside of the visualized map area - hide all popups
      setOverlayHover({ x: null, y: null, object: null, overlay: null });
      //setHoverGeog(null);
      //setHoverInfo({ x: null, y: null, object: null });
    }
  };

  const handleGeolocate = async () => {
    navigator.geolocation.getCurrentPosition((position) => {
      const currMapView = GetMapView();
      handlePanMap({
        ...currMapView,
        longitude: position.coords.longitude,
        latitude: position.coords.latitude,
        zoom: 14,
      });
    });
  };

  const handleZoom = (zoom) => {
    const currMapView = GetMapView();
    handlePanMap({
      ...currMapView,
      zoom: currMapView.zoom + zoom,
    });
  };
  const handleTilt = () => {
    const currMapView = GetMapView();
    handlePanMap({
      ...currMapView,
      pitch: 45,
      transitionDuration: 250,
      transitionInterpolator: new FlyToInterpolator(),
    });
  };

  const resetTilt = () => {
    const currMapView = GetMapView();
    handlePanMap({
      ...currMapView,
      bearing: 0,
      pitch: 0,
      transitionDuration: 250,
      transitionInterpolator: new FlyToInterpolator(),
    });
  };

  const handleGeocoder = useCallback((location) => {
    if (location.center !== undefined) {
      let center = location.center;
      let zoom = 12.5;

      if (location.bbox) {
        let bounds = fitBounds({
          width: window.innerWidth,
          height: window.innerHeight,
          bounds: [
            [location.bbox[0], location.bbox[1]],
            [location.bbox[2], location.bbox[3]],
          ],
        });
        center = [bounds.longitude, bounds.latitude];
        zoom = bounds.zoom * 0.9;
      }

      handlePanMap({
        longitude: center[0],
        latitude: center[1],
        zoom: zoom,
        bearing: 0,
        pitch: 0,
      });
    }
  }, [handlePanMap]);

  const COLOR_SCALE = useCallback((x) =>
    scaleColor(x, mapParams.bins, mapParams.colorScale), [mapParams.colorScale, mapParams.bins]);

  const isVisible = (feature, filters) => {
    for (const property in filters) {
      if (typeof filters[property][0] === "string") {
        if (!filters[property].includes(feature.properties[property]))
          return false;
      } else {
        if (
          feature.properties[property] < filters[property][0] ||
          feature.properties[property] > filters[property][1]
        )
          return false;
        }
      }
      return true;
    };

  const DISPLACEMENT_COLOR_SCALE = useMemo(() => ({
    // Displacement Pressure
    '0': [225,225,225],
    'vulnerable, prices not rising': [252,146,114],
    'vulnerable, prices rising':  [222,45,38]
  }), []);

  const mapAlphaFunc = useCallback((feature, color) => {
    const variableName = mapParams.variableName?.toLowerCase();
    switch (true) {
      // example of putting a legend on for a variable
      case variableName.toLowerCase().includes("displacement index"):
        const indexKey = String(feature.properties["HPRICETIER"]).toLowerCase();
        return (
          DISPLACEMENT_COLOR_SCALE[indexKey] || [
            0, 0, 0,
          ]
        );
      case variableName.includes("redlining"):
        const REDLINING_COLOR_SCALE = {
          A: [115, 169, 77],
          B: [52, 172, 198],
          C: [219, 207, 0],
          D: [226, 77, 90],
        };
        return (
          REDLINING_COLOR_SCALE[
            feature.properties["primary_grade_4levels"]
            ] || [0, 0, 0]
        );
      default:
        return color;
    }
  }, [DISPLACEMENT_COLOR_SCALE, mapParams.variableName]);

  const baseLayers = useMemo(() => ([
    new GeoJsonLayer({
      id: "highlighted-geoids",
      data: storedGeojson,
      pickable: false,
      stroked: true,
      filled: true,
      extruded: false,
      getFillColor: [232, 63, 111],
      getLineColor: [0, 0, 0, 120],
      getLineWidth: 1,
      lineWidthMaxPixels: 1,
      lineWidthMinPixels: 1,
      opacity: 0.5,
      getFilterValue: (d) => (geoids.includes(+d.properties.geoid) ? 1 : 0),
      visible: geoids.length === 0 && !mapParams.useCustom,
      filterRange: [1, 1],
      extensions: [new DataFilterExtension({ filterSize: 1 })],
      updateTriggers: {
        getFilterValue: JSON.stringify(geoids),
        visible: [geoids.length, mapParams.useCustom],
      },
      transitions: {
        getFillColor: 250,
      },
      beforeId: "water",
    }),
    new GeoJsonLayer({
      id: "choropleth",
      data: storedGeojson,
      pickable: true,
      stroked: false,
      filled: true,
      extruded: false,
      getFillColor: (feature) => {
        if (geoids) {
          if (geoids.includes(+feature.properties.geoid)) {
            return [232, 63, 111];
          }
        }
        const val = feature?.properties[mapParams.accessor];
        if ([null, undefined].includes(val)) {
          return [0, 0, 0, 0];
        } else {
          return mapAlphaFunc(feature, COLOR_SCALE(val));
        }
      },
      opacity: 1,
      onClick: handleMapClick,
      getFilterValue: (d) => (isVisible(d, filterValues) ? 1 : 0),
      filterRange: [1, 1],
      extensions: [new DataFilterExtension({ filterSize: 1 })],
      visible: geoids.length === 0 && !mapParams.useCustom,
      updateTriggers: {
        getFillColor: [
          storedGeojson.type,
          mapParams.variableName,
          mapParams.bins,
          mapParams.colorScale,
          JSON.stringify(geoids),
        ],
        visible: [geoids.length, mapParams.useCustom],
        getFilterValue: filterValues,
      },
      transitions: {
        getFillColor: 250,
      },
      beforeId: "water",
    }),

    new GeoJsonLayer({
      id: "highlightLayer",
      data: storedGeojson,
      opacity: 0.8,
      material: false,
      pickable: false,
      stroked: true,
      filled: true,
      lineWidthScale: 5,
      getLineColor: (d) =>
        d.properties.geoid === hoverGeog
          ? [65, 182, 230, 255]
          : [100, 100, 100, 0],
      getFillColor: (d) =>
        d.properties.geoid === hoverGeog
          ? [65, 182, 230, 120]
          : [65, 182, 230, 0],
      getLineWidth: 1,
      lineWidthMinPixels: 3,
      visible: geoids.length === 0 && !mapParams.useCustom,
      updateTriggers: {
        getLineColor: [hoverGeog],
        getFillColor: [hoverGeog],
        visible: [geoids.length, mapParams.useCustom],
      },
      transitions: {
        getLineColor: 250,
        getFillColor: 250,
      },
    }),
    new GeoJsonLayer({
      id: "parks",
      data: `${process.env.PUBLIC_URL}/geojson/parks.geojson`,
      pickable: false,
      stroked: false,
      filled: true,
      extruded: false,
      getFillColor: [0, 0, 0, 120],
      opacity: 1,
      fillPatternAtlas: `${process.env.PUBLIC_URL}/icons/park-pattern.png`,
      fillPatternMapping: {
        dot: {
          x: 0,
          y: 0,
          width: 128,
          height: 128,
          mask: true,
        },
      },
      getFillPattern: (f) => "dot",
      getFillPatternScale: (19 - GetMapView().zoom) / 8,
      getFillPatternOffset: [0, 0],
      extensions: [new FillStyleExtension({ pattern: true })],
      beforeId: "water",
    }),
  ]), [COLOR_SCALE, GetMapView, filterValues, geoids, hoverGeog, mapAlphaFunc, mapParams.accessor, mapParams.bins, mapParams.colorScale, mapParams.useCustom, mapParams.variableName, storedGeojson]);

  // Layers parsed from newer pattern for storing Data Overlays
  // See https://github.com/healthyregions/chicago-environment-explorer/issues/168
  const overlayLayers = useMemo(() => parsedOverlays
      .filter(({ id }) => id !== 'aq-monitoring-sites' && mapParams.overlays.includes(id))
      .map((parsedOverlay) => {
    const colors = JSON.parse(parsedOverlay?.fillColor);
    return new GeoJsonLayer({
      // Accounting
      id: parsedOverlay?.id,
      data: parsedOverlay?.data,

      // Behavior
      pickable: parsedOverlay?.geometryType === 'point',    // TODO: point data should be clickable (optionally?)

      // Look & Feel
      opacity: (JSON.stringify(colors) === JSON.stringify([0,0,0,0]) || JSON.stringify(colors) === JSON.stringify([0,0,0])) ? 1.0 : 0.8,
      material: false,
      stroked: !!parsedOverlay?.lineColor,
      filled: !!parsedOverlay?.fillColor,
      extruded: parsedOverlay?.geometryType === 'point',
      getElevation: 20,
      //getPosition: (d) => [d.x_coordinate, d.y_coordinate],
      //getText: f => f.properties[parsedOverlay.symbolProp],
      getFillColor: Array.isArray(colors) ? colors : (feature) => {
        // If single color, use that color
        // If mapping of colors, choose color based on symbolProp
        const { symbolProp } = parsedOverlay;
        const symbolKey = feature?.properties[symbolProp];

        if (typeof symbolKey === 'object' && symbolKey?.sort) {
          // Treat as array of strings
          const key = symbolKey?.sort()?.join(" & ");
          return colors[key];
        } else if (typeof symbolKey === 'object') {
          // Treat as a mapping of strings
          console.error('ERROR: Currently unsupported - please use an array of strings for your symbol instead');
        }

        return colors?.[symbolKey];
      },

      lineWidthScale: 1,
      lineWidthMinPixels: 1,
      lineWidthMaxPixels: 4,

      getLineWidth: 1,
      getLineColor: Number(parsedOverlay?.lineColor) || [0,0,0,255],

      getPointRadius: 4,
      getTextSize: 12,
      pointRadiusUnits: 'pixels',
      pointType: 'circle',
      onClick: (feature) => handleMapClick(feature, parsedOverlay),

      // Visibility
      visible: mapParams?.overlays?.includes(parsedOverlay?.id),
      updateTriggers: {
        visible: [mapParams?.overlay, mapParams?.overlays],
      },
      beforeId: "state-label",
    })
  }), [mapParams.overlays, mapParams.overlay]);

  useEffect(() => {
    const location = searchParams.get('location');
    location && !clickedSensor && dispatch(setClickedSensor(location));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lon && lat) {
      const center = [+lon, +lat];
      handleGeocoder({
        center,
      });
    }
  }, [handleGeocoder, searchParams, lat, lon]);

  useEffect(() => {
    if (use3d) {
      handleTilt();
    } else {
      resetTilt();
    } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3d]);

  const view = new MapView({ repeat: true });

  const getPointTooltip = ({object}) => {
    return object && (object.title) &&
        (`${object.title} (${object.owner})\n` +
            (`${object.address}\n`) +
            (`${t('markerPopup.monitorsFor', { monitors: object.monitors.join(', ') })}\n`));
  }

  // Searched address: a pin with a 0.5 mi circle around it (Figma v3.2 "Address selected").
  // The circle sits under the sensors; the pin, radius line and label sit above them.
  const geocoderLayers = useMemo(() => {
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');
    const key = searchParams.get('key');
    if (!lat || !lon || key) { return { under: [], over: [] }; }

    const center = [+lon, +lat];
    const radiusMiles = 0.5;
    const edge = destination(center, radiusMiles, 120, { units: 'miles' }).geometry.coordinates;
    const middle = destination(center, radiusMiles / 2, 120, { units: 'miles' }).geometry.coordinates;

    const radiusLayer = new ScatterplotLayer({
      id: 'geocoder-radius',
      data: [{ coordinates: center }],
      getPosition: d => d.coordinates,
      getRadius: radiusMiles * 1609.344,
      radiusUnits: 'meters',
      getFillColor: [65, 182, 230, 64],
      stroked: false,
    });

    const radiusLineLayer = new LineLayer({
      id: 'geocoder-radius-line',
      data: [{ from: center, to: edge }],
      getSourcePosition: d => d.from,
      getTargetPosition: d => d.to,
      getColor: [0, 88, 153, 255],
      getWidth: 1.5,
      widthUnits: 'pixels',
    });

    const radiusLabelLayer = new TextLayer({
      id: 'geocoder-radius-label',
      data: [{ position: middle, text: `${radiusMiles} mi` }],
      getPosition: d => d.position,
      getText: d => d.text,
      getAngle: -30,
      getAlignmentBaseline: 'bottom',
      getPixelOffset: [4, -2],
      getSize: 18,
      getColor: [0, 88, 153, 255],
      fontFamily: 'Lexend, sans-serif',
      fontWeight: 500,
      characterSet: 'auto',
    });

    const iconLayer = new IconLayer({
      id: 'geocoder-icon',
      data: [{ coordinates: center }],
      getPosition: d => d.coordinates,
      getPixelOffset: [0, -7],
      getColor: d => [0, 88, 153, 255],
      getIcon: d => ({
        url: '/icons/chiair/geocoder-pin.svg',
        width: 128,
        height: 128,
        mask: true
      }),
      getSize: 40,
      pickable: true
    });
    return { under: [radiusLayer], over: [radiusLineLayer, radiusLabelLayer, iconLayer] };
  }, [searchParams]);


  const [selectedAreaLayers, setSelectedAreaLayers] = useState([]);
  useEffect(() => {
    const lon = searchParams.get('lon');
    const lat = searchParams.get('lat');
    const key = searchParams.get('key');
    // Clear the outline when the selection changes to an address or nothing
    if (!lat || !lon || !key) { setSelectedAreaLayers([]); return; }

    const name = selectedAreas[key]?.find(() => true);
    fetch(getBoundariesPath(key)).then(async resp => {
      const boundaries = await resp.json();
      const feature = getFeature(boundaries, name, key);

      const selectedArea = feature ? [new GeoJsonLayer({
        id: 'selected-areas',
        data: { type: "FeatureCollection", features: [feature] },
        getFillColor: [65, 182, 230, 64],
        getLineColor: [65, 182, 230, 255],
        getLineWidth: 1.5,
        lineWidthUnits: 'pixels',
      })] : [];
      setSelectedAreaLayers(selectedArea);
    })
  }, [searchParams, selectedAreas]);


  //const clickableOverlays = overlayLayers?.filter((layer) => layer?.pickable);
  //const backgroundOverlays = overlayLayers?.filter((layer) => !layer?.pickable);
  const allLayers = useMemo(() => {
    // The selected area / address circle is drawn under the sensors so the dots stay readable (Figma v3.2)
    const layers = [...baseLayers, ...overlayLayers, ...selectedAreaLayers, ...geocoderLayers.under, ...sensorLayers, ...geocoderLayers.over];
    if (mapParams?.overlays?.includes('aq-monitoring-sites')) {
      layers.push(
        new IconLayer({
          id: 'aq-monitoring-sites',
          data: '/content/stickers.json',
          getPosition: d => [d.long, d.lat],
          getPixelOffset: [6, 0],
          getColor: d => d.color,
          getIcon: () => ({
            url: '/icons/stickers/noun-flag.svg',
            width: 128,
            height: 128,
            mask: true
          }),
          sizeScale: 25,
          pickable: true
        })
      );
    }
    return layers;
  }, [baseLayers, overlayLayers, sensorLayers, geocoderLayers, selectedAreaLayers, mapParams?.overlays]);


  return (
    <MapContainer ref={mapContainerRef}>
      <MapboxGLMap
        ref={mapRef}
        mapStyle={
          "mapbox://styles/herop-lab/cloho6j71001s01ns3fna60uj"
        }
        preserveDrawingBuffer={true}
        preventStyleDiffing={true}
        mapboxAccessToken={MAPBOX_ACCESS_TOKEN}
        // react-map-gl 7.0.x supplies its default onError via Map.defaultProps, which React 19 ignores.
        // Without this, a map init failure (missing token, no WebGL) throws "props.onError is not a function".
        onError={(e) => console.error(e.error)}
        initialViewState={viewState}
        controller={{
          dragRotate: true,
          dragPan: true,
          doubleClickZoom: true,
          touchZoom: true,
          touchRotate: true,
          keyboard: true,
          scrollZoom: true,
          inertia: 100,
        }}
        views={view}
        pickingRadius={20}
        onMove={(e) => {
          queryViewport({
            ...(e?.viewState || {}),
            width: window.innerWidth,
            height: window.innerHeight,
          });
          viewRef.current = e.viewState;
          overlayHover.object &&
            handleMapClick({ x: null, y: null, object: null }, null);
          setCensorPopupFeature(null)
        }}
        onLoad={() => {
          // Fit Chicago to the map's real size (on mobile, the area above the
          // DataPanel), unless the URL already specifies a position.
          if (!(lat && lon) && !zoom) {
            mapRef?.current?.fitBounds(chicagoBounds, { duration: 0 });
          }
        }}
        onMoveEnd={() => { flyTargetRef.current = null; }}
        onViewportLoad={(e) => {
          queryViewport({
            ...(e?.viewState || {}),
            width: window.innerWidth,
            height: window.innerHeight,
          });
        }}
      >
        {/*{mapParams.overlays.includes('aq-monitoring-sites') && mapStickers}*/}
        {popupInfo && (
          <Popup
            anchor="top"
            className="sticker-marker-popup"
            closeOnClick={false}
            closeOnMove={true}
            maxWidth={'45vw'}
            longitude={Number(popupInfo.long||popupInfo.longitude)}
            latitude={Number(popupInfo.lat||popupInfo.latitude)}
            onClose={() => setPopupInfo(null)}
          >
            <MapMarkerPopup sticker={popupInfo} />
          </Popup>
        )}
        <DeckGLOverlay
          interleaved={true}
          width={"100%"}
          height={"100%"}
          layers={allLayers}
          onClick={handleMapClick}
          getTooltip={getPointTooltip}
        />
      </MapboxGLMap>
      {!geoids.length && (
        <MapButtonContainer $infoPanel={panelState.info}>
          <NavInlineButtonGroup>
            <NavInlineButton
              title={t('mapControls.geolocate')}
              id="geolocate"
              onClick={() => handleGeolocate()}
            >
              {SVG.locate}
            </NavInlineButton>
          </NavInlineButtonGroup>

          <NavInlineButtonGroup>
            <NavInlineButton
              title={t('mapControls.zoomIn')}
              id="zoomIn"
              onClick={() => handleZoom(0.5)}
            >
              {SVG.plus}
            </NavInlineButton>
            <NavInlineButton
              title={t('mapControls.zoomOut')}
              id="zoomOut"
              onClick={() => handleZoom(-0.5)}
            >
              {SVG.minus}
            </NavInlineButton>
            <NavInlineButton
              title={t('mapControls.resetTilt')}
              id="resetTilt"
              $tilted={mapIsTilted}
              onClick={() => resetTilt()}
            >
              {SVG.compass}
            </NavInlineButton>
          </NavInlineButtonGroup>
        </MapButtonContainer>
      )}
      {/*!geoids.length && showSearch && (
        <GeocoderContainer>
          <Geocoder
            id="Geocoder"
            placeholder={t('geocoder.placeholder')}
            API_KEY={MAPBOX_ACCESS_TOKEN}
            onChange={handleGeocoder}
            height={36}
            style={{color:"red", borderColor:"green"}}
          />
        </GeocoderContainer>
      )*/}

      {hoverInfo.object && (
        <HoverDiv
          style={{
            position: "absolute",
            zIndex: 1,
            left: hoverInfo.x,
            top: hoverInfo.y,
          }}
          ref={hoverRef}
        >
          <MapTooltipContent content={hoverInfo.object} showCustom={showCustom} />
        </HoverDiv>
      )}
      {
        overlayHover.object &&
          <HoverDiv
              style={{
                position: "absolute",
                zIndex: 1,
                left: overlayHover.x,
                top: overlayHover.y,
              }}
              ref={hoverCcRef}
          >
           <MapOverlayTooltipContent content={overlayHover.object} overlay={overlayHover.overlay} />
          </HoverDiv>
      }
      {
        censorPopupFeature &&
          <HoverDiv
              style={{
                position: "absolute",
                zIndex: 1,
                left: censorPopupFeature.x,
                top: censorPopupFeature.y,
              }}
              ref={hoverCcRef}
          >
           <h3>{censorPopupFeature.object.properties.name}</h3>
           <ul>
            {Object.keys(censorPopupFeature.object.properties).map((key) => {
              const value = censorPopupFeature.object.properties[key];
              if (typeof value === 'object' && value?.sort) {
                return (
                  <div key={`sensor-popup-${key}`}>
                    {t('sensorPopup.arraysUnsupported', { key })}
                  </div>
                );
              } else if (typeof value === 'object' && !value?.sort) {
                return (<div key={`sensor-popup-${key}`}>{t('sensorPopup.objectsUnsupported', { key })}</div>);
              }
              return <li key={`sensor-popup-${key}`}>{key}: {value}</li>
            })}
           </ul>
          </HoverDiv>
      }
    </MapContainer>
  );
}

export default MapSection;
