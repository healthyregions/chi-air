import styled from "styled-components";
import Tooltip from "@mui/material/Tooltip";
import {useEffect, useMemo, useRef, useState} from "react";
import {MdChevronLeft, MdChevronRight} from "react-icons/md";
import {useTranslation} from "react-i18next";
import {formatValueWithUnits, getDateLabel, getRange, getRangeTextColor} from "./common";

// Figma v3.2: 10px bars, 4px apart, max 105px tall, labels below every 6th bar
const BAR_WIDTH = 10;
const BAR_GAP = 4;
const MAX_BAR_HEIGHT = 65;
const LABEL_EVERY = 6;

const ChartRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 10px;
`;

const PageButton = styled.button`
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    background: transparent;
    color: ${({ disabled }) => disabled ? '#444444' : '#005899'};
    opacity: ${({ disabled }) => disabled ? 0.5 : 1};
    cursor: ${({ disabled }) => disabled ? 'default' : 'pointer'};
`;

const Plot = styled.div`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
`;

const Bars = styled.div`
    display: flex;
    width: 100%;
    justify-content: center;
    align-items: flex-end;
    gap: ${BAR_GAP}px;
    height: ${({ $showValues }) => MAX_BAR_HEIGHT + ($showValues ? 18 : 0)}px;
`;

const BarColumn = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    flex: 0 1 ${BAR_WIDTH}px;
    min-width: 4px;
    height: 100%;
    cursor: pointer;
`;

const Bar = styled.div`
    box-sizing: border-box;
    width: 100%;
    min-height: 3px;
    border-radius: 4px 4px 0 0;
    border: ${({ $selected, $border }) => $selected ? `2.5px solid ${$border}` : '1px solid #44444480'};
    background: ${({ $color }) => $color};
`;

const BarValue = styled.span`
    margin-bottom: 3px;
    font-family: Lexend, sans-serif;
    font-size: 12px;
    font-weight: 500;
    color: ${({ $color }) => $color};
    white-space: nowrap;
`;

const AxisLabels = styled.div`
    display: flex;
    width: 100%;
    justify-content: center;
    gap: ${BAR_GAP}px;
    margin-top: 8px;
`;

const AxisLabel = styled.div`
    flex: 0 1 ${BAR_WIDTH}px;
    min-width: 4px;
    display: flex;
    justify-content: center;
    white-space: nowrap;
    text-align: center;
    font-family: Space Grotesk, sans-serif;
    font-size: 14px;
    line-height: normal;
    color: #444444;

    strong { font-weight: 700; }
`;

const EmptyMessage = styled.div`
    margin: 20px 0;
    font-family: Space Grotesk, sans-serif;
    font-size: 14px;
    color: #444444;
    text-align: center;
`;

/**
 * Bar chart of readings for one sensor.
 *
 * data: [{ date, value }] ordered newest-first (as stored in metricData)
 * selectedDate: date of the highlighted bar (defaults to the newest reading)
 * onSelect: called with a data row when a bar is clicked
 */
export const SensorBarChart = ({ data = [], averageType, selectedParameter, selectedDate, onSelect = () => {}, pageSize = 25, showValues = false }) => {
  const [page, setPage] = useState(0);
  const { t } = useTranslation('panel');

  // Reset to the newest page when the interval or pollutant changes
  const prevKey = useRef();
  useEffect(() => {
    const key = `${averageType}:${selectedParameter}`;
    if (prevKey.current !== key) {
      prevKey.current = key;
      setPage(0);
    }
  }, [averageType, selectedParameter]);

  const readings = useMemo(() => data?.filter(d => d?.value !== undefined && d?.value !== null && !Number.isNaN(Number(d?.value))) || [], [data]);
  const numPages = Math.max(1, Math.ceil(readings.length / pageSize));

  // When the highlighted bar changes (e.g. chosen on the "Explore Over Time" slider), show its page.
  // Only on a change, so paging through older readings isn't undone; it waits for the bar's data if needed.
  const pendingSelection = useRef();
  useEffect(() => { pendingSelection.current = selectedDate; }, [selectedDate]);
  useEffect(() => {
    if (!pendingSelection.current) { return; }
    const i = readings.findIndex(d => d.date === pendingSelection.current);
    if (i >= 0) {
      pendingSelection.current = undefined;
      setPage(Math.floor(i / pageSize));
    }
  }, [selectedDate, readings, pageSize]);

  // Page 0 is the newest page; display oldest -> newest, left to right
  const pageData = useMemo(() => readings.slice(page * pageSize, (page + 1) * pageSize).reverse(), [readings, page, pageSize]);
  const maxValue = useMemo(() => pageData.reduce((max, d) => Math.max(max, Number(d.value)), 0), [pageData]);

  if (pageData.length === 0) {
    return <EmptyMessage>{t('chart.noReadings')}</EmptyMessage>;
  }

  const selected = selectedDate ?? readings[0]?.date;

  return (
    <ChartRow>
      <PageButton aria-label={t('chart.older')} disabled={page >= numPages - 1} onClick={() => setPage(page + 1)}>
        <MdChevronLeft size={24} />
      </PageButton>

      <Plot>
        <Bars $showValues={showValues}>
          {pageData.map((d) => {
            const value = Number(d.value);
            const range = getRange(value, selectedParameter);
            const textColor = getRangeTextColor(range);
            const height = maxValue > 0 ? Math.max(3, Math.round((value / maxValue) * MAX_BAR_HEIGHT)) : 3;
            const label = getDateLabel(d.date, averageType);
            const displayValue = selectedParameter === 'nowcast_aqi' ? Math.round(value) : value.toFixed(1);
            return (
              <Tooltip key={d.date} arrow title={`${label.full}: ${formatValueWithUnits(value, selectedParameter)}`}>
                <BarColumn onClick={() => onSelect(d)} role={'button'} aria-label={`${label.full}: ${formatValueWithUnits(value, selectedParameter)}`}>
                  {showValues && <BarValue $color={textColor}>{displayValue}</BarValue>}
                  <Bar style={{ height }} $color={range?.color || '#d8d8d8'} $border={textColor} $selected={d.date === selected} />
                </BarColumn>
              </Tooltip>
            );
          })}
        </Bars>

        <AxisLabels>
          {pageData.map((d, i) => {
            const label = getDateLabel(d.date, averageType);
            return (
              <AxisLabel key={d.date}>
                {i % LABEL_EVERY === 0 && <span><strong>{label.primary}</strong>{label.secondary && <><br />{label.secondary}</>}</span>}
              </AxisLabel>
            );
          })}
        </AxisLabels>
      </Plot>

      <PageButton aria-label={t('chart.newer')} disabled={page === 0} onClick={() => setPage(page - 1)}>
        <MdChevronRight size={24} />
      </PageButton>
    </ChartRow>
  );
};
