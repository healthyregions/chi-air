import styled from "styled-components";
import {useSelector} from "react-redux";
import {selectIsLoading, selectSensorParameter} from "../../store/slices/sensorDataSlice";
import {MdOutlineUpdate, MdOutlineWifiOff} from "react-icons/md";
import {useTranslation} from "react-i18next";
import useConfigText from "../../i18n/useConfigText";
import {getRange, getRangeTextColor, getUnits} from "./common";

const Container = styled.div`
    font-family: Lexend, sans-serif;
    display: grid;
    grid-template-columns: 32px minmax(0, auto);
    min-width: 0;
    column-gap: 6px;
    row-gap: 10px;
    align-items: center;
`;

// Dot: filled with the category's text color, ringed with its other color
const ColorIndicator = styled.div`
    box-sizing: border-box;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background-color: ${({ $color }) => $color};
    border: 4px solid ${({ $ring }) => $ring};
`;

const Reading = styled.div`
    display: flex;
    align-items: baseline;
    gap: 6px;
    color: ${({ $color }) => $color};
    white-space: nowrap;
`;

const NumericalValue = styled.span`
    font-weight: 700;
    font-size: 32px;
    line-height: 40px;
`;

const Units = styled.span`
    font-weight: 400;
    font-size: 24px;
`;

const CategoryBadge = styled.div`
    grid-column: 2;
    justify-self: start;
    box-sizing: border-box;
    min-height: 30px;
    // Phones wrap at 170px; larger screens stay on one line unless the badge would leave the panel
    max-width: ${({ $wrap }) => $wrap ? '170px' : '100%'};
    display: flex;
    align-items: center;
    padding: ${({ $wrap }) => $wrap ? '2px 12px' : '0 12px'};
    border: 2px solid ${({ $color }) => $color};
    border-radius: 8px;
    font-weight: 500;
    font-size: 18px;
    letter-spacing: 4px;
    text-transform: uppercase;
    color: ${({ $color }) => $color};
    white-space: normal;
    line-height: ${({ $wrap }) => $wrap ? '24px' : 'normal'};
`;

const Offline = styled.span`
    grid-column: 1 / span 2;
    display: flex;
    align-items: center;
    gap: 6px;
    color: rgba(228, 0, 43, 1);
    font-size: 16px;
`;

export const SensorValueDisplay = ({ showColor = true, style, value, wrapBadge = false }) => {
  const selectedParameter = useSelector(selectSensorParameter);
  const loading = useSelector(selectIsLoading);
  const { t } = useTranslation('panel');
  const tc = useConfigText();
  const isOffline = value === undefined || value === null || value === '' || value === 'NaN' || value === 'None' || Number.isNaN(Number(value));

  // No reading yet while data is still loading: don't report the sensor offline
  if (isOffline && loading) {
    return (
      <Container style={style}>
        <Offline style={{ color: '#005899' }}><MdOutlineUpdate size={18} /> {t('common.loadingPleaseWait')}</Offline>
      </Container>
    );
  }

  if (isOffline) {
    return (
      <Container style={style}>
        <Offline><MdOutlineWifiOff size={18} /> {t('sensor.offline')}</Offline>
        <ColorIndicator $color={'rgba(68, 68, 68, 0.2)'} $ring={'rgba(68, 68, 68, 0.3)'} />
        <CategoryBadge $color={'rgba(68, 68, 68, 0.75)'} style={{ gridColumn: 2 }}>{t('sensor.unavailable')}</CategoryBadge>
      </Container>
    );
  }

  const range = getRange(value, selectedParameter);
  const textColor = getRangeTextColor(range);
  const ring = textColor === range?.border ? range?.color : range?.border;
  const display = selectedParameter === 'nowcast_aqi' ? Math.round(Number(value)) : Number(value).toFixed(1);

  return (
    <Container style={style}>
      {showColor ? <ColorIndicator $color={textColor} $ring={ring} /> : <span />}
      <Reading $color={textColor}>
        <NumericalValue>{display}</NumericalValue>
        <Units>{getUnits(selectedParameter)}</Units>
      </Reading>
      {range && <CategoryBadge $color={textColor} $wrap={wrapBadge}>{tc('aqiLevels', range.label, 'label', range.label)}</CategoryBadge>}
    </Container>
  );
};
