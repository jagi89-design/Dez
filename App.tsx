import React, { useState, useEffect, useCallback } from 'react';
import Login from './components/Login';
import MonthSetup from './components/MonthSetup';
import PrevMonth from './components/PrevMonth';
import DoctorList from './components/DoctorList';
import DoctorConstraints from './components/DoctorConstraints';
import GlobalSettingsPanel from './components/GlobalSettings';
import ScheduleView from './components/ScheduleView';
import { AppState, TabId, ScheduleResult } from './types';
import { SERBIAN_MONTHS, DEFAULT_GLOBAL_SETTINGS, STORAGE_KEY, SESSION_KEY } from './constants';
import { generateSchedule } from './scheduler';

const now = new Date();
const DEFAULT_STATE: AppState = {
  monthConfig: {
    monthName: SERBIAN_MONTHS[now.getMonth()],
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    firstWeekday: new Date(now.getFullYear(), now.getMonth(), 1).getDay(),
    numDays: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
    extendToNext: false,
    nextMonthDays: 5,
    publicHolidays: [],
  },
  prevMonthEntries: [],
  doctors: [],
  globalSettings: { ...DEFAULT_GLOBAL_SETTINGS },
  scheduleResult: null,
};

type ScheduleResultWithSuggestions = ScheduleResult & { suggestions: string[] };

const TABS: { id: TabId; label: string }[] = [
  { id: 'month', label: 'Mesec' },
  { id: 'prevmonth', label: 'Prethodni mesec' },
  { id: 'doctors', label: 'Lekari' },
  { id: 'constraints', label: 'Ograničenja' },
  { id: 'settings', label: 'Podešavanja' },
  { id: 'schedule', label: 'Raspored' },
];

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!localStorage.getItem(SESSION_KEY));
  const [state, setState] = useState<AppState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_STATE, ...JSON.parse(saved), scheduleResult: null };
    } catch {}
    return DEFAULT_STATE;
  });
  const [activeTab, setActiveTab] = useState<TabId>('month');
  const [scheduleResult, setScheduleResult] = useState<ScheduleResultWithSuggestions | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const handleLogin = () => {
    localStorage.setItem(SESSION_KEY, '1');
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setIsLoggedIn(false);
  };

  const saveSettings = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        monthConfig: state.monthConfig,
        prevMonthEntries: state.prevMonthEntries,
        doctors: state.doctors,
        globalSettings: state.globalSettings,
      }));
      setSaveMsg('Sačuvano!');
      setTimeout(() => setSaveMsg(''), 2000);
    } catch {
      setSaveMsg('Greška pri čuvanju!');
    }
  };

  const loadSettings = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setState(prev => ({ ...prev, ...parsed }));
        setSaveMsg('Učitano!');
        setTimeout(() => setSaveMsg(''), 2000);
      } else {
        setSaveMsg('Nema sačuvanih podešavanja.');
        setTimeout(() => setSaveMsg(''), 2000);
      }
    } catch {
      setSaveMsg('Greška pri učitavanju!');
    }
  };

  const clearAll = () => {
    if (!confirm('Obrisati sva podešavanja i raspored?')) return;
    setState(DEFAULT_STATE);
    setScheduleResult(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleGenerate = useCallback(() => {
    setIsGenerating(true);
    // Run async to allow UI to update
    setTimeout(() => {
      try {
        const result = generateSchedule(
          state.monthConfig,
          state.prevMonthEntries,
          state.doctors,
          state.globalSettings,
          300,
        );
        setScheduleResult(result as ScheduleResultWithSuggestions);
        setActiveTab('schedule');
      } catch (e) {
        console.error(e);
      } finally {
        setIsGenerating(false);
      }
    }, 50);
  }, [state]);

  if (!isLoggedIn) return <Login onLogin={handleLogin} />;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-navy-900 text-white shadow-lg sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">Dežurstva</h1>
              <p className="text-navy-300 text-xs">
                {state.monthConfig.monthName} {state.monthConfig.year}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {saveMsg && (
              <span className="text-xs bg-white/10 px-2 py-1 rounded text-green-300">{saveMsg}</span>
            )}
            <button
              onClick={handleGenerate}
              disabled={isGenerating || state.doctors.length === 0}
              className="bg-white text-navy-900 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-navy-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <span className="flex items-center gap-1">
                  <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Generisanje...
                </span>
              ) : 'Generiši raspored'}
            </button>
            <button onClick={saveSettings} className="text-navy-300 hover:text-white text-xs px-2 py-1.5 rounded hover:bg-white/10 transition-colors">
              Sačuvaj
            </button>
            <button onClick={loadSettings} className="text-navy-300 hover:text-white text-xs px-2 py-1.5 rounded hover:bg-white/10 transition-colors">
              Učitaj
            </button>
            <button onClick={clearAll} className="text-red-400 hover:text-red-300 text-xs px-2 py-1.5 rounded hover:bg-white/10 transition-colors">
              Obriši
            </button>
            <button onClick={handleLogout} className="text-navy-400 hover:text-white text-xs px-2 py-1.5 rounded hover:bg-white/10 transition-colors">
              Odjavi se
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-slate-200 sticky top-14 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-0 overflow-x-auto">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-navy-800 text-navy-900'
                    : 'border-transparent text-navy-400 hover:text-navy-700 hover:border-navy-300'
                }`}
              >
                {tab.label}
                {tab.id === 'schedule' && scheduleResult && (
                  <span className={`ml-1 w-2 h-2 rounded-full inline-block ${scheduleResult.feasible ? 'bg-green-500' : 'bg-amber-500'}`} />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-5">
        {activeTab === 'month' && (
          <MonthSetup
            config={state.monthConfig}
            onChange={monthConfig => setState(prev => ({ ...prev, monthConfig }))}
          />
        )}
        {activeTab === 'prevmonth' && (
          <PrevMonth
            entries={state.prevMonthEntries}
            doctors={state.doctors}
            onChange={prevMonthEntries => setState(prev => ({ ...prev, prevMonthEntries }))}
          />
        )}
        {activeTab === 'doctors' && (
          <DoctorList
            doctors={state.doctors}
            onChange={doctors => setState(prev => ({ ...prev, doctors }))}
          />
        )}
        {activeTab === 'constraints' && (
          <DoctorConstraints
            doctors={state.doctors}
            numDays={state.monthConfig.numDays}
            onChange={doctors => setState(prev => ({ ...prev, doctors }))}
          />
        )}
        {activeTab === 'settings' && (
          <GlobalSettingsPanel
            settings={state.globalSettings}
            onChange={globalSettings => setState(prev => ({ ...prev, globalSettings }))}
          />
        )}
        {activeTab === 'schedule' && (
          scheduleResult ? (
            <ScheduleView
              result={scheduleResult}
              doctors={state.doctors}
              monthConfig={state.monthConfig}
              onRegenerate={handleGenerate}
              isGenerating={isGenerating}
            />
          ) : (
            <div className="card text-center py-16">
              <div className="text-4xl mb-4">📅</div>
              <h2 className="font-semibold text-navy-800 text-lg mb-2">Raspored još nije generisan</h2>
              <p className="text-navy-500 text-sm mb-6">
                Podesite mesec, dodajte lekare i kliknite "Generiši raspored".
              </p>
              <button
                className="btn-primary px-8 py-3 text-sm"
                onClick={handleGenerate}
                disabled={isGenerating || state.doctors.length === 0}
              >
                {state.doctors.length === 0 ? 'Dodajte lekare pre generisanja' : 'Generiši raspored'}
              </button>
            </div>
          )
        )}
      </main>
    </div>
  );
}
