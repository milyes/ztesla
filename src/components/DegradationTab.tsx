import React, { useState } from 'react';
import { DegradationPoint, CycleHistoryPoint, Language } from '../types';
import { TrendingDown, Calendar, CheckCircle, BarChart3, Zap, Shield, ArrowDownRight } from 'lucide-react';

interface DegradationTabProps {
  projections: DegradationPoint[];
  cycleHistory: CycleHistoryPoint[];
  language: Language;
}

export const DegradationTab: React.FC<DegradationTabProps> = ({
  projections,
  cycleHistory,
  language,
}) => {
  const isFr = language === 'fr';
  const [selectedPoint, setSelectedPoint] = useState<DegradationPoint | null>(projections[3] || null); // default Year 3 (89.3%)
  const [cycleFilter, setCycleFilter] = useState<'ALL' | 'DC_FAST' | 'AC'>('ALL');

  const filteredCycles = cycleHistory.filter((c) => {
    if (cycleFilter === 'ALL') return true;
    return c.chargeType === cycleFilter;
  });

  // Calculate SVG chart coordinates for 4-year projection
  // Chart dimensions: 600 x 240
  // Y range: 70% (bottom warranty line) to 100% (top)
  const chartWidth = 600;
  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const getY = (soh: number) => {
    const minSoh = 68;
    const maxSoh = 100;
    const normalized = (soh - minSoh) / (maxSoh - minSoh);
    return chartHeight - paddingY - normalized * (chartHeight - 2 * paddingY);
  };

  const getX = (yearIdx: number) => {
    const step = (chartWidth - 2 * paddingX) / (projections.length - 1);
    return paddingX + yearIdx * step;
  };

  // Build SVG path
  const pathD = projections.reduce((acc, pt, idx) => {
    const x = getX(idx);
    const y = getY(pt.soh);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  // Fill path for area under curve
  const fillD = `${pathD} L ${getX(projections.length - 1)} ${getY(68)} L ${getX(0)} ${getY(68)} Z`;

  // Warranty line 70%
  const warrantyY = getY(70);

  return (
    <div className="space-y-6">
      {/* 1. Z-BatteryML v0.3 Predictive Projections */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">
                {isFr ? 'Modèle Prédictif Z-BatteryML v0.3 — Projections sur 4 Ans' : 'Z-BatteryML v0.3 Predictive Model — 4-Year Projections'}
              </h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-300">
                Climat Montréal QC
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {isFr
                ? 'Simulation basée sur la cinétique électrochimique NMC, l\'historique des 420 cycles et l\'impact thermique québécois'
                : 'NMC electrochemical kinetics simulation calibrated with 420-cycle history and Quebec climate constraints'}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-cyan-400"></span>
              <span className="text-slate-300">{isFr ? 'Trajectoire Z-BatteryML' : 'Z-BatteryML Curve'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-rose-500/70 border-b border-dashed border-rose-500"></span>
              <span className="text-rose-400">{isFr ? 'Seuil Garantie (70%)' : 'Warranty Limit (70%)'}</span>
            </div>
          </div>
        </div>

        {/* SVG Projection Graph */}
        <div className="bg-slate-950/90 p-4 rounded-lg border border-slate-800/80 overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-56 min-w-[500px]"
          >
            <defs>
              <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid lines */}
            {[100, 95, 90, 85, 80, 75, 70].map((v) => {
              const y = getY(v);
              return (
                <g key={v}>
                  <line
                    x1={paddingX}
                    y1={y}
                    x2={chartWidth - paddingX}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray={v === 70 ? '4 3' : '2 2'}
                  />
                  <text
                    x={paddingX - 8}
                    y={y + 3}
                    fill={v === 70 ? '#f43f5e' : '#64748b'}
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="end"
                  >
                    {v}%
                  </text>
                </g>
              );
            })}

            {/* Warranty line annotation */}
            <text
              x={chartWidth - paddingX - 4}
              y={warrantyY - 5}
              fill="#f43f5e"
              fontSize="9"
              fontFamily="monospace"
              textAnchor="end"
              opacity="0.8"
            >
              Garantie Tesla 70% (8 ans / 160 000 km)
            </text>

            {/* Gradient Fill under curve */}
            <path d={fillD} fill="url(#curveGradient)" />

            {/* Main Curve Line */}
            <path d={pathD} fill="none" stroke="#06b6d4" strokeWidth="2.5" />

            {/* Data points */}
            {projections.map((pt, idx) => {
              const cx = getX(idx);
              const cy = getY(pt.soh);
              const isSelected = selectedPoint?.year === pt.year;
              const isYear3 = pt.year === 3;

              return (
                <g key={pt.year} className="cursor-pointer" onClick={() => setSelectedPoint(pt)}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 6 : 4}
                    fill={isYear3 ? '#38bdf8' : '#06b6d4'}
                    stroke={isSelected ? '#ffffff' : '#0f172a'}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />

                  {/* Year 3 Callout banner matching prompt */}
                  {isYear3 && (
                    <g transform={`translate(${cx}, ${cy - 24})`}>
                      <rect
                        x="-48"
                        y="-14"
                        width="96"
                        height="20"
                        rx="4"
                        fill="#083344"
                        stroke="#06b6d4"
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="0"
                        fill="#67e8f9"
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        An 3: 89.3% (-5.9%)
                      </text>
                    </g>
                  )}

                  {/* X Axis Label */}
                  <text
                    x={cx}
                    y={chartHeight - 8}
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {idx === 0 ? 'Actuel' : `+${idx} an`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Horizon Deep-Dive */}
        {selectedPoint && (
          <div className="mt-4 p-4 bg-slate-950/70 border border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-950 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-mono font-bold text-sm">
                +{selectedPoint.year}a
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">{selectedPoint.label}</h4>
                <p className="text-xs text-slate-400">
                  {selectedPoint.year === 3
                    ? 'Point de référence Z-BatteryML : dégradation estimée de -5,9 % à Montréal'
                    : 'Projection linéaire corrigée des variations saisonnières québécoises'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs font-mono">
              <div>
                <span className="text-slate-500 block">SoH Projeté</span>
                <span className="text-base font-bold text-cyan-300 tabular-nums">{selectedPoint.soh} %</span>
              </div>
              <div>
                <span className="text-slate-500 block">Capacité Utile</span>
                <span className="text-base font-bold text-white tabular-nums">{selectedPoint.capacityKwh} kWh</span>
              </div>
              <div>
                <span className="text-slate-500 block">Autonomie Estimée</span>
                <span className="text-base font-bold text-amber-300 tabular-nums">{selectedPoint.projectedRangeKm} km</span>
              </div>
              <div>
                <span className="text-slate-500 block">Dégradation Totale</span>
                <span className="text-base font-bold text-rose-400 tabular-nums">{selectedPoint.deltaPct} %</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Cycle History & Aging Evolution (Grok Item 2) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              <span>{isFr ? 'Historique des Cycles & Évolution Temporelle du SoH' : 'Cycle History & Temporal SoH Evolution'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isFr
                ? 'Suivi chronologique des 420 cycles depuis la mise en circulation (99,8 % -> 95,2 %)'
                : 'Chronological tracking of 420 recharge cycles since delivery (99.8% -> 95.2%)'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-mono">{isFr ? 'Filtrer :' : 'Filter:'}</span>
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
              <button
                onClick={() => setCycleFilter('ALL')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  cycleFilter === 'ALL' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFr ? 'Tous (420)' : 'All (420)'}
              </button>
              <button
                onClick={() => setCycleFilter('AC')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  cycleFilter === 'AC' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-600/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                AC L2 (78%)
              </button>
              <button
                onClick={() => setCycleFilter('DC_FAST')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  cycleFilter === 'DC_FAST' ? 'bg-amber-950/80 text-amber-300 border border-amber-600/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Supercharger DC (22%)
              </button>
            </div>
          </div>
        </div>

        {/* Key Metrics Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg">
            <span className="text-xs text-slate-400 font-mono block">{isFr ? 'Taux de Dégradation Réel' : 'Actual Degradation Rate'}</span>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
              0,75 % <span className="text-xs text-slate-400 font-normal">/ 10 000 km</span>
            </div>
            <span className="text-[11px] text-slate-500">{isFr ? 'Norme constructeur : 1,2% / 10 000 km' : 'Industry benchmark: 1.2%'}</span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg">
            <span className="text-xs text-slate-400 font-mono block">{isFr ? 'Répartition Recharges' : 'Charging Distribution'}</span>
            <div className="text-xl font-bold font-mono text-white mt-0.5">
              78 % AC · <span className="text-cyan-400">22 % DC</span>
            </div>
            <span className="text-[11px] text-slate-500">{isFr ? 'Ratio très protecteur de la chimie' : 'Highly protective chemistry ratio'}</span>
          </div>

          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg">
            <span className="text-xs text-slate-400 font-mono block">{isFr ? 'Delta SoH Cumulé' : 'Cumulative SoH Delta'}</span>
            <div className="text-xl font-bold font-mono text-cyan-300 mt-0.5">
              -4,6 % <span className="text-xs text-slate-400 font-normal">sur 64 200 km</span>
            </div>
            <span className="text-[11px] text-emerald-400">{isFr ? 'Top 5% de préservation' : 'Top 5% battery health tier'}</span>
          </div>
        </div>

        {/* Table of Cycle Snapshots */}
        <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-slate-950/80 max-h-64">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider sticky top-0">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Cycle</th>
                <th className="px-4 py-2.5">Odomètre</th>
                <th className="px-4 py-2.5">SoH</th>
                <th className="px-4 py-2.5">Type de Charge</th>
                <th className="px-4 py-2.5">Temp Ambiante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredCycles.slice().reverse().map((c) => (
                <tr key={c.cycle} className="hover:bg-slate-900/50 transition-colors">
                  <td className="px-4 py-2 text-slate-400">{c.date}</td>
                  <td className="px-4 py-2 font-bold text-white">#{c.cycle}</td>
                  <td className="px-4 py-2">{c.odometerKm.toLocaleString()} km</td>
                  <td className="px-4 py-2 font-bold text-cyan-300">{c.soh} %</td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        c.chargeType === 'DC_FAST'
                          ? 'bg-amber-950 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {c.chargeType === 'DC_FAST' ? 'Superchargeur DC' : 'AC Niveau 2'}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <span className={c.avgTempC < 0 ? 'text-cyan-400' : 'text-slate-400'}>
                      {c.avgTempC} °C {c.avgTempC < 0 ? '❄' : '☀'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
