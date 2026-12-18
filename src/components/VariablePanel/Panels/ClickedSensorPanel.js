import {
  selectAverageType,
  selectClickedSensor, selectMetricData, selectMetricIndex,
  selectSelectedSensors, selectSensorGeojsonData,
  selectSensorLocations, selectSensorParameter,
  setAverageType, setClickedSensor,
  selectSelectedTimeIndex, setSelectedTimeIndex, selectMetricColumns, selectMetricRows, rowKey
} from "../../../store/slices/sensorDataSlice";
import {setPanelState} from "../../../store/slices/legacyStoreSlice";
import {useTranslation} from "react-i18next";
import styled from "styled-components";
import FormControl from "@mui/material/FormControl";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import {
  MdArrowCircleLeft, MdCheckCircle, MdChevronLeft, MdChevronRight, MdLink, MdOutlineFileDownload, MdOutlineInfo
} from "react-icons/md";
import {LastUpdatedDisplay} from "../LastUpdatedDisplay";
import {SensorValueDisplay} from "../SensorValueDisplay";
import {SensorBarChart} from "../SensorBarChart";
import {DesignSelect} from "../DesignSelect";
import {
  averageTypeOptions, getDateLabel, getLocation, getMetadata, getParamDisplayName, getPeriodStartDay, HOURLY_CHART_ROWS, LButton, toTimeIndex
} from "../common";
import {useNavigate, useSearchParams} from "react-router-dom";
import {useEffect, useMemo, useRef, useState} from "react";
import {useDispatch, useSelector} from "react-redux";
import useMediaQuery from "@mui/material/useMediaQuery";

// const s3endpoint = process.env.REACT_APP_S3_ENDPOINT_URL;
// const bucketName = process.env.REACT_APP_S3_BUCKET_NAME;

// How long the "Copied" confirmation stays visible (Figma v3.2 note: 5 seconds)
const COPIED_DURATION_MS = 5000;

const HeaderRow = styled.div`
    display: grid;
    grid-template-columns: 33px 1fr auto;
    column-gap: 9px;
    align-items: center;
    margin-top: 30px;
`;

const SensorName = styled.h2`
    margin: 0;
    font-family: Lexend, sans-serif;
    font-weight: 400;
    font-size: 32px;
    line-height: normal;
    color: #444444;
    overflow-wrap: anywhere;
`;

const IconButton = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: #005899;
    cursor: pointer;
`;

// Content below the sensor name lines up with the name (back button width + gap)
const IndentedRow = styled.div`
    display: flex;
    align-items: ${({ $align }) => $align || 'flex-start'};
    justify-content: space-between;
    gap: 1rem;
    margin-left: 42px;
`;

// Shown instead of a reading when the sensor doesn't measure the selected pollutant
const UnsupportedMessage = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: Lexend, sans-serif;
    font-size: 16px;
    color: #444444;
`;

const PanelLink = styled(LButton)`
    padding: 0;
    min-width: 0;
    gap: 5px;
    font-size: 16px;
    font-weight: 500;
    line-height: normal;
    white-space: nowrap;
    &:hover {
        background: transparent;
        text-decoration: none;
    }
`;

const CopiedBadge = styled.div`
    position: absolute;
    right: 0;
    top: calc(100% + 6px);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 4px;
    background: #ffffff;
    box-shadow: 0 2px 6px rgba(30, 30, 30, 0.15);
    font-family: Lexend, sans-serif;
    font-size: 12px;
    color: #444444;
    white-space: nowrap;
    z-index: 10;
`;

// On small screens the interval picker is a text link ("Hourly ▾") instead of a boxed dropdown
const compactIntervalSelectSx = {
  fontFamily: 'Lexend, sans-serif',
  fontSize: '16px',
  fontWeight: 500,
  color: '#005899',
  '& .MuiOutlinedInput-notchedOutline, &:hover .MuiOutlinedInput-notchedOutline, &.Mui-focused .MuiOutlinedInput-notchedOutline': {
    border: 0,
  },
  '& .MuiSelect-select': { padding: '0 24px 0 0 !important' },
  '& .MuiSelect-icon': { color: '#005899', right: 0 },
};


// const downloadFile = (fileContents, filename) => {
//   // Create a Blob w/ a temporary URL, then click an invisible link to download it
//   const blob = new Blob([fileContents], { type: 'application/json' });
//   const url = URL.createObjectURL(blob);
//   const link = document.createElement('a');
//   link.href = url;
//   link.download = filename;
//   document.body.appendChild(link); // Required for some browsers
//   link.click();
//   document.body.removeChild(link);
//   URL.revokeObjectURL(url);
// };

// const convertGeoJsonToCsv = (geojsonData, selectedParameter, separator = ',') => {
//   const csvHeaders = ['datasourceId', 'locationLongitude', 'locationLatitude', 'period', 'date', selectedParameter];
//   let csvString = csvHeaders.join(separator) + '\n';
//   geojsonData?.features?.forEach(f => {
//     const { datasourceId, metrics, locationLongitude, locationLatitude } = f.properties;
//     metrics[selectedParameter]?.data?.forEach((reading) => {
//       const { type, date, value } = reading;
//       csvString += [datasourceId, locationLongitude, locationLatitude, type, date, value || reading[datasourceId]].join(separator) + '\n';
//     });
//   });
//   return csvString;
// };

const CopyLinkToClipboard = () => {
  const { t } = useTranslation('panel');
  const [copied, setCopied] = useState(false);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch (e) {
      console.warn('Failed to copy link to clipboard:', e);
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_DURATION_MS);
  };

  return (
    <div style={{ position: 'relative' }}>
      <Tooltip arrow title={copied ? '' : t('sensor.copyLinkSensor')}>
        <IconButton onClick={copyLink} aria-label={t('sensor.copyLinkSensor')}>
          <MdLink size={28} style={{ transform: 'rotate(-45deg)' }} />
        </IconButton>
      </Tooltip>
      {copied && <CopiedBadge role={'status'}><MdCheckCircle size={16} color={'#41B6E6'} /> {t('sensor.copied')}</CopiedBadge>}
    </div>
  );
};

const DownloadMenu = ({ selectedParameter, geojsonData, compact = false }) => {
  const { t } = useTranslation('panel');
  // const [anchorEl, setAnchorEl] = useState(null);
  // const close = () => setAnchorEl(null);

  // MINIO => host="http://localhost:9000" bucket_name="chicago-aq"
  // AWS S3 => host="s3.us-east-2.amazonaws.com" bucket_name="chicago-aq"
  // const downloadParquet = () => window.open(`${s3endpoint}/${bucketName}/current/${selectedParameter}.parquet.brotli`, '_blank');
  // const downloadGeoJson = () => downloadFile(JSON.stringify(geojsonData, null, 2), `chicago_${selectedParameter}.geojson`);
  // const downloadCsv = () => downloadFile(convertGeoJsonToCsv(geojsonData, selectedParameter), `chicago_${selectedParameter}.csv`);

  // const showDropdown = (e) => setAnchorEl(e.currentTarget);

  const navigate = useNavigate();

  return (
    <>
      <PanelLink disableRipple variant={'text'} onClick={(e) => navigate('/download')} aria-label={t('details.download')} title={compact ? t('details.download') : undefined}>
        {!compact && t('details.download')} <MdOutlineFileDownload size={compact ? 20 : 16} />
      </PanelLink>
      {/*<Menu anchorEl={anchorEl} open={!!anchorEl} onClose={close}>*/}
      {/*  <ListSubheader>{t('details.downloadSession')}</ListSubheader>*/}
      {/*  <MenuItem onClick={() => { downloadCsv(); close(); }}>CSV</MenuItem>*/}
      {/*  <MenuItem onClick={() => { downloadGeoJson(); close(); }}>GeoJSON</MenuItem>*/}
      {/*  <ListSubheader>{t('details.downloadIndicator')}</ListSubheader>*/}
      {/*  <MenuItem onClick={() => { downloadParquet(); close(); }}>Parquet</MenuItem>*/}
      {/*</Menu>*/}
    </>
  );
};

export const ClickedSensorPanel = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation('panel');
  const [, setSearchParams] = useSearchParams();
  const largeScreen = useMediaQuery('(min-width: 600px)');

  const locations = useSelector(selectSensorLocations);
  const selectedSensors = useSelector(selectSelectedSensors);
  const clickedSensor = useSelector(selectClickedSensor);
  const selectedParameter = useSelector(selectSensorParameter);
  const metricData = useSelector(selectMetricData);
  const metricIndex = useSelector(selectMetricIndex);
  const geojsonData = useSelector(selectSensorGeojsonData);
  const averageType = useSelector(selectAverageType);
  const metricColumns = useSelector(selectMetricColumns);

  const metricRows = useSelector(selectMetricRows);

  // The highlighted bar is the reading shown on the map (undefined = the newest reading);
  // clicking a bar shows that reading on the map, the slider and LastUpdatedDisplay too
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);
  const selectedDate = selectedTimeIndex?.type === averageType ? selectedTimeIndex.date : undefined;

  const clickedLocation = getLocation(locations, clickedSensor);
  // A sensor with no column in the selected dataset (or no dataset at all) doesn't report this pollutant:
  // say so instead of showing it as offline. Until the columns are known, assume it does.
  const parameterSupported = metricColumns === undefined || !!metricColumns?.includes(clickedSensor);
  const paramDisplayName = getParamDisplayName(selectedParameter);
  const { latestValue } = getMetadata({ parameter: selectedParameter, datasourceId: clickedSensor, geojsonData });

  // Newest first, by when each period starts: SensorBarChart and the reading shown above it assume
  // this order, and season labels don't sort chronologically as text ("2027-winter" starts Dec 2026)
  // Hourly bars are only the rows fetched for this chart: the map's fetch for a chosen reading
  // also fills in this sensor's value for that row, which mustn't add a bar to the chart
  const chartData = useMemo(() => (metricData || [])
    .filter(d => d.type === averageType)
    .filter(d => averageType !== 'hour' || !metricRows || metricRows[rowKey(d.type, d.date)] < HOURLY_CHART_ROWS)
    .map(r => ({ date: r.date, value: r[clickedSensor], start: getPeriodStartDay(r.date, averageType) }))
    .sort((a, b) => String(b.start).localeCompare(String(a.start)) || String(b.date).localeCompare(String(a.date)))
    .map(({ date, value }) => ({ date, value })), [metricData, metricRows, averageType, clickedSensor]);
  const selectedRow = selectedDate ? chartData.find(d => d.date === selectedDate) : undefined;

  // The latest hourly reading shows "updated ..."; anything else describes the reading shown
  const showingLatestHour = averageType === 'hour' && (!selectedRow || selectedRow.date === chartData[0]?.date);
  const displayedRow = selectedRow || chartData[0];
  const displayedValue = showingLatestHour ? latestValue : displayedRow?.value;
  const displayedLabel = getDateLabel(displayedRow?.date, averageType);

  // Page between sensors when the clicked sensor is one of several selected (e.g. in a community area)
  const canPage = selectedSensors?.includes(clickedSensor) && selectedSensors?.length > 1;
  const pageSensor = (step) => {
    const index = selectedSensors?.indexOf(clickedSensor);
    if (index === -1) { return; }
    const newIndex = (index + step + selectedSensors.length) % selectedSensors.length;
    dispatch(setClickedSensor(selectedSensors[newIndex]));
  };

  return (
    <>
      <HeaderRow>
        <Tooltip arrow title={t('sensor.back')}>
          <IconButton aria-label={t('sensor.back')} onClick={() => dispatch(setClickedSensor()) && setSearchParams({})}>
            <MdArrowCircleLeft size={33} />
          </IconButton>
        </Tooltip>
        <SensorName $large={largeScreen}>{clickedLocation?.name}</SensorName>
        <CopyLinkToClipboard />
      </HeaderRow>

      {canPage && <IndentedRow $align={'center'} style={{ justifyContent: 'flex-start', gap: '0.5rem', marginTop: '4px' }}>
        <IconButton aria-label={t('sensor.previous')} onClick={() => pageSensor(-1)}><MdChevronLeft size={20} /></IconButton>
        <span style={{ fontFamily: 'Space Grotesk', fontSize: '14px', color: '#444444' }}>
          {t('sensor.position', { index: selectedSensors.indexOf(clickedSensor) + 1, count: selectedSensors.length })}
        </span>
        <IconButton aria-label={t('sensor.next')} onClick={() => pageSensor(1)}><MdChevronRight size={20} /></IconButton>
      </IndentedRow>}

      {!parameterSupported && <IndentedRow style={{ marginTop: canPage ? '12px' : '21px' }}>
        <UnsupportedMessage><MdOutlineInfo size={18} style={{ flexShrink: 0 }} /> {t('sensor.unsupportedParameter', { param: paramDisplayName })}</UnsupportedMessage>
      </IndentedRow>}

      {parameterSupported && <>
      <IndentedRow style={{ marginTop: canPage ? '12px' : '21px' }}>
        {showingLatestHour
          ? <LastUpdatedDisplay datasourceId={clickedSensor} style={{ margin: 0 }} />
          : <LastUpdatedDisplay
              style={{ margin: 0 }}
              label={t(`lastUpdated.pastAverage.${averageType}`)}
              detail={displayedLabel.full}
              tooltip={t(`lastUpdated.viewingPastAverage.${averageType}`, { date: displayedLabel.full })}
            />}
        <DownloadMenu selectedParameter={selectedParameter} geojsonData={geojsonData} compact={!largeScreen} />
      </IndentedRow>

      {/* Desktop: the interval picker stays on the reading's line and narrows (down to 110px, label
          truncated) when a wide reading leaves no room; it gives up width well before the badge does.
          Phones: it wraps onto its own line. */}
      <IndentedRow style={largeScreen
        ? { marginTop: '30px' }
        : { marginTop: '20px', flexWrap: 'wrap', rowGap: '12px' }}>
        <SensorValueDisplay value={displayedValue} wrapBadge={!largeScreen} />
        <FormControl variant="outlined" sx={largeScreen
          ? { marginLeft: 'auto', flex: '0 1000 157px', minWidth: '110px' }
          : { marginLeft: 'auto' }}>
          {(() => {
            const options = averageTypeOptions.map(o => (
              <MenuItem key={o.value} value={o.value} disabled={o.value !== 'hour' && !(metricIndex?.[o.value] > 0)}>
                {t(`timeslider.averageType.${o.value}`)}
              </MenuItem>
            ));
            const onChange = (e) => dispatch(setAverageType(e.target.value));
            // Phones: a text link ("Hourly ▾"); larger screens: the boxed Figma dropdown
            return largeScreen
              ? <DesignSelect id="averageTypeSelect" aria-label={t('timeslider.interval')} width={157} sx={{ width: '100%' }} value={averageType} onChange={onChange}>{options}</DesignSelect>
              : <Select id="averageTypeSelect" aria-label={t('timeslider.interval')} variant={'outlined'} sx={compactIntervalSelectSx} value={averageType} onChange={onChange}>{options}</Select>;
          })()}
        </FormControl>
      </IndentedRow>

      <SensorBarChart
        data={chartData}
        averageType={averageType}
        selectedParameter={selectedParameter}
        selectedDate={selectedDate}
        onSelect={(row) => {
          // Show the same reading on the map (index = its row in the Parquet file)
          const timeIndex = toTimeIndex({ type: averageType, date: row.date }, metricRows);
          if (timeIndex) { dispatch(setSelectedTimeIndex(timeIndex)); }
          dispatch(setPanelState({ history: true }));
        }}
        showValues={averageType !== 'hour'}
      />
      </>}
    </>
  );
};
