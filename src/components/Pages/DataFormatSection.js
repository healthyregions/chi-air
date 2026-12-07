import styled from 'styled-components';
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import {FaCaretDown, FaCaretRight} from "react-icons/fa";
import {CHICAGO_TZ} from "../../utils/dataDownload";

// MINIO => host="http://localhost:9000" bucket_name="chicago-aq"
// AWS S3 => host="s3.us-east-2.amazonaws.com" bucket_name="chicago-aq"
const s3endpoint = process.env.REACT_APP_S3_ENDPOINT_URL;
const bucketName = process.env.REACT_APP_S3_BUCKET_NAME;
const s3prefix = `${s3endpoint}/${bucketName}/current`;

const FRONTEND_REPO = 'https://github.com/healthyregions/chi-air';
const PIPELINE_REPO = 'https://github.com/healthyregions/clarity-aq-pipeline';

// Accordion styling mirrors the FAQ section on the About page
const FormatAccordion = styled(Accordion)`
    && {
        background: transparent;
        box-shadow: none;
        border: 0;
        margin: 0 0 0.5rem;
    }

    &&:before {
        display: none;
    }

    &&.Mui-expanded {
        margin: 0 0 0.5rem;
    }
`;

const FormatAccordionSummary = styled(AccordionSummary)`
    && {
        padding: 0;
        min-height: 0;
        flex-direction: row-reverse;
        align-items: flex-start;
        gap: 0.5rem;
    }

    && .MuiAccordionSummary-content,
    && .MuiAccordionSummary-content.Mui-expanded {
        margin: 0;
    }

    && .MuiAccordionSummary-expandIconWrapper {
        color: #005899;
        font-size: 18px;
        margin-top: 0.375rem;
    }
`;

const FormatAccordionDetails = styled(AccordionDetails)`
    && {
        padding: 1rem 0 1rem 1.5rem;
    }

    @media (max-width: 600px) {
        && {
            padding-left: 0;
        }
    }
`;

const FormatQuestion = styled.span`
    color: #444444;
    font-family: Space Grotesk,serif;
    font-size: ${({ $largeScreen }) => $largeScreen ? '24px' : '20px'};
    font-weight: 400;
    line-height: 1.2;
`;

const FormatAnswer = styled.div`
    max-width: 860px;
    color: #444444;
    font-family: Space Grotesk,serif;
    font-size: ${({ $largeScreen }) => $largeScreen ? '18px' : '16px'};
    font-weight: 400;
    line-height: 1.45;

    p {
        margin: 0 0 1rem;
    }

    ul {
        margin: 0 0 1rem;
        padding-left: 1.5rem;
    }

    li {
        margin-bottom: 0.25rem;
    }

    code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.9em;
        background: rgba(65, 182, 230, 0.15);
        padding: 0.05em 0.3em;
        border-radius: 4px;
        overflow-wrap: anywhere;
    }

    a {
        color: #005899;
    }
`;

const TableScroll = styled.div`
    overflow-x: auto;
    margin: 0 0 1rem;
`;

const DictionaryTable = styled.table`
    border-collapse: collapse;
    width: 100%;
    font-size: 0.9em;

    th, td {
        text-align: left;
        vertical-align: top;
        padding: 0.5rem 0.75rem;
        border-bottom: 1px solid #9BC4DF;
    }

    th {
        color: #005899;
        font-weight: 700;
        white-space: nowrap;
    }

    td:first-child {
        white-space: nowrap;
    }

    @media (min-width: 601px) {
        td code {
            white-space: nowrap;
            overflow-wrap: normal;
        }
    }

    /* On narrow screens, stack each row's cells instead of squeezing them into columns */
    @media (max-width: 600px) {
        thead {
            display: none;
        }

        tr, td {
            display: block;
        }

        tr {
            padding: 0.5rem 0;
            border-bottom: 1px solid #9BC4DF;
        }

        td {
            padding: 0.125rem 0;
            border-bottom: 0;
        }

        td:first-child {
            font-weight: 700;
            white-space: normal;
        }
    }
`;

const Dictionary = ({ headers, rows }) => (
  <TableScroll>
    <DictionaryTable>
      <thead>
        <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map(([first, ...rest]) => (
          <tr key={typeof first === 'string' ? first : first.key}>
            <td>{first}</td>
            {rest.map((cell, i) => <td key={i}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </DictionaryTable>
  </TableScroll>
);

const ExternalLink = ({ href, children }) => (
  <a href={href} target={'_blank'} rel={'noreferrer'}>{children}</a>
);

export const dataFormatTopics = [
  {
    id: 'download-columns',
    question: 'What columns are in my CSV download?',
    answer: <>
      <p>
        Each row of the CSV is one reading from one sensor location for one time period. When you select more than one
        metric, they are combined into the same row, with one column per metric.
      </p>
      <Dictionary
        headers={['Column', 'Description']}
        rows={[
          [<code key="datasourceId">datasourceId</code>, 'Unique, stable ID for the physical sensor location (e.g. DACZY2913). Use this to join with other downloads.'],
          [<code key="name">name</code>, 'Human-readable sensor name, usually the community area followed by a number (e.g. "Rogers Park 2").'],
          [<code key="community">community</code>, 'Name of the Chicago community area the sensor is in.'],
          [<code key="comarea">comarea</code>, <>Number (1-77) of that community area. <code>community</code> and <code>comarea</code> always refer to the same area.</>],
          [<code key="ward">ward</code>, 'Chicago city council ward the sensor is in (2023 ward boundaries).'],
          [<code key="zip">zip</code>, 'ZIP code the sensor is in.'],
          [<code key="latitude">latitude</code>, 'Sensor latitude (WGS 84).'],
          [<code key="longitude">longitude</code>, 'Sensor longitude (WGS 84).'],
          [<code key="period">period</code>, <>Granularity of the reading: <code>hour</code>, <code>day</code>, <code>week</code>, <code>month</code>, <code>season</code>, or <code>year</code>.</>],
          [<code key="date">date</code>, 'The time period the reading covers. The format depends on the period (see "How are dates formatted?").'],
          [<code key="nowcast_aqi">nowcast_aqi</code>, 'NowCast AQI value, if AQI was selected.'],
          [<code key="clarity_pm25">clarity_pm25</code>, 'PM2.5 concentration in μg/m³, if PM2.5 was selected.'],
          [<code key="clarity_no2">clarity_no2</code>, 'NO₂ concentration in ppb, if NO2 was selected.'],
        ]}
      />
      <p>
        A metric column is left empty when that sensor has no valid reading for that metric in that period.
      </p>
    </>
  },
  {
    id: 'download-geojson',
    question: 'How is the GeoJSON download structured?',
    answer: <>
      <p>
        The GeoJSON download is a <code>FeatureCollection</code> with one <code>Point</code> feature per sensor
        location. Each feature's <code>properties</code> contain the same location fields as the CSV
        (<code>datasourceId</code>, <code>name</code>, <code>community</code>, <code>comarea</code>, <code>ward</code>, <code>zip</code>)
        and a <code>readings</code> list. Each reading has a <code>period</code>, a <code>date</code>, and one value per
        selected metric.
      </p>
      <p>
        This keeps the file small while still letting you put the sensors on a map in tools such as QGIS or ArcGIS.
        If you want one row per reading for a spreadsheet or statistics package, choose CSV instead.
      </p>
    </>
  },
  {
    id: 'metrics-units',
    question: 'What do the metrics measure, and in what units?',
    answer: <>
      <Dictionary
        headers={['Metric', 'Column', 'Units', 'Description']}
        rows={[
          ['AQI', <code key="aqi">nowcast_aqi</code>, 'Index (no units)', <>NowCast Air Quality Index for PM2.5, computed by Clarity following EPA guidelines. The NowCast uses a weighted average of the past 12 hours, so it responds to sudden changes faster than a 24-hour AQI. See <ExternalLink href={'https://www.airnow.gov/aqi/aqi-basics/'}>AirNow's AQI basics</ExternalLink> for how to read the values.</>],
          ['PM2.5', <code key="pm25">clarity_pm25</code>, 'μg/m³', 'Concentration of fine particulate matter (2.5 microns or smaller), after Clarity\'s QA/QC and calibration.'],
          ['NO2', <code key="no2">clarity_no2</code>, 'ppb', 'Concentration of nitrogen dioxide, after Clarity\'s QA/QC and calibration.'],
        ]}
      />
      <p>
        These are low-cost sensors that indicate how air quality varies across neighborhoods. They are not regulatory
        reference monitors, so they cannot be used to judge compliance with EPA air quality standards.
      </p>
    </>
  },
  {
    id: 'granularity',
    question: 'What do the granularity types mean?',
    answer: <>
      <p>
        Hourly values come straight from Clarity. Longer periods are averages of the valid shorter periods inside them.
        A period is only included when enough of it has valid data:
      </p>
      <Dictionary
        headers={['Type', 'Average of', 'Minimum to be included']}
        rows={[
          ['Hour', 'Measurements within the hour', 'At least 75% complete'],
          ['Day', 'Valid hours', 'More than 20 valid hours'],
          ['Week', 'Valid days', 'More than 5 valid days'],
          ['Month', 'Valid days', 'More than 21 valid days'],
          ['Season', 'Valid days', 'More than 60 valid days'],
          ['Year', 'Valid days', 'More than 220 valid days'],
        ]}
      />
      <p>
        Because of these minimums, a period can be missing for one sensor even when other sensors have it (for example,
        if that sensor was offline for maintenance). Season and year averages only appear once a full season or year of
        data has been collected.
      </p>
    </>
  },
  {
    id: 'date-formats',
    question: 'How are dates formatted?',
    answer: <>
      <Dictionary
        headers={['Type', 'Example', 'Meaning']}
        rows={[
          ['Hour', <code key="hour">2026-11-20T18:00:00Z</code>, <>The hour <b>starting</b> at this time, so this example covers 18:00 to 19:00 UTC. Shown in UTC (ending in <code>Z</code>), or with a UTC offset such as <code>-06:00</code> when converted to Chicago time.</>],
          ['Day', <code key="day">2026-11-19</code>, 'A calendar day.'],
          ['Week', <code key="week">2026-W46</code>, 'An ISO 8601 week, Monday through Sunday. Week 1 is the week that contains January 4th.'],
          ['Month', <code key="month">2026-10</code>, 'A calendar month.'],
          ['Season', <code key="season">2026-winter</code>, <>Winter (Dec-Feb), <code>spring</code> (Mar-May), <code>summer</code> (Jun-Aug), or <code>autumn</code> (Sep-Nov). Winter includes December of the <em>previous</em> year, so <code>2026-winter</code> is December 2025 through February 2026.</>],
          ['Year', <code key="year">2026</code>, 'A calendar year.'],
        ]}
      />
    </>
  },
  {
    id: 'timezones',
    question: 'Which time zone are the timestamps in?',
    answer: <>
      <p>
        All data is stored in UTC (Coordinated Universal Time). UTC never changes for daylight saving time, so every
        hour has exactly one timestamp. In local time, one hour is skipped each spring and one hour happens twice
        each fall.
      </p>
      <p>
        When the <b>Localize downloaded data to {CHICAGO_TZ} timezone</b> switch is on (the default):
      </p>
      <ul>
        <li>The start and end times you pick are treated as Chicago time.</li>
        <li>
          Hourly timestamps are converted to Chicago time and include their UTC offset (<code>-06:00</code> for Central
          Standard Time, <code>-05:00</code> for Central Daylight Time). This means the two readings during the repeated
          fall hour can still be told apart.
        </li>
      </ul>
      <p>
        When the switch is off, the times you pick and all hourly timestamps are in UTC.
      </p>
      <p>
        Days, weeks, months, seasons, and years keep their original labels either way. They are calendar periods in
        UTC. For example, a daily value for <code>2026-11-19</code> covers midnight to midnight UTC. In Chicago during
        standard time, that is 6:00 PM on November 18 to 6:00 PM on November 19.
      </p>
    </>
  },
  {
    id: 'locations',
    question: 'What is the difference between a datasourceId and a sourceId?',
    answer: <>
      <p>
        Clarity uses two different IDs for each sensor:
      </p>
      <ul>
        <li>
          <code>datasourceId</code> identifies a <b>physical location</b>, such as a particular light pole. It stays the
          same over time, so all downloads are organized by it.
        </li>
        <li>
          <code>sourceId</code> identifies the <b>sensor hardware</b> installed there. If a sensor is replaced during
          maintenance, the location keeps its <code>datasourceId</code> but gets a new <code>sourceId</code>.{' '}
          <code>currentSourceId</code> is the hardware installed now.
        </li>
      </ul>
      <p>
        The source locations dataset also includes <code>sourceType</code> (only <code>CLARITY_NODE</code> sensors are
        offered here), <code>group</code>, and <code>tags</code> (for example, sensors hosted by <code>ComEd</code>).
        The <code>community</code>, <code>comarea</code>, <code>ward</code>, and <code>zip</code> columns are not provided
        by Clarity. The data pipeline adds them by checking which boundary each sensor's coordinates fall within, using
        the same boundary files as the map:
      </p>
      <ul>
        <li><code>community</code> and <code>comarea</code>: <ExternalLink href={'/geojson/community_areas.geojson'}>Chicago community areas</ExternalLink></li>
        <li><code>ward</code>: <ExternalLink href={'/geojson/boundaries_wards_2023_.geojson'}>Chicago wards (2023 boundaries)</ExternalLink></li>
        <li><code>zip</code>: <ExternalLink href={'/geojson/chiZipCodes.geojson'}>Chicago ZIP codes</ExternalLink></li>
      </ul>
    </>
  },
  {
    id: 'parquet',
    question: 'Where does this data come from, and why Parquet?',
    answer: <>
      <p>
        This page reads the same public datasets that power the map. They are stored as{' '}
        <ExternalLink href={'https://parquet.apache.org/'}>Apache Parquet</ExternalLink> files with{' '}
        <ExternalLink href={'https://parquet.apache.org/docs/file-format/data-pages/compression/'}>Brotli compression</ExternalLink>:
      </p>
      <ul>
        <li><ExternalLink href={`${s3prefix}/locations.parquet.brotli`}><code>locations.parquet.brotli</code></ExternalLink>: one row per sensor location.</li>
        <li><ExternalLink href={`${s3prefix}/nowcast_aqi.parquet.brotli`}><code>nowcast_aqi.parquet.brotli</code></ExternalLink>, <ExternalLink href={`${s3prefix}/clarity_pm25.parquet.brotli`}><code>clarity_pm25.parquet.brotli</code></ExternalLink>, and <ExternalLink href={`${s3prefix}/clarity_no2.parquet.brotli`}><code>clarity_no2.parquet.brotli</code></ExternalLink>: one file per metric.</li>
      </ul>
      <p>
        In the metric files, each row is one time period, identified by its <code>type</code> (<code>hour</code>,{' '}
        <code>day</code>, etc.) and <code>date</code>. There is one column per sensor, named by its{' '}
        <code>datasourceId</code>. Newer rows come first. This page reshapes the data into one row per sensor and period
        for your download.
      </p>
      <p>
        Parquet stores data by column and compresses it well. A browser can request just the columns it needs, such as
        one sensor's readings, instead of the whole file. That is what keeps the map fast on phones and slower
        connections. Many tools can open the Parquet files directly, including Python (pandas, Polars), R (arrow),
        and DuckDB.
      </p>
    </>
  },
  {
    id: 'pipeline',
    question: 'How is the data collected and processed?',
    answer: <>
      <p>
        An automated <ExternalLink href={PIPELINE_REPO}>data pipeline</ExternalLink> runs on GitHub Actions:
      </p>
      <ul>
        <li><b>Fetch:</b> New hourly measurements and sensor details are requested from the Clarity API about once an hour.</li>
        <li>
          <b>Clean:</b> Only Clarity's cloud-computed QA/QC values are used. Readings Clarity marks as invalid are
          dropped. Hourly values are then averaged into longer periods using the minimums listed above.
        </li>
        <li><b>Merge:</b> The cleaned values are merged into the Parquet datasets, which this page and the map read.</li>
      </ul>
      <p>
        Data that has already been published only changes if we change how it is processed and reprocess past periods.
        You can see recent runs on the <ExternalLink href={`${PIPELINE_REPO}/actions`}>pipeline's Actions page</ExternalLink>.
      </p>
    </>
  },
  {
    id: 'limitations',
    question: 'Are there known issues with the data?',
    answer: <>
      <p>We are working on a few known issues:</p>
      <ul>
        <li>
          Some older readings were collected before we switched to Clarity's QA/QC values and may include
          unrealistically high values. We plan to reprocess all older data
          (<ExternalLink href={`${PIPELINE_REPO}/issues/80`}>clarity-aq-pipeline#80</ExternalLink>).
        </li>
        <li>
          The locations dataset may contain duplicate entries for a sensor that was swapped during maintenance
          (<ExternalLink href={`${PIPELINE_REPO}/issues/79`}>clarity-aq-pipeline#79</ExternalLink>).
        </li>
        <li>
          There can be gaps in the data when sensors are offline or when readings don't meet the minimums described above.
        </li>
      </ul>
    </>
  },
  {
    id: 'source-code',
    question: 'Where can I find the source code?',
    answer: <>
      <p>Both parts of this project are open source:</p>
      <ul>
        <li><ExternalLink href={FRONTEND_REPO}>healthyregions/chi-air</ExternalLink>: this website, including this download page.</li>
        <li><ExternalLink href={PIPELINE_REPO}>healthyregions/clarity-aq-pipeline</ExternalLink>: the pipeline that fetches, cleans, and publishes the data.</li>
      </ul>
    </>
  },
];

export const allDataFormatTopicIds = dataFormatTopics.map(({ id }) => id);

export const DataFormatSection = ({ largeScreen, expandedIds, onToggle }) => (
  <div style={{ marginTop: largeScreen ? '4rem' : '2rem' }}>
    {dataFormatTopics.map((topic) => {
      const isExpanded = expandedIds.includes(topic.id);
      return (
        <FormatAccordion
          key={topic.id}
          expanded={isExpanded}
          onChange={(_, shouldExpand) => onToggle(topic.id, shouldExpand)}
        >
          <FormatAccordionSummary expandIcon={isExpanded ? <FaCaretDown /> : <FaCaretRight />}>
            <FormatQuestion $largeScreen={largeScreen}>{topic.question}</FormatQuestion>
          </FormatAccordionSummary>
          <FormatAccordionDetails>
            <FormatAnswer $largeScreen={largeScreen}>{topic.answer}</FormatAnswer>
          </FormatAccordionDetails>
        </FormatAccordion>
      );
    })}
  </div>
);
