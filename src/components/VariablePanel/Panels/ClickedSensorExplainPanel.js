import styled from "styled-components";

const Section = styled.div`
    & + & { margin-top: 14px; }
`;

const SGHeader = styled.div`
    font-family: Space Grotesk, sans-serif;
    font-weight: 500;
    font-size: 16px;
    color: #444444;
    margin-bottom: 4px;
`;

const Body = styled.p`
    margin: 0;
    font-family: Space Grotesk, sans-serif;
    font-weight: 400;
    font-size: 14px;
    line-height: 1.4;
    color: #444444;
`;

const sections = {
  aqi: {
    title: 'EPA’s Air Quality Index (AQI)',
    body: 'The Air Quality Index (AQI) is a color-coded, 0–500 scale used to communicate how polluted the air is and the associated level of health concern. Higher AQI values indicate higher pollution levels and greater health concerns. An AQI under 100 is generally safe, while values over 100 indicate unhealthy air, particularly for sensitive groups.',
  },
  pm25: {
    title: 'PM2.5 – Fine Particulate Matter',
    body: 'PM2.5 refers to fine particulate matter—tiny solid particles and liquid droplets in the air that have a diameter of 2.5 micrometers in aerodynamic size or smaller. To put their size in perspective, a single human hair is about 70 micrometers wide, making the largest PM2.5 particle 30 times smaller than the width of a hair. PM2.5 is emitted into air from many sources, such as construction sites, unpaved roads, fields, smokestacks or fires, or any combustion source. As “criteria” air pollutant, it is regulated due to its well-established respiratory and cardiovascular health effects. People with heart or lung diseases, children, older adults, minority and low socioeconomic status populations are considered at higher risk because they are more sensitive or may have higher exposures.',
  },
  no2: {
    title: 'NO₂ - Nitrogen Dioxide',
    body: 'Nitrogen dioxide (NO₂) is a highly reactive, reddish-brown, pungent gas that acts as a primary indicator of traffic-related air pollution and a key component of smog, largely emitted from burning fuels in vehicles, power plants, and industrial facilities. As a "criteria" air pollutant, it is tightly regulated due to its role in causing respiratory illness, particularly asthma, and contributing to the formation of particulate matter PM2.5 and ground-level ozone.',
  },
};

// Which explanations apply to each pollutant shown on the map
const sectionsByParameter = {
  nowcast_aqi: ['aqi', 'pm25'],
  clarity_pm25: ['pm25'],
  clarity_no2: ['no2'],
};

/**
 * What the selected pollutant means (shown in the legend under "How do I interpret this?").
 * Previously its own "Explain" page in the main panel.
 */
export const ParameterExplanation = ({ parameter }) => (
  <div>
    {(sectionsByParameter[parameter] || Object.keys(sections)).map(key => (
      <Section key={key}>
        <SGHeader>{sections[key].title}</SGHeader>
        <Body>{sections[key].body}</Body>
      </Section>
    ))}
  </div>
);
