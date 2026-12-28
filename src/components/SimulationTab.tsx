import React, { useState } from 'react';
import { SimulationParams, SimulationResult, Language } from '../types';
import { calculateWhatIfSimulation } from '../utils/batteryCalculations';
import { Sliders, Sparkles, TrendingUp, CheckCircle, AlertCircle, Compass, Zap, Gauge } from 'lucide-react';

interface SimulationTabProps {
  currentSoh: number;
  language: Language;
}

export const SimulationTab: React.FC<SimulationTabProps> = ({
  currentSoh,
  language,
}) => {
  const isFr = language === 'fr';

  const [params, setParams] = useState<SimulationParams>({
    dailyKm: 40,
    dcFastRatioPct: 22,
    targetChargeLimitPct: 80,
    ambientTempC: -3.0,
    drivingStyle: 'normal',
    preconditioning: true,
  });

  const result: SimulationResult = calculateWhatIfSimulation(currentSoh, params);

  const applyPreset = (preset: 'montreal_optimal' | 'highway_commuter' | 'winter_harsh') => {
    if (preset === 'montreal_optimal') {
      setParams({
        dailyKm: 35,
        dcFastRatioPct: 15,
        targetChargeLimitPct: 80,
        ambientTempC: -3.0,
        drivingStyle: 'chill',
        preconditioning: true,
      });
    } else if (preset === 'highway_commuter') {
      setParams({
        dailyKm: 110,
        dcFastRatioPct: 45,
        targetChargeLimitPct: 90,
        ambientTempC: 10.0,
        drivingStyle: 'normal',
        preconditioning: true,
      });
    } else if (preset === 'winter_harsh') {
      setParams({
        dailyKm: 60,
        dcFastRatioPct: 60,
        targetChargeLimitPct: 100,
        ambientTempC: -18.0,
        drivingStyle: 'sport',
        preconditioning: false,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and presets */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span>{isFr ? 'Simulateur d\'Impact & Scénarios d\'Usage' : 'Usage Scenarios & Impact Simulator'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFr
                ? 'Testez l\'impact de vos habitudes de conduite et de recharge sur la longévité à 3 et 5 ans'
                : 'Simulate how your driving and charging habits affect 3-year and 5-year battery retention'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400">{isFr ? 'Scénarios Rapides :' : 'Presets:'}</span>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
              <button
                onClick={() => applyPreset('montreal_optimal')}
                className="px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-900 transition-colors"
              >
                {isFr ? 'Optimal Montréal (80%)' : 'Montreal Optimal'}
              </button>
              <button
                onClick={() => applyPreset('highway_commuter')}
                className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors"
              >
                {isFr ? 'Grand Pendulaire' : 'Commuter'}
              </button>
              <button
                onClick={() => applyPreset('winter_harsh')}
                className="px-2.5 py-1 rounded bg-rose-950/60 text-rose-300 border border-rose-700/40 hover:bg-rose-900/60 transition-colors"
              >
                {isFr ? 'Hiver Rigoureux (-18°C)' : 'Extreme Cold'}
              </button>
            </div>
          </div>
        </div>

        {/* 2 Columns: Controls on Left, Real-time Simulation Results on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Left Column: Sliders & Parameter Controls */}
          <div className="space-y-5 bg-slate-950/80 p-5 rounded-lg border border-slate-800/80">
            {/* Control 1: Daily Distance */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-slate-300">{isFr ? 'Kilométrage quotidien :' : 'Daily mileage:'}</span>
                <span className="text-cyan-400 font-bold">{params.dailyKm} km/jour (~{(params.dailyKm * 365).toLocaleString()} km/an)</span>
              </div>
              <input
                type="range"
                min="10"
                max="180"
                step="5"
                value={params.dailyKm}
                onChange={(e) => setParams({ ...params, dailyKm: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>10 km</span>
                <span>40 km (Standard)</span>
                <span>180 km</span>
              </div>
            </div>

            {/* Control 2: DC Fast Charge Ratio */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-slate-300">{isFr ? 'Fréquence Superchargeur DC :' : 'DC Fast Charge Ratio:'}</span>
                <span className={`font-bold ${params.dcFastRatioPct > 40 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {params.dcFastRatioPct} % DC ({100 - params.dcFastRatioPct}% AC)
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={params.dcFastRatioPct}
                onChange={(e) => setParams({ ...params, dcFastRatioPct: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>0% (100% Domicile)</span>
                <span>20% (Optimal)</span>
                <span>100% (Supercharger uniquement)</span>
              </div>
            </div>

            {/* Control 3: Target Charge Limit */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-slate-300">{isFr ? 'Limite de charge quotidienne :' : 'Daily Charge Limit:'}</span>
                <span className={`font-bold ${params.targetChargeLimitPct > 80 ? 'text-amber-400' : 'text-cyan-400'}`}>
                  {params.targetChargeLimitPct} %
                </span>
              </div>
              <input
                type="range"
                min="60"
                max="100"
                step="5"
                value={params.targetChargeLimitPct}
                onChange={(e) => setParams({ ...params, targetChargeLimitPct: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>60%</span>
                <span className="text-emerald-400 font-bold">80% (Recommandé)</span>
                <span>100% (Voyage)</span>
              </div>
            </div>

            {/* Control 4: Ambient Climate Temperature */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-slate-300">{isFr ? 'Température ambiante moyenne :' : 'Ambient Climate Temp:'}</span>
                <span className="text-cyan-400 font-bold">{params.ambientTempC} °C</span>
              </div>
              <input
                type="range"
                min="-25"
                max="40"
                step="1"
                value={params.ambientTempC}
                onChange={(e) => setParams({ ...params, ambientTempC: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>-25°C (Grand Froid)</span>
                <span className="text-cyan-300">-3°C (Montréal Hiver)</span>
                <span>+40°C (Canicule)</span>
              </div>
            </div>

            {/* Control 5: Driving Style and Preconditioning */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1.5">
                  {isFr ? 'Style de conduite :' : 'Driving style:'}
                </label>
                <div className="flex gap-1 bg-slate-900 p-1 rounded-md border border-slate-800 text-xs font-mono">
                  {(['chill', 'normal', 'sport'] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setParams({ ...params, drivingStyle: style })}
                      className={`flex-1 py-1 rounded text-center capitalize transition-colors ${
                        params.drivingStyle === style
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1.5">
                  {isFr ? 'Préchauffage d\'hiver :' : 'Winter Preheating:'}
                </label>
                <button
                  type="button"
                  onClick={() => setParams({ ...params, preconditioning: !params.preconditioning })}
                  className={`w-full py-2 px-3 rounded-md text-xs font-mono font-medium border transition-colors ${
                    params.preconditioning
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {params.preconditioning ? (isFr ? '✓ Activé (Recommandé)' : '✓ Enabled') : (isFr ? '✗ Désactivé' : '✗ Disabled')}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Projected Impact Card */}
          <div className="space-y-4">
            <div className="bg-slate-950/80 p-5 rounded-lg border border-slate-800/80">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-4 flex items-center justify-between">
                <span>{isFr ? 'RÉSULTATS DE LA SIMULATION' : 'SIMULATION FORECAST'}</span>
                <span className="text-cyan-400 text-xs">Z-BatteryML v0.3</span>
              </h3>

              {/* Major Metric: Projected 3-Year SoH */}
              <div className="flex items-baseline justify-between p-4 bg-slate-900/90 rounded-lg border border-slate-800">
                <div>
                  <span className="text-xs text-slate-400 block font-mono">
                    {isFr ? 'SoH Projeté à 3 Ans (2029)' : '3-Year Projected SoH (2029)'}
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-mono font-bold text-cyan-300 tabular-nums">
                      {result.projected3YrSoh} %
                    </span>
                    <span
                      className={`text-xs font-mono font-semibold ${
                        result.deltaVsBaseline >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {result.deltaVsBaseline >= 0 ? `+${result.deltaVsBaseline}%` : `${result.deltaVsBaseline}%`} vs baseline
                    </span>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <span className="text-xs text-slate-400 block">Horizon 5 Ans</span>
                  <span className="text-xl font-bold text-white tabular-nums">{result.projected5YrSoh} %</span>
                </div>
              </div>

              {/* Sub-KPIs */}
              <div className="grid grid-cols-2 gap-3 my-4 text-xs font-mono">
                <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800">
                  <span className="text-slate-500 block">{isFr ? 'Taux annuel de perte' : 'Annual decay rate'}</span>
                  <span className="text-base font-bold text-white tabular-nums">{result.annualDegradationRate} %/an</span>
                </div>

                <div className="p-3 bg-slate-900/60 rounded-lg border border-slate-800">
                  <span className="text-slate-500 block">{isFr ? 'Kilométrage jusqu\'à 70%' : 'Estimated Lifetime to 70%'}</span>
                  <span className="text-base font-bold text-amber-300 tabular-nums">
                    ~{result.estimatedBatteryLifetimeKm.toLocaleString()} km
                  </span>
                </div>
              </div>

              {/* Generated Recommendations */}
              <div className="p-4 bg-slate-900/70 border border-slate-800/80 rounded-lg">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-mono">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{isFr ? 'Recommandations Personnalisées AI_CORE' : 'AI_CORE Directives'}</span>
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {result.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-cyan-400 font-bold shrink-0">→</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
