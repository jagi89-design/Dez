import React from 'react';
import { GlobalSettings as GS } from '../types';

interface Props {
  settings: GS;
  onChange: (s: GS) => void;
}

function Slider({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-navy-800">{label}</div>
          <div className="text-xs text-navy-500">{description}</div>
        </div>
        <span className="text-sm font-bold text-navy-700 w-12 text-right">{value}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-navy-700"
      />
      <div className="flex justify-between text-xs text-navy-400">
        <span>0 – Ignorisati</span>
        <span>100 – Kritično</span>
      </div>
    </div>
  );
}

export default function GlobalSettings({ settings, onChange }: Props) {
  const update = (partial: Partial<GS>) => onChange({ ...settings, ...partial });

  return (
    <div className="card space-y-6">
      <div>
        <h2 className="font-semibold text-navy-900 text-base mb-1">Globalna podešavanja algoritma</h2>
        <p className="text-xs text-navy-500">Prilagodite važnost svakog kriterijuma pri generisanju rasporeda.</p>
      </div>

      <div className="space-y-6">
        <Slider
          label="Ravnomerno ukupno opterećenje"
          description="Koliko je važno da svi lekari imaju sličan ukupni burden score."
          value={settings.equalBurdenWeight}
          onChange={v => update({ equalBurdenWeight: v })}
        />
        <Slider
          label="Ravnomerna raspodela vikenda i praznika"
          description="Balansirajte subote, nedelje i praznike između lekara."
          value={settings.equalWeekendWeight}
          onChange={v => update({ equalWeekendWeight: v })}
        />
        <Slider
          label="Ravnomerna raspodela petaka"
          description="Koliko je važno da petke dele ravnomerno."
          value={settings.equalFridayWeight}
          onChange={v => update({ equalFridayWeight: v })}
        />
        <Slider
          label="Važnost preferenci lekara"
          description="Koliko težine dati željenim i nepoželjnim datumima/danima."
          value={settings.preferenceWeight}
          onChange={v => update({ preferenceWeight: v })}
        />
        <Slider
          label="Važnost odmora"
          description="Strogost kršenja minimalnog odmora između dežurstava."
          value={settings.restWeight}
          onChange={v => update({ restWeight: v })}
        />
        <Slider
          label="Strogost maksimalnog ograničenja"
          description="Koliko striktno poštovati maksimalni broj dežurstava."
          value={settings.maxLimitStrictness}
          onChange={v => update({ maxLimitStrictness: v })}
        />
      </div>

      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold text-navy-800 mb-3">Koeficijenti dana (fiksni)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            { label: 'Radni dan', value: '0.65' },
            { label: 'Petak', value: '0.80' },
            { label: 'Subota', value: '0.90' },
            { label: 'Nedelja', value: '1.00' },
            { label: 'Državni praznik', value: '1.00' },
          ].map(item => (
            <div key={item.label} className="bg-slate-50 rounded-lg p-3 flex items-center justify-between">
              <span className="text-xs text-navy-600">{item.label}</span>
              <span className="text-sm font-bold text-navy-800">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
