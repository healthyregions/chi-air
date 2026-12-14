import styled from 'styled-components';
import { NavBar } from '..';
import Grid from "@mui/material/Grid";
import useMediaQuery from "@mui/material/useMediaQuery";
import {GradientBackground, productName, TopDivider, WhiteBackground} from "../VariablePanel/common";
import {SectionHeader} from "../VariablePanel/SectionHeader";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import {FaMagnifyingGlassArrowRight} from "react-icons/fa6";
import {useSelector} from "react-redux";
import {selectClarityLocations} from "../../store/slices/sensorDataSlice";
import {Alert, Checkbox, CircularProgress, FormControlLabel, FormLabel, ListItemText, Paper, Radio, RadioGroup, Switch} from "@mui/material";
import FormControl from "@mui/material/FormControl";
import Box from "@mui/material/Box";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import {DateTimePicker} from "@mui/x-date-pickers";
import Divider from "@mui/material/Divider";
import Button from "@mui/material/Button";
import {useState} from "react";
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import {LocalizationProvider} from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { enUS, esES, plPL, zhCN } from "@mui/x-date-pickers/locales";
import 'dayjs/locale/es';
import 'dayjs/locale/pl';
import 'dayjs/locale/zh-cn';
import { useTranslation, Trans } from 'react-i18next';
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import {allDataFormatTopicIds, DataFormatSection} from "./DataFormatSection";
import {CHICAGO_TZ, fetchDownloadData, pickerToEpoch, saveFile, toCsv, toGeoJson} from "../../utils/dataDownload";

dayjs.extend(utc);
dayjs.extend(timezone);

// Site language => dayjs locale + MUI date picker text (month names, field placeholders, buttons)
const PICKER_LOCALES = {
  'en': { adapterLocale: 'en', localeText: enUS },
  'es': { adapterLocale: 'es', localeText: esES },
  'pl': { adapterLocale: 'pl', localeText: plPL },
  'zh-CN': { adapterLocale: 'zh-cn', localeText: zhCN },
};

const DownloadPage = styled.div`
    background:white;
`;

const ContentContainer = styled.div`
    max-width: 1200px; /* Standard container width */
    margin: 0 auto;    /* Centering the container */
    padding: 0 2rem;   /* Prevents text from touching edges */
    width: 100%;
    box-sizing: border-box;
`;

const DownloadBodyText = styled(Grid)`
    color: #444444;
    font-family: Space Grotesk,serif;
    font-size: 18px;
    font-style: normal;
    font-weight: 400;
    text-align: right;
`;

const Download = () => {
  const { t, i18n } = useTranslation('download');
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const pickerLocale = PICKER_LOCALES[i18n.resolvedLanguage] || PICKER_LOCALES.en;

  // Downloads only cover the Open Air (Clarity) metrics, whatever network the map shows
  const locations = useSelector(selectClarityLocations) || [];

  const seen = new Set();
  const uniqueLocations = locations.filter(loc => {
    if (seen.has(loc.name)) {
      return false;
    }
    seen.add(loc.name);
    return true;
  });
  const sorted = [...uniqueLocations].sort((a, b) => a.name.localeCompare(b.name));

  const ALL_METRICS = ['PM2.5', 'NO2', 'AQI'];
  const TIME_TYPES = ['Hour', 'Day', 'Week', 'Month', 'Season', 'Year'];
  // TIME_TYPES values are passed to the data filter, so only translate them for display
  const timeTypeLabel = (type) => t(`granularity.${type.toLowerCase()}`);

  // 1. Metrics (AQI checked by default)
  const [selectedMetrics, setSelectedMetrics] = useState(['AQI']);

  // 2. Sensors/Locations (Empty => all sensors)
  const [selectedSensors, setSelectedSensors] = useState([]);

  // 3. Type (Multi-select dropdown)
  const [selectedTypes, setSelectedTypes] = useState(['Day']);

  // 4. Format (Radio buttons: GeoJSON or CSV)
  const [format, setFormat] = useState('CSV');

  // 5. Separate states for Start and End DateTimes (MUI Free DateTimePickers)
  const [startDateTime, setStartDateTime] = useState(null);
  const [endDateTime, setEndDateTime] = useState(null);

  // 6. Timezone Localization toggle for America/Chicago
  const [localizeChicago, setLocalizeChicago] = useState(true);

  // 7. Export progress / result feedback
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState(null); // { severity, key, count } => t(`status.${key}`, { count })

  // 8. Expanded topics in the "Downloaded Data Format" section
  const [expandedFormatIds, setExpandedFormatIds] = useState([]);
  const areAllFormatTopicsExpanded = allDataFormatTopicIds.every((id) => expandedFormatIds.includes(id));
  const toggleAllFormatTopics = () => setExpandedFormatIds(areAllFormatTopicsExpanded ? [] : allDataFormatTopicIds);
  const toggleFormatTopic = (id, shouldExpand) => {
    setExpandedFormatIds((current) => shouldExpand ? [...new Set([...current, id])] : current.filter((c) => c !== id));
  };

  const toggleMetric = (metric) => {
    setSelectedMetrics((prev) =>
      prev.includes(metric) ? prev.filter((m) => m !== metric) : [...prev, metric]
    );
  };

  const handleTypeChange = (event) => {
    const { target: { value } } = event;
    setSelectedTypes(typeof value === 'string' ? value.split(',') : value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);

    if (selectedMetrics.length === 0) {
      setStatus({ severity: 'error', key: 'noMetric' });
      return;
    }
    if (selectedTypes.length === 0) {
      setStatus({ severity: 'error', key: 'noGranularity' });
      return;
    }
    // Strict validation to ensure user doesn't pick an end date prior to start date
    if (startDateTime && endDateTime && endDateTime.isBefore(startDateTime)) {
      setStatus({ severity: 'error', key: 'endBeforeStart' });
      return;
    }

    // Empty => all sensors
    const effectiveSensors = selectedSensors.length === 0 ? sorted : selectedSensors;
    if (effectiveSensors.length === 0) {
      setStatus({ severity: 'error', key: 'locationsLoading' });
      return;
    }

    setExporting(true);
    try {
      const data = await fetchDownloadData({
        metrics: selectedMetrics,
        locations: effectiveSensors,
        types: selectedTypes,
        // DST-aware: picker values are interpreted as Chicago wall-clock time (or UTC)
        start: pickerToEpoch(startDateTime, localizeChicago),
        end: pickerToEpoch(endDateTime, localizeChicago),
        localize: localizeChicago,
      });

      if (data.records.length === 0) {
        setStatus({ severity: 'warning', key: 'noData' });
        return;
      }

      const filename = `chicago_air_quality_${dayjs().format('YYYYMMDD_HHmmss')}`;
      if (format === 'GeoJSON') {
        saveFile(toGeoJson(data), `${filename}.geojson`, 'application/geo+json');
      } else {
        saveFile(toCsv(data), `${filename}.csv`, 'text/csv');
      }
      setStatus({ severity: 'success', key: 'exported', count: data.records.length });
    } catch (err) {
      console.error('Failed to export data:', err);
      setStatus({ severity: 'error', key: 'failed' });
    } finally {
      setExporting(false);
    }
  };


  const scrollTo = (id) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}
                          adapterLocale={pickerLocale.adapterLocale}
                          localeText={pickerLocale.localeText.components.MuiLocalizationProvider.defaultProps.localeText}>
      <DownloadPage>
        <NavBar />

        <WhiteBackground $largeScreen={largeScreen}>
          <ContentContainer>
            <Grid container spacing={3} justifyContent={'right'} textAlign={'right'} style={{ marginTop:'4rem' }}>
              <Grid size={12} style={{ fontFamily: 'Lexend', fontSize: '48px', fontWeight: 700, color: '#005899' }}>
                {t('title')}
              </Grid>
            </Grid>
            <Grid container spacing={3} justifyContent={'right'} textAlign={'right'} marginTop={'2rem'}>
              <DownloadBodyText size={9}>
                <Trans t={t} i18nKey="intro" values={{ productName }} components={{ b: <b className={'notranslate'} /> }} />
              </DownloadBodyText>
            </Grid>
          </ContentContainer>
        </WhiteBackground>

        <WhiteBackground $largeScreen={largeScreen}>
          <ContentContainer>
            <TopDivider />
            <SectionHeader imgSrc={'/icons/chiair/aq-network.svg'}
                           topRowText={t('form.header.top')}
                           bottomRowTextBlack={t('form.header.bottomBlack')}
                           bottomRowTextRed={t('form.header.bottomRed')}
                           buttonOnClick={() => scrollTo('data-format')}
                           buttonText={t('form.aboutFormat')}
                           buttonIcon={<FaMagnifyingGlassArrowRight style={{ marginLeft: '.5rem' }} />}
            />
              <Grid container justifyContent="end">
                <Grid size={9}>

                  <Paper sx={{ border:'none', boxShadow: 'none', p: 4, width: '100%', mx: 'auto', my: 4, fontFamily: 'Lexend', textAlign: 'end'  }}>
                    <Box component="form" onSubmit={handleSubmit} noValidate>
                      {/* Metrics as Chips */}
                      <FormControl fullWidth sx={{ mb: 3 }}>
                        <FormLabel sx={{ mb: 1, fontWeight: 600, fontFamily: 'Space Grotesk' }}>
                          {t('form.metrics')}
                        </FormLabel>
                        <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center" justifyContent="end">
                          {ALL_METRICS.map((metric) => {
                            const isSelected = selectedMetrics.includes(metric);
                            return (
                              <Chip
                                style={{ fontFamily: 'Space Grotesk' }}
                                key={metric}
                                label={metric}
                                onClick={() => toggleMetric(metric)}
                                color={isSelected ? 'primary' : 'default'}
                                variant={isSelected ? 'filled' : 'outlined'}
                              />
                            );
                          })}
                        </Stack>
                      </FormControl>

                      {/* Sensors/Locations as Chips (empty => all sensors) */}
                      {/* New Multi-Select Autocomplete for 250+ Sensors */}
                      <FormControl fullWidth sx={{ mb: 3 }}>
                        <FormLabel sx={{ mb: 1, fontWeight: 600, fontFamily: 'Space Grotesk' }}>{t('form.sensors')}</FormLabel>
                        <Autocomplete
                          multiple
                          style={{ fontFamily: 'Space Grotesk' }}
                          id="sensor-selector"
                          options={sorted}
                          value={selectedSensors}
                          onChange={(event, newValue) => setSelectedSensors(newValue)}
                          getOptionLabel={(option) => option.name}
                          isOptionEqualToValue={(option, value) => option.datasourceId === value.datasourceId}
                          filterSelectedOptions // Hides already selected sensors from the menu dropdown
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder={selectedSensors.length === 0 ? t('form.allSensors') : t('form.addSensor')}
                            />
                          )}
                          renderTags={(tagValue, getTagProps) =>
                            tagValue.map((option, index) => (
                              <Chip
                                label={option.name.split(' - ')[0]} // Truncates display label slightly inside text fields
                                size="small"
                                {...getTagProps({ index })}
                              />
                            ))
                          }
                        />
                      </FormControl>


                      {/* Granularity Type as Multiselect Dropdown */}
                      <FormControl fullWidth sx={{ mb: 3 }}>
                        <FormLabel sx={{ mb: 1, fontWeight: 600, fontFamily: 'Space Grotesk' }}>
                          {t('form.granularity')}
                        </FormLabel>
                        <Select
                          style={{ fontFamily: 'Space Grotesk' }}
                          multiple
                          value={selectedTypes}
                          onChange={handleTypeChange}
                          renderValue={(selected) => selected.map(timeTypeLabel).join(', ')}
                          variant={'filled'}>
                          {TIME_TYPES.map((type) => (
                            <MenuItem key={type} value={type}>
                              <Checkbox checked={selectedTypes.indexOf(type) > -1} />
                              <ListItemText primary={timeTypeLabel(type)} />
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      {/* Format as Radio Buttons */}
                      <FormControl fullWidth sx={{ mb: 3 }}>
                        <FormLabel sx={{ mb: 1, fontWeight: 600, fontFamily: 'Space Grotesk' }}>
                          {t('form.format')}
                        </FormLabel>
                        <RadioGroup
                          style={{ display: 'flex', justifyContent: 'end' }}
                          row
                          value={format}
                          onChange={(e) => setFormat(e.target.value)}
                        >
                          <FormControlLabel
                            value="CSV"
                            control={<Radio />}
                            label="CSV"
                          />
                          <FormControlLabel
                            value="GeoJSON"
                            control={<Radio />}
                            label="GeoJSON"
                          />
                        </RadioGroup>
                      </FormControl>

                      {/* Community Range Strategy: Two Side-by-Side DateTimePickers */}
                      <FormControl fullWidth sx={{ mb: 3 }}>
                        <FormLabel sx={{ mb: 1, fontWeight: 600, fontFamily: 'Space Grotesk' }}>{t('form.timeframe')}</FormLabel>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                          <DateTimePicker
                            label={t('form.start')}
                            value={startDateTime}
                            onChange={(newValue) => setStartDateTime(newValue)}
                            slotProps={{ textField: { fullWidth: true } }}
                          />
                          <DateTimePicker
                            label={t('form.end')}
                            value={endDateTime}
                            onChange={(newValue) => setEndDateTime(newValue)}
                            minDateTime={startDateTime || undefined} // Prevents picking an end date prior to start date
                            slotProps={{ textField: { fullWidth: true } }}
                          />
                        </Stack>
                      </FormControl>

                      <Divider sx={{ my: 2 }} />

                      {/* Timezone Localization Toggle */}
                      <FormControl fullWidth sx={{ mb: 3 }}>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={localizeChicago}
                              onChange={(e) => setLocalizeChicago(e.target.checked)}
                            />
                          }
                          label={t('form.localize', { timezone: CHICAGO_TZ })}
                        />
                      </FormControl>

                      {status && (
                        <Alert severity={status.severity} sx={{ mb: 2 }} onClose={() => setStatus(null)}>
                          {t(`status.${status.key}`, { count: status.count })}
                        </Alert>
                      )}

                      <Button type="submit" variant="contained" size="large" fullWidth disabled={exporting}
                              startIcon={exporting ? <CircularProgress size={20} color="inherit" /> : null}>
                        {exporting ? t('form.preparing') : t('form.export')}
                      </Button>
                    </Box>
                  </Paper>
                </Grid>
              </Grid>
          </ContentContainer>
        </WhiteBackground>


        <GradientBackground id={'data-format'} $largeScreen={largeScreen} style={{ marginBottom: 0, paddingBottom: largeScreen ? '5rem' : '4rem' }}>
          <ContentContainer>
            <SectionHeader imgSrc={'/icons/chiair/aq-faq.svg'}
                           topRowText={t('dataFormat.header.top')}
                           bottomRowTextBlack={t('dataFormat.header.bottomBlack')}
                           bottomRowTextRed={t('dataFormat.header.bottomRed')}
                           buttonOnClick={toggleAllFormatTopics}
                           buttonText={areAllFormatTopicsExpanded ? t('dataFormat.collapseAll') : t('dataFormat.expandAll')}
            />

            <DataFormatSection largeScreen={largeScreen}
                               expandedIds={expandedFormatIds}
                               onToggle={toggleFormatTopic}
            />

          </ContentContainer>
        </GradientBackground>

        <NavBar asFooter={true} />
      </DownloadPage>
    </LocalizationProvider>
  );
}

export default Download;
