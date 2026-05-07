import React, { useState } from 'react';
import { PrevMonthEntry, Doctor } from '../types';

interface Props {
  entries: PrevMonthEntry[];
  doctors: Doctor[];
  onChange: (entries: PrevMonthEntry[]) => void;
}

export default function PrevMonth({ entries, doctors, onChange }: Props) {
  const [date, setDate] = useState('');
  const [doctorId, setDoctorId] = useState('');

  const addEntry = () => {
    const d = Number(date);
    if (!d || !doctorId || d < 1 || d > 31) return;
    const newEntry: PrevMonthEntry = { date: d, doctorId };
    onChange([...entries.filter(e => e.date !== d), newEntry].sort((a, b) => a.date - b.date));
    setDate('');
  };

  const removeEntry = (entryDate: number) => {
    onChange(entries.filter(e => e.date !== entryDate));
  };

  return (
    <div className="card">
      <h2 className="font-semibold text-navy-900 mb-1 text-base">Dežurstva iz prethodnog meseca</h2>
      <p className="text-xs text-navy-500 mb-4">
        Unesite poslednja 3–7 dežurstava iz prethodnog meseca kako bi se poštovao odmor na početku novog.
      </p>

      {doctors.length === 0 && (
        <div className="text-sm text-navy-500 bg-navy-50 rounded-lg p-3">
          Dodajte lekare pre unosa dežurstava.
        </div>
      )}

      {doctors.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="flex-1 min-w-[100px]">
            <label className="label">Datum (broj)</label>
            <input
              type="number"
              className="input"
              value={date}
              onChange={e => setDate(e.target.value)}
              placeholder="npr. 28"
              min={1}
              max={31}
            />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="label">Lekar</label>
            <select className="input" value={doctorId} onChange={e => setDoctorId(e.target.value)}>
              <option value="">— Odaberi —</option>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button className="btn-primary" onClick={addEntry} disabled={!date || !doctorId}>
              Dodaj
            </button>
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <div className="space-y-2">
          {entries.map(entry => {
            const doc = doctors.find(d => d.id === entry.doctorId);
            return (
              <div key={entry.date} className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-2">
                <div className="text-sm">
                  <span className="font-semibold text-navy-800">{entry.date}.</span>
                  <span className="text-navy-500 ml-2">{doc?.name ?? '—'}</span>
                </div>
                <button
                  onClick={() => removeEntry(entry.date)}
                  className="text-red-500 hover:text-red-700 text-xs font-medium"
                >
                  Ukloni
                </button>
              </div>
            );
          })}
        </div>
      )}

      {entries.length === 0 && doctors.length > 0 && (
        <div className="text-sm text-navy-400 text-center py-4">
          Nema unesenih dežurstava iz prethodnog meseca.
        </div>
      )}
    </div>
  );
}
