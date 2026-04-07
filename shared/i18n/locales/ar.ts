import en from './en';

// Arabic translations — same keys, empty values to be filled
const ar: typeof en = Object.fromEntries(
  Object.keys(en).map(key => [key, '']),
) as unknown as typeof en;

export default ar;
