import styled from "styled-components";
import Grid from "@mui/material/Grid";
import useMediaQuery from "@mui/material/useMediaQuery";
import {FaChevronDown} from "react-icons/fa";
import {useNavigate} from "react-router-dom";
import {useDispatch, useSelector} from "react-redux";
import {Geocoder} from "../map/Geocoder";
import {useSelectorAsState} from "../../hooks/useSelectorAsState";
import {
  selectSelectedAreas, selectSensorLocations,
  setClickedSensor, setSelectedAreas, setSelectedSensors
} from "../../store/slices/sensorDataSlice";

// "Search any Chicago Address" band with the decorative shapes on either side.
// Used on the homepage and the Page Not Found page.

const Band = styled.div`
    position: relative;
    z-index: 1;
    width: 100%;
    padding: ${({ $largeScreen }) => $largeScreen ? '4.31rem 0 3.03rem' : '3rem 0 2.5rem'};
`;

const Inner = styled.div`
    position: relative;
    width: 100%;
    max-width: 54rem;
    margin: 0 auto;
    z-index: 2;
`;

const Container = styled.div`
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 2rem;
    width: 100%;
    box-sizing: border-box;
`;

const Decor = styled.div`
    position: absolute;
    top: 0;
    bottom: 0;
    left: -23px;
    right: 0;
    pointer-events: none;
    display: ${({ $largeScreen }) => $largeScreen ? 'block' : 'none'};
    background: linear-gradient(
      ${({ $direction }) => $direction || 'to bottom'},
      ${({ $startColor }) => $startColor || 'rgba(209, 237, 251, 1)'},
      ${({ $endColor }) => $endColor || 'rgba(255, 255, 255, 1)'}
    );
`;

const DecorItem = styled.img`
    position: absolute;
    width: 1.5rem;
    height: 1.5rem;
    z-index: 10;
    left: ${({ $x }) => $x};
    top: ${({ $y }) => $y};
    transform: ${({ $mirror }) => $mirror ? 'scaleX(-1)' : 'none'};
`;

const Chevron = styled(FaChevronDown)`
    margin-top: 4.65rem;
    font-size: 1.123rem;
    width: 1.123rem;
    height: 1.123rem;
    color: #005899;
    cursor: pointer;
`;

const decorItems = [
  { src: '/img/header/header1.svg', offsetFromHeader6: 19.44, y: '6.5rem' },
  { src: '/img/header/header2.svg', offsetFromHeader6: 19.44, y: '12rem' },
  { src: '/img/header/header3.svg', offsetFromHeader6: 12.87, y: '9.25rem' },
  { src: '/img/header/header4.svg', offsetFromHeader6: 6.5, y: '6.5rem' },
  { src: '/img/header/header5.svg', offsetFromHeader6: 6.5, y: '12rem' },
  { src: '/img/header/header6.svg', offsetFromHeader6: 0, y: '9.12rem' },
];
const header6Anchor = 25.75;

export const SearchBand = ({ onChevronClick, decorProps = {}, style }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const locations = useSelector(selectSensorLocations);
  const [, setSelections] = useSelectorAsState(selectSelectedAreas, setSelectedAreas, dispatch);

  // Picking a community, zip code or ward opens the map with its sensors selected
  const handleDropdownChanged = (s, key = 'community') => {
    setSelections({ [key]: [s] });
    const newSelectedSensors = locations.filter(l => l[key] === s)?.map(l => l.datasourceId);
    dispatch(setClickedSensor());
    dispatch(setSelectedSensors([...newSelectedSensors]));
    newSelectedSensors?.length ? navigate(`/map?location=${newSelectedSensors?.[0]}`) : navigate('/map');
  };

  return (
    <Band $largeScreen={largeScreen} style={style}>
      {['left', 'right'].map(side => (
        <Decor key={side} $largeScreen={largeScreen} {...decorProps}>
          {decorItems.map((item, index) => (
            <DecorItem
              key={`${side}-${index}`}
              src={item.src}
              alt={''}
              $x={side === 'left'
                ? `calc(50% - ${header6Anchor + item.offsetFromHeader6}rem)`
                : `calc(50% + ${header6Anchor + item.offsetFromHeader6}rem)`}
              $y={item.y}
              $mirror={side === 'right'}
            />
          ))}
        </Decor>
      ))}
      <Container>
        <Inner>
          <Geocoder size={'large'} variant={'home'} showSelectedAreas={false} onDropdownChange={handleDropdownChanged} />
          {onChevronClick && <Grid container justifyContent={'center'}>
            <Chevron onClick={onChevronClick} />
          </Grid>}
        </Inner>
      </Container>
    </Band>
  );
};
