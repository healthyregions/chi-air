// Languages offered in the language picker; translations live in src/locales/<value>/
export const locales = [
  {label:'English', short:'Eng', value:'en'},
  {label:'Español', short:'Esp', value:'es'},
  {label:'普通话', short:'中文', value:'zh-CN'},
  {label:'Polski', short:'Pol', value:'pl'}
];

export const getLocaleLabel = (value) => {
  const stripped = value?.replaceAll('/auto/', '');
  return locales?.find(l => stripped === l?.value)?.label || '';
};
