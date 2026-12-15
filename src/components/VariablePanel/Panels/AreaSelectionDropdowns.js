import Grid from "@mui/material/Grid";
import {FaCaretDown, FaTimes} from "react-icons/fa";
import {MdClose, MdOutlineSearch} from "react-icons/md";
import styled from "styled-components";
import {
  selectSelectedAreas,
  selectSensorLocations,
  setSelectedAreas
} from "../../../store/slices/sensorDataSlice";
import {useDispatch, useSelector} from "react-redux";
import {flyToCenter, getBoundaries, LButton, LLabel, SGBody, useSelectorAsState} from "../common";
import {useNavigate} from "react-router-dom";
import {useCallback, useMemo, useState} from "react";
import {selectMapParams, setMapParams} from "../../../store/slices/legacyStoreSlice";
import parse from "autosuggest-highlight/parse";
import match from "autosuggest-highlight/match";
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import useMediaQuery from "@mui/material/useMediaQuery";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import Popper from "@mui/material/Popper";
import {useTranslation} from "react-i18next";

// Figma v3.2 "Geocoder search suggestions": search row, light-blue divider, then options in Lexend
// with the typed text in grey and the rest of the name in blue
const HomeDropdownCard = styled.div`
  box-sizing: border-box;
  width: 267px;
  max-width: calc(100vw - 2rem);
  margin: 0 auto;
  z-index: 10;
  border-radius: 8px;
  border: 1px solid #005899;
  background: #FFF;
  box-shadow: 2px 2px 4px 0 rgba(30, 30, 30, 0.05);
  text-align: left;

  // In the map panel the card is rendered in a Popper (portal), which positions it next to its button,
  // so it can't be clipped by the DataPanel's scroll area.
  position: ${({ $largeScreen, $isHomeVariant }) => !$isHomeVariant ? 'static' : ($largeScreen ? 'absolute' : 'relative')};
  top: auto;
  bottom: auto;
  left: ${({ $isHomeVariant, $largeScreen, $type }) => {
      if (!$isHomeVariant || !$largeScreen) return 0;
      if ($type === 'community') return 0;
      if ($type === 'ward') return '22rem';
      if ($type === 'zip') return '12rem';
      return 0;
  }};
  right: ${({ $isHomeVariant, $largeScreen, $type }) => {
      if (!$isHomeVariant) return 'auto';
      if (!$largeScreen) return 0;
      if ($type === 'community') return '15rem';
      if ($type === 'ward') return 0;
      if ($type === 'zip') return '8rem';
      return 0;
  }};
`;

const HomeDropdownSearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px 12px;
  color: #444444;
`;

const HomeDropdownDivider = styled.div`
  margin: 0 18px;
  border-top: 1px solid #41B6E6;
`;

const HomeDropdownSearchInput = styled(InputBase)`
  flex: 1;
  color: #444444;
  font-family: Lexend, sans-serif;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;

  input::placeholder {
    color: #A8A8A8;
    opacity: 1;
  }
`;

const HomeDropdownOptions = styled(Box)`
  max-height: 226px;
  overflow-y: auto;
  padding: 8px 18px 12px 45px;

  // Figma: thin grey scrollbar
  scrollbar-color: rgba(170, 170, 170, 0.75) rgba(170, 170, 170, 0.25);
  &::-webkit-scrollbar { width: 2px; }
  &::-webkit-scrollbar-thumb { background: rgba(170, 170, 170, 0.75); }
  &::-webkit-scrollbar-track { background: rgba(170, 170, 170, 0.25); }
`;

const HomeDropdownOption = styled.button`
  display: block;
  width: 100%;
  padding: 6px 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: #005899;
  font-family: Lexend, sans-serif;
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
  scrollbar-gutter: transparent;
`;

// The part of the option that matches what was typed
const HomeDropdownHighlight = styled.span`
  color: #444444;
  font-weight: 400;
`;

const HomeDropdownNumber = styled.span`
  font-family: Space Grotesk, sans-serif;
  font-weight: 400;
  color: #444444;
`;

const HomeDropdownEmpty = styled.div`
  padding: 6px 0;
  color: #444444;
  font-family: Lexend, sans-serif;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.5rem;
`;

const ASDHeader = styled(SGBody)`
    padding: 0 .4rem;
    font-size: 12px;
    font-weight: ${({ $variant }) => $variant === 'home' ? 400 : 200};
    font-family: Space Grotesk,serif;
    color: ${({ $variant }) => $variant === 'home' ? '#444444' : 'inherit'};
    text-align: ${({ $variant }) => $variant === 'home' ? 'center' : 'left'};

    strong { font-weight: ${({ $variant }) => $variant === 'home' ? 700 : 600}; }
`;

// Map panel: render the card in a portal anchored to its button, so the DataPanel's scroll area can't clip it. The card is centered on that button.
// The home page has no scroll area, so it keeps rendering the card inline.
const DropdownPopper = ({ enabled, anchorEl, placement, children }) => enabled
  ? <Popper open={!!anchorEl} anchorEl={anchorEl} placement={placement} style={{ zIndex: 1300 }}
            modifiers={[{ name: 'offset', options: { offset: [0, 8] } }, { name: 'preventOverflow', options: { padding: 16 } }]}>
      {children}
    </Popper>
  : children;

export const AreaSelectionDropdowns = ({ showSelectedAreas = true, onChange, size, variant = 'default' }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const mapParams = useSelector(selectMapParams);
  const { t } = useTranslation('panel');

  // Keep track of our anchor element
  const [anchorEl, setAnchorEl] = useState(null);
  const open = !!anchorEl;
  const [type, setType] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [selections, setSelections] = useSelectorAsState(selectSelectedAreas, setSelectedAreas, dispatch);

  const locations = useSelector(selectSensorLocations);

  // Build a map of community name => comarea id
  const comareaIdMap = {};
  locations?.forEach(l => {
    // Ignore null/invalid comarea ids
    l?.comarea && (comareaIdMap[l?.community] = l?.comarea);
  });

  // Handle user opening or closing the dropdown
  const handleOpen = (e, key) => {
    setAnchorEl(e?.currentTarget);
    setType(key);
    setSearchTerm('');
  }
  const handleClose = () => {
    setAnchorEl(null);
    setType(null);
    setSearchTerm('');
  }

  // Runs user's onChange, then our magic handling to fly to the center
  const handleChange = async (name, key) => {
    onChange(name, key);
    const boundariesResponse = await getBoundaries(key);
    const boundaries = await boundariesResponse.json();
    flyToCenter(boundaries, name, key, navigate);
    const overlay_id = key === 'community' ? 'community_areas' : (key === 'zip' ? 'zip_codes' : 'wards');
    dispatch(setMapParams({
      ...mapParams,
      overlays: [
        ...mapParams.overlays
          ?.filter(k => k !== 'community_areas' && k !== 'zip_codes' && k !== 'wards'),
        overlay_id
      ]
    }));
    handleClose();
  }

  const clearSelection = () => {
    setSelections({...selections, community: [], zip: [], ward: []});
  }
  const noSelection = selections?.zip?.length === 0 && selections?.community?.length === 0 && selections?.ward?.length === 0;
  const hasSelection = selections?.zip?.length > 0 || selections?.community?.length > 0 || selections?.ward?.length > 0;
  const isHomeVariant = variant === 'home';

  const prettyTypeName = useCallback((key) => key === 'zip'
    ? (isHomeVariant ? t('areaSelection.tabs.zipCode') : t('areaSelection.tabs.zip'))
    : key === 'community' ? t('areaSelection.tabs.community') : (isHomeVariant ? t('areaSelection.tabs.ward') : t('areaSelection.tabs.wards')), [isHomeVariant, t]);

  const options = useMemo(() => {
    return [...new Set(locations?.filter(l => !!l[type])?.map(l => l[type]))];
  }, [type, locations]);

  // When displaying, we need to transform / pretty print our possible values
  // (display only - selection always uses the raw value, see filteredOptions)
  const format = useCallback((value, type) => {
    if (type === 'ward') {
      return t('areaSelection.wardOption', { number: value });
    } else if (type === 'community') {
      // capitalize each word
      const words = value?.split(' ');
      return words?.map(word => {
        return word[0]?.toUpperCase() + word.substring(1)?.toLowerCase();
      })?.join(' ');
    }
    return value;
  }, [t]);

  // Each option keeps its raw value (used for selection / lookups) next to its display label,
  // so translated labels (e.g. "Distrito electoral 12") never need to be parsed back.
  const filteredOptions = useMemo(() => {
    const ops = options.map(raw => ({ raw, label: format(raw, type) }));
    const sorted = type !== 'ward'
      ? ops.sort((a, b) => a.label < b.label ? -1 : a.label > b.label ? 1 : 0)
      : ops.sort((a, b) => Number(a.raw) - Number(b.raw));

    if (!searchTerm) {
      return sorted;
    }

    const normalizedSearch = searchTerm.toLowerCase();
    return sorted.filter((option) => option?.label?.toLowerCase().includes(normalizedSearch));
  }, [options, searchTerm, type, format]);

  return(
    <>
      {
        // When the dropdowns are hidden (an area is selected), keep the "Find" header above the selection
        !isHomeVariant && !(noSelection || !showSelectedAreas) && <Grid container fullWidth>
          <Grid size>
            <ASDHeader $variant={variant}><strong>{t('areaSelection.find')}</strong> {t('areaSelection.findAll')}</ASDHeader>
          </Grid>
        </Grid>
      }

      {(noSelection || !showSelectedAreas) && <Grid container position={isHomeVariant ? undefined : 'relative'} justifyContent={isHomeVariant ? 'center' : 'flex-start'} alignItems={'center'} columnGap={isHomeVariant ? 2 : (largeScreen ? '18px' : '10px')} flexWrap={'wrap'} rowGap={isHomeVariant ? 1 : '8px'} direction={isHomeVariant ? (largeScreen ? 'row' : 'column') : 'row'}>
        {!isHomeVariant && <ASDHeader as={'span'} $variant={variant} style={{ padding: 0, fontSize: '16px', fontWeight: 400, color: '#444444', marginRight: '0.25rem', whiteSpace: 'nowrap' }}><strong style={{ fontWeight: 700 }}>{t('areaSelection.find')}</strong> {t('areaSelection.your')}</ASDHeader>}
        {[ 'community', 'zip', 'ward' ]?.map((key) => <Grid size={isHomeVariant ? true : 'auto'} key={key} textAlign={'center'}>
          <LButton
            disableRipple
            sx={{
              '&:hover': { backgroundColor: '#00000000' }   // transparent background
            }}
            id={`basic-button-${key}`}
            size={'small'}
            aria-controls={open ? 'basic-menu' : undefined}
            aria-haspopup="true"
            aria-expanded={open ? 'true' : undefined}
            onClick={(e) => handleOpen(e, key)}
            style={isHomeVariant ? {
              color: '#005899',
              fontFamily: 'Lexend,sans-serif',
              fontSize: '1.5rem',
              fontWeight: 500,
              borderRadius: '0.75rem',
              lineHeight: 'normal',
              textTransform: 'none',
              padding: '0.25rem 0.5rem'
            } : {
              fontSize: '16px',
              fontWeight: 500,
              lineHeight: 'normal',
              padding: 0,
              minWidth: 0,
              textDecoration: 'none',
            }}
          >
            {prettyTypeName(key)} <FaCaretDown style={{ marginLeft: '4px', rotate: type === key ? '-180deg' : '', transition: 'rotate 0.3s ease-in-out', fontSize: isHomeVariant ? undefined : '12px' }} />
          </LButton>

          {type === key && <DropdownPopper enabled={!isHomeVariant} anchorEl={anchorEl} placement={largeScreen ? 'bottom' : 'top'}>
            <ClickAwayListener onClickAway={handleClose}>
              <HomeDropdownCard $type={type} $isHomeVariant={isHomeVariant} $largeScreen={largeScreen}>
                <HomeDropdownSearchRow>
                  <MdOutlineSearch size={18} style={{ color: '#005899', flexShrink: 0 }} />
                  <HomeDropdownSearchInput
                    autoFocus
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('areaSelection.search')}
                  />
                  <LButton variant={'text'} size={'small'} aria-label={t('areaSelection.close')} onClick={handleClose} style={{ minWidth: 0, padding: 0 }}>
                    <MdClose size={18} style={{ color: '#005899' }} />
                  </LButton>
                </HomeDropdownSearchRow>
                <HomeDropdownDivider />
                <HomeDropdownOptions style={{ scrollbarWidth: 'thin', marginRight: '18px', scrollbarColor: 'rgba(170, 170, 170, 0.75) transparent' }}>
                  {filteredOptions.length > 0 ? filteredOptions.map(({ raw, label }) => {
                    const matches = match(label, searchTerm, { insideWords: true });
                    const parts = parse(label, matches);

                    return (
                      <HomeDropdownOption key={raw} type="button" onClick={() => handleChange(raw, type)}>
                        <Grid container justifyContent={'space-between'} flexWrap={'nowrap'}>
                          <Grid size>
                            {parts.map((part, index) => (part.highlight ? (
                              <HomeDropdownHighlight key={index}>{part.text}</HomeDropdownHighlight>
                            ) : (
                              <span key={index}>{part.text}</span>
                            )))}
                          </Grid>
                          <Grid size={'auto'} paddingLeft={'8px'}><HomeDropdownNumber>{comareaIdMap[raw]}</HomeDropdownNumber></Grid>
                        </Grid>
                      </HomeDropdownOption>
                    );
                  }) : <HomeDropdownEmpty>{t('areaSelection.noOptions')}</HomeDropdownEmpty>}
                </HomeDropdownOptions>
              </HomeDropdownCard>
            </ClickAwayListener>
          </DropdownPopper>}
        </Grid>)}
      </Grid>}

      {showSelectedAreas && (!noSelection || hasSelection) && <Grid container width={'100%'} spacing={0} margin={'0.3rem'} alignItems={'center'} display={'flex'} flexDirection={"row"} justifyContent={'space-between'} fontFamily={'Lexend'}>
        <Grid size>
          {selections?.community?.length > 0 && <span><LLabel>{t('areaSelection.labels.community')}</LLabel> {format(selections?.community?.[0], 'community')} ({comareaIdMap[selections?.community?.[0]]})</span>}
          {selections?.zip?.length > 0 && <span><LLabel>{t('areaSelection.labels.zipCode')}</LLabel> {selections?.zip?.[0]}</span>}
          {selections?.ward?.length > 0 && <span><LLabel>{t('areaSelection.labels.ward')}</LLabel> {selections?.ward?.[0]}</span>}
        </Grid>
        <Grid size={2}>
          <LButton variant={'text'} size={'small'} onClick={clearSelection} aria-label={t('areaSelection.clear')}><FaTimes /></LButton>
        </Grid>
      </Grid>}
    </>
  );
}
