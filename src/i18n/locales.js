// Languages offered in the language picker; translations live in src/locales/<value>/
export const locales = [
  {label:'English', value:'en'},
  {label:'Español', value:'es'},
  {label:'普通话', value:'zh-CN'},
  {label:'Polski', value:'pl'}
];

export const getLocaleLabel = (value) => {
  const stripped = value?.replaceAll('/auto/', '');
  return locales?.find(l => stripped === l?.value)?.label || '';
};
