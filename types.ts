export interface Doctor {
  id: string;
  name: string;
  constraints: DoctorConstraints;
}

export interface DoctorConstraints {
  minShifts: number;
  optimalShifts: number;
  maxShifts: number;
  impossibleWeekdays: number[]; // 0=Sun,1=Mon,...,6=Sat
  impossibleDates: number[];
  undesirableWeekdays: number[];
  undesirableDates: number[];
  preferredWeekdays: number[];
  preferredDates: number[];
  minRestDays: number;
}

export interface MonthConfig {
  monthName: string;
  month: number; // 1-12
  year: number;
  firstWeekday: number; // 0=Sun,1=Mon,...,6=Sat
  numDays: number;
  extendToNext: boolean;
  nextMonthDays: number;
  publicHolidays: number[]; // day numbers
}

export interface PrevMonthEntry {
  date: number;
  doctorId: string;
}

export interface GlobalSettings {
  equalBurdenWeight: number;
  equalWeekendWeight: number;
  equalFridayWeight: number;
  preferenceWeight: number;
  restWeight: number;
  maxLimitStrictness: number;
}

export interface ScheduleDay {
  date: number;
  weekday: number; // 0=Sun,1=Mon,...,6=Sat
  isWeekend: boolean;
  isFriday: boolean;
  isPublicHoliday: boolean;
  isNextMonth: boolean;
  coefficient: number;
  doctorId: string | null;
  conflicts: Conflict[];
}

export interface Conflict {
  doctorId: string;
  date: number;
  rule: string;
  severity: 'blago' | 'umereno' | 'ozbiljno';
  explanation: string;
}

export interface DoctorSummary {
  doctorId: string;
  totalShifts: number;
  burdenScore: number;
  weekdayShifts: number;
  fridayShifts: number;
  saturdayShifts: number;
  sundayHolidayShifts: number;
  preferredFulfilled: number;
  undesirableAssigned: number;
  restViolations: number;
  deviationFromOptimal: number;
}

export interface ScheduleResult {
  days: ScheduleDay[];
  doctorSummaries: DoctorSummary[];
  conflicts: Conflict[];
  feasible: boolean;
  score: number;
}

export type TabId = 'month' | 'prevmonth' | 'doctors' | 'constraints' | 'settings' | 'schedule';

export interface AppState {
  monthConfig: MonthConfig;
  prevMonthEntries: PrevMonthEntry[];
  doctors: Doctor[];
  globalSettings: GlobalSettings;
  scheduleResult: ScheduleResult | null;
}
