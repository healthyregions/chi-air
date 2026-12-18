import styled from "styled-components";
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {useDispatch, useSelector} from "react-redux";
import FormControl from "@mui/material/FormControl";
import {DesignSelect} from "./DesignSelect";
import MenuItem from "@mui/material/MenuItem";
import Slider from "@mui/material/Slider";
import Tooltip from "@mui/material/Tooltip";
import useMediaQuery from "@mui/material/useMediaQuery";
import {MdOutlineCalendarMonth, MdOutlineCalendarToday} from "react-icons/md";
import {useTranslation} from "react-i18next";
import {
  selectAverageType, selectMetricData, selectMetricIndex, selectMetricRows, selectSelectedTimeIndex,
  setAverageType, setSelectedTimeIndex
} from "../../store/slices/sensorDataSlice";
import {selectPanelState, setPanelState} from "../../store/slices/legacyStoreSlice";
import {
  averageTypeOptions, formatDayLabel, getDateLabel, getDefaultExploreRange, getPeriodStartDay, sortReadings, toTimeIndex
} from "./common";

// Figma v3.2: "Change Over Time - Default" / "Change Over Time - No results" (500x232)
const TRACK_LEFT = 83;
const TRACK_RIGHT = 88;
const ERROR_RED = '#E4002B';

// Round button that opens/closes the card (Figma: calendar icon in a 36px circle).
// Desktop: at the bottom left on the card's right edge, as the old time slider's button was.
// Phones: under the legend's key button (see AQColorScale).
const ToggleButton = styled.button`
    position: absolute;
    z-index: 4;
    box-sizing: border-box;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border-radius: 50%;
    border: 1px solid #41B6E6;
    background: #ffffff;
    color: #005899;
    box-shadow: 2px 2px 4px 0px #1e1e1e0d;
    cursor: pointer;
`;

const Card = styled.section`
    position: fixed;
    z-index: 7;
    left: ${({ $large }) => $large ? '2rem' : '.5em'};
    // Phones: below the stacked legend and Explore buttons
    ${({ $large }) => $large ? 'bottom: 2rem;' : 'top: 104px;'}
    box-sizing: border-box;
    width: 500px;
    max-width: calc(100% - 1em);
    // Phones: stop short of the map's zoom/geolocate buttons at the right edge
    @media (max-width: 600px) { max-width: calc(100% - 1em - 44px); }
    border: 1px solid #41B6E6;
    border-radius: 8px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(240, 248, 252, 0.95) 100%);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    color: #444444;
    font-family: 'Space Grotesk', sans-serif;
`;

const HeaderRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 23px 21px 0 19px;
    @media (max-width: 600px) { padding: 16px 12px 0 12px; gap: 8px; }
`;

const Title = styled.h2`
    margin: 0;
    font-family: Lexend, sans-serif;
    font-weight: 400;
    font-size: 18px;
    color: #444444;
    @media (max-width: 600px) { font-size: 16px; }
`;

const SliderArea = styled.div`
    position: relative;
    height: 71px;
    margin: 19px ${TRACK_RIGHT}px 0 ${TRACK_LEFT}px;
    @media (max-width: 600px) { margin: 12px 24px 0 24px; }
`;

const ThumbLabel = styled.div`
    position: absolute;
    top: 0;
    font-weight: 500;
    font-size: 16px;
    color: #005899;
    white-space: nowrap;
`;

const sliderSx = {
  position: 'absolute',
  top: '34px',
  padding: '7px 0 !important',
  color: '#005899',
  '& .MuiSlider-rail': { backgroundColor: '#41B6E6', opacity: 1, height: '2px' },
  '& .MuiSlider-track': { display: 'none' },
  '& .MuiSlider-thumb': {
    width: '16px',
    height: '16px',
    backgroundColor: '#005899',
    boxShadow: 'none',
    '&:hover, &.Mui-focusVisible, &.Mui-active': { boxShadow: '0 0 0 6px rgba(0, 88, 153, 0.16)' },
  },
  '&.Mui-disabled .MuiSlider-thumb': { backgroundColor: '#44444480' },
};

const BottomRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 21px 0 17px;
    height: 20px;
    gap: 8px;
    @media (max-width: 600px) { padding: 0 10px; gap: 4px; }
`;

const DateButton = styled.label`
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
    font-size: 16px;
    color: #444444;
    white-space: nowrap;
    cursor: pointer;
    @media (max-width: 600px) { font-size: 13px; gap: 4px; }

    svg { color: #005899; flex-shrink: 0; }

    // The native date picker sits invisibly on top, so a click anywhere opens it
    input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        opacity: 0;
        cursor: pointer;
        border: 0;
        padding: 0;
    }
    input::-webkit-calendar-picker-indicator {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        cursor: pointer;
    }
    &:focus-within { outline: 2px solid #41B6E6; outline-offset: 2px; border-radius: 4px; }
`;

const Caret = () => (
  <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true" style={{ marginLeft: '2px' }}>
    <polygon points="0,0 10,0 5,6" fill="currentColor" />
  </svg>
);

const Results = styled.span`
    font-size: 14px;
    color: ${({ $error }) => $error ? ERROR_RED : '#444444'};
    white-space: nowrap;
    @media (max-width: 600px) { font-size: 11px; }
`;

const Message = styled.div`
    min-height: 51px;
    box-sizing: border-box;
    padding-top: 15px;
    text-align: center;
    font-size: 14px;
    color: ${ERROR_RED};
`;

const DatePicker = ({ label, value, onChange }) => (
  <DateButton>
    <MdOutlineCalendarToday size={12} />
    {formatDayLabel(value)}
    <Caret />
    <input type="date" aria-label={label} value={value || ''} required
           onChange={(e) => e.target.value && onChange(e.target.value)} />
  </DateButton>
);

// Slider label for one date, e.g. "April 2026" or "5:00 PM, 15 Nov 2026"
const getThumbLabel = (date, averageType, lng) => {
  if (averageType === 'month') {
    const [y, m] = String(date).split('-').map(Number);
    return new Intl.DateTimeFormat(lng, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
  }
  return getDateLabel(date, averageType).full;
};

// Opening/closing only shows or hides the card: the reading chosen here (selectedTimeIndex) stays on the map
const useExploreOpen = () => {
  const dispatch = useDispatch();
  const open = !!useSelector(selectPanelState)?.history;
  const setOpen = (value) => dispatch(setPanelState({ history: value }));
  return [open, setOpen];
};

export const ExploreToggleButton = ({ style }) => {
  const { t } = useTranslation('panel');
  const [open, setOpen] = useExploreOpen();
  return (
    <Tooltip arrow placement={'right'} title={open ? t('timeslider.close') : t('timeslider.open')}>
      <ToggleButton style={style} $active={open} aria-pressed={open} aria-label={t('timeslider.open')}
                    onClick={() => setOpen(!open)}>
        <MdOutlineCalendarMonth size={20} />
      </ToggleButton>
    </Tooltip>
  );
};

/**
 * "Explore Over Time": pick an interval and date range, then slide through it;
 * the map shows every sensor's reading for the chosen date.
 */
export const ExploreOverTime = () => {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation('panel');
  const lng = i18n.resolvedLanguage;
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const [open] = useExploreOpen();
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);
  const averageType = useSelector(selectAverageType);
  const metricIndex = useSelector(selectMetricIndex);
  const metricData = useSelector(selectMetricData);
  const metricRows = useSelector(selectMetricRows);

  // This interval's readings, oldest -> newest (`day` = the day each period starts)
  const rows = useMemo(() => sortReadings(metricData, averageType), [metricData, averageType]);

  // Start/end dates (YYYY-MM-DD); undefined uses a default range for the interval
  const [storedRange, setRange] = useState();
  useEffect(() => setRange(undefined), [averageType]);
  const latestDay = rows[rows.length - 1]?.day;
  const range = useMemo(() => storedRange || getDefaultExploreRange(averageType, latestDay), [storedRange, averageType, latestDay]);
  const readingsIn = (r) => rows.filter(row => row.day >= r.start && row.day <= r.end);
  const results = useMemo(() => rows.filter(r => r.day >= range.start && r.day <= range.end), [rows, range]);
  const loading = open && rows.length === 0;

  // The reading shown on the map (kept in step with the interval by ParquetReaderComponent);
  // nothing chosen means the newest reading
  const selectedDate = selectedTimeIndex?.type === averageType ? selectedTimeIndex.date : undefined;
  const shownByMap = selectedDate ?? rows[rows.length - 1]?.date;
  const selectedDay = selectedDate ? getPeriodStartDay(selectedDate, averageType) : undefined;
  const choose = (row) => {
    const timeIndex = toTimeIndex(row, metricRows);
    if (timeIndex) { dispatch(setSelectedTimeIndex(timeIndex)); }
  };

  // A reading chosen elsewhere (e.g. a bar in the sensor's chart) widens the range to include it;
  // going back to the latest reading (e.g. Reset Map) restores the default range
  const prevSelection = useRef();
  useEffect(() => {
    const prev = prevSelection.current;
    prevSelection.current = selectedTimeIndex;
    if (prev === selectedTimeIndex) { return; }
    if (!selectedTimeIndex) {
      if (prev) { setRange(undefined); }
    } else if (selectedDay && (selectedDay < range.start || selectedDay > range.end)) {
      setRange({
        start: selectedDay < range.start ? selectedDay : range.start,
        end: selectedDay > range.end ? selectedDay : range.end,
      });
    }
  }, [selectedTimeIndex, selectedDay, range]);

  // Changing the range here moves the map to the newest reading in it, if the shown one is outside it
  const changeRange = (next) => {
    setRange(next);
    const inRange = readingsIn(next);
    if (inRange.length && !inRange.find(r => r.date === shownByMap)) {
      choose(inRange[inRange.length - 1]);
    }
  };

  // While dragging, only the label moves; the map's readings are fetched on release
  const [dragIndex, setDragIndex] = useState(null);
  const shownDate = dragIndex !== null ? results[dragIndex]?.date : shownByMap;
  const index = Math.max(0, results.findIndex(r => r.date === shownDate));
  const percent = results.length > 1 ? index / (results.length - 1) : 0.5;
  // Centered over the thumb, but kept inside the card near either end of the track
  const areaRef = useRef();
  const labelRef = useRef();
  const [labelLeft, setLabelLeft] = useState(0);
  useLayoutEffect(() => {
    const area = areaRef.current?.getBoundingClientRect();
    const card = areaRef.current?.parentElement?.getBoundingClientRect();
    const width = labelRef.current?.offsetWidth || 0;
    if (!area || !card) { return; }
    const centered = percent * area.width - width / 2;
    const minLeft = card.left + 12 - area.left;
    const maxLeft = card.right - 12 - area.left - width;
    setLabelLeft(Math.round(Math.min(maxLeft, Math.max(minLeft, centered))));
  }, [percent, shownDate, averageType, largeScreen]);
  const noResults = !loading && results.length === 0;

  // Desktop toggle: on the card's right edge when open; at the screen edge, in line with
  // the legend's button, when closed
  const desktopToggle = largeScreen && <ExploreToggleButton style={{
    position: 'fixed',
    zIndex: 8,
    bottom: 'calc(2rem + 20px)',
    left: open ? 'calc(2rem + min(500px, 100vw - 1em) - 18px)' : '22px',
    transition: '500ms all',
  }} />;

  if (!open) { return desktopToggle || null; }

  return (
    <>
      {desktopToggle}
      {<Card $large={largeScreen} aria-label={t('timeslider.exploreTitle')}>
        <HeaderRow>
          <Title>{t('timeslider.exploreTitle')}</Title>
          <FormControl variant="outlined">
            <DesignSelect id="exploreIntervalSelect" aria-label={t('timeslider.interval')} width={largeScreen ? 157 : 130}
                          value={averageType} onChange={(e) => dispatch(setAverageType(e.target.value))}>
              {averageTypeOptions.map(o => (
                <MenuItem key={o.value} value={o.value} disabled={o.value !== 'hour' && !(metricIndex?.[o.value] > 0)}>
                  {t(`timeslider.averageType.${o.value}`)}
                </MenuItem>
              ))}
            </DesignSelect>
          </FormControl>
        </HeaderRow>

        <SliderArea ref={areaRef}>
          {shownDate && <ThumbLabel ref={labelRef} style={{ left: labelLeft }}>{getThumbLabel(shownDate, averageType, lng)}</ThumbLabel>}
          <Slider
            aria-label={t('timeslider.date')}
            sx={sliderSx}
            min={0}
            max={Math.max(0, results.length - 1)}
            step={1}
            value={results.length > 1 ? index : 0}
            disabled={results.length < 2}
            getAriaValueText={(i) => results[i] ? getThumbLabel(results[i].date, averageType, lng) : ''}
            onChange={(e, i) => setDragIndex(i)}
            onChangeCommitted={(e, i) => { setDragIndex(null); choose(results[i]); }}
          />
        </SliderArea>

        <BottomRow>
          <DatePicker label={t('timeslider.startDate')} value={range.start}
                      onChange={(start) => changeRange({ ...range, start })} />
          <Results $error={noResults} role={'status'}>{loading ? t('timeslider.loading') : t('timeslider.results', { count: results.length })}</Results>
          <DatePicker label={t('timeslider.endDate')} value={range.end}
                      onChange={(end) => changeRange({ ...range, end })} />
        </BottomRow>

        <Message>{noResults && t('timeslider.changeRange')}</Message>
      </Card>}
    </>
  );
};
