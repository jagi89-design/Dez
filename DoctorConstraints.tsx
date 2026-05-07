import React, { useState } from 'react';
import { Doctor, DoctorConstraints as DC } from '../types';
import { SERBIAN_WEEKDAYS_FULL } from '../constants';

interface Props {
  doctors: Doctor[];
  numDays: number;
  onChange: (doctors: Doctor[]) => void;
}

function MultiSelectDays({
  label,
  selected,
  onChange,
}: {
  label: string;
  selected: number[];
  onChange: (v: number[]) => void;
}) {
  const toggle = (v: number) => {
    onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]);
  };
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-wrap gap-1">
        {SERBIAN_WEEKDAYS_FULL.map((name, i) => (
          <button
            key={i}
            onClick={() => toggle(i)}
            className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
              selected.includes(i)
                ? 'bg-navy-700 text-white border-navy-700'
                : 'bg-white text-navy-600 border-slate-300 hover:bg-navy-50'
            }`}
          >
            {name.slice(0, 3)}
          </button>
        ))}
      </div>
    </div>
  );
}

function MultiSelectDates({
  label,
  selected,
  numDays,
  onChange,
}: {
  label: string;
  selected: number[];
  numDays: number;
  onChange: (v: number[]) => void;
}) {
  const toggle = (v: number) => {
    onChange(selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v]);
  };
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-wrap gap-1">
        {Array.from({ length: numDays }, (_, i) => i + 1).map(d => (
          <button
            key={d}
            onClick={() => toggle(d)}
            className={`w-8 h-8 rounded text-xs font-medium border transition-colors ${
              selected.includes(d)
                ? 'bg-navy-700 text-white border-navy-700'
                : 'bg-white text-navy-600 border-slate-300 hover:bg-navy-50'
            }`}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function DoctorConstraints({ doctors, numDays, onChange }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  const updateConstraints = (docId: string, partial: Partial<DC>) => {
    onChange(
      doctors.map(d =>
        d.id === docId ? { ...d, constraints: { ...d.constraints, ...partial } } : d
      )
    );
  };

  if (doctors.length === 0) {
    return (
      <div className="card text-center py-8 text-navy-400 text-sm">
        Nema lekara. Dodajte lekare u kartici "Lekari".
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="bg-navy-50 border border-navy-100 rounded-xl px-4 py-3 text-xs text-navy-600">
        Kliknite na karticu lekara da biste uredili ograničenja. Sva polja su opciona.
      </div>
      {doctors.map(doc => {
        const c = doc.constraints;
        const isOpen = openId === doc.id;
        return (
          <div key={doc.id} className="card overflow-hidden p-0">
            <button
              className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
              onClick={() => setOpenId(isOpen ? null : doc.id)}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-navy-800 text-white text-xs font-bold flex items-center justify-center">
                  {doc.name.charAt(0).toUpperCase()}
                </div>
                <span className="font-semibold text-navy-800">{doc.name}</span>
                <span className="text-xs text-navy-400">
                  {c.minShifts}–{c.optimalShifts}–{c.maxShifts} dežurstava
                </span>
              </div>
              <svg
                className={`w-5 h-5 text-navy-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 p-5 space-y-5 bg-slate-50">
                {/* Shift counts */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label">Min. dežurstava</label>
                    <input
                      type="number"
                      className="input"
                      value={c.minShifts}
                      min={0}
                      max={31}
                      onChange={e => updateConstraints(doc.id, { minShifts: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="label">Optimalno</label>
                    <input
                      type="number"
                      className="input"
                      value={c.optimalShifts}
                      min={0}
                      max={31}
                      onChange={e => updateConstraints(doc.id, { optimalShifts: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="label">Max. dežurstava</label>
                    <input
                      type="number"
                      className="input"
                      value={c.maxShifts}
                      min={0}
                      max={31}
                      onChange={e => updateConstraints(doc.id, { maxShifts: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Min. odmor nakon dežurstva (dana)</label>
                  <input
                    type="number"
                    className="input w-32"
                    value={c.minRestDays}
                    min={1}
                    max={7}
                    onChange={e => updateConstraints(doc.id, { minRestDays: Number(e.target.value) })}
                  />
                </div>

                <MultiSelectDays
                  label="Nemogući dani u nedelji (tvrdo ograničenje)"
                  selected={c.impossibleWeekdays}
                  onChange={v => updateConstraints(doc.id, { impossibleWeekdays: v })}
                />
                <MultiSelectDates
                  label="Nemogući datumi (tvrdo ograničenje)"
                  selected={c.impossibleDates}
                  numDays={numDays}
                  onChange={v => updateConstraints(doc.id, { impossibleDates: v })}
                />
                <MultiSelectDays
                  label="Nepoželjni dani u nedelji (meko ograničenje)"
                  selected={c.undesirableWeekdays}
                  onChange={v => updateConstraints(doc.id, { undesirableWeekdays: v })}
                />
                <MultiSelectDates
                  label="Nepoželjni datumi (meko ograničenje)"
                  selected={c.undesirableDates}
                  numDays={numDays}
                  onChange={v => updateConstraints(doc.id, { undesirableDates: v })}
                />
                <MultiSelectDays
                  label="Preferirani dani u nedelji"
                  selected={c.preferredWeekdays}
                  onChange={v => updateConstraints(doc.id, { preferredWeekdays: v })}
                />
                <MultiSelectDates
                  label="Preferirani datumi"
                  selected={c.preferredDates}
                  numDays={numDays}
                  onChange={v => updateConstraints(doc.id, { preferredDates: v })}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
