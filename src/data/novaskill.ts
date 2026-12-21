export type PeriodKey = "june" | "july" | "august";
export type FunnelKey = "warm" | "hot";

export interface PeriodMetrics {
  key: PeriodKey;
  label: string;
  shortLabel: string;
  warmContactsPerDay: number;
  hotLeadsPerDay: number;
  warmToHotRatePct: number;
  /** Estimated daily contacts per active shift manager (outsource avg 9.2) */
  contactsPerManager: number;
  deltaFromJunePct: number;
}

export const PERIOD_DATA: Record<PeriodKey, PeriodMetrics> = {
  june: {
    key: "june",
    label: "Июнь 2026",
    shortLabel: "Июнь",
    warmContactsPerDay: 92,
    hotLeadsPerDay: 9,
    warmToHotRatePct: 9.8,
    contactsPerManager: 10.0,
    deltaFromJunePct: 0,
  },
  july: {
    key: "july",
    label: "Июль 2026",
    shortLabel: "Июль",
    warmContactsPerDay: 127,
    hotLeadsPerDay: 14,
    warmToHotRatePct: 11.0,
    contactsPerManager: 13.8,
    deltaFromJunePct: 38,
  },
  august: {
    key: "august",
    label: "Август 2026",
    shortLabel: "Август",
    warmContactsPerDay: 176,
    hotLeadsPerDay: 18,
    warmToHotRatePct: 10.2,
    contactsPerManager: 19.1,
    deltaFromJunePct: 91,
  },
};

export const LAUNCH_PEAK_METRICS = {
  avgWarmLaunchDay: 420,
  maxWarmLaunchDay: 690,
  maxHotLaunchDay: 86,
  launchPeakDays: 2,
  augustWarmPerHot: 9.8,
  eveningSharePct: 64,
  eveningWindow: "18:30–22:30",
  workDaysPerWeek: 7,
} as const;

export const OUTSOURCE_TEAM_METRICS = {
  headcount: 12,
  avgManagersPerShift: 9.2,
  callAttemptsPerManager: 96,
  messagesPerManager: 118,
  phoneMinutesPerDay: 128,
  activeHoursPerDay: 6.2,
  medianFirstTouch: "8 ч 40 мин",
  answeredIn15MinPct: 6,
  answeredIn3HoursPct: 34,
  botOnlyFirstPct: 65,
} as const;

export interface FunnelStage {
  label: string;
  count: number;
  conversionFromStartPct: number;
  stepConversionPct: number;
}

export interface FunnelSeries {
  key: FunnelKey;
  label: string;
  subtitle: string;
  stages: FunnelStage[];
}

export const FUNNEL_DATA: Record<FunnelKey, FunnelSeries> = {
  warm: {
    key: "warm",
    label: "Тёплые контакты",
    subtitle: "На 100 новых тёплых обращений",
    stages: [
      { label: "Поступило контактов", count: 100, conversionFromStartPct: 100, stepConversionPct: 100 },
      { label: "Начали диалог", count: 64, conversionFromStartPct: 64, stepConversionPct: 64 },
      { label: "Оформили заказ / внесли деньги", count: 18, conversionFromStartPct: 18, stepConversionPct: 28 },
      { label: "Полностью оплатили за 14 дней", count: 7, conversionFromStartPct: 7, stepConversionPct: 39 },
    ],
  },
  hot: {
    key: "hot",
    label: "Горячие заявки",
    subtitle: "На 100 горячих заявок",
    stages: [
      { label: "Поступило заявок", count: 100, conversionFromStartPct: 100, stepConversionPct: 100 },
      { label: "Начали диалог", count: 82, conversionFromStartPct: 82, stepConversionPct: 82 },
      { label: "Оформили заказ / внесли деньги", count: 61, conversionFromStartPct: 61, stepConversionPct: 74 },
      { label: "Полностью оплатили за 14 дней", count: 43, conversionFromStartPct: 43, stepConversionPct: 70 },
    ],
  },
};

export const STAFFING_ASSUMPTIONS = {
  requiredHoursPerDay: 48,
  productiveHoursPerShift: 7,
  departmentDaysPerWeek: 7,
  shiftsPerEmployeeInModel: 6,
  shiftsPerEmployee52: 5,
  reserveBufferPct: 20,
} as const;
