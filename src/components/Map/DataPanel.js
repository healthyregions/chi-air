// This components formats the data for the selected geography
// and displays it in the right side panel.

// Import main libraries
import { useSelector, useDispatch } from 'react-redux';

// Import helper libraries
import styled from 'styled-components';
import {selectPanelState, setPanelState} from '../../store/slices/legacyStoreSlice';
import {colors} from '../../config';
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  selectBreadcrumbs, setBreadcrumbs as setBreadcrumbsAction,
  selectClickedSensor, selectSelectedAreas,
  selectSelectedSensors, selectSensorLocations, selectSensorParameter,
  setClickedSensor, setSelectedAreas, setSelectedSensors, selectSensorGeojsonData, setSensorParameter, setLocale, setLegendInfoOpen,
} from "../../store/slices/sensorDataSlice";
import {NavLink, useNavigate} from "react-router-dom";
import Tooltip from "@mui/material/Tooltip";
import {LastUpdatedDisplay} from "../VariablePanel/LastUpdatedDisplay";
import {FaGripLines} from "react-icons/fa";
import {MapLayersPanel} from "../VariablePanel/Panels/MapLayersPanel";
import {ClickedSensorPanel} from "../VariablePanel/Panels/ClickedSensorPanel";
import {SelectedAreaPanel} from "../VariablePanel/Panels/SelectedAreaPanel";
import {LButton, useSelectorAsState, getLocaleLabel, locales} from "../VariablePanel/common";
import {ColorCodingAQPanel} from "../VariablePanel/Panels/ColorCodingAQPanel";
import {Geocoder} from "./Geocoder";
import FormControl from "@mui/material/FormControl";
import {DesignSelect} from "../VariablePanel/DesignSelect";
import MenuItem from "@mui/material/MenuItem";
import {DropdownButton} from "../VariablePanel/DropdownButton";
import {useCookies} from "react-cookie";
import {MdHome, MdOutlineInfo, MdOutlineLayers, MdOutlineRestartAlt, MdOutlineTranslate} from "react-icons/md";

/* position: ${({ $large }) => $large ? 'fixed' : 'absolute'}; */
const DataPanelContainer = styled.div`
    position: fixed;
    width: ${({ $large }) => $large ? '500px' : '100%'};
    top: ${({ $large }) => $large ? '2rem' : ''};
    bottom: ${({ $large }) => $large ? '' : '0'};
    left: ${({ $large }) => $large ? '' : '0'};
    right: ${({ $large }) => $large ? '2rem' : '0'};
    z-index: ${({ $large }) => $large ? 5 : 51};
    display: ${({ $large, $otherPanels, $dataLength }) => $large && ($otherPanels || $dataLength === 0) ? 'none' : 'initial'};

    transition:250ms all;
    transform: ${({ $large, $open }) => $open ? 'none' : ($large ? 'translateX(calc(100% + 4.5rem))' : 'translateY(calc(100%))')};
    
    padding: ${({ $large }) => $large ? '32px 36px' : '2em 1rem'};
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
    border-radius: ${({ $large }) => $large ? '50%' : '0'};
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
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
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
    &.Mui-disabled {
        color: ${TEXT_COLOR}80;
    }
    &:hover {
        background: transparent;
        text-decoration: underline;
    }
`;

const PanelDivider = styled.hr`
    border: 0;
    border-top: 1px solid ${TEXT_COLOR}40;
    margin: 30px 0 25px;
`;


// DataPanel Function Component
const DataPanel = ({ mapRef, onResetView = () => {} }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const [cookies] = useCookies(['googtrans']);

  // Legacy map controls
  const panelState = useSelector(selectPanelState);

  // New sensor data
  const selectedSensors = useSelector(selectSelectedSensors);
  const selectedParameter = useSelector(selectSensorParameter);
  const geojsonData = useSelector(selectSensorGeojsonData);
  const clickedSensor = useSelector(selectClickedSensor);
  const locations = useSelector(selectSensorLocations);
  const [selections, setSelections] = useSelectorAsState(selectSelectedAreas, setSelectedAreas, dispatch);

  const setSelectedParameter = (payload) => dispatch(setSensorParameter(payload));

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

  const onLocaleChange = (locale) => {
    dispatch(setLocale(locale));
  }

  const paramDisplayName = selectedParameter === 'nowcast_aqi' ? 'AQI-PM2.5' : selectedParameter === 'clarity_pm25' ? 'PM2.5' : 'NO₂';

  // "Reset Map" is only enabled once the user has selected something to reset
  const hasAreaSelection = ['community', 'zip', 'ward'].some(k => selections?.[k]?.length > 0);
  const canReset = !!clickedSensor || selectedSensors?.length > 0 || hasAreaSelection || breadcrumbs?.length > 1;
  const handleResetMap = () => {
    dispatch(setClickedSensor());
    dispatch(setSelectedSensors([]));
    setSelections({ ...selections, community: [], zip: [], ward: [] });
    setBreadcrumbs(['root']);
    navigate({ pathname: '/map' });
    onResetView();
  };

  return (
    <DataPanelContainer $large={largeScreen} $open={!!panelState.info} id="data-panel">
      <PanelRow>
        <img src={'/icons/chiair-logo.svg'} alt={'Chicago Air Quality'} width={largeScreen ? 200 : 140} height={largeScreen ? 32 : 23}/>
        <PanelRow style={{ gap: largeScreen ? '24px' : '16px' }}>
          <DropdownButton
            size={'large'}
            ButtonComponent={PanelLink}
            label={''}
            iconMargin={'6px'}
            onChange={onLocaleChange}
            icon={<MdOutlineTranslate size={16} />}
            options={locales}
            buttonProps={{ title: `Language: ${getLocaleLabel(cookies['googtrans']) || 'English'}` }}
          />
          <PanelLink component={NavLink} to="/" variant="text" title="Go to Home page">
            <MdHome size={16} /> Homepage
          </PanelLink>
        </PanelRow>
      </PanelRow>

      <PanelRow style={{ marginTop: '18px' }}>
        <PanelLink variant={'text'} disabled={!canReset} onClick={handleResetMap} title="Clear selections and reset the map">
          <MdOutlineRestartAlt size={16} /> Reset Map
        </PanelLink>
        <PanelLink variant={'text'} onClick={() => pushPage(['Map Layers'])}>+ Community Context</PanelLink>
      </PanelRow>

      <PanelDivider />

      {currentPage === 'root' && <>
        {/* Figma v3.2: the selected-area view replaces the pollutant/search controls */}
        {(clickedSensor ? largeScreen : !(selectedSensors?.length > 0)) && <>
          <PanelRow style={{ justifyContent: 'flex-start', alignItems: 'flex-start', gap: 0 }}>
            <div style={{ width: largeScreen ? '222px' : '173px' }}>
              <DropdownHeader htmlFor="paramSelect">Select pollutant</DropdownHeader>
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
                variant={'text'}
                onClick={() => {
                  // The explanation now lives in the legend
                  dispatch(setPanelState({ key: true }));
                  dispatch(setLegendInfoOpen(true));
                }}
                style={{ marginTop: '11px', fontFamily: 'Space Grotesk, sans-serif', fontSize: '14px', fontWeight: 400, whiteSpace: 'nowrap' }}
              >
                <MdOutlineInfo size={12} /> What is {paramDisplayName}?
              </PanelLink>
            </div>
            <div>
              <DropdownHeader htmlFor="networkSelect">
                Select sensor network
                <Tooltip arrow title="The network of air quality sensors shown on the map">
                  <span style={{ display: 'inline-flex' }}><MdOutlineInfo size={12} color={BRAND_DARK_BLUE} /></span>
                </Tooltip>
              </DropdownHeader>
              <FormControl variant="outlined">
                <DesignSelect id="networkSelect" width={140} sx={{ background: 'transparent', boxShadow: 'none' }} value={'open-air'}>
                  <MenuItem value="open-air">Open Air</MenuItem>
                </DesignSelect>
              </FormControl>
            </div>
          </PanelRow>
          <div style={{ marginTop: '28px' }}>
            <Geocoder size={'small'} pop={popPage} onDropdownChange={handleDropdownChanged} />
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

      {/* <Popover />     */}
      <Tooltip arrow placement={'left'} title={largeScreen ? (panelState.info ? 'Hide main panel' : 'Show main panel') : ''}>
        <button onClick={handleOpenClose} id="showHideRight" aria-label={'Main panel'} aria-pressed={!!panelState.info} className={panelState.info ? 'active' : 'hidden'}>
          {largeScreen ? <MdOutlineLayers size={20} /> : <FaGripLines className={'grip'} />}
        </button>
      </Tooltip>
    </DataPanelContainer>
  );
}

export default DataPanel;
