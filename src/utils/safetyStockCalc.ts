export type ShiftRegimeId = '1x8' | '2x8' | '3x8' | 'custom';

export interface ShiftRegimeSpec {
  id: Exclude<ShiftRegimeId, 'custom'>;
  label: string;
  hoursPerDay: number;
  shiftsCount: number;
  description: string;
}

export const SHIFT_REGIMES: ShiftRegimeSpec[] = [
  {
    id: '1x8',
    label: '1×8 (8 h/j)',
    hoursPerDay: 8,
    shiftsCount: 1,
    description: '1 équipe de jour (8 heures de production)',
  },
  {
    id: '2x8',
    label: '2×8 (16 h/j)',
    hoursPerDay: 16,
    shiftsCount: 2,
    description: '2 équipes matin + après-midi (16 heures/jour)',
  },
  {
    id: '3x8',
    label: '3×8 (24 h/j)',
    hoursPerDay: 24,
    shiftsCount: 3,
    description: 'Feu continu 24h/24 (3 équipes de 8 h)',
  },
];

export interface SafetyStockInput {
  cycleTimeSec: number;
  cavities: number;
  oeePct: number; // TRS % (default 100 for exact theoretical, or 85-95% workshop)
  hoursPerDay: number;
  daysPerWeek: number; // 5, 6 or 7
  targetStockQty: number;
  weeklyClientDemandQty: number; // Optional weekly customer shipment during buildup (pcs/sem, default 0)
}

export interface SafetyStockResult {
  cyclesPerHour: number;
  partsPerHour: number;
  partsPerShift8h: number;
  partsPerDay: number;
  partsPerWeek: number;
  partsPerMonth: number;
  netPartsPerWeek: number;
  netPartsPerDay: number;
  isNetBuildPositive: boolean;
  hoursNeeded: number;
  shifts8hNeeded: number;
  workingDaysNeeded: number;
  weeksNeeded: number;
  calendarDaysEstimate: number;
  monthsNeeded: number;
  formattedWorkingDuration: string;
}

export function evaluateSafetyStock(input: SafetyStockInput): SafetyStockResult {
  const tc = Math.max(1, input.cycleTimeSec);
  const cavities = Math.max(1, Math.round(input.cavities));
  const oee = Math.max(10, Math.min(100, input.oeePct)) / 100;
  const hoursPerDay = Math.max(1, Math.min(24, input.hoursPerDay));
  const daysPerWeek = Math.max(1, Math.min(7, Math.round(input.daysPerWeek)));
  const targetStockQty = Math.max(1, Math.round(input.targetStockQty));
  const weeklyDemand = Math.max(0, input.weeklyClientDemandQty);

  const cyclesPerHour = (3600 / tc) * oee;
  const partsPerHour = cyclesPerHour * cavities;
  const partsPerShift8h = partsPerHour * 8;
  const partsPerDay = partsPerHour * hoursPerDay;
  const partsPerWeek = partsPerDay * daysPerWeek;
  // Standard industrial month = 52 / 12 = 4.3333 weeks
  const partsPerMonth = partsPerWeek * (52 / 12);

  const netPartsPerWeek = partsPerWeek - weeklyDemand;
  const netPartsPerDay = netPartsPerWeek / daysPerWeek;
  const isNetBuildPositive = netPartsPerWeek > 0.001;

  const weeksNeeded = isNetBuildPositive ? targetStockQty / netPartsPerWeek : Infinity;
  const workingDaysNeeded = isNetBuildPositive ? targetStockQty / netPartsPerDay : Infinity;
  const hoursNeeded = Number.isFinite(workingDaysNeeded) ? workingDaysNeeded * hoursPerDay : Infinity;
  const shifts8hNeeded = Number.isFinite(hoursNeeded) ? hoursNeeded / 8 : Infinity;
  const monthsNeeded = Number.isFinite(weeksNeeded) ? weeksNeeded / (52 / 12) : Infinity;

  // Calendar days estimate accounting for non-working days in the week (if 5 or 6 days/week)
  let calendarDaysEstimate = Infinity;
  if (Number.isFinite(workingDaysNeeded)) {
    const fullWeeks = Math.floor(workingDaysNeeded / daysPerWeek);
    const remWorkingDays = workingDaysNeeded - fullWeeks * daysPerWeek;
    calendarDaysEstimate = fullWeeks * 7 + remWorkingDays;
  }

  let formattedWorkingDuration = 'Impossible (expéd. ≥ prod)';
  if (Number.isFinite(workingDaysNeeded)) {
    const wholeDays = Math.floor(workingDaysNeeded);
    const remHours = (workingDaysNeeded - wholeDays) * hoursPerDay;
    const h = Math.floor(remHours);
    const m = Math.round((remHours - h) * 60);
    if (wholeDays === 0) {
      formattedWorkingDuration = `${h} h ${m.toString().padStart(2, '0')} min`;
    } else {
      formattedWorkingDuration = `${wholeDays} j ouvré${wholeDays > 1 ? 's' : ''} + ${h} h ${m
        .toString()
        .padStart(2, '0')} min`;
    }
  }

  return {
    cyclesPerHour,
    partsPerHour,
    partsPerShift8h,
    partsPerDay,
    partsPerWeek,
    partsPerMonth,
    netPartsPerWeek,
    netPartsPerDay,
    isNetBuildPositive,
    hoursNeeded,
    shifts8hNeeded,
    workingDaysNeeded,
    weeksNeeded,
    calendarDaysEstimate,
    monthsNeeded,
    formattedWorkingDuration,
  };
}
