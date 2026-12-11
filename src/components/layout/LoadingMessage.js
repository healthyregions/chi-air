import {useEffect, useState} from 'react';
import styled from 'styled-components';
import {useTranslation} from 'react-i18next';

// Figma v3.2 "Loading": five brand shapes in a row over a white-to-light-blue gradient.
// Designer's note: pick any 3 random shapes, rotate clockwise by 90deg at 500ms using ease-in.

const DARK = '#005899';
const LIGHT = '#41B6E6';

const TICK_MS = 500;

const Page = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #ffffff 0%, #ffffff 47%, rgba(65, 182, 230, 0.25) 100%);
`;

const Row = styled.div`
  display: flex;
  gap: 120px;
  @media (max-width: 900px) { gap: 48px; }
  @media (max-width: 500px) { gap: 20px; }

  svg {
    width: 50px;
    height: 50px;
    transition: transform ${TICK_MS}ms ease-in;
    @media (max-width: 500px) { width: 40px; height: 40px; }
    @media (prefers-reduced-motion: reduce) { transition: none; transform: none !important; }
  }
`;

// Every tick, three shapes picked at random turn another 90deg clockwise
const useTurns = (count) => {
  const [turns, setTurns] = useState(() => Array(count).fill(0));
  useEffect(() => {
    const id = setInterval(() => {
      const picked = [...Array(count).keys()].sort(() => Math.random() - 0.5).slice(0, 3);
      setTurns(t => t.map((n, i) => picked.includes(i) ? n + 1 : n));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [count]);
  return turns;
};

const Shape = ({ turn, children }) => (
  <svg viewBox="0 0 50 50" aria-hidden="true" style={{ transform: `rotate(${turn * 90}deg)` }}>{children}</svg>
);

const LoadingMessage = () => {
  const { t } = useTranslation('common');
  const turns = useTurns(5);

  return (
  <Page role="status" aria-live="polite">
    <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{t('loading.message')}</span>
    <Row>
      {/* Diamond: light top half, dark bottom half */}
      <Shape turn={turns[0]}>
        <polygon points="0,25 25,0 50,25" fill={LIGHT} />
        <polygon points="0,25 50,25 25,50" fill={DARK} />
      </Shape>
      {/* Four circles */}
      <Shape turn={turns[1]}>
        <circle cx="12.5" cy="12.5" r="12.5" fill={DARK} />
        <circle cx="37.5" cy="12.5" r="12.5" fill={LIGHT} />
        <circle cx="12.5" cy="37.5" r="12.5" fill={LIGHT} />
        <circle cx="37.5" cy="37.5" r="12.5" fill={DARK} />
      </Shape>
      {/* Circle split on the diagonal */}
      <Shape turn={turns[2]}>
        <circle cx="25" cy="25" r="25" fill={LIGHT} />
        <path d="M7.32 7.32 A25 25 0 0 0 42.68 42.68 Z" fill={DARK} />
      </Shape>
      {/* Cross: dark bar under a light bar */}
      <Shape turn={turns[3]}>
        <polygon points="0,42.93 42.93,0 50,7.07 7.07,50" fill={DARK} />
        <polygon points="7.07,0 50,42.93 42.93,50 0,7.07" fill={LIGHT} />
      </Shape>
      {/* Circle with a leaf */}
      <Shape turn={turns[4]}>
        <circle cx="25" cy="25" r="25" fill={LIGHT} />
        <path d="M7.5 7.5 C26.8 7.5 42.5 23.2 42.5 42.5 C23.2 42.5 7.5 26.8 7.5 7.5 Z" fill={DARK} />
      </Shape>
    </Row>
  </Page>
  );
};

export default LoadingMessage;
