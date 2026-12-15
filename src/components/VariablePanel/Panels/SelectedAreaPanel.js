import styled from "styled-components";
import Tooltip from "@mui/material/Tooltip";
import {MdArrowCircleLeft} from "react-icons/md";
import {useDispatch, useSelector} from "react-redux";
import {
  removeSensorsFromSelection,
  selectMetricColumns, selectMetricData, selectSelectedAreas, selectSelectedSensors, selectSelectedTimeIndex,
  selectSensorGeojsonData, selectSensorLocations, selectSensorParameter,
  setClickedSensor, setSelectedAreas
} from "../../../store/slices/sensorDataSlice";
import {useTranslation} from "react-i18next";
import {
  formatLongDate, formatTime, getDateLabel, getLocation, getMetadata, getParamDisplayName, getRange, getRangeTextColor, parseUtcTimestamp, useSelectorAsState
} from "../common";
import {LastUpdatedDisplay} from "../LastUpdatedDisplay";

// Figma v3.2: "Community area selected" panel

const HeaderRow = styled.div`
    display: grid;
    grid-template-columns: 33px 1fr;
    column-gap: 9px;
    align-items: center;
    // Collapses with the divider's 25px bottom margin above
    margin-top: 29px;
`;

const BackButton = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: #005899;
    cursor: pointer;
`;

const AreaName = styled.h2`
    margin: 0;
    font-family: Lexend, sans-serif;
    font-weight: 400;
    font-size: 32px;
    line-height: normal;
    color: #444444;
    overflow-wrap: anywhere;
    @media (max-width: 600px) { font-size: 24px; }
`;

const Indented = styled.div`
    margin-left: 42px;
`;

// Columns: dot, value, sensor name, last updated. Scrolls sideways when it doesn't fit.
const TableScroller = styled.div`
    margin-top: 37px;
    overflow-x: auto;
    padding-bottom: 14px;

    // Figma: 4px bar, #AAAAAA at 25% (track) / 75% (thumb)
    scrollbar-color: rgba(170, 170, 170, 0.75) transparent;
    &::-webkit-scrollbar { height: 4px; }
    &::-webkit-scrollbar-track { background: transparent; border-radius: 2px; }
    &::-webkit-scrollbar-thumb { background: rgba(170, 170, 170, 0.75); border-radius: 2px; }

    scrollbar-width: thin;
`;

const Table = styled.table`
    width: max-content;
    border-collapse: collapse;
    font-family: 'Space Grotesk', sans-serif;
    color: #444444;
    white-space: nowrap;

    th, td { padding: 0; text-align: left; height: 41px; vertical-align: top; }
    th {
        font-weight: 500;
        font-size: 18px;
        color: #444444bf;
    }
    td:nth-child(1) { width: 16px; padding-right: 8px; }
    td:nth-child(2) { min-width: 39px; padding-right: 8px; }
    th:nth-child(1) { min-width: 71px; }
    th:nth-child(2), td:nth-child(3) { width: 200px; min-width: 200px; padding-right: 16px; box-sizing: content-box; }
    tbody tr { cursor: pointer; }
    tbody tr:hover td { background: rgba(65, 182, 230, 0.08); }
`;

const Dot = styled.span`
    display: block;
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    margin-top: 3px;
    border-radius: 50%;
    background: ${({ $color }) => $color};
    border: 2px solid ${({ $border }) => $border};
`;

const Value = styled.span`
    font-weight: 500;
    font-size: 16px;
    color: ${({ $color }) => $color};
`;

const NameLink = styled.button`
    padding: 0;
    border: 0;
    background: transparent;
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 500;
    font-size: 16px;
    color: #005899;
    cursor: pointer;
    text-align: left;
    &:hover { text-decoration: underline; }
`;

const Updated = styled.span`
    font-size: 14px;
    line-height: 20px;
`;

const OFFLINE_COLOR = '#444444bf';
const OFFLINE_DOT = 'rgba(68, 68, 68, 0.2)';

const titleCase = (value) => String(value || '').split(' ')
  .map(word => word ? word[0].toUpperCase() + word.substring(1).toLowerCase() : word).join(' ');

// "Greater Grand Crossing", "Zip code 60609" or "Ward 12"
const getAreaTitle = (selections, t) => {
  const names = [
    ...(selections?.community || []).map(titleCase),
    ...(selections?.zip || []).map(z => t('selectedArea.zipTitle', { zip: z })),
    ...(selections?.ward || []).map(w => t('areaSelection.wardOption', { number: w })),
  ];
  return names.length ? names.join(', ') : t('selectedArea.sensorsInLocation');
};

const isOffline = (value) => value === undefined || value === null || value === '' || Number.isNaN(Number(value));

export const SelectedAreaPanel = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation('panel');
  const [selections, setSelections] = useSelectorAsState(selectSelectedAreas, setSelectedAreas, dispatch);
  const selectedSensors = useSelector(selectSelectedSensors);
  const selectedParameter = useSelector(selectSensorParameter);
  const metricData = useSelector(selectMetricData);
  const geojsonData = useSelector(selectSensorGeojsonData);
  const locations = useSelector(selectSensorLocations);
  // null = no dataset for this network / pollutant (e.g. AirNow NO2)
  const metricColumns = useSelector(selectMetricColumns);
  // A date chosen in "Explore Over Time" replaces the latest readings
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);
  const rowType = selectedTimeIndex ? selectedTimeIndex.type : 'hour';

  // Readings for every sensor arrive with the first hourly row
  const firstHourlyRow = metricData?.find((r) => r.type === 'hour');
  // ...unless there's no dataset at all, in which case nothing will arrive
  const loading = metricColumns !== null && (!firstHourlyRow || Object.keys(firstHourlyRow).length <= 2);

  const goBack = () => {
    setSelections({ community: [], zip: [], ward: [] });
    dispatch(removeSensorsFromSelection([...selectedSensors]));
  };

  const valueHeader = selectedParameter === 'nowcast_aqi' ? 'AQI' : selectedParameter === 'clarity_no2' ? 'NO₂' : 'PM2.5';

  return (
    <>
      <HeaderRow>
        <Tooltip arrow title={t('sensor.back')}>
          <BackButton aria-label={t('sensor.back')} onClick={goBack}><MdArrowCircleLeft size={33} /></BackButton>
        </Tooltip>
        <AreaName>{getAreaTitle(selections, t)}</AreaName>
      </HeaderRow>

      <Indented>
        <LastUpdatedDisplay timestamp={firstHourlyRow?.date} style={{ margin: '22px 0 0' }} />

        {loading ? <p style={{ fontFamily: 'Space Grotesk', fontSize: '14px' }}>{t('common.loadingPleaseWait')}</p> : <TableScroller>
          <Table>
            <thead>
              <tr>
                <th colSpan={2}>{valueHeader}</th>
                <th>{t('selectedArea.sensorName')}</th>
                <th>{rowType === 'hour' ? t('selectedArea.lastUpdated') : t(`lastUpdated.pastAverage.${rowType}`)}</th>
              </tr>
            </thead>
            <tbody>
              {selectedSensors?.map((s) => {
                const { feature, latestRow, latestValue } = getMetadata({ parameter: selectedParameter, geojsonData, datasourceId: s, selectedTimeIndex });
                // Not in the dataset: the sensor doesn't measure this pollutant (not "offline")
                const unsupported = metricColumns === null || (Array.isArray(metricColumns) && !metricColumns.includes(s));
                const offline = isOffline(latestValue);
                const range = offline ? undefined : getRange(Number(latestValue), selectedParameter);
                const textColor = offline ? OFFLINE_COLOR : getRangeTextColor(range);
                const display = unsupported ? '–' : offline ? '?' : (selectedParameter === 'nowcast_aqi' ? Math.round(Number(latestValue)) : Number(latestValue).toFixed(1));
                const utc = parseUtcTimestamp(latestRow?.date);
                const updated = rowType !== 'hour' ? getDateLabel(latestRow?.date, rowType).full
                  : utc && !Number.isNaN(utc.getTime()) ? `${formatTime(utc)}, ${formatLongDate(utc)}` : '';
                const name = feature?.properties?.name || getLocation(locations, s)?.name || s;
                return (
                  <tr key={`selected-sensor-${s}`} onClick={() => dispatch(setClickedSensor(s))}>
                    <td><Dot $color={offline ? OFFLINE_DOT : range?.color} $border={offline ? OFFLINE_DOT : range?.border} /></td>
                    <td><Value $color={textColor} title={unsupported ? t('sensor.unsupportedParameter', { param: getParamDisplayName(selectedParameter) }) : offline ? t('sensor.offline') : undefined}>{display}</Value></td>
                    <td><NameLink onClick={(e) => { e.stopPropagation(); dispatch(setClickedSensor(s)); }}>{name}</NameLink></td>
                    <td><Updated>{updated}</Updated></td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </TableScroller>}
      </Indented>
    </>
  );
};
