// AQColorScale.js
import {colors, pm2_5Ranges} from "../../config";
import styled from "styled-components";
import Grid from "@mui/material/Grid";
import Tooltip from "@mui/material/Tooltip";
import useMediaQuery from "@mui/material/useMediaQuery";
import {selectMapParams, selectPanelState, setPanelState} from "../../store/slices/legacyStoreSlice";
import {useDispatch, useSelector} from "react-redux";
import {MdChevronRight, MdOutlineList} from "react-icons/md";
import {selectLegendInfoOpen, selectSensorParameter, setLegendInfoOpen} from "../../store/slices/sensorDataSlice";
import {ParameterExplanation} from "./Panels/ClickedSensorExplainPanel";
import {LHeader} from "./common";
import OverlaysColorLegend from "./OverlaysColorLegend";
import Legend from "../Map/Legend";
import {ExploreToggleButton} from "./ExploreOverTime";
import {useTranslation} from "react-i18next";
import useConfigText from "../../i18n/useConfigText";

// "How do I interpret this?" (Figma v3.2 note: AQI info moved here from the main panel)
const InfoToggle = styled.button`
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 20px 0 0 0;
    padding: 0;
    border: 0;
    background: transparent;
    font-family: Space Grotesk, sans-serif;
    font-weight: 400;
    font-size: 16px;
    color: #444444;
    cursor: pointer;

    svg {
        color: #005899;
        flex-shrink: 0;
        transition: transform 250ms;
        transform: rotate(${({ $open }) => $open ? '90deg' : '0deg'});
    }
    @media (max-width:600px) { margin-left: 0; font-size: 16px; }
`;

const InfoBody = styled.div`
    margin-top: 14px;
    max-height: 40vh;
    overflow-y: auto;
    padding-right: 6px;
    scrollbar-width: thin;
    scrollbar-color: rgba(170, 170, 170, 0.75) transparent;
`;

//// Styled components CSS
// Main container for entire panel
const ColorScaleContainer = styled.div`
  position: fixed;
  border-radius: 8px;
  border: 1px solid rgba(65, 182, 230, 1);
  width: 433px;
  left: ${({ $open }) => $open ? '2rem' : '0'};
  top: ${({ $large }) => $large ? '2rem' : 'auto'};
  background: rgba( 255, 255, 255, 0.85 );
  box-shadow: 0 8px 32px 0 rgba( 31, 38, 135, 0.85 );
  backdrop-filter: blur( 20px );
  -webkit-backdrop-filter: blur( 20px );
  box-shadow: ${({ $open }) => $open ? `2px 0px 5px ${colors.gray}44` : 'none'};
  border:1px solid ${colors.chicagoBlue};
  padding: 36px 29px;
  box-sizing: border-box;
  transition:250ms all;
  font-family: 'Lexend', sans-serif;
  color:${colors.black};
  font-size: 16px;
  z-index:7;
  transform: ${({ $large, $open }) => $open ? 'none' : ($large ? 'translateX(calc(-100%))' : 'translateX(calc(-100% - 1em))')};

    @media (max-width:600px) {
        width:calc(100% - 1em); 
        bottom:calc(1em + 45px);
        height: max-content; // calc(100% - 55em);
        top:.5em;
        left: ${({ $large, $open }) => $open ?  '.5em' : '' };
        padding-top: 2em;
        z-index:51;
        display: ${props => (props.otherPanels || props.dataLength === 0) ? 'none' : 'initial'};
    }

    // Legend toggle (Figma v3.2: list icon in a 36px circle on the legend's edge)
    button#showHideRight {
        position: absolute;
        top: 20px;
        right: ${({ $open }) => $open ? '-18px' : '-58px'};
        box-sizing: border-box;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        margin: 0;
        border-radius: 50%;
        background-color: #ffffff;
        color: #005899;
        box-shadow: 2px 2px 4px 0px #1e1e1e0d;
        border: 1px solid #41B6E6;
        cursor: pointer;
        transition: 500ms all;
        @media (max-width:600px) {
            left: calc(100% + 4.5em);
            right: auto;
            top: 6px;
            // Open legend covers the screen: the toggle moves inside its top-right corner to close it
            &.active { left: calc(100% - 46px); top: 10px; }
        }
    }
    
`;

export const AQColorScale = () => {
  const dispatch = useDispatch();
  const panelState = useSelector(selectPanelState);
  const selectedParameter = useSelector(selectSensorParameter);
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const mapParams = useSelector(selectMapParams);
  const { t } = useTranslation('panel');
  const tc = useConfigText();

  const infoOpen = useSelector(selectLegendInfoOpen);
  const handleOpenClose = () => dispatch(setPanelState({ key: !panelState.key }));

  return (
    <ColorScaleContainer $large={largeScreen} $open={panelState.key}>
      <Grid container spacing={0} style={{ fontFamily: 'Space Grotesk', fontWeight: 200 }} justifyContent={'center'}>
        <Grid justifyContent={'end'}>
          {selectedParameter === 'nowcast_aqi' && <LHeader>{t('colorScale.title.aqi')}</LHeader>}
          {selectedParameter === 'clarity_pm25' && <LHeader>{t('colorScale.title.pm25')}</LHeader>}
          {selectedParameter === 'clarity_no2' && <LHeader>{t('colorScale.title.no2')}</LHeader>}
        </Grid>
      </Grid>
      <Grid container spacing={0} style={{ fontFamily: 'Space Grotesk', fontWeight: 200, marginBottom: '1rem', marginTop:'0.75rem' }}>
        {selectedParameter === 'nowcast_aqi' && <Grid size={3} style={{ textAlign: 'right' }}>
          <Tooltip arrow={true} placement={'top'} style={{ textDecoration: 'underline', textDecorationStyle: 'dotted', textDecorationColor: '#41B6E6' }} title={t('colorScale.tooltip.aqi')}>AQI-PM2.5</Tooltip>
        </Grid>}
        {selectedParameter === 'clarity_pm25' && <Grid size={3} style={{ textAlign: 'right' }}>
          <Tooltip arrow={true} placement={'top'} style={{ textDecoration: 'underline', textDecorationStyle: 'dotted', textDecorationColor: '#41B6E6' }} title={t('colorScale.tooltip.pm25')}>PM2.5</Tooltip>
        </Grid>}
        {selectedParameter === 'clarity_no2' && <Grid size={3} style={{ textAlign: 'right' }}>
          <Tooltip arrow={true} placement={'top'} style={{ textDecoration: 'underline', textDecorationStyle: 'dotted', textDecorationColor: '#41B6E6' }} title={t('colorScale.tooltip.no2')}>NO₂</Tooltip>
        </Grid>}
        <Grid size={1}></Grid>
        <Grid size={8}>{t('colorScale.levelOfHealthConcern')}</Grid>
      </Grid>

      { pm2_5Ranges?.map(({ pm25_min, pm25_max, aqi_min, aqi_max, no2_min, no2_max, label, color, border}, index) =>
        <Grid key={`color-range-${index}`} container spacing={0} style={{ display: 'flex', fontFamily: 'Space Grotesk', margin: '0.5rem 0', alignItems: 'center' }}>
          {selectedParameter === 'nowcast_aqi' && <Grid size={3} style={{ textAlign: 'right', }}><small>{Number(aqi_min)}{Number(aqi_max) > 999 ? '+' : <> - {Number(aqi_max)}</>}</small></Grid>}
          {selectedParameter === 'clarity_pm25' && <Grid size={3} style={{ textAlign: 'right', }}><small>{pm25_min.toFixed(1)}{pm25_max.toFixed(1) > 9999 ? '+' : <> - {pm25_max.toFixed(1)}</>}</small></Grid>}
          {selectedParameter === 'clarity_no2' && <Grid size={3} style={{ textAlign: 'right', }}><small>{no2_min.toFixed(1)}{no2_max.toFixed(1) > 9999 ? '+' : <> - {no2_max.toFixed(1)}</>}</small></Grid>}
          <Grid size={1} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span
              key={`overlay-key-${index}-${label}`}
              style={{
                display: 'block',
                backgroundColor: color,
                opacity: '75%',
                border: `2px solid ${border}`,
                borderRadius: '10px',
                width: '16px',
                height: '16px',
              }}
            ></span>
          </Grid>
          <Grid size={8}>
            <span style={{padding:0, margin:'0 0 0 .25em', fontWeight: 800, color: (label === 'Good' || label === 'Moderate') ? border : color}}>{tc('aqiLevels', label, 'label', label)}</span>
          </Grid>
        </Grid>
      )}

      {mapParams?.variableName && <Legend />}

      <OverlaysColorLegend></OverlaysColorLegend>

      <InfoToggle $open={infoOpen} aria-expanded={infoOpen} aria-controls={'legend-info'} onClick={() => dispatch(setLegendInfoOpen(!infoOpen))}>
        <MdChevronRight size={20} /> {t('colorScale.howToInterpret')}
      </InfoToggle>
      {infoOpen && <InfoBody id={'legend-info'}><ParameterExplanation parameter={selectedParameter} /></InfoBody>}

      <Tooltip arrow placement={'right'} title={panelState.key ? t('colorScale.hideLegend') : t('colorScale.showLegend')}>
        <button onClick={handleOpenClose} id="showHideRight" aria-label={t('colorScale.legend')} aria-pressed={!!panelState.key} className={panelState.key ? 'active' : 'hidden'}><MdOutlineList size={20} /></button>
      </Tooltip>
      {/* Phones: the Explore Over Time button stacks under the legend button.
          On desktop it sits at the bottom left with the Explore card (see ExploreOverTime). */}
      {!largeScreen && <ExploreToggleButton style={{ top: '52px', left: 'calc(100% + 4.5em)' }} />}
    </ColorScaleContainer>
  );
}

