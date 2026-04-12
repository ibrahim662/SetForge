import en from './en';

// French translations — same keys, empty values to be filled
const fr: Record<keyof typeof en, string> = Object.fromEntries(
  Object.keys(en).map(key => [key, '']),
) as Record<keyof typeof en, string>;

fr['workout.usePplStarterPlan'] = 'Utiliser le programme PPL de demarrage';
fr['workout.starterLoadingLine1'] = 'On forge ta premiere semaine de progression...';
fr['workout.starterLoadingLine2'] = 'Petits pas. Habitudes solides. Charges plus lourdes.';
fr['workout.starterLoadingLine3'] = 'Ton prochain record commence ici.';
fr['workout.starterLoadingLine4'] = 'Mode focus active. On s entraine.';

export default fr;
