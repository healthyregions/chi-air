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
import {
  selectAverageType, selectExploreDate, selectExploreOpen, selectExploreRange,
  selectMetricData, selectMetricIndex,
  setAverageType, setExploreDate, setExploreOpen, setExploreRange
} from "../../store/slices/sensorDataSlice";
import {
  averageTypeOptions, formatDayLabel, getDateLabel, getDefaultExploreRange, getPeriodStartDay
} from "./common";

// Figma v3.2: "Change Over Time - Default" / "Change Over Time - No results" (500x232)
const TRACK_LEFT = 83;
const TRACK_RIGHT = 88;
const ERROR_RED = '#E4002B';
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Round button that opens/closes the card (Figma: calendar icon in a 36px circle).
// It rides on the legend's edge, under the legend's key button (see AQColorScale).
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
    background: ${({ $active }) => $active ? '#005899' : '#ffffff'};
    color: ${({ $active }) => $active ? '#ffffff' : '#005899'};
    box-shadow: 2px 2px 4px 0px #1e1e1e0d;
    cursor: pointer;
`;

const Card = styled.section`
    position: fixed;
    z-index: 7;
    left: ${({ $large }) => $large ? '2rem' : '.5em'};
    ${({ $large }) => $large ? 'bottom: 2rem;' : 'top: 56px;'}
    box-sizing: border-box;
    width: 500px;
    max-width: calc(100% - 1em);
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
    @media (max-width: 600px) { padding: 0 12px; }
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
    @media (max-width: 600px) { font-size: 14px; gap: 5px; }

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
    @media (max-width: 600px) { font-size: 12px; }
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
const getThumbLabel = (date, averageType) => {
  if (averageType === 'month') {
    const [y, m] = String(date).split('-').map(Number);
    return `${MONTHS_LONG[m - 1]} ${y}`;
  }
  return getDateLabel(date, averageType).full;
};

export const ExploreToggleButton = ({ style }) => {
  const dispatch = useDispatch();
  const open = useSelector(selectExploreOpen);
  return (
    <Tooltip arrow placement={'right'} title={open ? 'Close Explore Over Time' : 'Explore over time'}>
      <ToggleButton style={style} $active={open} aria-pressed={open} aria-label={'Explore over time'}
                    onClick={() => dispatch(setExploreOpen(!open))}>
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
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const open = useSelector(selectExploreOpen);
  const exploreDate = useSelector(selectExploreDate);
  const storedRange = useSelector(selectExploreRange);
  const averageType = useSelector(selectAverageType);
  const metricIndex = useSelector(selectMetricIndex);
  const metricData = useSelector(selectMetricData);

  // This interval's readings, oldest -> newest
  const rows = useMemo(() => (metricData || [])
    .filter(r => r.type === averageType)
    .map(r => ({ date: r.date, day: getPeriodStartDay(r.date, averageType) }))
    .sort((a, b) => String(a.date).localeCompare(String(b.date))), [metricData, averageType]);

  const latestDay = rows[rows.length - 1]?.day;
  const range = useMemo(() => storedRange || getDefaultExploreRange(averageType, latestDay), [storedRange, averageType, latestDay]);
  const results = useMemo(() => rows.filter(r => r.day >= range.start && r.day <= range.end), [rows, range]);
  const loading = open && rows.length === 0;

  // Keep the explored date inside the results (newest by default)
  useEffect(() => {
    if (!open) { return; }
    if (!results.length) {
      if (exploreDate) { dispatch(setExploreDate(undefined)); }
    } else if (!results.find(r => r.date === exploreDate)) {
      dispatch(setExploreDate(results[results.length - 1].date));
    }
  }, [dispatch, open, results, exploreDate]);

  const index = Math.max(0, results.findIndex(r => r.date === exploreDate));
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
  }, [percent, exploreDate, averageType, largeScreen]);
  const noResults = !loading && results.length === 0;

  if (!open) { return null; }

  return (
    <>
      {<Card $large={largeScreen} aria-label={'Explore Over Time'}>
        <HeaderRow>
          <Title>Explore Over Time</Title>
          <FormControl variant="outlined">
            <DesignSelect id="exploreIntervalSelect" aria-label={'Interval'} width={largeScreen ? 157 : 130}
                          value={averageType} onChange={(e) => dispatch(setAverageType(e.target.value))}>
              {averageTypeOptions.map(o => (
                <MenuItem key={o.value} value={o.value} disabled={o.value !== 'hour' && !(metricIndex?.[o.value] > 0)}>
                  {o.label}
                </MenuItem>
              ))}
            </DesignSelect>
          </FormControl>
        </HeaderRow>

        <SliderArea ref={areaRef}>
          {exploreDate && <ThumbLabel ref={labelRef} style={{ left: labelLeft }}>{getThumbLabel(exploreDate, averageType)}</ThumbLabel>}
          <Slider
            aria-label={'Date'}
            sx={sliderSx}
            min={0}
            max={Math.max(0, results.length - 1)}
            step={1}
            value={results.length > 1 ? index : 0}
            disabled={results.length < 2}
            getAriaValueText={(i) => results[i] ? getThumbLabel(results[i].date, averageType) : ''}
            onChange={(e, i) => results[i] && dispatch(setExploreDate(results[i].date))}
          />
        </SliderArea>

        <BottomRow>
          <DatePicker label={'Start date'} value={range.start}
                      onChange={(start) => dispatch(setExploreRange({ ...range, start }))} />
          <Results $error={noResults} role={'status'}>{loading ? 'Loading...' : `Results: ${results.length}`}</Results>
          <DatePicker label={'End date'} value={range.end}
                      onChange={(end) => dispatch(setExploreRange({ ...range, end }))} />
        </BottomRow>

        <Message>{noResults && 'Change start/end date or select a new interval'}</Message>
      </Card>}
    </>
  );
};
