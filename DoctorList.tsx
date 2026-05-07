import React, { useState } from 'react';
import { Doctor } from '../types';
import { DEFAULT_DOCTOR_CONSTRAINTS } from '../constants';

interface Props {
  doctors: Doctor[];
  onChange: (doctors: Doctor[]) => void;
}

export default function DoctorList({ doctors, onChange }: Props) {
  const [name, setName] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const addDoctor = () => {
    if (!name.trim()) return;
    const newDoc: Doctor = {
      id: Date.now().toString(),
      name: name.trim(),
      constraints: { ...DEFAULT_DOCTOR_CONSTRAINTS },
    };
    onChange([...doctors, newDoc]);
    setName('');
  };

  const removeDoctor = (id: string) => {
    onChange(doctors.filter(d => d.id !== id));
  };

  const startEdit = (doc: Doctor) => {
    setEditId(doc.id);
    setEditName(doc.name);
  };

  const saveEdit = () => {
    if (!editName.trim() || !editId) return;
    onChange(doctors.map(d => d.id === editId ? { ...d, name: editName.trim() } : d));
    setEditId(null);
    setEditName('');
  };

  return (
    <div className="card">
      <h2 className="font-semibold text-navy-900 mb-1 text-base">Lista lekara</h2>
      <p className="text-xs text-navy-500 mb-4">Dodajte lekare koji učestvuju u rasporedu dežurstava.</p>

      <div className="flex gap-3 mb-5">
        <input
          type="text"
          className="input flex-1"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Ime ili inicijali (npr. Dr. Marković ili JM)"
          onKeyDown={e => e.key === 'Enter' && addDoctor()}
        />
        <button className="btn-primary whitespace-nowrap" onClick={addDoctor} disabled={!name.trim()}>
          + Dodaj
        </button>
      </div>

      {doctors.length === 0 && (
        <div className="text-sm text-navy-400 text-center py-6 border-2 border-dashed border-slate-200 rounded-xl">
          Nema lekara. Dodajte prvog lekara.
        </div>
      )}

      <div className="space-y-2">
        {doctors.map((doc, idx) => (
          <div key={doc.id} className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-3 group">
            {editId === doc.id ? (
              <div className="flex gap-2 flex-1">
                <input
                  className="input flex-1"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && saveEdit()}
                  autoFocus
                />
                <button className="btn-primary text-xs px-3" onClick={saveEdit}>Sačuvaj</button>
                <button className="btn-secondary text-xs px-3" onClick={() => setEditId(null)}>Otkaži</button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-navy-800 text-white text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </div>
                  <span className="font-medium text-navy-800 text-sm">{doc.name}</span>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => startEdit(doc)}
                    className="text-xs text-navy-600 hover:text-navy-900 font-medium px-2 py-1 hover:bg-navy-100 rounded"
                  >
                    Izmeni
                  </button>
                  <button
                    onClick={() => removeDoctor(doc.id)}
                    className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 hover:bg-red-50 rounded"
                  >
                    Ukloni
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {doctors.length > 0 && (
        <div className="mt-3 text-xs text-navy-400">
          Ukupno: {doctors.length} {doctors.length === 1 ? 'lekar' : doctors.length < 5 ? 'lekara' : 'lekara'}
        </div>
      )}
    </div>
  );
}
