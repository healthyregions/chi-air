import {Children, cloneElement, isValidElement, useRef, useState} from "react";
import Select from "@mui/material/Select";
import ListSubheader from "@mui/material/ListSubheader";

// Figma v3.2 dropdowns ("Single Select" / "Multiple select", closed and opened):
// a 47px field; when opened, the menu covers the field, repeats its label above
// a light-blue divider, and lists options in 14px Space Grotesk.

const BLUE = '#005899';
const LIGHT_BLUE = '#41B6E6';
const TEXT = '#444444';

export const DropdownCaret = ({ className, style }) => (
  <svg className={className} style={{ width: 10, height: 6, top: 'calc(50% - 3px)', right: 15, ...style }} viewBox="0 0 10 6" aria-hidden="true">
    <polygon points="0,0 10,0 5,6" fill={BLUE} />
  </svg>
);

const Checkbox = ({ checked }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ flexShrink: 0 }}>
    <rect x="1" y="1" width="16" height="16" rx="1" fill={checked ? BLUE : '#ffffff'} stroke={BLUE} strokeWidth="2" />
    {checked && <path d="M7 13.4L3 9.4L4.4 8L7 10.6L13.6 4L15 5.4L7 13.4Z" fill="#ffffff" />}
  </svg>
);

export const fieldSx = (width = 222) => ({
  width: typeof width === 'number' ? `${width}px` : width,
  height: '47px',
  borderRadius: '8px',
  background: '#ffffff',
  boxShadow: '2px 2px 4px 0px #1e1e1e0d',
  fontFamily: 'Space Grotesk, sans-serif',
  fontSize: '16px',
  color: TEXT,
  '& .MuiOutlinedInput-notchedOutline, &:hover .MuiOutlinedInput-notchedOutline, &.Mui-focused .MuiOutlinedInput-notchedOutline': {
    border: `1px solid ${BLUE}`,
  },
  '& .MuiSelect-select': {
    padding: '0 38px 0 15px !important',
    height: '47px !important',
    lineHeight: '47px',
    minHeight: '0 !important',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
});

const scrollbarSx = {
  scrollbarColor: 'rgba(170, 170, 170, 0.75) transparent',
  scrollbarWidth: 'thin',
  '&::-webkit-scrollbar': { width: '2px' },
  '&::-webkit-scrollbar-track': { background: 'transparent' },
  '&::-webkit-scrollbar-thumb': { background: 'rgba(170, 170, 170, 0.75)' },
};

/**
 * Drop-in replacement for MUI's Select with the Figma v3.2 look.
 *   label: text shown in the field (defaults to the selected option's text)
 *   width: field and menu width in px (default 222)
 *   footer: optional element pinned under the options (e.g. "Clear all")
 * Children are MenuItems and ListSubheaders, as with Select.
 */
export const DesignSelect = ({ children, value, onChange, multiple = false, label, width = 222, sx, footer, menuMaxHeight = 320, ...props }) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef();

  const options = Children.toArray(children).filter(isValidElement);
  const isSelected = (v) => multiple ? (value || []).includes(v) : value === v;
  const labelFor = (v) => options.find(o => o.props.value === v)?.props?.children;
  const displayLabel = label ?? (multiple ? (value || []).map(labelFor).filter(Boolean).join(', ') : labelFor(value));

  const items = options.map((child) => {
    // Category headings (ListSubheader): Lexend Light 12px, scroll with the list
    if (child.type === ListSubheader || child.type?.muiName === 'ListSubheader') {
      return cloneElement(child, {
        disableSticky: true,
        sx: { fontFamily: 'Lexend, sans-serif', fontWeight: 300, fontSize: '12px', lineHeight: '24px', color: TEXT, padding: '4px 15px 0', background: 'transparent', ...child.props.sx },
      });
    }
    return cloneElement(child, {
      sx: {
        fontFamily: 'Space Grotesk, sans-serif',
        fontSize: '14px',
        lineHeight: '24px',
        color: TEXT,
        minHeight: 0,
        padding: '2px 15px',
        gap: '14px',
        whiteSpace: 'normal',
        '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'rgba(65, 182, 230, 0.12)' },
        '&:hover': { backgroundColor: 'rgba(65, 182, 230, 0.08)' },
        '&.Mui-disabled': { opacity: 0.45 },
        ...child.props.sx,
      },
      children: multiple ? <><Checkbox checked={isSelected(child.props.value)} />{child.props.children}</> : child.props.children,
    });
  });

  return (
    <Select
      ref={anchorRef}
      variant={'outlined'}
      value={value}
      onChange={onChange}
      multiple={multiple}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      IconComponent={DropdownCaret}
      renderValue={() => displayLabel || 'None'}
      displayEmpty
      sx={{ ...fieldSx(width), ...sx }}
      MenuProps={{
        anchorOrigin: { vertical: 'top', horizontal: 'left' },
        transformOrigin: { vertical: 'top', horizontal: 'left' },
        slotProps: {
          paper: {
            sx: {
              width: typeof width === 'number' ? `${width}px` : anchorRef.current?.offsetWidth,
              boxSizing: 'border-box',
              border: multiple ? '1px solid #ece6f0' : `1px solid ${BLUE}`,
              borderRadius: multiple ? '12px' : '8px',
              boxShadow: '2px 2px 4px 0px #1e1e1e0d',
              maxHeight: `${menuMaxHeight}px`,
              display: 'flex',
              flexDirection: 'column',
            },
          },
        },
        MenuListProps: { sx: {
            padding: '0 0 10px',
            overflowY: 'auto',
            ...scrollbarSx,
          } },
      }}
      {...props}
    >
      {/* The opened menu repeats the field's label; clicking it closes the menu */}
      <ListSubheader
        onClick={() => setOpen(false)}
        sx={{
          position: 'sticky', top: 0, zIndex: 1,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          height: '47px', padding: '0 15px', marginBottom: '10px',
          background: '#ffffff', cursor: 'pointer',
          fontFamily: 'Space Grotesk, sans-serif', fontSize: '16px', fontWeight: 400, lineHeight: '47px', color: TEXT,
          '&::after': { content: '""', position: 'absolute', left: '15px', right: '15px', bottom: 0, borderBottom: `1px solid ${LIGHT_BLUE}` },
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '10px' }}>{displayLabel || 'None'}</span>
        <DropdownCaret style={{ position: 'static', flexShrink: 0 }} />
      </ListSubheader>
      {items}
      {footer && <ListSubheader
        sx={{
          position: 'sticky', bottom: '-10px', marginTop: '10px', padding: '6px 15px 0', background: '#ffffff',
          fontFamily: 'Space Grotesk, sans-serif', fontSize: '14px', fontWeight: 400, lineHeight: '24px',
          '&::before': { content: '""', position: 'absolute', left: '15px', right: '20px', top: 0, borderTop: '1px solid rgba(68, 68, 68, 0.25)' },
        }}
      >{footer}</ListSubheader>}
    </Select>
  );
};
