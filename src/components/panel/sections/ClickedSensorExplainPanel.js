import styled from "styled-components";
import {useTranslation} from "react-i18next";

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

const sections = ['aqi', 'pm25', 'no2'];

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
export const ParameterExplanation = ({ parameter }) => {
  const { t } = useTranslation('panel');
  return (
    <div>
      {(sectionsByParameter[parameter] || sections).map(key => (
        <Section key={key}>
          <SGHeader>{t(`explain.${key}.title`)}</SGHeader>
          <Body>{t(`explain.${key}.body`)}</Body>
        </Section>
      ))}
    </div>
  );
};
