import Grid from "@mui/material/Grid";
import {useCallback, useMemo, useState} from "react";
import {createSearchParams, useNavigate} from "react-router-dom";
import styled from "styled-components";
import TextField from "@mui/material/TextField";
import {MdClose, MdOutlineSearch} from "react-icons/md";
import Autocomplete from "@mui/material/Autocomplete";
import {debounce} from "@mui/material/utils";
import {AreaSelectionDropdowns} from "../VariablePanel/Panels/AreaSelectionDropdowns";

import {Trans, useTranslation} from "react-i18next";
import parse from 'autosuggest-highlight/parse';
import match from 'autosuggest-highlight/match';

const MAPBOX_ACCESS_TOKEN = process.env.REACT_APP_MAPBOX_TOKEN;

const GeocoderContainer = styled(Grid)`
    width: 100%;
    .MuiAutocomplete-inputRoot {
        background:white;
        height:${({height, $variant}) => $variant === 'home' ? 48 : height||57}px;
        padding:0;
        border-radius: ${({$variant}) => $variant === 'home' ? '100px' : '8px'};
        font-family: Space Grotesk,serif;
    }
    .MuiOutlinedInput-root {
        border-radius: ${({$variant}) => $variant === 'home' ? '100px' : '8px'};
    }
    .MuiOutlinedInput-root fieldset {
        border-color: rgba(0, 88, 153, 1);
    }
`;
const GeocoderHeader = styled.span`
    margin-left: 0;
    font-size: ${({ $variant }) => $variant === 'home' ? '2rem' : '16px'};
    font-weight: 400;
    flex-direction: column;
    align-content: center;
    font-family: Space Grotesk,serif;
    color: #444444;
    text-align: ${({ $variant }) => $variant === 'home' ? 'center' : 'left'};

    strong { font-weight: 700; }
`;

export const Geocoder = ({ showSelectedAreas = true, onDropdownChange, placeholder, pop = () => {}, style, size = 'small', variant = 'default' }) => {
  const navigate = useNavigate();
  const { t } = useTranslation('map');

  const onChange = useCallback((location) => {
    if (location?.center !== undefined) {
      navigate({
        pathname: "/map",
        search: createSearchParams({
          lon: location?.center?.[0],
          lat: location?.center?.[1],
          z: 13
        }).toString()
      });
    }
  }, [navigate]);

  const [searchState, setSearchState] = useState({ results: [], value: '' })
  const isHomeVariant = variant === 'home';

  const loadResults = (results) => {
    setSearchState(prev => ({ ...prev, results }));
  }

  const clearInput = () => {
    setSearchState({ results: [], value: '' });
  }

  const queryMapbox = useMemo(
    () =>
      debounce((text, callback) => {
        text && ((text, callback) =>
          fetch(
            `https://api.mapbox.com/geocoding/v5/mapbox.places/${text}.json?access_token=${MAPBOX_ACCESS_TOKEN}&country=US&autocomplete=true&types=region%2Cdistrict%2Cpostcode%2Clocality%2Cplace%2Caddress&bbox=-88.28487843194713%2C41.54199009379835%2C-87.52216519803295%2C42.16483530634653`
          ).then(r => r.json()).then(r => {
            callback(r.features);
          }))(text, callback)
      }, 200),
    [],
  );

  const onInputChange = async (e) => {
    if (e.target.value.length > 3) {
      queryMapbox(e.target.value, (r) => loadResults(r))
    }
  }

  return(
    <GeocoderContainer style={style} $variant={variant}>
      <Grid container spacing={0} alignItems={'center'} justifyContent={isHomeVariant ? 'center' : 'space-between'}>
        <Grid size={12} style={isHomeVariant ? { textAlign: 'center' } : undefined}>
          <GeocoderHeader size={size} $variant={variant}>
            <Trans t={t} i18nKey="geocoder.header" components={{ strong: <strong /> }} />
          </GeocoderHeader>
        </Grid>
      </Grid>
      <Grid container spacing={0} alignItems="center" marginTop={isHomeVariant ? '1.5rem' : '12px'} justifyContent={isHomeVariant ? 'center' : 'flex-start'}>
        <Grid size={isHomeVariant ? { xs: 12, md: 8 } : { xs: 12 }}>
          <Autocomplete
            id="geocoder-search"
            style={{ width: '100%', borderRadius: isHomeVariant ? '100px' : '5px' }}
            freeSolo
            disableClearable
            slotProps={{
              paper: {
                sx: {
                  marginTop: '6px',
                  border: '1px solid #005899',
                  borderRadius: '8px',
                  boxShadow: '2px 2px 4px 0px #1e1e1e0d',
                },
              },
              listbox: {
                sx: {
                  padding: '8px 0',
                  maxHeight: '226px',
                  scrollbarColor: 'rgba(170, 170, 170, 0.75) rgba(170, 170, 170, 0.25)',
                  '&::-webkit-scrollbar': { width: '2px' },
                  '&::-webkit-scrollbar-thumb': { background: 'rgba(170, 170, 170, 0.75)' },
                  '&::-webkit-scrollbar-track': { background: 'rgba(170, 170, 170, 0.25)' },
                  '& .MuiAutocomplete-option': {
                    padding: '6px 18px 6px 45px !important',
                    minHeight: 0,
                    fontFamily: 'Lexend, sans-serif',
                    fontSize: '14px',
                    lineHeight: 'normal',
                    whiteSpace: 'normal',
                  },
                  '& .MuiAutocomplete-option.Mui-focused': { backgroundColor: 'rgba(65, 182, 230, 0.08)' },
                },
              },
            }}
            filterOptions={(x) => x}
            autoComplete
            clearOnEscape
            clearIcon={<div style={{ display:'none', cursor: 'initial' }}></div>}
            inputValue={searchState.value}
            options={searchState.results || []}
            getOptionLabel={option => option.place_name}
            onChange={(source, selectedOption) => {
              clearInput();
              onChange(selectedOption);
            }}
            // renderOption={(option, idx) => <React.Fragment>
            //     <StyledOption id={idx}>
            //         <span>{!!option.key && option.key.split(',')[0]}</span>
            //         <span>{!!option.key && option.key.split(',').slice(1,).join(', ')}</span>
            //     </StyledOption>
            // </React.Fragment>
            // }
            renderOption={(props, option, { inputValue }) => {
              const matches = match(option.place_name, inputValue);
              const parts = parse(option.place_name, matches);

              return (
                <li {...props} key={props.key}>
                  {/* Figma v3.2: typed text in grey, the rest of the place name in medium blue */}
                  <div>
                    {parts?.map((part, index) => (
                      <span key={index} style={{ color: part.highlight ? '#444444' : '#005899', fontWeight: part.highlight ? 400 : 500 }}>
                        {part.text}
                      </span>
                    ))}
                  </div>
                </li>
              );
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                margin={"none"}
                style={{ borderRadius: isHomeVariant ? '100px' : '5px', border: '1px solid rgba(0, 88, 153, 1)' }}
                placeholder={placeholder}
                slotProps={{
                  input: {
                    ...params.InputProps,
                    startAdornment:
                      <MdOutlineSearch size={20} style={{color: 'rgba(0, 88, 153, 1)', marginLeft: isHomeVariant ? '1.25rem' : '18px', marginRight: '0.5rem', flexShrink: 0 }} />,
                    endAdornment:
                      searchState?.value && <MdClose size={18} style={{ color: 'rgba(0, 88, 153, 1)', cursor: 'pointer', marginLeft: '8px', marginRight: '20px', flexShrink: 0 }}
                                                     onClick={() => setSearchState({ value: '' })} />

                  },
                }}
                onChange={(e) => {
                  setSearchState(prev => ({
                    ...prev,
                    value: e.target.value,
                  }));
                  onInputChange(e)}
                }
              />
            )}
          />
        </Grid>
      </Grid>
      <Grid container justifyContent={isHomeVariant ? 'center' : 'flex-start'} marginTop={isHomeVariant ? '0.75rem' : '17px'}>
        <AreaSelectionDropdowns showSelectedAreas={showSelectedAreas} onChange={onDropdownChange} size={size} pop={pop} variant={variant} />
      </Grid>
    </GeocoderContainer>
  );
}
