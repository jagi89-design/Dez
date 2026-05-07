export const SERBIAN_MONTHS = [
  'Januar', 'Februar', 'Mart', 'April', 'Maj', 'Jun',
  'Jul', 'Avgust', 'Septembar', 'Oktobar', 'Novembar', 'Decembar'
];

export const SERBIAN_WEEKDAYS_SHORT = ['Ned', 'Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub'];
export const SERBIAN_WEEKDAYS_FULL = ['Nedelja', 'Ponedeljak', 'Utorak', 'Sreda', 'Četvrtak', 'Petak', 'Subota'];

export const DAY_COEFFICIENTS = {
  weekday: 0.65,
  friday: 0.8,
  saturday: 0.9,
  sunday: 1.0,
  publicHoliday: 1.0,
};

export const DEFAULT_DOCTOR_CONSTRAINTS = {
  minShifts: 0,
  optimalShifts: 8,
  maxShifts: 15,
  impossibleWeekdays: [],
  impossibleDates: [],
  undesirableWeekdays: [],
  undesirableDates: [],
  preferredWeekdays: [],
  preferredDates: [],
  minRestDays: 1,
};

export const DEFAULT_GLOBAL_SETTINGS = {
  equalBurdenWeight: 70,
  equalWeekendWeight: 60,
  equalFridayWeight: 50,
  preferenceWeight: 40,
  restWeight: 80,
  maxLimitStrictness: 90,
};

export const STORAGE_KEY = 'dezurstva_state';
export const SESSION_KEY = 'dezurstva_session';
