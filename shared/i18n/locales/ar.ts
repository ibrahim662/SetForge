import en from './en';

// Arabic translations — same keys, empty values to be filled
const ar: Record<keyof typeof en, string> = Object.fromEntries(
  Object.keys(en).map(key => [key, '']),
) as Record<keyof typeof en, string>;

ar['workout.usePplStarterPlan'] = 'استخدم خطة PPL المبدئية';
ar['workout.starterLoadingLine1'] = 'نجهز لك اول اسبوع تدريب قوي...';
ar['workout.starterLoadingLine2'] = 'خطوات صغيرة. عادات قوية. نتائج اكبر.';
ar['workout.starterLoadingLine3'] = 'رقمك القياسي القادم يبدا من هنا.';
ar['workout.starterLoadingLine4'] = 'جاهز. يلا نتمرن.';

export default ar;
