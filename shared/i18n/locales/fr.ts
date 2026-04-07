import en from './en';

// French translations — same keys, empty values to be filled
const fr: typeof en = Object.fromEntries(
  Object.keys(en).map(key => [key, '']),
) as unknown as typeof en;

export default fr;
