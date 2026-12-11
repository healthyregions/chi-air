import {useNavigate} from 'react-router-dom';
import styled from 'styled-components';
import {MdHomeFilled} from "react-icons/md";
import useMediaQuery from "@mui/material/useMediaQuery";
import {useTranslation} from "react-i18next";
import {NavDropdown, NavLabelButton} from "./NavDropdown";
import {locales} from "../../i18n/locales";
import {productName} from "../../config";

// Figma v3.2 header / footer: "Eng ▾", home, "Maps & more ▾", "About ▾" at the left,
// 80px apart, and the logo (475x77) at the right. The footer repeats the header.

const NavContainer = styled.nav`
  position: relative;
  z-index: 500;
  padding: ${({ $largeScreen, $asFooter }) => $largeScreen
    ? ($asFooter ? '64px 0 76px' : '74px 0 0')
    : ($asFooter ? '48px 0' : '24px 0 0')};
`;

// Same width as the page content (PageHero's PageContainer), inset a little as in Figma
const Inner = styled.div`
  max-width: 1278px;
  margin: 0 auto;
  padding: 0 calc(2rem + 14px) 0 calc(2rem + 15px);
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;

  @media (max-width: 599px) {
    flex-direction: column-reverse;
    gap: 20px;
    padding: 0 1.5rem;
  }
`;

const Links = styled.div`
  display: flex;
  align-items: center;
  gap: 80px;
  @media (max-width: 1200px) { gap: 48px; }
  @media (max-width: 599px) { gap: 24px; flex-wrap: wrap; justify-content: center; }
`;

const Logo = styled.img`
  display: block;
  width: 475px;
  max-width: 40vw;
  height: auto;
  cursor: pointer;
  @media (max-width: 599px) { width: 100%; max-width: 320px; }
`;

export default function Nav({ asFooter = false }) {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const largeScreen = useMediaQuery('(min-width: 600px)');
  const small = !largeScreen;

  const currentLocale = locales.find(l => l.value === i18n.resolvedLanguage)?.value || 'en';
  const current = locales.find(l => l.value === currentLocale);

  return (
    <NavContainer $largeScreen={largeScreen} $asFooter={asFooter} aria-label={asFooter ? t('nav.footerLabel') : t('nav.mainLabel')}>
      <Inner>
        <Links>
          <NavDropdown keyName={`language${asFooter ? '-footer' : ''}`} variant={'language'} dropup={asFooter} small={small}
                       label={<span lang={current?.value}>{current?.short}</span>}
                       items={locales.map(l => ({
                         label: <span lang={l.value}>{l.label}</span>,
                         selected: l.value === currentLocale,
                         onClick: () => i18n.changeLanguage(l.value),
                       }))} />
          <NavLabelButton type="button" aria-label={t('nav.home')} onClick={() => navigate('/')} $small={small}>
            <MdHomeFilled size={small ? 20 : 27} />
          </NavLabelButton>
          <NavDropdown keyName={`maps${asFooter ? '-footer' : ''}`} label={t('nav.mapsAndMore')} dropup={asFooter} small={small}
                       items={[
                         { label: t('nav.productMap', { productName }), onClick: () => navigate('/map') },
                         { label: t('nav.allResources'), onClick: () => navigate('/resources') },
                       ]} />
          <NavDropdown keyName={`about${asFooter ? '-footer' : ''}`} label={t('nav.about')} dropup={asFooter} small={small}
                       items={[
                         { label: t('nav.team'), onClick: () => navigate('/team') },
                         { label: t('nav.infoFaq'), onClick: () => navigate('/about') },
                         { label: t('nav.contactUs'), onClick: () => navigate('/contact') },
                       ]} />
        </Links>
        <Logo src={'/icons/chiair-logo.svg'} alt={t('nav.logoAlt')} onClick={() => navigate('/')} />
      </Inner>
    </NavContainer>
  );
}
