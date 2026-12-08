import {FaHistory} from "react-icons/fa";
import {
  selectSelectedTimeIndex,
  selectSensorGeojsonData,
  selectSensorParameter
} from "../../store/slices/sensorDataSlice";
import {useSelector} from "react-redux";
import Tooltip from "@mui/material/Tooltip";
import {formatChicagoTimestamp, formatDate, formatWeekDate, fromIso} from "../../utils/dates";
import {getMetadata} from "../../utils/sensors";
import dayjs from "dayjs";
import {useTranslation} from "react-i18next";


export const LastUpdatedDisplay = ({ timestamp, datasourceId }) => {
  const geojsonData = useSelector(selectSensorGeojsonData);
  const selectedParameter = useSelector(selectSensorParameter);
  const { t, i18n } = useTranslation('panel');
  //const locations = useSelector(selectSensorLocations);
  //const metricData = useSelector(selectMetricData);
  const selectedTimeIndex = useSelector(selectSelectedTimeIndex);
  //const averageType = useSelector(selectAverageType);

  const selectedTimestamp = selectedTimeIndex?.type === 'hour' ? fromIso(selectedTimeIndex?.date) : selectedTimeIndex?.date;
  //console.log(`Dates selected: selectedTimeIndex=${JSON.stringify(selectedTimeIndex)}   selectedTimestamp=${selectedTimestamp?.toISOString()}     localized=${selectedTimestamp}`);
  // Selected average type (hour, day, week, month, season, year); the live view is hourly
  const averageType = selectedTimeIndex?.type || 'hour';

  // Season values look like "2026-spring"; season names are shared with the bar chart
  const formatSeason = (value) => {
    const [year, season] = value?.split('-') ?? [];
    const key = season?.toLowerCase() === 'autumn' ? 'fall' : season?.toLowerCase();
    return `${t(`chart.seasons.${['spring', 'summer', 'fall'].includes(key) ? key : 'winter'}`)} ${year}`;
  };

  // Localized month name, e.g. "November 2026" / "noviembre de 2026"
  const formatMonth = (value) => new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(dayjs(value).tz("utc").startOf('month').toDate());

  const template = ((type) => {
    if (type === 'hour'){
      return 'h:mmA, M/D/YY';
    } else if (type === 'day') {
      return 'M/D/YY';
    } else if (type === 'week') {
      return selectedTimeIndex?.date;
    }
    return selectedTimeIndex?.date;
  })(selectedTimeIndex?.type);

  const { latestRow } = getMetadata({ parameter: selectedParameter, geojsonData, datasourceId, selectedTimeIndex });
  const {time, utc} = (!selectedTimeIndex?.index || selectedTimeIndex?.type === 'hour') ? formatDate({
    timestamp: timestamp || latestRow?.['date'],
    format: 'long'
  }) : {time: undefined, utc: undefined};


  return (
    <div style={{ margin: '0.5rem 0' }}>
      {(!selectedTimeIndex?.index) ?
        <span style={{ fontWeight: 200, fontFamily: 'Space Grotesk' }}>
          <FaHistory style={{ transform: 'scaleX(-1)', color: 'rgba(0, 88, 153, 0.5)', marginRight: '0.35rem' }} />
          <Tooltip arrow={true} style={{ textDecoration: 'underline', textDecorationStyle: 'dotted', marginRight: '0.25rem' }} title={t('lastUpdated.tooltip', { date: utc?.toLocaleString(i18n.resolvedLanguage, { timeZone: 'UTC', dateStyle: 'full', timeStyle: 'long' }) })}>{time ? t('lastUpdated.updated') : t('lastUpdated.updating')}</Tooltip>
          {time ? formatChicagoTimestamp(utc) : `${t('lastUpdated.loading')}, ${t('lastUpdated.pleaseWait')}`}
        </span> : <span style={{ fontWeight: 200, fontFamily: 'Space Grotesk' }}>
          <FaHistory style={{ transform: 'scaleX(-1)', color: 'rgba(0, 88, 153, 0.5)', marginRight: '0.35rem' }} />
          <Tooltip arrow={true} style={{ textDecoration: 'underline', textDecorationStyle: 'dotted', marginRight: '0.25rem' }} title={t(`lastUpdated.viewingPastAverage.${averageType}`, { date: selectedTimeIndex?.type === 'hour' ? selectedTimestamp?.toUTCString() : selectedTimestamp })}>{t(`lastUpdated.pastAverage.${averageType}`)}</Tooltip>
          {
            selectedTimeIndex?.type === 'hour' ? formatChicagoTimestamp(selectedTimestamp) :
            // Daily values are calendar dates (e.g. 2026-11-19): format as-is, never shifted by timezone
            selectedTimeIndex?.type === 'day' ? dayjs(selectedTimestamp)?.format(template) :
              selectedTimeIndex?.type === 'week' ? `${formatWeekDate(selectedTimestamp)[0]} - ${formatWeekDate(selectedTimestamp)[1]}` :
                selectedTimeIndex?.type === 'month' ? formatMonth(selectedTimestamp) :
                  selectedTimeIndex?.type === 'season' ? formatSeason(selectedTimestamp) : selectedTimestamp
          }
        </span>
      }
    </div>
  );
};
