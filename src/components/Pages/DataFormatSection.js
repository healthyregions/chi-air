import styled from 'styled-components';
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import {FaCaretDown, FaCaretRight} from "react-icons/fa";
import {CHICAGO_TZ} from "../../utils/dataDownload";
import { useTranslation, Trans } from 'react-i18next';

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

// Formatting tags available in every translated sentence (see src/locales/<lang>/download.json)
const baseComponents = { code: <code />, b: <b />, em: <em /> };

// Builds the topics in the current language. Codes, file names and examples stay literal (never translated).
const buildTopics = (t) => {
  // Translated sentence under dataFormat.topics.<key>, with optional extra link tags
  const T = (key, links = {}) => (
    <Trans t={t} i18nKey={`dataFormat.topics.${key}`}
           values={{ timezone: CHICAGO_TZ }}
           components={{ ...baseComponents, ...links }} />
  );
  const h = (key) => t(`dataFormat.table.${key}`);
  const g = (type) => t(`granularity.${type}`);
  const link = (href) => <ExternalLink href={href} />;
  const columnRow = (name) => [<code key={name}>{name}</code>, T(`columns.rows.${name}`)];

  return [
    {
      id: 'download-columns',
      question: t('dataFormat.topics.columns.question'),
      answer: <>
        <p>{T('columns.intro')}</p>
        <Dictionary
          headers={[h('column'), h('description')]}
          rows={['datasourceId', 'name', 'community', 'comarea', 'ward', 'zip', 'latitude', 'longitude', 'period',
                 'date', 'nowcast_aqi', 'clarity_pm25', 'clarity_no2'].map(columnRow)}
        />
        <p>{T('columns.empty')}</p>
      </>
    },
    {
      id: 'download-geojson',
      question: t('dataFormat.topics.geojson.question'),
      answer: <>
        <p>{T('geojson.structure')}</p>
        <p>{T('geojson.why')}</p>
      </>
    },
    {
      id: 'metrics-units',
      question: t('dataFormat.topics.metrics.question'),
      answer: <>
        <Dictionary
          headers={[h('metric'), h('column'), h('units'), h('description')]}
          rows={[
            ['AQI', <code key="aqi">nowcast_aqi</code>, t('dataFormat.topics.metrics.aqiUnits'),
              T('metrics.aqi', { aqiLink: link('https://www.airnow.gov/aqi/aqi-basics/') })],
            ['PM2.5', <code key="pm25">clarity_pm25</code>, 'μg/m³', T('metrics.pm25')],
            ['NO2', <code key="no2">clarity_no2</code>, 'ppb', T('metrics.no2')],
          ]}
        />
        <p>{T('metrics.lowCost')}</p>
      </>
    },
    {
      id: 'granularity',
      question: t('dataFormat.topics.granularity.question'),
      answer: <>
        <p>{T('granularity.intro')}</p>
        <Dictionary
          headers={[h('type'), h('averageOf'), h('minimum')]}
          rows={[
            ['hour', 'hour'], ['day', 'validHours'], ['week', 'validDays'],
            ['month', 'validDays'], ['season', 'validDays'], ['year', 'validDays'],
          ].map(([type, averageOf]) => [
            <span key={type}>{g(type)}</span>,
            t(`dataFormat.topics.granularity.averageOf.${averageOf}`),
            t(`dataFormat.topics.granularity.minimum.${type}`),
          ])}
        />
        <p>{T('granularity.gaps')}</p>
      </>
    },
    {
      id: 'date-formats',
      question: t('dataFormat.topics.dates.question'),
      answer: <>
        <Dictionary
          headers={[h('type'), h('example'), h('meaning')]}
          rows={[
            ['hour', '2026-11-20T18:00:00Z'], ['day', '2026-11-19'], ['week', '2026-W46'],
            ['month', '2026-10'], ['season', '2026-winter'], ['year', '2026'],
          ].map(([type, example]) => [
            <span key={type}>{g(type)}</span>,
            <code key={example}>{example}</code>,
            T(`dates.${type}`),
          ])}
        />
      </>
    },
    {
      id: 'timezones',
      question: t('dataFormat.topics.timezones.question'),
      answer: <>
        <p>{T('timezones.utc')}</p>
        <p>{T('timezones.switchOn')}</p>
        <ul>
          <li>{T('timezones.pickChicago')}</li>
          <li>{T('timezones.hourlyChicago')}</li>
        </ul>
        <p>{T('timezones.switchOff')}</p>
        <p>{T('timezones.periods')}</p>
      </>
    },
    {
      id: 'locations',
      question: t('dataFormat.topics.locations.question'),
      answer: <>
        <p>{T('locations.intro')}</p>
        <ul>
          <li>{T('locations.datasourceId')}</li>
          <li>{T('locations.sourceId')}</li>
        </ul>
        <p>{T('locations.otherColumns')}</p>
        <ul>
          <li>{T('locations.communityFile', { fileLink: link('/geojson/community_areas.geojson') })}</li>
          <li>{T('locations.wardFile', { fileLink: link('/geojson/boundaries_wards_2023_.geojson') })}</li>
          <li>{T('locations.zipFile', { fileLink: link('/geojson/chiZipCodes.geojson') })}</li>
        </ul>
      </>
    },
    {
      id: 'parquet',
      question: t('dataFormat.topics.parquet.question'),
      answer: <>
        <p>{T('parquet.intro', {
          parquetLink: link('https://parquet.apache.org/'),
          brotliLink: link('https://parquet.apache.org/docs/file-format/data-pages/compression/'),
        })}</p>
        <ul>
          <li>{T('parquet.locationsFile', { fileLink: link(`${s3prefix}/locations.parquet.brotli`) })}</li>
          <li>{T('parquet.metricFiles', {
            aqiFile: link(`${s3prefix}/nowcast_aqi.parquet.brotli`),
            pm25File: link(`${s3prefix}/clarity_pm25.parquet.brotli`),
            no2File: link(`${s3prefix}/clarity_no2.parquet.brotli`),
          })}</li>
        </ul>
        <p>{T('parquet.layout')}</p>
        <p>{T('parquet.why')}</p>
      </>
    },
    {
      id: 'pipeline',
      question: t('dataFormat.topics.pipeline.question'),
      answer: <>
        <p>{T('pipeline.intro', { pipelineLink: link(PIPELINE_REPO) })}</p>
        <ul>
          <li>{T('pipeline.fetch')}</li>
          <li>{T('pipeline.clean')}</li>
          <li>{T('pipeline.merge')}</li>
        </ul>
        <p>{T('pipeline.changes', { actionsLink: link(`${PIPELINE_REPO}/actions`) })}</p>
      </>
    },
    {
      id: 'limitations',
      question: t('dataFormat.topics.limitations.question'),
      answer: <>
        <p>{T('limitations.intro')}</p>
        <ul>
          <li>{T('limitations.olderData', { issueLink: link(`${PIPELINE_REPO}/issues/80`) })}</li>
          <li>{T('limitations.duplicates', { issueLink: link(`${PIPELINE_REPO}/issues/79`) })}</li>
          <li>{T('limitations.gaps')}</li>
        </ul>
      </>
    },
    {
      id: 'source-code',
      question: t('dataFormat.topics.sourceCode.question'),
      answer: <>
        <p>{T('sourceCode.intro')}</p>
        <ul>
          <li>{T('sourceCode.frontend', { repoLink: link(FRONTEND_REPO) })}</li>
          <li>{T('sourceCode.pipeline', { repoLink: link(PIPELINE_REPO) })}</li>
        </ul>
      </>
    },
  ];
};

// Topic ids are fixed (not translated) so the expanded/collapsed state survives a language change
export const allDataFormatTopicIds = [
  'download-columns', 'download-geojson', 'metrics-units', 'granularity', 'date-formats', 'timezones',
  'locations', 'parquet', 'pipeline', 'limitations', 'source-code',
];

export const DataFormatSection = ({ largeScreen, expandedIds, onToggle }) => {
  const { t } = useTranslation('download');
  const topics = buildTopics(t);

  return (
    <div style={{ marginTop: largeScreen ? '4rem' : '2rem' }}>
      {topics.map((topic) => {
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
};
