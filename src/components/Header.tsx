import React from 'react';
import { TabType, Language } from '../types';
import { BatteryCharging, FileText, Activity, Cpu, Sliders, Radio, Globe } from 'lucide-react';

interface HeaderProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenPdfModal: () => void;
  selectedVehicle: string;
  onSelectVehicle: (v: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  language,
  onLanguageChange,
  onOpenPdfModal,
  selectedVehicle,
  onSelectVehicle,
}) => {
  const isFr = language === 'fr';

  const navItems: { id: TabType; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: isFr ? 'Télémétrie & Pack' : 'Telemetry & Pack',
      icon: <Activity className="w-4 h-4" />,
    },
    {
      id: 'projections',
      label: isFr ? 'Z-BatteryML & Cycles' : 'Z-BatteryML & Cycles',
      icon: <BatteryCharging className="w-4 h-4" />,
    },
    {
      id: 'simulation',
      label: isFr ? 'Simulateur Scénarios' : 'Scenario Simulator',
      icon: <Sliders className="w-4 h-4" />,
    },
    {
      id: 'aicore',
      label: isFr ? 'AI_CORE & Termux' : 'AI_CORE & Termux',
      icon: <Cpu className="w-4 h-4" />,
    },
    {
      id: 'tesla_api',
      label: isFr ? 'API Tesla (Futur)' : 'Tesla API (Future)',
      icon: <Radio className="w-4 h-4" />,
    },
  ];

  return (
    <header className="bg-slate-900/95 border-b border-slate-800 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.25)]">
              <span className="font-mono font-black text-lg tracking-tighter">Z</span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-base tracking-tight text-white whitespace-nowrap">
                Z-TESLA <span className="text-cyan-400 font-mono text-xs font-semibold">IA_AUTO_BATTERY</span>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                NetSecurePro IA · M. Zoubirou
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.15)]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions & Controls */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Vehicle selector */}
            <select
              aria-label="Sélectionner véhicule"
              value={selectedVehicle}
              onChange={(e) => onSelectVehicle(e.target.value)}
              className="hidden sm:block bg-slate-950 border border-slate-700 text-slate-300 text-xs rounded-md px-2.5 py-1.5 focus:outline-none focus:border-cyan-500 font-mono"
            >
              <option value="Model S 100kWh (Montréal)">Model S 100kWh (Montréal QC)</option>
              <option value="Model 3 Long Range (Québec)">Model 3 LR (Québec)</option>
              <option value="Model Y Performance">Model Y Performance</option>
              <option value="Cybertruck AWD 123kWh">Cybertruck 123kWh</option>
            </select>

            {/* Language toggle */}
            <button
              onClick={() => onLanguageChange(language === 'fr' ? 'en' : 'fr')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono text-slate-300 hover:text-white bg-slate-800/80 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              title="Changer de langue"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>{language.toUpperCase()}</span>
            </button>

            {/* Primary Action Button: PDF Report */}
            <button
              onClick={onOpenPdfModal}
              className="flex items-center gap-2 px-4 py-1.5 text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-400 to-cyan-300 hover:from-cyan-300 hover:to-cyan-200 rounded-md transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] whitespace-nowrap shrink-0 active:scale-95"
            >
              <FileText className="w-4 h-4" />
              <span>{isFr ? 'Rapport PDF' : 'Export PDF'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="lg:hidden flex items-center gap-1 pb-3 overflow-x-auto no-scrollbar pt-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 bg-slate-800/40 border border-slate-700/50'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
