import React from 'react';
import { MonthConfig } from '../types';
import { SERBIAN_MONTHS, SERBIAN_WEEKDAYS_FULL } from '../constants';

interface Props {
  config: MonthConfig;
  onChange: (config: MonthConfig) => void;
}

export default function MonthSetup({ config, onChange }: Props) {
  const update = (partial: Partial<MonthConfig>) => onChange({ ...config, ...partial });

  const toggleHoliday = (day: number) => {
    const holidays = config.publicHolidays.includes(day)
      ? config.publicHolidays.filter(d => d !== day)
      : [...config.publicHolidays, day];
    update({ publicHolidays: holidays });
  };

  const daysArray = Array.from({ length: config.numDays }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      <div className="card">
        <h2 className="font-semibold text-navy-900 mb-4 text-base">Podešavanje meseca</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="label">Naziv meseca</label>
            <select
              className="input"
              value={config.month}
              onChange={e => {
                const m = Number(e.target.value);
                update({ month: m, monthName: SERBIAN_MONTHS[m - 1] });
              }}
            >
              {SERBIAN_MONTHS.map((name, i) => (
                <option key={i} value={i + 1}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Godina</label>
            <input
              type="number"
              className="input"
              value={config.year}
              onChange={e => update({ year: Number(e.target.value) })}
              min={2020}
              max={2099}
            />
          </div>
          <div>
            <label className="label">Broj dana u mesecu</label>
            <input
              type="number"
              className="input"
              value={config.numDays}
              onChange={e => update({ numDays: Number(e.target.value) })}
              min={28}
              max={31}
            />
          </div>
          <div>
            <label className="label">Prvi dan meseca (dan u nedelji)</label>
            <select
              className="input"
              value={config.firstWeekday}
              onChange={e => update({ firstWeekday: Number(e.target.value) })}
            >
              {SERBIAN_WEEKDAYS_FULL.map((name, i) => (
                <option key={i} value={i}>{name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="label">Proširiti na sledeći mesec?</label>
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={() => update({ extendToNext: !config.extendToNext })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.extendToNext ? 'bg-navy-700' : 'bg-slate-300'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.extendToNext ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
              <span className="text-sm text-navy-700">{config.extendToNext ? 'Da' : 'Ne'}</span>
            </div>
          </div>
          {config.extendToNext && (
            <div>
              <label className="label">Broj dana iz sledećeg meseca</label>
              <input
                type="number"
                className="input"
                value={config.nextMonthDays}
                onChange={e => update({ nextMonthDays: Number(e.target.value) })}
                min={1}
                max={15}
              />
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-navy-900 mb-1 text-base">Državni praznici</h2>
        <p className="text-xs text-navy-500 mb-4">Kliknite na datum da označite kao praznik (koeficijent 1.0)</p>
        <div className="flex flex-wrap gap-2">
          {daysArray.map(day => {
            const weekday = (config.firstWeekday + day - 1) % 7;
            const isWE = weekday === 0 || weekday === 6;
            const isHoliday = config.publicHolidays.includes(day);
            return (
              <button
                key={day}
                onClick={() => toggleHoliday(day)}
                className={`w-10 h-10 rounded-lg text-sm font-medium transition-all border ${
                  isHoliday
                    ? 'bg-amber-500 text-white border-amber-500 shadow'
                    : isWE
                    ? 'bg-slate-100 text-navy-500 border-slate-200 hover:bg-amber-100'
                    : 'bg-white text-navy-700 border-slate-200 hover:bg-amber-100'
                }`}
                title={isHoliday ? 'Ukloni praznik' : 'Označi kao praznik'}
              >
                {day}
              </button>
            );
          })}
        </div>
        {config.publicHolidays.length > 0 && (
          <div className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
            Praznici: {config.publicHolidays.sort((a, b) => a - b).join(', ')}. u mesecu
          </div>
        )}
      </div>
    </div>
  );
}
