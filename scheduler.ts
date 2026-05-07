import { Doctor, MonthConfig, PrevMonthEntry, GlobalSettings, ScheduleDay, ScheduleResult, DoctorSummary, Conflict } from './types';
import { DAY_COEFFICIENTS, SERBIAN_WEEKDAYS_FULL } from './constants';

function getCoefficient(weekday: number, isPublicHoliday: boolean): number {
  if (isPublicHoliday) return DAY_COEFFICIENTS.publicHoliday;
  if (weekday === 0) return DAY_COEFFICIENTS.sunday;
  if (weekday === 6) return DAY_COEFFICIENTS.saturday;
  if (weekday === 5) return DAY_COEFFICIENTS.friday;
  return DAY_COEFFICIENTS.weekday;
}

function buildDays(config: MonthConfig): ScheduleDay[] {
  const days: ScheduleDay[] = [];
  // firstWeekday is weekday of day 1 (0=Sun..6=Sat)
  for (let d = 1; d <= config.numDays; d++) {
    const weekday = (config.firstWeekday + d - 1) % 7;
    const isPublicHoliday = config.publicHolidays.includes(d);
    days.push({
      date: d,
      weekday,
      isWeekend: weekday === 0 || weekday === 6,
      isFriday: weekday === 5,
      isPublicHoliday,
      isNextMonth: false,
      coefficient: getCoefficient(weekday, isPublicHoliday),
      doctorId: null,
      conflicts: [],
    });
  }
  if (config.extendToNext && config.nextMonthDays > 0) {
    const baseWeekday = (config.firstWeekday + config.numDays) % 7;
    for (let d = 1; d <= config.nextMonthDays; d++) {
      const weekday = (baseWeekday + d - 1) % 7;
      days.push({
        date: d,
        weekday,
        isWeekend: weekday === 0 || weekday === 6,
        isFriday: weekday === 5,
        isPublicHoliday: false,
        isNextMonth: true,
        coefficient: getCoefficient(weekday, false),
        doctorId: null,
        conflicts: [],
      });
    }
  }
  return days;
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface AssignmentState {
  assignments: (string | null)[];
  shiftCounts: Record<string, number>;
  burdenScores: Record<string, number>;
  fridayCounts: Record<string, number>;
  weekendCounts: Record<string, number>;
  lastShiftIndex: Record<string, number>;
}

function initState(doctors: Doctor[]): AssignmentState {
  const shiftCounts: Record<string, number> = {};
  const burdenScores: Record<string, number> = {};
  const fridayCounts: Record<string, number> = {};
  const weekendCounts: Record<string, number> = {};
  const lastShiftIndex: Record<string, number> = {};
  for (const d of doctors) {
    shiftCounts[d.id] = 0;
    burdenScores[d.id] = 0;
    fridayCounts[d.id] = 0;
    weekendCounts[d.id] = 0;
    lastShiftIndex[d.id] = -999;
  }
  return { assignments: [], shiftCounts, burdenScores, fridayCounts, weekendCounts, lastShiftIndex };
}

function scoreCandidate(
  doctorId: string,
  dayIndex: number,
  day: ScheduleDay,
  state: AssignmentState,
  doctors: Doctor[],
  settings: GlobalSettings,
  prevEntries: PrevMonthEntry[],
  totalDays: number,
): { score: number; violations: string[] } {
  const doctor = doctors.find(d => d.id === doctorId)!;
  const c = doctor.constraints;
  const violations: string[] = [];
  let penalty = 0;

  // Actual date for constraint checking (days are 1-indexed, date field)
  const dateNum = day.date;
  const weekday = day.weekday;

  // --- HARD: impossible ---
  if (c.impossibleDates.includes(dateNum) && !day.isNextMonth) {
    penalty += 10000;
    violations.push('impossible_date');
  }
  if (c.impossibleWeekdays.includes(weekday)) {
    penalty += 8000;
    violations.push('impossible_weekday');
  }

  // --- Rest constraint ---
  const lastIdx = state.lastShiftIndex[doctorId];
  const restNeeded = c.minRestDays + 1; // must wait this many days
  if (lastIdx >= 0 && dayIndex - lastIdx < restNeeded) {
    const restViol = restNeeded - (dayIndex - lastIdx);
    penalty += 5000 * (settings.restWeight / 100) * restViol;
    violations.push('rest_violation');
  }

  // Check prev month rest
  if (dayIndex < c.minRestDays + 1) {
    const prevEntryDates = prevEntries
      .filter(e => e.doctorId === doctorId)
      .map(e => e.date);
    if (prevEntryDates.length > 0) {
      const lastPrev = Math.max(...prevEntryDates);
      // We treat prev month as negative indices: date 30 = dayIndex -1, 29 = -2, etc
      const prevMonthDays = 30; // approximation
      const prevIdx = -(prevMonthDays - lastPrev + 1);
      const gapFromPrev = dayIndex - prevIdx;
      if (gapFromPrev < restNeeded) {
        penalty += 3000 * (settings.restWeight / 100);
        violations.push('rest_violation_prev');
      }
    }
  }

  // --- Max shifts ---
  if (state.shiftCounts[doctorId] >= c.maxShifts) {
    penalty += 6000 * (settings.maxLimitStrictness / 100);
    violations.push('max_exceeded');
  }

  // --- Undesirable ---
  if (c.undesirableDates.includes(dateNum) && !day.isNextMonth) {
    penalty += 200 * (settings.preferenceWeight / 100);
    violations.push('undesirable_date');
  }
  if (c.undesirableWeekdays.includes(weekday)) {
    penalty += 150 * (settings.preferenceWeight / 100);
    violations.push('undesirable_weekday');
  }

  // --- Preferred (reward = negative penalty) ---
  if (c.preferredDates.includes(dateNum) && !day.isNextMonth) {
    penalty -= 300 * (settings.preferenceWeight / 100);
  }
  if (c.preferredWeekdays.includes(weekday)) {
    penalty -= 200 * (settings.preferenceWeight / 100);
  }

  // --- Burden balancing ---
  const avgBurden = Object.values(state.burdenScores).reduce((a, b) => a + b, 0) / doctors.length;
  const myBurden = state.burdenScores[doctorId];
  const burdenDiff = myBurden - avgBurden;
  if (burdenDiff > 0) {
    penalty += burdenDiff * 30 * (settings.equalBurdenWeight / 100);
  } else {
    penalty += burdenDiff * 5 * (settings.equalBurdenWeight / 100);
  }

  // --- Weekend balancing ---
  if (day.isWeekend || day.isPublicHoliday) {
    const avgWeekend = Object.values(state.weekendCounts).reduce((a, b) => a + b, 0) / doctors.length;
    const myWeekend = state.weekendCounts[doctorId];
    penalty += (myWeekend - avgWeekend) * 25 * (settings.equalWeekendWeight / 100);
  }

  // --- Friday balancing ---
  if (day.isFriday) {
    const avgFriday = Object.values(state.fridayCounts).reduce((a, b) => a + b, 0) / doctors.length;
    const myFriday = state.fridayCounts[doctorId];
    penalty += (myFriday - avgFriday) * 20 * (settings.equalFridayWeight / 100);
  }

  // --- Under-optimal reward ---
  if (state.shiftCounts[doctorId] < c.optimalShifts) {
    penalty -= 50;
  }
  if (state.shiftCounts[doctorId] < c.minShifts) {
    penalty -= 200;
  }

  return { score: penalty, violations };
}

function runAttempt(
  days: ScheduleDay[],
  doctors: Doctor[],
  prevEntries: PrevMonthEntry[],
  settings: GlobalSettings,
  seed: number,
): { assignments: (string | null)[]; score: number } {
  const rng = seededRandom(seed);
  const state = initState(doctors);

  // Initialize lastShiftIndex from prev month
  for (const entry of prevEntries) {
    const doc = doctors.find(d => d.id === entry.doctorId);
    if (!doc) continue;
    // Approximate: prev month day -> negative day index
    const approxIdx = entry.date - 31;
    if (approxIdx > (state.lastShiftIndex[doc.id] ?? -999)) {
      state.lastShiftIndex[doc.id] = approxIdx;
    }
  }

  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    const shuffledDoctors = shuffle(doctors.map(d => d.id), rng);

    // Score each candidate
    const candidates: { id: string; score: number }[] = [];
    for (const docId of shuffledDoctors) {
      const { score } = scoreCandidate(docId, i, day, state, doctors, settings, prevEntries, days.length);
      candidates.push({ id: docId, score });
    }

    // Sort by score ascending (lower = better)
    candidates.sort((a, b) => a.score - b.score);

    // Weighted random pick from top candidates
    const topN = Math.min(3, candidates.length);
    const weights = [0.6, 0.3, 0.1].slice(0, topN);
    const totalW = weights.reduce((a, b) => a + b, 0);
    const r = rng() * totalW;
    let cumW = 0;
    let chosen = candidates[0].id;
    for (let k = 0; k < topN; k++) {
      cumW += weights[k];
      if (r <= cumW) {
        chosen = candidates[k].id;
        break;
      }
    }

    state.assignments[i] = chosen;
    state.shiftCounts[chosen]++;
    state.burdenScores[chosen] += day.coefficient;
    if (day.isFriday) state.fridayCounts[chosen]++;
    if (day.isWeekend || day.isPublicHoliday) state.weekendCounts[chosen]++;
    state.lastShiftIndex[chosen] = i;
  }

  // Calculate total score (lower = better)
  let totalScore = 0;
  for (const doc of doctors) {
    const shifts = state.shiftCounts[doc.id];
    const c = doc.constraints;
    if (shifts > c.maxShifts) totalScore += (shifts - c.maxShifts) * 500;
    if (shifts < c.minShifts) totalScore += (c.minShifts - shifts) * 300;
    totalScore += Math.abs(shifts - c.optimalShifts) * 50;
  }
  // Burden std dev
  const burdens = Object.values(state.burdenScores);
  const avgB = burdens.reduce((a, b) => a + b, 0) / burdens.length;
  const stdB = Math.sqrt(burdens.reduce((a, b) => a + (b - avgB) ** 2, 0) / burdens.length);
  totalScore += stdB * 100;

  return { assignments: state.assignments, score: totalScore };
}

function buildConflicts(
  days: ScheduleDay[],
  assignments: (string | null)[],
  doctors: Doctor[],
  prevEntries: PrevMonthEntry[],
  settings: GlobalSettings,
): Conflict[] {
  const conflicts: Conflict[] = [];
  const lastShift: Record<string, number> = {};

  // Initialize from prev month
  for (const entry of prevEntries) {
    const doc = doctors.find(d => d.id === entry.doctorId);
    if (!doc) continue;
    const approxIdx = entry.date - 31;
    if (approxIdx > (lastShift[doc.id] ?? -999)) {
      lastShift[doc.id] = approxIdx;
    }
  }

  const shiftCounts: Record<string, number> = {};
  for (const d of doctors) shiftCounts[d.id] = 0;

  for (let i = 0; i < days.length; i++) {
    const docId = assignments[i];
    if (!docId) continue;
    const day = days[i];
    const doc = doctors.find(d => d.id === docId);
    if (!doc) continue;
    const c = doc.constraints;

    shiftCounts[docId]++;

    if (c.impossibleDates.includes(day.date) && !day.isNextMonth) {
      conflicts.push({
        doctorId: docId,
        date: day.date,
        rule: 'Nemoguć datum',
        severity: 'ozbiljno',
        explanation: `Dr. ${doc.name} ima datum ${day.date}. kao nemoguć, ali je dodeljen/a zbog nedostatka alternativa.`,
      });
    }
    if (c.impossibleWeekdays.includes(day.weekday)) {
      conflicts.push({
        doctorId: docId,
        date: day.date,
        rule: 'Nemoguć dan u nedelji',
        severity: 'ozbiljno',
        explanation: `Dr. ${doc.name} ima ${SERBIAN_WEEKDAYS_FULL[day.weekday]} kao nemoguć dan, ali je dodeljen/a.`,
      });
    }

    const restNeeded = c.minRestDays + 1;
    const prev = lastShift[docId] ?? -999;
    if (prev >= 0 && i - prev < restNeeded) {
      conflicts.push({
        doctorId: docId,
        date: day.date,
        rule: 'Kršenje odmora',
        severity: 'umereno',
        explanation: `Dr. ${doc.name} nema dovoljan odmor pre dežurstva ${day.date}. (potrebno ${c.minRestDays} dana odmora).`,
      });
    }

    if (c.undesirableDates.includes(day.date) && !day.isNextMonth) {
      conflicts.push({
        doctorId: docId,
        date: day.date,
        rule: 'Nepoželjan datum',
        severity: 'blago',
        explanation: `Dr. ${doc.name} smatra datum ${day.date}. nepoželjnim.`,
      });
    }
    if (c.undesirableWeekdays.includes(day.weekday)) {
      conflicts.push({
        doctorId: docId,
        date: day.date,
        rule: 'Nepoželjan dan',
        severity: 'blago',
        explanation: `Dr. ${doc.name} smatra ${SERBIAN_WEEKDAYS_FULL[day.weekday]} nepoželjnim danom.`,
      });
    }

    lastShift[docId] = i;
  }

  // Check max shifts
  for (const doc of doctors) {
    const c = doc.constraints;
    if (shiftCounts[doc.id] > c.maxShifts) {
      conflicts.push({
        doctorId: doc.id,
        date: 0,
        rule: 'Prekoračenje maksimuma',
        severity: 'umereno',
        explanation: `Dr. ${doc.name} ima ${shiftCounts[doc.id]} dežurstava, a maksimum je ${c.maxShifts}.`,
      });
    }
    if (shiftCounts[doc.id] < c.minShifts) {
      conflicts.push({
        doctorId: doc.id,
        date: 0,
        rule: 'Ispod minimuma',
        severity: 'umereno',
        explanation: `Dr. ${doc.name} ima ${shiftCounts[doc.id]} dežurstava, a minimum je ${c.minShifts}.`,
      });
    }
  }

  return conflicts;
}

function buildSummaries(
  days: ScheduleDay[],
  assignments: (string | null)[],
  doctors: Doctor[],
  prevEntries: PrevMonthEntry[],
): DoctorSummary[] {
  const summaries: DoctorSummary[] = doctors.map(doc => ({
    doctorId: doc.id,
    totalShifts: 0,
    burdenScore: 0,
    weekdayShifts: 0,
    fridayShifts: 0,
    saturdayShifts: 0,
    sundayHolidayShifts: 0,
    preferredFulfilled: 0,
    undesirableAssigned: 0,
    restViolations: 0,
    deviationFromOptimal: 0,
  }));

  const lastShift: Record<string, number> = {};
  for (const entry of prevEntries) {
    const doc = doctors.find(d => d.id === entry.doctorId);
    if (!doc) continue;
    const approxIdx = entry.date - 31;
    if (approxIdx > (lastShift[doc.id] ?? -999)) {
      lastShift[doc.id] = approxIdx;
    }
  }

  for (let i = 0; i < days.length; i++) {
    const docId = assignments[i];
    if (!docId) continue;
    const day = days[i];
    const summ = summaries.find(s => s.doctorId === docId);
    const doc = doctors.find(d => d.id === docId);
    if (!summ || !doc) continue;

    summ.totalShifts++;
    summ.burdenScore += day.coefficient;

    if (!day.isWeekend && !day.isFriday && !day.isPublicHoliday) summ.weekdayShifts++;
    if (day.isFriday && !day.isPublicHoliday) summ.fridayShifts++;
    if (day.weekday === 6 && !day.isPublicHoliday) summ.saturdayShifts++;
    if (day.weekday === 0 || day.isPublicHoliday) summ.sundayHolidayShifts++;

    const c = doc.constraints;
    if ((c.preferredDates.includes(day.date) && !day.isNextMonth) || c.preferredWeekdays.includes(day.weekday)) {
      summ.preferredFulfilled++;
    }
    if ((c.undesirableDates.includes(day.date) && !day.isNextMonth) || c.undesirableWeekdays.includes(day.weekday)) {
      summ.undesirableAssigned++;
    }

    const restNeeded = c.minRestDays + 1;
    const prev = lastShift[docId] ?? -999;
    if (prev >= 0 && i - prev < restNeeded) summ.restViolations++;

    lastShift[docId] = i;
  }

  for (const summ of summaries) {
    const doc = doctors.find(d => d.id === summ.doctorId)!;
    summ.deviationFromOptimal = summ.totalShifts - doc.constraints.optimalShifts;
    summ.burdenScore = Math.round(summ.burdenScore * 100) / 100;
  }

  return summaries;
}

function generateSuggestions(
  summaries: DoctorSummary[],
  conflicts: Conflict[],
  doctors: Doctor[],
): string[] {
  const suggestions: string[] = [];

  const maxDoc = summaries.reduce((a, b) => (a.burdenScore > b.burdenScore ? a : b));
  const minDoc = summaries.reduce((a, b) => (a.burdenScore < b.burdenScore ? a : b));

  if (maxDoc.burdenScore - minDoc.burdenScore > 2) {
    const maxName = doctors.find(d => d.id === maxDoc.doctorId)?.name;
    const minName = doctors.find(d => d.id === minDoc.doctorId)?.name;
    suggestions.push(`Raskorak u opterećenju je značajan: Dr. ${maxName} ima score ${maxDoc.burdenScore.toFixed(2)}, a Dr. ${minName} ${minDoc.burdenScore.toFixed(2)}. Razmotriti preraspoređivanje.`);
  }

  const maxViolators = conflicts.filter(c => c.rule === 'Prekoračenje maksimuma');
  for (const v of maxViolators) {
    const name = doctors.find(d => d.id === v.doctorId)?.name;
    const doc = doctors.find(d => d.id === v.doctorId);
    if (name && doc) {
      suggestions.push(`Povećajte maksimalni broj dežurstava za Dr. ${name} (trenutno ${doc.constraints.maxShifts}).`);
    }
  }

  const restViolators = conflicts.filter(c => c.rule === 'Kršenje odmora');
  if (restViolators.length > 3) {
    suggestions.push(`Postoji ${restViolators.length} kršenja odmora. Razmotriti smanjenje minimalnog odmora za neke lekare ili dodavanje lekara na listu.`);
  }

  const impossibles = conflicts.filter(c => c.severity === 'ozbiljno');
  if (impossibles.length > 0) {
    for (const imp of impossibles) {
      const name = doctors.find(d => d.id === imp.doctorId)?.name;
      suggestions.push(`Uklonite ograničenje "nemoguć datum/dan" za Dr. ${name} ili dodajte novog lekara da popunite raspored.`);
    }
  }

  if (doctors.length < 5) {
    suggestions.push('Razmotriti dodavanje još lekara radi ravnomernijeg rasporeda.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Raspored je generisan bez ozbiljnih napomena. Distribucija dežurstava je zadovoljavajuća.');
  }

  return suggestions;
}

export function generateSchedule(
  monthConfig: MonthConfig,
  prevEntries: PrevMonthEntry[],
  doctors: Doctor[],
  settings: GlobalSettings,
  numAttempts = 300,
): ScheduleResult & { suggestions: string[] } {
  if (doctors.length === 0) {
    return {
      days: [],
      doctorSummaries: [],
      conflicts: [],
      feasible: false,
      score: 0,
      suggestions: ['Dodajte lekare pre generisanja rasporeda.'],
    };
  }

  const baseDays = buildDays(monthConfig);

  let bestAssignments: (string | null)[] = [];
  let bestScore = Infinity;

  for (let attempt = 0; attempt < numAttempts; attempt++) {
    const { assignments, score } = runAttempt(baseDays, doctors, prevEntries, settings, attempt * 7919 + 42);
    if (score < bestScore) {
      bestScore = score;
      bestAssignments = assignments;
    }
  }

  const conflicts = buildConflicts(baseDays, bestAssignments, doctors, prevEntries, settings);
  const summaries = buildSummaries(baseDays, bestAssignments, doctors, prevEntries);

  const resultDays: ScheduleDay[] = baseDays.map((day, i) => ({
    ...day,
    doctorId: bestAssignments[i] ?? null,
    conflicts: conflicts.filter(c => c.date === day.date && !day.isNextMonth),
  }));

  const suggestions = generateSuggestions(summaries, conflicts, doctors);

  return {
    days: resultDays,
    doctorSummaries: summaries,
    conflicts,
    feasible: conflicts.filter(c => c.severity === 'ozbiljno').length === 0,
    score: bestScore,
    suggestions,
  };
}
