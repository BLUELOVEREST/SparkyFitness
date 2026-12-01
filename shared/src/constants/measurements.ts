/**
 * Centralized precision settings (decimal points) for various measurement units.
 */
export const MEASUREMENT_PRECISION = {
  weight: {
    kg: 1,
    lbs: 1,
    st_lbs: 1, // Decimal point for the 'lbs' part
  },
  height: {
    cm: 0, // Whole numbers usually for height
    inches: 1,
    ft_in: 1, // Decimal point for the 'in' part
  },
  measurement: {
    cm: 1, // 0.1 cm resolution for waist/neck/etc.
    inches: 1,
    '%': 1, // Body fat, etc.
    bpm: 0, // Heart rate
    mmHg: 0, // Blood pressure
    '°C': 1, // Temperature
    '°F': 1, // Temperature
    step: 0,
    count: 0,
    kcal: 0, // Calories
    g: 1, // Macros (Proteins/Carbs/Fats)
    'mg/dL': 0, // Blood Glucose (US)
    'mmol/L': 1, // Blood Glucose (International)
    'ml/kg/min': 1, // VO2 Max
    W: 0, // Power
    rpm: 0, // Cadence (Cyclist)
    spm: 0, // Cadence (Runner)
    km: 2, // Distance
    miles: 2, // Distance
    min: 0, // Duration
    hour: 1, // Duration
  },
} as const;

export type MeasurementType = keyof typeof MEASUREMENT_PRECISION;
export type MeasurementUnit<T extends MeasurementType> =
  keyof (typeof MEASUREMENT_PRECISION)[T];

// Labels are stable measurement display_name identifiers; apps translate their UI.
export const EXTRA_BODY_CIRCUMFERENCE_PARTS = [
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'chest', label: 'Chest' },
  { key: 'abdomen', label: 'Abdomen' },
  { key: 'left_biceps', label: 'Left Biceps' }, // i18n-ignore: canonical measurement identifier
  { key: 'right_biceps', label: 'Right Biceps' }, // i18n-ignore: canonical measurement identifier
  { key: 'left_thigh', label: 'Left Thigh' }, // i18n-ignore: canonical measurement identifier
  { key: 'right_thigh', label: 'Right Thigh' }, // i18n-ignore: canonical measurement identifier
  { key: 'left_calf', label: 'Left Calf' }, // i18n-ignore: canonical measurement identifier
  { key: 'right_calf', label: 'Right Calf' }, // i18n-ignore: canonical measurement identifier
  { key: 'left_forearm', label: 'Left Forearm' }, // i18n-ignore: canonical measurement identifier
  { key: 'right_forearm', label: 'Right Forearm' }, // i18n-ignore: canonical measurement identifier
  { key: 'left_wrist', label: 'Left Wrist' }, // i18n-ignore: canonical measurement identifier
  { key: 'right_wrist', label: 'Right Wrist' }, // i18n-ignore: canonical measurement identifier
  { key: 'left_ankle', label: 'Left Ankle' }, // i18n-ignore: canonical measurement identifier
  { key: 'right_ankle', label: 'Right Ankle' }, // i18n-ignore: canonical measurement identifier
] as const;

export const BODY_CIRCUMFERENCE_PARTS = [
  { key: 'neck', label: 'Neck', storage: 'check_in' },
  { key: 'waist', label: 'Waist', storage: 'check_in' },
  { key: 'hips', label: 'Hips', storage: 'check_in' },
  ...EXTRA_BODY_CIRCUMFERENCE_PARTS.map((part) => ({
    ...part,
    storage: 'check_in',
  })),
] as const;

export const BUILT_IN_BODY_CIRCUMFERENCE_PARTS = BODY_CIRCUMFERENCE_PARTS.map(
  (part) => part.key
);

export type BuiltInBodyCircumferencePart =
  (typeof BUILT_IN_BODY_CIRCUMFERENCE_PARTS)[number];
export type ExtraBodyCircumferencePart =
  (typeof EXTRA_BODY_CIRCUMFERENCE_PARTS)[number]['key'];
export type BodyCircumferencePart =
  BuiltInBodyCircumferencePart | ExtraBodyCircumferencePart;

const BODY_CIRCUMFERENCE_PARTS_BY_KEY = new Map<
  string,
  (typeof BODY_CIRCUMFERENCE_PARTS)[number]
>(BODY_CIRCUMFERENCE_PARTS.map((part) => [part.key, part]));

export const getBodyCircumferencePartDefinition = (part: string) =>
  BODY_CIRCUMFERENCE_PARTS_BY_KEY.get(part);

export const isBuiltInBodyCircumferencePart = (
  part: BodyCircumferencePart
): part is BuiltInBodyCircumferencePart =>
  BUILT_IN_BODY_CIRCUMFERENCE_PARTS.includes(
    part as BuiltInBodyCircumferencePart
  );

/**
 * Gets the decimal precision for a specific measurement unit.
 */
export const getPrecision = (type: MeasurementType, unit: string): number => {
  const precisionMap = MEASUREMENT_PRECISION[type] as Record<string, number>;

  // Try exact match
  if (precisionMap && precisionMap[unit] !== undefined) {
    return precisionMap[unit];
  }

  // Fallback defaults for common fitness categories
  if (type === 'weight') return 1;
  if (type === 'measurement') {
    // Universal standard: if we don't know the unit, 1 decimal is safer
    // unless it's a known integer count (which we caught above).
    return 1;
  }

  return 0;
};

/**
 * Custom measurement categories every source stores blood pressure in: one
 * numeric category per value. The phone sends these as the `blood_pressure`
 * health type with `_systolic` / `_diastolic` appended, the CSV import uses the
 * same names, and the Withings and Garmin syncs write into them too, so a
 * person sees one systolic and one diastolic series whatever the device.
 */
export const BLOOD_PRESSURE_CATEGORIES = {
  systolic: 'blood_pressure_systolic',
  diastolic: 'blood_pressure_diastolic',
} as const;
