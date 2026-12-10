import styled from 'styled-components';
import {NavLink} from "react-router-dom";
import { NavBar } from '../';
import {SearchBand} from "../Layout/SearchBand";
import {PageContainer, PageLead, PageTitle, PrimaryButton, TextButton} from "../Layout/PageHero";

// Figma v3.2 "Page Not Found"

const ErrorPage = styled.div`
  background: white;
  min-height: 100vh;
`;

const Hero = styled.section`
  padding: 89px 0 51px;
  @media (max-width: 600px) { padding: 40px 0; }
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 37px;
  margin-top: 43px;
  @media (max-width: 600px) { justify-content: center; gap: 24px; flex-wrap: wrap; }
`;

const Error = () => (
  <ErrorPage>
    <NavBar />
    <Hero>
      <PageContainer>
        <PageTitle>Page Not Found</PageTitle>
        <PageLead>
          <p>Error 404 - Sorry, we can’t find the page you’re looking for.</p>
          <p>
            Let’s get you back on track. Check air quality in your neighborhood by exploring the map,
            or search a Chicago address or a community area, zip code, or ward to get started.
          </p>
        </PageLead>
        <Actions>
          <TextButton component={NavLink} to={'/'}>Homepage</TextButton>
          <PrimaryButton component={NavLink} to={'/map'} variant={'contained'}>Explore Map &rarr;</PrimaryButton>
        </Actions>
      </PageContainer>
    </Hero>

    <SearchBand decorProps={{ $startColor: 'rgba(255, 255, 255, 1)', $endColor: 'rgba(209, 237, 251, 1)' }}
                style={{ paddingBottom: '7rem' }} />

    <NavBar asFooter={true} />
  </ErrorPage>
);

export default Error;
