import styled from "styled-components";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import {FaInfoCircle} from "react-icons/fa";

// Shared styled primitives used across pages and map panels

// Button with Lexend font
export const LButton = styled(Button)`
    font-family: Lexend,sans-serif;
    text-transform: none;
    color: #005899;
    cursor: pointer;
`;
//Styled <hr />
export const Divider = styled.hr`
    border-color: rgba(65, 182, 230, 1);
    border-width: 1px;
    margin: .5rem 0 0.5rem 0;
`;
// ??
export const TopDivider = styled.hr`
    margin: 4rem 0;
    border: 0;
    border-top: 1px solid #41B6E6;
`;
// Header with Lexend font
export const LHeader = styled.span`
    font-size: clamp(16px, 24px, 32px);
    font-family: Lexend,sans-serif;
    font-weight: 300;
`;
// Label with Lexend font
export const LLabel = styled.span`
    font-family: Lexend,sans-serif;
    box-shadow: none;
    color: rgba(65, 182, 230, 1);
    margin-top: 0.5rem;
`;
// Body text in Space Grotesk font
export const SGBody = styled(Grid)`
    font-family: Space Grotesk,serif;
    font-weight: 300;
    font-style: normal;
    font-size: 14px;
    line-height: 100%;
    letter-spacing: 0%;
`;
// Link text for clickable brand blue
export const LinkText = styled.span`
    color: rgba(0, 88, 153, 1);
    cursor: pointer;
`;
// Clickable tooltip in brand light blue
export const SensorValueLabelTooltip = styled(FaInfoCircle)`
    width: 15px;
    height: 15px;
    margin-left: 0.5rem;
    align-self: center;
    color: rgba(0, 88, 153, 0.5);
    cursor: pointer;
`;
// Static page section for white background
export const WhiteBackground = styled(Grid)`
    margin-top: 2rem;
    margin-bottom: 2rem;
    padding-left: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    padding-right: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    background: #FFFFFF00;
    width: 100%;
    //min-height: 15rem;
`;
// Static page section for gradient blue background
export const GradientBackground = styled.div`
    margin-bottom: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    padding-bottom: 4rem;
    padding-left: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    padding-right: ${({ $largeScreen }) => $largeScreen ? '6rem' : '2rem'};
    background: linear-gradient(
        ${({ $direction }) => $direction || 'to bottom'},
        ${({ $startColor }) => $startColor || '#FFFFFF00'},
        ${({ $endColor }) => $endColor || '#41B6E633'}
    );
    width: 100%;
    //min-height: 20rem;
`;

// Prose container for static content (headings/paragraph typography)
export const ContentContainer = styled.div`
  width:100%;
  max-width:1140px;
    text-align: right;
  padding:3em 0;
  margin:0 auto;
  h1, h2, h3, h4, h5, h6, p {
    color: #0d0d0d;
  }
  h1 {
    font-family: 'Lora', serif;
    font-size: 49px;
    font-weight: 300;
  }
  h2 { 
    font-family: 'Lora', sans-serif;
    font-size: 30px;
    line-height: 1.5;
    font-weight: 600;
    font-stretch: normal;
    margin-bottom:20px;
  }
  h3 {
    font-family: 'Lora', sans-serif;
    font-size: 24px;
    line-height: 1.5;
    font-weight: 500;
    font-stretch: wide;
    margin-bottom:20px;
  }
  p, a, ul li, ol li {
    font-family: 'Roboto', sans-serif;
    font-size: 1rem;
    font-weight: 300;
    font-stretch: normal;
    font-style: normal;
    line-height: 1.63;
    letter-spacing: normal;
  }
  ul, ol {
    padding-left:20px;
  }
  a {
    font-weight:700;
    text-decoration:none;
  }
  hr {
    display: block;
    height: 1px;
    border: 0;
    border-top: 1px solid #c1ebeb;
    margin: 1em 0;
    padding: 0;
  }
`
