import styled from 'styled-components';
import {NavLink} from "react-router-dom";
import {Trans, useTranslation} from "react-i18next";
import NavBar from '../components/layout/Navbar';
import {SearchBand} from "../components/layout/SearchBand";
import {PageContainer, PageLead, PageTitle, PrimaryButton, TextButton} from "../components/layout/PageHero";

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

const Error = () => {
  const { t } = useTranslation('common');
  return (
  <ErrorPage>
    <NavBar />
    <Hero>
      <PageContainer>
        <PageTitle>{t('errorPage.title')}</PageTitle>
        <PageLead>
          <p><Trans t={t} i18nKey="errorPage.body" /></p>
        </PageLead>
        <Actions>
          <TextButton component={NavLink} to={'/'}>{t('errorPage.homepage')}</TextButton>
          <PrimaryButton component={NavLink} to={'/map'} variant={'contained'}>{t('errorPage.exploreMap')}</PrimaryButton>
        </Actions>
      </PageContainer>
    </Hero>

    <SearchBand decorProps={{ $startColor: 'rgba(255, 255, 255, 1)', $endColor: 'rgba(209, 237, 251, 1)' }}
                style={{ paddingBottom: '7rem' }} />

    <NavBar asFooter={true} />
  </ErrorPage>
  );
};

export default Error;
