import { STAFFING_ASSUMPTIONS } from "@/data/novaskill";

export type ShiftStatus = "deficit" | "balance" | "reserve";

export interface ShiftScenarioResult {
  managersPerShift: number;
  availableHoursPerDay: number;
  requiredHoursPerDay: number;
  hoursDelta: number;
  hoursPerManager: number;
  utilizationPct: number;
  status: ShiftStatus;
  statusLabel: string;
  statusNote: string;
}

export interface HeadcountSummary {
  exactDailyShiftNeed: number;
  roundedDailyShiftNeed: number;
  weeklyHoursRequired: number;
  staffAt6Shifts: number;
  exactStaffAt52: number;
  baseStaffAt52: number;
  staffWithReserve: number;
}

/**
 * Calculates daily shift capacity, per-manager load, and staffing status
 * against the 48 productive hours/day requirement.
 */
export function calculateShiftScenario(managersPerShift: number): ShiftScenarioResult {
  const clamped = Math.max(1, Math.min(20, Math.round(managersPerShift)));
  const { requiredHoursPerDay, productiveHoursPerShift } = STAFFING_ASSUMPTIONS;
  const availableHoursPerDay = clamped * productiveHoursPerShift;
  const hoursDelta = availableHoursPerDay - requiredHoursPerDay;
  const hoursPerManager = Number((requiredHoursPerDay / clamped).toFixed(1));
  const utilizationPct = Math.round((requiredHoursPerDay / availableHoursPerDay) * 100);

  if (availableHoursPerDay < requiredHoursPerDay) {
    return {
      managersPerShift: clamped,
      availableHoursPerDay,
      requiredHoursPerDay,
      hoursDelta,
      hoursPerManager,
      utilizationPct,
      status: "deficit",
      statusLabel: "Дефицит",
      statusNote: `Не хватает ${Math.abs(hoursDelta)} ч/день до базовой нормы 48 ч — растут очереди и время первого ответа.`,
    };
  }

  if (clamped <= 8) {
    return {
      managersPerShift: clamped,
      availableHoursPerDay,
      requiredHoursPerDay,
      hoursDelta,
      hoursPerManager,
      utilizationPct,
      status: "balance",
      statusLabel: "Баланс",
      statusNote: `Покрывает базовый поток 48 ч/день (+${hoursDelta} ч), но при отпуске или пике запуска сразу возникнет нехватка.`,
    };
  }

  return {
    managersPerShift: clamped,
    availableHoursPerDay,
    requiredHoursPerDay,
    hoursDelta,
    hoursPerManager,
    utilizationPct,
    status: "reserve",
    statusLabel: "Резерв",
    statusNote: `Запас +${hoursDelta} ч/день закрывает вечерний пик 18:30–22:30, болезни и 2-дневные запуски без потери скорости.`,
  };
}

/**
 * Computes shift need, 6-shift weekly headcount, 5/2 base headcount,
 * and recommended headcount with reserve for vacations, sick leave, and launch peaks.
 */
export function calculateHeadcountSummary(): HeadcountSummary {
  const {
    requiredHoursPerDay,
    productiveHoursPerShift,
    departmentDaysPerWeek,
    shiftsPerEmployeeInModel,
    shiftsPerEmployee52,
  } = STAFFING_ASSUMPTIONS;

  const exactDailyShiftNeed = Number((requiredHoursPerDay / productiveHoursPerShift).toFixed(2));
  const roundedDailyShiftNeed = Math.ceil(requiredHoursPerDay / productiveHoursPerShift);
  const weeklyHoursRequired = requiredHoursPerDay * departmentDaysPerWeek;

  const staffAt6Shifts = Math.ceil(
    weeklyHoursRequired / (productiveHoursPerShift * shiftsPerEmployeeInModel)
  );
  const exactStaffAt52 = Number(
    (weeklyHoursRequired / (productiveHoursPerShift * shiftsPerEmployee52)).toFixed(2)
  );
  const baseStaffAt52 = Math.ceil(
    weeklyHoursRequired / (productiveHoursPerShift * shiftsPerEmployee52)
  );
  // +20% reserve (+2 managers over 10-person 5/2 base) to absorb vacations, sick days, and 2-day launch spikes
  const staffWithReserve = Math.ceil(baseStaffAt52 * 1.2);

  return {
    exactDailyShiftNeed,
    roundedDailyShiftNeed,
    weeklyHoursRequired,
    staffAt6Shifts,
    exactStaffAt52,
    baseStaffAt52,
    staffWithReserve,
  };
}
