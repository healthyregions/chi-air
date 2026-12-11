import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import {useState} from "react";
import styled from "styled-components";

// Figma v3.2 "Language options": nav labels are Lexend Medium 24 with a 19x9 caret.
// The language menu is a small white box with a blue border; the page menus
// ("Maps & more", "About") are a light-blue gradient box with 24px items.

const BLUE = '#005899';

export const NavCaret = ({ up = false, small = false }) => (
  <svg width={small ? 13 : 19} height={small ? 6 : 9} viewBox="0 0 19 9" aria-hidden="true"
       style={{ marginLeft: small ? 4 : 6, flexShrink: 0, transform: up ? 'rotate(180deg)' : 'none' }}>
    <polygon points="0,0 19,0 9.5,9" fill={BLUE} />
  </svg>
);

export const NavLabelButton = styled.button`
  display: inline-flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  font-family: Lexend, sans-serif;
  font-weight: 500;
  font-size: ${({ $small }) => $small ? '16px' : '24px'};
  line-height: normal;
  color: ${BLUE};
  white-space: nowrap;
  &:focus-visible { outline: 2px solid #41B6E6; outline-offset: 4px; border-radius: 2px; }
`;

const paperSx = (variant, dropup, small) => ({
  marginTop: dropup ? '-8px' : '8px',
  borderRadius: '8px',
  boxShadow: '2px 2px 4px 0px #1e1e1e0d',
  ...(variant === 'language'
    ? { minWidth: small ? '90px' : '107px', background: '#ffffff', border: `1px solid ${BLUE}` }
    : { minWidth: small ? '160px' : '201px', background: 'linear-gradient(180deg, #ffffff 0%, #DAF0FA 100%)', border: 0 }),
});

const listSx = (variant, small) => variant === 'language'
  ? { padding: small ? '10px 0' : '14px 0 13px' }
  : { padding: small ? '8px 0' : '13px 0' };

const itemSx = (variant, small) => ({
  minHeight: 0,
  color: BLUE,
  fontFamily: 'Space Grotesk, sans-serif',
  ...(variant === 'language'
    ? { fontWeight: 400, fontSize: small ? '16px' : '18px', lineHeight: '23px', padding: small ? '4px 16px' : '4px 19px' }
    : { fontWeight: 500, fontSize: small ? '18px' : '24px', lineHeight: '31px', padding: small ? '6px 16px' : '10px 19px' }),
  '&:hover, &.Mui-focusVisible': { backgroundColor: 'rgba(65, 182, 230, 0.15)' },
  '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'rgba(65, 182, 230, 0.2)' },
});

/**
 * A nav label with a caret that opens a menu.
 *   items: [{ label, onClick, selected?, className? }]
 *   variant: 'page' (gradient, 24px items) or 'language' (white, bordered, 18px items)
 */
export const NavDropdown = ({ keyName = 'basic', label, items = [], variant = 'page', dropup = false, small = false }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const close = () => setAnchorEl(null);

  return (
    <>
      <NavLabelButton
        id={`${keyName}-button`}
        type="button"
        $small={small}
        aria-controls={open ? `${keyName}-menu` : undefined}
        aria-haspopup="true"
        aria-expanded={open ? 'true' : undefined}
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        {label}<NavCaret up={dropup} small={small} />
      </NavLabelButton>
      <Menu
        id={`${keyName}-menu`}
        anchorEl={anchorEl}
        anchorOrigin={{ vertical: dropup ? 'top' : 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: dropup ? 'bottom' : 'top', horizontal: 'left' }}
        open={open}
        onClose={close}
        disableScrollLock
        slotProps={{
          paper: { sx: paperSx(variant, dropup, small) },
          list: { 'aria-labelledby': `${keyName}-button`, sx: listSx(variant, small) },
        }}
      >
        {items.map((item, i) => (
          <MenuItem key={`${keyName}-${i}`} selected={!!item.selected} className={item.className}
                    sx={itemSx(variant, small)}
                    onClick={() => { close(); item.onClick?.(); }}>
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
