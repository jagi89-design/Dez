import React, { useState } from 'react';
import { ScheduleResult, Doctor, MonthConfig } from '../types';
import { SERBIAN_WEEKDAYS_SHORT, SERBIAN_MONTHS } from '../constants';

interface Props {
  result: ScheduleResult & { suggestions: string[] };
  doctors: Doctor[];
  monthConfig: MonthConfig;
  onRegenerate: () => void;
  isGenerating: boolean;
}

const SEVERITY_COLORS = {
  blago: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  umereno: 'bg-orange-100 text-orange-800 border-orange-200',
  ozbiljno: 'bg-red-100 text-red-800 border-red-200',
};

const DAY_TYPE_LABEL: Record<string, string> = {
  holiday: 'Praznik',
  sunday: 'Nedelja',
  saturday: 'Subota',
  friday: 'Petak',
  weekday: 'Radni dan',
};

function getDayType(day: { isPublicHoliday: boolean; weekday: number; isFriday: boolean }): string {
  if (day.isPublicHoliday) return 'holiday';
  if (day.weekday === 0) return 'sunday';
  if (day.weekday === 6) return 'saturday';
  if (day.isFriday) return 'friday';
  return 'weekday';
}

function exportCSV(result: ScheduleResult, doctors: Doctor[], monthConfig: MonthConfig) {
  const header = ['Datum', 'Dan', 'Tip', 'Lekar', 'Koeficijent', 'Konflikt'];
  const rows = result.days.map(day => {
    const doc = doctors.find(d => d.id === day.doctorId);
    const hasConflict = day.conflicts.length > 0 ? 'DA' : '';
    const prefix = day.isNextMonth ? '*' : '';
    return [
      `${prefix}${day.date}.`,
      SERBIAN_WEEKDAYS_SHORT[day.weekday],
      DAY_TYPE_LABEL[getDayType(day)],
      doc?.name ?? '—',
      day.coefficient.toFixed(2),
      hasConflict,
    ];
  });
  const csv = [header, ...rows].map(r => r.join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dezurstva_${SERBIAN_MONTHS[monthConfig.month - 1]}_${monthConfig.year}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ScheduleView({ result, doctors, monthConfig, onRegenerate, isGenerating }: Props) {
  const [activeTab, setActiveTab] = useState<'calendar' | 'summary' | 'conflicts' | 'suggestions'>('calendar');

  const burdens = result.doctorSummaries.map(s => s.burdenScore);
  const avgBurden = burdens.length > 0 ? burdens.reduce((a, b) => a + b, 0) / burdens.length : 0;
  const maxBurden = Math.max(...burdens);
  const minBurden = Math.min(...burdens);
  const maxDoc = result.doctorSummaries.find(s => s.burdenScore === maxBurden);
  const minDoc = result.doctorSummaries.find(s => s.burdenScore === minBurden);
  const maxDocName = doctors.find(d => d.id === maxDoc?.doctorId)?.name ?? '—';
  const minDocName = doctors.find(d => d.id === minDoc?.doctorId)?.name ?? '—';

  const ozbiljno = result.conflicts.filter(c => c.severity === 'ozbiljno').length;
  const umereno = result.conflicts.filter(c => c.severity === 'umereno').length;
  const blago = result.conflicts.filter(c => c.severity === 'blago').length;

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className={`rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 ${
        result.feasible ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${result.feasible ? 'bg-green-500' : 'bg-amber-500'}`} />
          <div>
            <div className={`font-semibold text-sm ${result.feasible ? 'text-green-800' : 'text-amber-800'}`}>
              {result.feasible ? 'Raspored generisan bez ozbiljnih kršenja' : 'Raspored generisan sa upozorenjima'}
            </div>
            <div className="text-xs text-slate-500">
              Score: {result.score.toFixed(1)} · {ozbiljno > 0 ? `${ozbiljno} ozbiljnih, ` : ''}{umereno} umerenih, {blago} blagih konflikata
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-secondary text-xs"
            onClick={() => exportCSV(result, doctors, monthConfig)}
          >
            Izvezi CSV
          </button>
          <button
            className="btn-primary text-xs"
            onClick={onRegenerate}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generisanje...' : 'Generiši ponovo'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {(['calendar', 'summary', 'conflicts', 'suggestions'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === tab ? 'tab-active' : 'tab-inactive'
            }`}
          >
            {tab === 'calendar' && 'Kalendar'}
            {tab === 'summary' && 'Pregled'}
            {tab === 'conflicts' && `Konflikti (${result.conflicts.length})`}
            {tab === 'suggestions' && 'Preporuke'}
          </button>
        ))}
      </div>

      {/* Calendar tab */}
      {activeTab === 'calendar' && (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy-900 text-white">
                  <th className="px-3 py-3 text-left text-xs font-semibold">Datum</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold">Dan</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold">Tip</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold">Lekar</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold">Koef.</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold">!</th>
                </tr>
              </thead>
              <tbody>
                {result.days.map((day, i) => {
                  const doc = doctors.find(d => d.id === day.doctorId);
                  const isWE = day.weekday === 0 || day.weekday === 6;
                  const hasConflict = day.conflicts.length > 0;
                  const worst = day.conflicts.reduce((best: string, c) => {
                    if (c.severity === 'ozbiljno') return 'ozbiljno';
                    if (c.severity === 'umereno' && best !== 'ozbiljno') return 'umereno';
                    return best;
                  }, 'blago');

                  return (
                    <tr
                      key={i}
                      className={`border-b border-slate-100 ${
                        day.isNextMonth ? 'opacity-60' :
                        day.isPublicHoliday ? 'bg-amber-50' :
                        isWE ? 'bg-slate-50' : 'bg-white'
                      } hover:bg-navy-50 transition-colors`}
                    >
                      <td className="px-3 py-2 font-semibold text-navy-800">
                        {day.isNextMonth ? <span className="text-navy-400">*{day.date}.</span> : `${day.date}.`}
                      </td>
                      <td className="px-3 py-2 text-navy-600">{SERBIAN_WEEKDAYS_SHORT[day.weekday]}</td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          day.isPublicHoliday ? 'bg-amber-100 text-amber-800' :
                          day.weekday === 0 ? 'bg-blue-100 text-blue-800' :
                          day.weekday === 6 ? 'bg-indigo-100 text-indigo-800' :
                          day.isFriday ? 'bg-purple-100 text-purple-800' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {DAY_TYPE_LABEL[getDayType(day)]}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-medium text-navy-900">{doc?.name ?? '—'}</td>
                      <td className="px-3 py-2 text-navy-500 font-mono text-xs">{day.coefficient.toFixed(2)}</td>
                      <td className="px-3 py-2">
                        {hasConflict && (
                          <span className={`text-xs px-1.5 py-0.5 rounded border font-bold ${SEVERITY_COLORS[worst as 'blago' | 'umereno' | 'ozbiljno']}`}>
                            {worst === 'ozbiljno' ? '!!' : worst === 'umereno' ? '!' : '~'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-slate-50 border-t text-xs text-navy-400">
            * označava dane iz sledećeg meseca
          </div>
        </div>
      )}

      {/* Summary tab */}
      {activeTab === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="card text-center">
              <div className="text-2xl font-bold text-navy-800">{avgBurden.toFixed(2)}</div>
              <div className="text-xs text-navy-500 mt-1">Prosečan burden score</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-green-700">{maxDocName}</div>
              <div className="text-xs text-navy-500 mt-1">Najopterećeniji ({maxBurden.toFixed(2)})</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-blue-700">{minDocName}</div>
              <div className="text-xs text-navy-500 mt-1">Najmanje (score {minBurden.toFixed(2)})</div>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="bg-navy-800 text-white px-4 py-3 text-xs font-semibold">Pregled po lekarima</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b">
                    <th className="px-3 py-2 text-left text-navy-700 font-semibold">Lekar</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Ukupno</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Score</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Rad. dani</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Petci</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Subote</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Ned/Prazn</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Odm. kršenja</th>
                    <th className="px-3 py-2 text-center text-navy-700 font-semibold">Devijacija</th>
                  </tr>
                </thead>
                <tbody>
                  {result.doctorSummaries.map(summ => {
                    const doc = doctors.find(d => d.id === summ.doctorId);
                    return (
                      <tr key={summ.doctorId} className="border-b hover:bg-slate-50">
                        <td className="px-3 py-2 font-semibold text-navy-800">{doc?.name}</td>
                        <td className="px-3 py-2 text-center font-bold text-navy-700">{summ.totalShifts}</td>
                        <td className="px-3 py-2 text-center text-blue-700 font-semibold">{summ.burdenScore.toFixed(2)}</td>
                        <td className="px-3 py-2 text-center text-navy-600">{summ.weekdayShifts}</td>
                        <td className="px-3 py-2 text-center text-purple-700">{summ.fridayShifts}</td>
                        <td className="px-3 py-2 text-center text-indigo-700">{summ.saturdayShifts}</td>
                        <td className="px-3 py-2 text-center text-amber-700">{summ.sundayHolidayShifts}</td>
                        <td className="px-3 py-2 text-center">
                          {summ.restViolations > 0 ? (
                            <span className="text-red-600 font-semibold">{summ.restViolations}</span>
                          ) : (
                            <span className="text-green-600">0</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={summ.deviationFromOptimal > 0 ? 'text-orange-600' : summ.deviationFromOptimal < 0 ? 'text-blue-600' : 'text-green-600'}>
                            {summ.deviationFromOptimal > 0 ? '+' : ''}{summ.deviationFromOptimal}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-navy-800 mb-3 text-sm">Pravednost rasporeda</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-navy-500">Prosečan score:</span>
                <span className="font-semibold">{avgBurden.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-navy-500">Razlika max–min:</span>
                <span className={`font-semibold ${(maxBurden - minBurden) > 2 ? 'text-red-600' : 'text-green-600'}`}>
                  {(maxBurden - minBurden).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between col-span-2">
                <span className="text-navy-500">Najopterećeniji lekar:</span>
                <span className="font-semibold text-red-700">{maxDocName} ({maxBurden.toFixed(2)})</span>
              </div>
              <div className="flex justify-between col-span-2">
                <span className="text-navy-500">Najmanje opterećen:</span>
                <span className="font-semibold text-green-700">{minDocName} ({minBurden.toFixed(2)})</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conflicts tab */}
      {activeTab === 'conflicts' && (
        <div className="space-y-3">
          {result.conflicts.length === 0 && (
            <div className="card text-center py-8 text-green-700">
              <div className="text-3xl mb-2">✓</div>
              <div className="font-semibold">Nema konflikata</div>
              <div className="text-sm text-navy-400 mt-1">Raspored je generisan bez kršenja ograničenja.</div>
            </div>
          )}
          {result.conflicts.map((conflict, i) => {
            const doc = doctors.find(d => d.id === conflict.doctorId);
            return (
              <div key={i} className={`rounded-xl border p-4 ${SEVERITY_COLORS[conflict.severity]}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm">{doc?.name} — {conflict.rule}</div>
                    <div className="text-xs mt-1">{conflict.explanation}</div>
                  </div>
                  <span className="text-xs font-bold uppercase shrink-0">
                    {conflict.severity}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Suggestions tab */}
      {activeTab === 'suggestions' && (
        <div className="card space-y-3">
          <h3 className="font-semibold text-navy-800 mb-2">Automatske preporuke</h3>
          {(result as any).suggestions?.map((suggestion: string, i: number) => (
            <div key={i} className="flex gap-3 p-3 bg-navy-50 rounded-lg border border-navy-100">
              <div className="text-navy-400 font-bold text-sm shrink-0">{i + 1}.</div>
              <div className="text-sm text-navy-700">{suggestion}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
