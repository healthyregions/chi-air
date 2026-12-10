import {MdOutlineUpdate} from "react-icons/md";
import {
  selectSensorGeojsonData,
  selectSensorParameter
} from "../../store/slices/sensorDataSlice";
import {useSelector} from "react-redux";
import Tooltip from "@mui/material/Tooltip";
import {formatLongDate, formatTime, getMetadata, parseUtcTimestamp} from "./common";

const textStyle = { fontWeight: 400, fontSize: '14px', color: '#444444', fontFamily: 'Space Grotesk' };
const dottedStyle = { textDecoration: 'underline', textDecorationStyle: 'dotted', textDecorationColor: '#41B6E6' };

/**
 * "updated 5:00 AM, 15 Nov 2026" for the latest hourly reading.
 * Pass `label` + `detail` to describe a different reading instead,
 * e.g. label="past monthly average" detail="Nov 2026".
 */
export const LastUpdatedDisplay = ({ timestamp, datasourceId, label, detail, tooltip, style }) => {
  const geojsonData = useSelector(selectSensorGeojsonData);
  const selectedParameter = useSelector(selectSensorParameter);

  const { latestRow } = getMetadata({ parameter: selectedParameter, geojsonData, datasourceId });
  const utc = parseUtcTimestamp(timestamp || latestRow?.['date']);
  const hasDate = !!utc && !Number.isNaN(utc.getTime());

  return (
    <div style={{ margin: '1.5rem 0 0.5rem', ...style }}>
      <span style={{ display: 'inline-flex', alignItems: 'flex-start', ...textStyle }}>
        <MdOutlineUpdate size={12} style={{ color: '#41B6E6', marginRight: '6px', marginTop: '4px', flexShrink: 0 }} />
        {label ? <span>
          <Tooltip arrow title={tooltip || ''}><span style={dottedStyle}>{label}</span></Tooltip>
          {detail && <><br />{detail}</>}
        </span> : <span>
          <Tooltip arrow title={hasDate ? `Updated hourly: ${utc.toUTCString()}` : ''}>
            <span style={{ ...dottedStyle, marginRight: '0.25rem' }}>updat{hasDate ? 'ed' : 'ing'}</span>
          </Tooltip>
          {hasDate ? `${formatTime(utc)}, ${formatLongDate(utc)}` : 'Loading, Please Wait...'}
        </span>}
      </span>
    </div>
  );
};
