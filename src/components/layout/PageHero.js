import styled from "styled-components";
import Button from "@mui/material/Button";

// Figma v3.2 "Contact Us" / "Page Not Found": right-aligned title and intro,
// over a white-to-light-blue gradient

export const PageContainer = styled.div`
    max-width: 1278px; /* 113px side margins at 1440, as in Figma */
    margin: 0 auto;
    padding: 0 2rem;
    width: 100%;
    box-sizing: border-box;
`;

export const PageGradient = styled.div`
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.25) 0%, rgba(65, 182, 230, 0.25) 100%);
`;

export const PageTitle = styled.h1`
    margin: 0;
    font-family: Lexend, sans-serif;
    font-weight: 700;
    font-size: 64px;
    line-height: normal;
    color: #005899;
    text-align: right;
    @media (max-width: 600px) { font-size: 40px; text-align: center; }
`;

export const PageLead = styled.div`
    margin: 40px 0 0 auto;
    max-width: 674px;
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 400;
    font-size: 18px;
    line-height: normal;
    color: #444444;
    text-align: right;

    p { margin: 0; }
    p + p { margin-top: 23px; }
    @media (max-width: 600px) { text-align: center; margin: 24px auto 0; }
`;

// Filled "Submit →" / "Explore Map →" button (166x46, 4px radius)
export const PrimaryButton = styled(Button)`
    height: 46px;
    padding: 0 22px !important;
    border-radius: 4px !important;
    background: #005899 !important;
    color: #ffffff !important;
    box-shadow: none !important;
    font-family: 'Space Grotesk', sans-serif !important;
    font-weight: 700 !important;
    font-size: 24px !important;
    line-height: 16px !important;
    letter-spacing: 1px !important;
    text-transform: none !important;
    white-space: nowrap;
    &.Mui-disabled { opacity: 0.6; }
`;

// Text link button ("Homepage")
export const TextButton = styled(Button)`
    height: 46px;
    padding: 0 !important;
    min-width: 0 !important;
    color: #005899 !important;
    font-family: Lexend, sans-serif !important;
    font-weight: 500 !important;
    font-size: 24px !important;
    line-height: normal !important;
    text-transform: none !important;
    white-space: nowrap;
`;
