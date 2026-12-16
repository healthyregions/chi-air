// This components formats the data for the selected geography
// and displays it in the right side panel.

// Import main libraries
import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';

// Import helper libraries
import styled from 'styled-components';
import {selectMapParams, selectPanelState, setMapParams, setPanelState} from '../../store/slices/legacyStoreSlice';
import {INITIAL_STATE} from '../../constants/defaults';
import {colors} from '../../config';
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  selectBreadcrumbs,
  setBreadcrumbs as setBreadcrumbsAction,
  selectClickedSensor,
  selectSelectedAreas,
  selectSelectedSensors,
  selectSensorLocations,
  selectSensorParameter,
  setClickedSensor,
  setSelectedAreas,
  setSelectedSensors,
  selectSensorGeojsonData,
  setSensorParameter,
  setLegendInfoOpen,
  selectLegendInfoOpen,
  selectSensorNetwork,
  setSensorNetwork,
  selectAverageType,
  setAverageType,
  selectSelectedTimeIndex,
  setSelectedTimeIndex,
} from "../../store/slices/sensorDataSlice";
import {SENSOR_NETWORKS} from "../../config/sensorNetworks";
import {NavLink, useNavigate, useSearchParams} from "react-router-dom";
import Tooltip from "@mui/material/Tooltip";
import {LastUpdatedDisplay} from "../VariablePanel/LastUpdatedDisplay";
import {MapLayersPanel} from "../VariablePanel/Panels/MapLayersPanel";
import {ClickedSensorPanel} from "../VariablePanel/Panels/ClickedSensorPanel";
import {SelectedAreaPanel} from "../VariablePanel/Panels/SelectedAreaPanel";
import {getParamDisplayName, isLatestTimeIndex, LButton, useSelectorAsState, locales} from "../VariablePanel/common";
import {ColorCodingAQPanel} from "../VariablePanel/Panels/ColorCodingAQPanel";
import {Geocoder} from "./Geocoder";
import FormControl from "@mui/material/FormControl";
import {DesignSelect} from "../VariablePanel/DesignSelect";
import MenuItem from "@mui/material/MenuItem";
import {useTranslation} from "react-i18next";
import {MdHome, MdOutlineInfo, MdOutlineLayers, MdOutlineRestartAlt} from "react-icons/md";
import {NavDropdown} from "../Layout/NavDropdown";

/* position: ${({ $large }) => $large ? 'fixed' : 'absolute'}; */
// On large screens the panel floats over the map. On mobile it sits in the
// #mainContainer flex column below the map, so the map shrinks to fit above it.
const DataPanelContainer = styled.div`
    position: ${({ $large }) => $large ? 'fixed' : 'relative'};
    width: ${({ $large }) => $large ? '426px' : '100%'};
    box-sizing: ${({ $large }) => $large ? 'content-box' : 'border-box'};
    top: ${({ $large }) => $large ? '2rem' : ''};
    right: ${({ $large }) => $large ? '2rem' : ''};
    z-index: ${({ $large }) => $large ? 5 : 51};
    display: ${({ $large, $otherPanels, $dataLength }) => $large ? (($otherPanels || $dataLength === 0) ? 'none' : 'initial') : 'flex'};
    flex-direction: column;
    flex: 0 0 auto;
    max-height: ${({ $large, $open }) => $large ? '' : ($open ? '60dvh' : '0')};

    transition:250ms all;
    transform: ${({ $large, $open }) => $open || !$large ? 'none' : 'translateX(calc(100% + 4.5rem))'};

    padding: ${({ $large, $open }) => $large ? '32px 36px' : ($open ? '2em 1rem' : '0 1rem')};

  // .data-panel-content {
  //   min-height: 0;
  //   overflow-y: ${({ $large }) => $large ? 'visible' : 'auto'};
  // }
    background: linear-gradient(180deg, #e3f4fb 0%, #ffffff 80%);
    border: ${({ $large }) => $large ? '1px solid rgba(65, 182, 230, 1)' : ''};
    border-top: ${({ $large }) => $large ? '' : '1px solid rgba(65, 182, 230, 1)'};
    border-radius: ${({ $large }) => $large ? '8px' : ''};
    
  // Main panel toggle. Desktop (Figma v3.2): layers icon in a 36px circle on the panel's edge.
  // Mobile: grip handle at the top of the bottom sheet.
  button#showHideRight {
    position:absolute;
    box-sizing: border-box;
    right: ${({ $large, $open }) => $open ? ($large ? 'calc(100% - 18px)' : '') : 'calc(100% + 60px)'};
    top: ${({ $large, $open }) => $large ? '31px' : $open ? '-20px' : '-50px' };
    left: ${({ $large }) => $large ? '' : '45vw'};
    width: ${({ $large }) => $large ? '36px' : '3em'};
    height: ${({ $large }) => $large ? '36px' : '3em'};
    display: flex;
    align-items: center;
    justify-content: center;
    padding:0;
    margin:0;
    background-color: ${colors.white};
    color: #005899;
    box-shadow: ${({ $large }) => $large ? '2px 2px 4px 0px #1e1e1e0d' : `2px 0 2px ${colors.gray}44`};
    border: 1px solid ${({ $large }) => $large ? '#41B6E6' : colors.chicagoBlue};
    border-radius: 50%;
    cursor: pointer;
    transition:500ms all;
    svg.grip {
      width:15px;
      height:15px;
      fill:${colors.gray};
    }
  }
`;

// Panel text colors (Figma v3.2)
const TEXT_COLOR = '#444444';
const BRAND_DARK_BLUE = '#005899';

const PanelRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 1rem;
`;

const DropdownHeader = styled.label`
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 11px;
    font-size: 16px;
    font-weight: 400;
    font-family: Space Grotesk, sans-serif;
    color: ${TEXT_COLOR};
    white-space: nowrap;
`;

// Top-of-panel links: "Homepage", "Reset Map", "+ Community Context"
const PanelLink = styled(LButton)`
    padding: 0;
    min-width: 0;
    gap: 5px;
    font-size: 16px;
    font-weight: 500;
    line-height: normal;
    // Translated labels move to their own line instead of breaking mid-label
    white-space: nowrap;
    &.Mui-disabled {
        color: ${TEXT_COLOR}80;
    }
    &:hover {
        background: transparent;
        text-decoration: none;
    }
`;

const PanelDivider = styled.hr`
    border: 0;
    border-top: 1px solid ${TEXT_COLOR}40;
    margin: 30px 0 25px;
`;


// Boundary overlays the area dropdowns switch between; Reset Map puts back the default one
const BOUNDARY_OVERLAYS = ['community_areas', 'zip_codes', 'wards'];
const DEFAULT_BOUNDARY_OVERLAYS = INITIAL_STATE.mapParams.overlays.filter(o => BOUNDARY_OVERLAYS.includes(o));

// DataPanel Function Component
const DataPanel = ({ mapRef, onResetView = () => {} }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const { t, i18n } = useTranslation('map');

  // Legacy map controls
  const panelState = useSelector(selectPanelState);
  const legendInfoOpen = useSelector(selectLegendInfoOpen);
  const mapParams = useSelector(selectMapParams);

  // New sensor data
  const selectedSensors = useSelector(selectSelectedSensors);
  const selectedParameter = useSelector(selectSensorParameter);
  const sensorNetwork = useSelector(selectSensorNetwork);
  const geojsonData = useSelector(selectSensorGeojsonData);
  const clickedSensor = useSelector(selectClickedSensor);
  const locations = useSelector(selectSensorLocations);
  const averageType = useSelector(selectAverageType);
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);
  const [selections, setSelections] = useSelectorAsState(selectSelectedAreas, setSelectedAreas, dispatch);

  const setSelectedParameter = (payload) => dispatch(setSensorParameter(payload));
  // Switching networks clears sensor/area selections, so return the panel to its root page
  const handleNetworkChanged = (network) => {
    if (network === sensorNetwork) { return; }
    dispatch(setSensorNetwork(network));
    setBreadcrumbs(['root']);
    // A ?location= sensor ID from the old network would no longer match any sensor
    navigate({ pathname: '/map' });
  };

  // Called when Community or Zip code dropdowns change (future support for ward)
  const handleDropdownChanged = (s, key = 'community') => {
    setSelections({...selections, [key]: [s]});
    const newSelectedSensors = locations.filter(l => l[key] === s)?.map(l => l.datasourceId);
    dispatch(setSelectedSensors([...newSelectedSensors]));
    if (!selectedSensors?.includes(clickedSensor)) {
      dispatch(setClickedSensor());
      popPage('root');
    }
  }

  // Grab our previously-fetched data and use that to determine some stats
  // TODO: we can do better for this logic, but for now this should work alright
  const latestRow = geojsonData?.features?.[0]?.properties?.metrics?.[selectedParameter]?.data?.[0];

  // handles panel open/close
  const handleOpenClose = () => dispatch(setPanelState({ info: !panelState.info }))

  // Breadcrumbs help us track what page we're on
  const breadcrumbs = useSelector(selectBreadcrumbs);
  const setBreadcrumbs = (bc) => dispatch(setBreadcrumbsAction(bc));

  // Page selector logic for navigating the panel via breadcrumbs and links
  const currentPage = breadcrumbs[breadcrumbs.length - 1];
  const pushPage = (bcs) => {
    // no-op if we're already on this page
    if (currentPage === bcs[0]) {
      return false;
    }
    setBreadcrumbs([...breadcrumbs, ...bcs]);
    return true;
  };
  const popPage = (bc) => {
    if (bc && !breadcrumbs?.includes(bc)) {
      console.warn(`attempted to pop to ${bc}, but breadcrumb was not found: `, breadcrumbs);
      return false;
    }
    if (bc) {
      const index = breadcrumbs.indexOf(bc);
      setBreadcrumbs([...breadcrumbs.slice(0, index+1)]);
    } else if (!bc && currentPage !== 'root') {
      setBreadcrumbs([...breadcrumbs.slice(0, breadcrumbs.length-1)]);
    }
  };

  const paramDisplayName = getParamDisplayName(selectedParameter);

  // "Reset Map" is only enabled once the user has selected something to reset
  const hasAreaSelection = ['community', 'zip', 'ward'].some(k => selections?.[k]?.length > 0);
  // A searched address lives only in the URL (lat/lon without an area `key`), so check that too
  const hasGeocodedAddress = !!searchParams.get('lat') && !!searchParams.get('lon') && !searchParams.get('key');
  // ...including a time other than the latest hourly reading
  const hasPastTime = averageType !== 'hour' || !isLatestTimeIndex(selectedTimeIndex);
  const canReset = !!clickedSensor || selectedSensors?.length > 0 || hasAreaSelection || hasGeocodedAddress || breadcrumbs?.length > 1 || hasPastTime;
  // Bumped on reset to remount the Geocoder, clearing its typed text and the area dropdowns' search/open state
  const [geocoderResetKey, setGeocoderResetKey] = useState(0);
  const handleResetMap = () => {
    // Back to the latest hourly readings (map, sensor chart and "Explore Over Time" slider)
    dispatch(setAverageType('hour'));
    dispatch(setSelectedTimeIndex(null));
    dispatch(setClickedSensor());
    dispatch(setSelectedSensors([]));
    setSelections({ ...selections, community: [], zip: [], ward: [] });
    // Swap whichever boundary overlay is on (e.g. Zip or Ward from the dropdowns) back to the default,
    // keeping any other Community Context overlays
    dispatch(setMapParams({
      overlays: [
        ...(mapParams?.overlays || []).filter(o => !BOUNDARY_OVERLAYS.includes(o) && o !== 'None'),
        ...DEFAULT_BOUNDARY_OVERLAYS,
      ],
    }));
    setBreadcrumbs(['root']);
    navigate({ pathname: '/map' });
    setGeocoderResetKey(k => k + 1);
    onResetView();
  };

  const currentLocale = locales.find(l => l.value === i18n.resolvedLanguage)?.value || 'en';
  const current = locales.find(l => l.value === currentLocale);


  return (
    <DataPanelContainer $large={largeScreen} $open={!!panelState.info} id="data-panel">
      <div className="data-panel-content" style={{
        maxHeight: largeScreen ? '87dvh' : '50dvh',
        overflowY: 'auto',
        scrollbarWidth: 'thin',
        paddingRight: '10px',
        overflowX: 'hidden',
        scrollbarColor: 'rgba(170, 170, 170, 0.75) transparent'
      }}>
      <PanelRow>
        <img src={'/icons/chiair-logo.svg'} alt={t('dataPanel.logoAlt')} width={largeScreen ? 200 : 140} height={largeScreen ? 32 : 23}/>
        <PanelRow style={{ gap: largeScreen ? '24px' : '16px' }}>
          <NavDropdown variant={'language'} small={true}
                       label={<span lang={current?.value}>{current?.short}</span>}
                       items={locales.map(l => ({
                         label: <span lang={l.value}>{l.label}</span>,
                         selected: l.value === currentLocale,
                         onClick: () => i18n.changeLanguage(l.value),
                       }))} />
          <PanelLink disableRipple component={NavLink} to="/" variant="text" title={t('dataPanel.goHomeTitle')}>
            <MdHome size={16} /> {t('dataPanel.homepage')}
          </PanelLink>
        </PanelRow>
      </PanelRow>

      <PanelRow style={{ marginTop: '18px' }}>
        <PanelLink disableRipple variant={'text'} disabled={!canReset} onClick={handleResetMap} title={t('dataPanel.resetMapTitle')}>
          <MdOutlineRestartAlt size={16} /> {t('dataPanel.resetMap')}
        </PanelLink>
        <PanelLink disableRipple variant={'text'} onClick={() => pushPage(['Map Layers'])}>+ {t('dataPanel.communityContext')}</PanelLink>
      </PanelRow>

      <PanelDivider />

      {currentPage === 'root' && <>
        {/* Figma v3.2: the selected-area view replaces the pollutant/search controls */}
        {(clickedSensor ? largeScreen : !(selectedSensors?.length > 0)) && <>
          <PanelRow style={{ justifyContent: 'flex-start', alignItems: 'flex-start', gap: 0, flexWrap: 'nowrap' }}>
            <div style={{ width: largeScreen ? '222px' : '173px' }}>
              <DropdownHeader htmlFor="paramSelect">{t('dataPanel.selectPollutant')}</DropdownHeader>
              <FormControl variant="outlined">
                <DesignSelect
                  id="paramSelect"
                  width={140}
                  value={selectedParameter}
                  onChange={(e) => setSelectedParameter(e.target.value)}
                >
                  <MenuItem value="nowcast_aqi">AQI-PM2.5</MenuItem>
                  <MenuItem value="clarity_pm25">PM2.5 (μg/m³)</MenuItem>
                  <MenuItem value="clarity_no2">NO₂ (ppb)</MenuItem>
                  {/*<MenuItem value="mean_bc">BC (ng/m³)</MenuItem>*/}
                </DesignSelect>
              </FormControl>
              <PanelLink
                disableRipple
                variant={'text'}
                onClick={() => {
                  // The explanation now lives in the legend
                  dispatch(setPanelState({ key: true }));
                  dispatch(setLegendInfoOpen(!legendInfoOpen));
                }}
                style={{ marginTop: '11px', fontFamily: 'Space Grotesk, sans-serif', fontSize: '14px', fontWeight: 400, whiteSpace: 'nowrap' }}
              >
                <MdOutlineInfo size={12} /> {t('dataPanel.whatIsParam', { param: paramDisplayName })}
              </PanelLink>
            </div>
            <div>
              <DropdownHeader htmlFor="networkSelect">
                {t('dataPanel.selectNetwork')}
                <Tooltip arrow title={t('dataPanel.networkTooltip')}>
                  <span style={{ display: 'inline-flex' }}><MdOutlineInfo size={12} color={BRAND_DARK_BLUE} /></span>
                </Tooltip>
              </DropdownHeader>
              <FormControl variant="outlined">
                <DesignSelect id="networkSelect" width={140} sx={{ background: 'transparent', boxShadow: 'none' }} value={sensorNetwork} onChange={(e) => handleNetworkChanged(e.target.value)}>
                  {Object.entries(SENSOR_NETWORKS).map(([key, network]) =>
                    <MenuItem key={key} value={key}>{network.label}</MenuItem>
                  )}
                </DesignSelect>
              </FormControl>
            </div>
          </PanelRow>
          <div style={{ marginTop: '28px', borderRadius: '8px' }}>
            <Geocoder key={geocoderResetKey} size={'small'} pop={popPage} onDropdownChange={handleDropdownChanged} />
          </div>
        </>}

        {!clickedSensor && selectedSensors?.length === 0 && <LastUpdatedDisplay timestamp={latestRow?.date} />}
        {clickedSensor && largeScreen && <PanelDivider style={{ margin: '40px 0 0' }} />}
        {!clickedSensor && selectedSensors?.length > 0 && <SelectedAreaPanel  />}
        {clickedSensor && <ClickedSensorPanel />}
      </>}

      {currentPage === 'Color Coding Air Quality' && <ColorCodingAQPanel pop={popPage} />}

      {breadcrumbs?.includes('Map Layers') && <>
        <MapLayersPanel pop={popPage} push={pushPage} breadcrumbs={breadcrumbs} />
      </>}

      </div>

      {/* <Popover />     */}
      <Tooltip arrow placement={'left'} title={largeScreen ? (panelState.info ? t('dataPanel.hidePanel') : t('dataPanel.showPanel')) : ''}>
        <button onClick={handleOpenClose} id="showHideRight" aria-label={t('dataPanel.mainPanel')} aria-pressed={!!panelState.info} className={panelState.info ? 'active' : 'hidden'}>
          {<MdOutlineLayers size={20} />}
        </button>
      </Tooltip>
    </DataPanelContainer>
  );
}

export default DataPanel;
