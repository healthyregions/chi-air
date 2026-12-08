import Grid from "@mui/material/Grid";
import {pm2_5Ranges} from "../../config";
import styled from "styled-components";
import {useDispatch, useSelector} from "react-redux";
import {selectIsLoading, selectSensorParameter, setIsLoading} from "../../store/slices/sensorDataSlice";
import {FaSlash, FaWifi} from "react-icons/fa";
import {useTranslation} from "react-i18next";
import useConfigText from "../../i18n/useConfigText";
import { colors } from '../../config';
import {useEffect, useRef, useState} from "react";

const SensorValueDisplayContainer = styled.div`
    font-family: Lexend,sans-serif;
`;

const SensorValueColorIndicator = styled.div`
    display: block;
    background-color: ${({ $color }) => $color};
    border: 4px solid ${({ $border }) => $border};
    border-radius: 100px;
    opacity: 75%;
    margin-right: 0.8rem;
    width: 32px;
    height: 32px;
`;
const SensorNumericalValue = styled.span`
    font-weight: 700;
    font-size: 36px;
    color: ${({ $color }) => $color};
`;
const SensorValueScale = styled.small`
    font-weight: 400;
    margin-left:0.3rem;
    font-size: 24px;
    color: ${({ $color }) => $color};
`;
const SensorLabelPanel = styled.div`
    border: 2px solid ${({ $color }) => $color};
    border-radius: 8px;
    padding: 0 0.75rem;
`;

const SensorValueLabel = styled.span`
    font-weight: 500;
    letter-spacing: 4px;
    text-transform: uppercase;
    color: ${({ $color }) => $color};
    font-size: 18px;
`;

export const SensorValueDisplay = ({ showColor = true, style, value }) => {
  const selectedParameter = useSelector(selectSensorParameter);
  const { t } = useTranslation('panel');
  const tc = useConfigText();

  const loading = useSelector(selectIsLoading);
  const dispatch = useDispatch();

  const scale = selectedParameter === 'nowcast_aqi' ? 'AQI' : selectedParameter === 'clarity_no2' ? 'ppb' : 'μg/m³';

  const rounded = selectedParameter === 'nowcast_aqi' ? Number(value?.toFixed(0)) : Number(value?.toFixed(1));
  const range = pm2_5Ranges?.find(r => {
    if (selectedParameter === 'nowcast_aqi') {
      return r.aqi_min <= rounded && rounded <= r.aqi_max;
    } else if (selectedParameter === 'clarity_pm25') {
      return r.pm25_min <= rounded && rounded <= r.pm25_max;
    } else if (selectedParameter === 'clarity_no2') {
      return r.no2_min <= rounded && rounded <= r.no2_max;
    } else {
      console.warn('Unrecognized parameter in SensorValueDisplay:', selectedParameter);
      return undefined;
    }
  });

  const prev = useRef(null);
  const [timer, setTimer] = useState(null);
  useEffect(() => {
    if (prev?.current !== loading) {
      prev.current = loading;
      setTimer(
        setInterval(() => {
          dispatch(setIsLoading(false));
          clearInterval(timer);
          setTimer(null);
        }, 1250)
      );
    }
  }, [loading, dispatch, timer]);

  // Compared against the English label (an id) - translate only for display
  const invertedColors = ['Good', 'Moderate'];
  const rangeLabel = range?.label ? tc('aqiLevels', range.label, 'label', range.label) : range?.label;

  const primary = invertedColors?.includes(range?.label) ? range?.border : range?.color;
  //const secondary = invertedColors?.includes(range?.label) ? range?.color : range?.border;

  return (
    <>
      <SensorValueDisplayContainer style={{...style}}>
        {/* No recent reading, report sensor offline */}
        {(timer) &&
          <Grid container spacing={0} alignItems={'center'} style={{ marginTop: '0.4rem' }}>
            <Grid size={{ xs: 12 }}>
              <Grid container spacing={0} alignItems={'center'}>
                <Grid size={{ xs: 2 }}>
                  <SensorValueColorIndicator $color={colors.chicagoLightBlue} $border={colors.chicagoBlue}></SensorValueColorIndicator>
                </Grid>
                <Grid size={{ xs: 10 }}>
                  <SensorValueScale $color={colors.chicagoBlue} style={{ margin: 0, padding: 0 }}>
                    {t('sensor.loading')}
                  </SensorValueScale>
                </Grid>
              </Grid>
            </Grid>
          </Grid>}

        {(timer) && !!rounded && <Grid container spacing={0} alignItems={'center'} marginTop={'0.5rem'}>
          <Grid offset={2} marginTop={'0.4rem'}>
            <SensorLabelPanel $color={colors.chicagoBlue}>
              <SensorValueLabel $color={colors.chicagoBlue}>
                {t('sensor.pleaseWait')}
              </SensorValueLabel>
            </SensorLabelPanel>
          </Grid>
        </Grid>}

        {/* No recent reading, report sensor offline */}
        {!(timer) && (!value || value === "NaN" || value === "None") &&
          <Grid container spacing={0} alignItems={'center'}>
            <Grid size={{ xs: 12 }}>
              <span style={{ color: 'rgba(228, 0, 43, 1)' }}>
                <>
                  <FaSlash style={{ transform: 'scaleX(-1)', position: 'absolute'}}></FaSlash>
                  <FaWifi></FaWifi>
                </> {t('sensor.offline')}
              </span>
            </Grid>
            <Grid size={{ xs: 12 }} style={{ marginTop: '2rem' }}>
              <Grid container spacing={0} alignItems={'center'}>
                <Grid size={{ xs: 2 }}>
                  <SensorValueColorIndicator $color={'rgba(68, 68, 68, 0.2)'} $border={'rgba(68, 68, 68, 0.3)'}></SensorValueColorIndicator>
                </Grid>
                <Grid size={{ xs: 10 }}>
                  <SensorValueLabel $color={'rgba(68, 68, 68, 0.75)'}>
                    {rounded ? rangeLabel : t('sensor.unavailable')}
                  </SensorValueLabel>
                </Grid>
              </Grid>
            </Grid>
          </Grid>}

        {/* Show latest reading */}
        {!(timer) && !!rounded && <Grid container spacing={0} alignItems={'center'}>
          {showColor && <SensorValueColorIndicator $color={range?.color} $border={range?.border}></SensorValueColorIndicator>}
          <Grid>
            <SensorNumericalValue $color={rounded ? primary : 'rgba(68, 68, 68, 0.75)'}>
              {selectedParameter === 'nowcast_aqi' && Number(rounded).toFixed(0)}
              {/*{selectedParameter === 'mean_pm25' && Number(rounded).toFixed(1)}*/}
              {selectedParameter === 'clarity_pm25' && Number(rounded).toFixed(1)}
              {selectedParameter === 'clarity_no2' && Number(rounded).toFixed(1)}
            </SensorNumericalValue>
            <SensorValueScale $color={rounded ? primary : 'rgba(68, 68, 68, 0.75)'}>{scale}</SensorValueScale>
          </Grid>
        </Grid>}

        {!(timer) && !!rounded && <Grid container spacing={0} alignItems={'center'} marginTop={'0.5rem'}>
          <Grid offset={2}>
            <SensorLabelPanel $color={primary}>
              <SensorValueLabel $color={rounded ? primary : 'rgba(68, 68, 68, 0.75)'}>
                {rounded ? rangeLabel : t('sensor.unavailable')}
              </SensorValueLabel>
            </SensorLabelPanel>
          </Grid>
        </Grid>}
      </SensorValueDisplayContainer>
    </>
  );
};
