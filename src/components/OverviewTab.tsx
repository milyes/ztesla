import React, { useState } from 'react';
import { BatteryTelemetry, CellGroupData, CellStats, Language } from '../types';
import { calculateTempAdjustedRange } from '../utils/batteryCalculations';
import {
  Gauge,
  Thermometer,
  Zap,
  ShieldCheck,
  Snowflake,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Info,
  Maximize2,
  Activity,
  Copy,
  Check,
} from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

interface OverviewTabProps {
  telemetry: BatteryTelemetry;
  cellStats: CellStats;
  cells: CellGroupData[];
  language: Language;
  onTogglePreconditioning: () => void;
  onNavigateToAiCore: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  telemetry,
  cellStats,
  cells,
  language,
  onTogglePreconditioning,
  onNavigateToAiCore,
}) => {
  const isFr = language === 'fr';
  const [selectedCell, setSelectedCell] = useState<CellGroupData | null>(null);
  const [highlightMode, setHighlightMode] = useState<'all' | 'min' | 'max' | 'warm'>('all');

  const coldRangeInfo = calculateTempAdjustedRange(
    telemetry.rangeAtFullKm,
    telemetry.soc,
    telemetry.ambientTempC,
    telemetry.isPreconditioning
  );

  // Determine cell color
  const getCellColorClass = (cell: CellGroupData) => {
    if (highlightMode === 'min' && cell.voltageV === cellStats.minV) {
      return 'bg-amber-500/80 ring-2 ring-amber-400 text-amber-950';
    }
    if (highlightMode === 'max' && cell.voltageV === cellStats.maxV) {
      return 'bg-cyan-400 ring-2 ring-cyan-200 text-cyan-950';
    }
    if (highlightMode === 'warm' && cell.tempC > 15.5) {
      return 'bg-rose-500/80 ring-2 ring-rose-400 text-white';
    }

    const range = cellStats.maxV - cellStats.minV || 0.012;
    const normalized = (cell.voltageV - cellStats.minV) / range;

    if (normalized > 0.7) return 'bg-cyan-500/30 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/50';
    if (normalized < 0.3) return 'bg-amber-500/20 border-amber-400/30 text-amber-200 hover:bg-amber-500/40';
    return 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/40';
  };

  const [copiedTelemetry, setCopiedTelemetry] = useState(false);

  const handleCopySummary = async () => {
    const summary = `Z-TESLA IA_AUTO_BATTERY — Télémétrie Véhicule
VIN : 5YJSA1E28MF94**** | Localisation : ${telemetry.location}
SoH : ${telemetry.soh}% | Capacité utile : ${telemetry.effectiveCapacityKwh} kWh / 100 kWh
Autonomie 100% : ${telemetry.rangeAtFullKm} km | SoC : ${telemetry.soc}% (~${coldRangeInfo.estimatedRangeKm} km réel à ${telemetry.ambientTempC}°C)
Charge optimale : ${telemetry.recommendedChargeLimit}%
Température Pack : ${telemetry.packTempC}°C (Ambiant: ${telemetry.ambientTempC}°C | Préchauffage: ${telemetry.isPreconditioning ? 'ACTIF' : 'INACTIF'})
Équilibre Cellules (96 groupes) : Delta ${cellStats.deltaMv} mV (Min: ${cellStats.minV}V, Max: ${cellStats.maxV}V)
Cycles : ${telemetry.cycleCount} (22% DC Fast / 78% AC) | Odomètre : ${telemetry.odometerKm.toLocaleString()} km`;

    const ok = await copyToClipboard(summary);
    if (ok) {
      setCopiedTelemetry(true);
      setTimeout(() => setCopiedTelemetry(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Vehicle Telemetry Ribbon */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">VIN:</span>
            <span className="font-semibold text-slate-200">5YJSA1E28MF94****</span>
          </div>
          <span className="text-slate-700 hidden sm:inline">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{isFr ? 'Localisation :' : 'Location:'}</span>
            <span className="text-cyan-400 font-medium">{telemetry.location}</span>
          </div>
          <span className="text-slate-700 hidden sm:inline">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{isFr ? 'Odomètre :' : 'Odometer:'}</span>
            <span className="text-slate-200 tabular-nums">{telemetry.odometerKm.toLocaleString()} km</span>
          </div>
          <span className="text-slate-700 hidden sm:inline">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">{isFr ? 'Tension Bus :' : 'Bus Voltage:'}</span>
            <span className="text-slate-200 tabular-nums">{telemetry.packVoltageV} V</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopySummary}
            className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-mono rounded-md transition-all cursor-pointer"
            title="Copier le résumé des métriques"
          >
            {copiedTelemetry ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{copiedTelemetry ? (isFr ? 'Télémétrie copiée !' : 'Copied!') : (isFr ? 'Copier métriques' : 'Copy telemetry')}</span>
          </button>

          <button
            onClick={onNavigateToAiCore}
            className="flex items-center gap-1.5 px-3 py-1 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 text-xs font-mono rounded-md transition-all shadow-[0_0_10px_rgba(6,182,212,0.15)] cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isFr ? 'Diagnostic AI_CORE' : 'Run AI_CORE'}</span>
          </button>
        </div>
      </div>

      {/* 2. Primary KPI Cards Grid (6 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* KPI 1: State of Health */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>STATE OF HEALTH (SoH)</span>
            <Gauge className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-mono font-bold text-white tabular-nums">{telemetry.soh}</span>
            <span className="text-sm font-mono text-cyan-400 font-semibold">%</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="text-emerald-400 font-medium">● {isFr ? 'Excellent état' : 'Excellent State'}</span>
            <span className="font-mono tabular-nums">{telemetry.effectiveCapacityKwh} kWh</span>
          </div>
        </div>

        {/* KPI 2: Autonomie 100% */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{isFr ? 'AUTONOMIE À 100%' : '100% RATED RANGE'}</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-mono font-bold text-white tabular-nums">{telemetry.rangeAtFullKm}</span>
            <span className="text-sm font-mono text-amber-400 font-semibold">km</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>SoC: <strong className="text-slate-200 font-mono">{telemetry.soc}%</strong></span>
            <span className="text-slate-300 font-mono tabular-nums">~{coldRangeInfo.estimatedRangeKm} km réel</span>
          </div>
        </div>

        {/* KPI 3: Charge Optimale Recommandée */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{isFr ? 'CHARGE OPTIMALE' : 'OPTIMAL CHARGE'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-mono font-bold text-emerald-400 tabular-nums">
              {telemetry.recommendedChargeLimit}
            </span>
            <span className="text-sm font-mono text-emerald-400 font-semibold">%</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 truncate">
            {isFr ? 'Bonne pratique LFP / NMC' : 'LFP/NMC Longevity rule'}
          </div>
        </div>

        {/* KPI 4: Température Moyenne Pack & Ambiant */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{isFr ? 'TEMPÉRATURE PACK' : 'PACK TEMPERATURE'}</span>
            <Thermometer className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-mono font-bold text-white tabular-nums">{telemetry.packTempC}</span>
            <span className="text-sm font-mono text-cyan-400 font-semibold">°C</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span className="text-cyan-300 font-mono">Ext: {telemetry.ambientTempC}°C</span>
            <span className={telemetry.isPreconditioning ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
              {telemetry.isPreconditioning ? (isFr ? 'Préchauffage ON' : 'Preconditioned') : 'Froid'}
            </span>
          </div>
        </div>

        {/* KPI 5: Équilibre Cellulaire (Delta mV) */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{isFr ? 'DELTA CELLULES' : 'CELL DELTA'}</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-mono font-bold text-white tabular-nums">{cellStats.deltaMv}</span>
            <span className="text-sm font-mono text-emerald-400 font-semibold">mV</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="text-emerald-400 font-medium">{cellStats.isBalanced ? (isFr ? 'Équilibrage parfait' : 'Well balanced') : 'Dérive'}</span>
            <span className="font-mono">{cellStats.meanV} V moy</span>
          </div>
        </div>

        {/* KPI 6: Cycles & DC Fast */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{isFr ? 'CYCLES & CHARGE DC' : 'CYCLES & FAST DC'}</span>
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-mono font-bold text-white tabular-nums">{telemetry.cycleCount}</span>
            <span className="text-xs font-mono text-slate-400 font-medium">cycles</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>DC Supercharge: <strong className="text-cyan-400 font-mono">{telemetry.fastChargeRatioPct}%</strong></span>
            <span>AC: <strong className="text-slate-200 font-mono">{100 - telemetry.fastChargeRatioPct}%</strong></span>
          </div>
        </div>
      </div>

      {/* 3. Main Stage: 96 Series Cell Groups Matrix & Thermal Cross-Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: 96 Cell Series Matrix */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>{isFr ? 'Matrice Télémétrique des 96 Groupes de Cellules' : '96 Series Cell Groups Telemetry Matrix'}</span>
                <span className="text-xs font-mono font-normal text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded">
                  Architecture 400V
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {isFr
                  ? 'Surveillance continue de la tension unitaire, de la température et de l\'impédance interne'
                  : 'Real-time per-cell voltage, thermal balance and internal impedance telemetry'}
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
              <button
                onClick={() => setHighlightMode('all')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  highlightMode === 'all' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFr ? 'Tout' : 'All'}
              </button>
              <button
                onClick={() => setHighlightMode('min')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  highlightMode === 'min' ? 'bg-amber-950/80 text-amber-300 border border-amber-600/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Min ({cellStats.minV}V)
              </button>
              <button
                onClick={() => setHighlightMode('max')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  highlightMode === 'max' ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-600/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Max ({cellStats.maxV}V)
              </button>
              <button
                onClick={() => setHighlightMode('warm')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  highlightMode === 'warm' ? 'bg-rose-950/80 text-rose-300 border border-rose-600/40' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFr ? 'Chaudes' : 'Warm'}
              </button>
            </div>
          </div>

          {/* 96 Cell Matrix Grid */}
          <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5 p-3 bg-slate-950/90 rounded-lg border border-slate-800/80 max-h-[340px] overflow-y-auto">
            {cells.map((cell) => {
              const colorClass = getCellColorClass(cell);
              const isSelected = selectedCell?.id === cell.id;

              return (
                <button
                  key={cell.id}
                  onClick={() => setSelectedCell(cell)}
                  className={`p-1.5 rounded flex flex-col items-center justify-center text-center border transition-all cursor-pointer ${colorClass} ${
                    isSelected ? 'ring-2 ring-white scale-105 z-10' : ''
                  }`}
                  title={`Cellule #${cell.id}: ${cell.voltageV}V | ${cell.tempC}°C | ${cell.impedanceMOhm} mΩ`}
                >
                  <span className="text-[9px] font-mono opacity-60">#{cell.id}</span>
                  <span className="text-[11px] font-mono font-bold tabular-nums">
                    {cell.voltageV.toFixed(3)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cell Detail Drawer or Summary */}
          <div className="mt-4 p-3 bg-slate-950/60 border border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
            {selectedCell ? (
              <div className="flex flex-wrap items-center gap-4 text-slate-300">
                <span className="text-cyan-400 font-bold">Cellule #{selectedCell.id} :</span>
                <span>Tension: <strong className="text-white">{selectedCell.voltageV} V</strong></span>
                <span>Température: <strong className="text-white">{selectedCell.tempC} °C</strong></span>
                <span>Impédance: <strong className="text-white">{selectedCell.impedanceMOhm} mΩ</strong></span>
                <span className="text-emerald-400">Écart vs Moyenne: {Math.round((selectedCell.voltageV - cellStats.meanV) * 1000)} mV</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-400">
                <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>
                  {isFr
                    ? 'Cliquez sur une cellule pour inspecter sa tension exacte, son impédance interne et sa température.'
                    : 'Click any cell group to inspect its precise voltage, internal impedance and thermal state.'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/40 border border-cyan-400/50"></span>
                <span>Max</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30 border border-emerald-400/50"></span>
                <span>Nominal</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/30 border border-amber-400/50"></span>
                <span>Min</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Montreal Winter Climate Impact & Preconditioning */}
        <div className="space-y-4 flex flex-col justify-between">
          {/* Winter Impact Panel */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex-1">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <Snowflake className="w-4 h-4 text-cyan-400 animate-spin-slow" />
                <span>{isFr ? 'Surveillance Hivernale (Montréal)' : 'Winter Monitor (Montreal)'}</span>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-300">
                {telemetry.ambientTempC} °C
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {isFr
                ? 'À -3.0 °C, les basses températures réduisent la mobilité des ions lithium dans l\'électrolyte, entraînant une hausse temporaire de la résistance interne.'
                : 'At -3.0 °C, low temperatures slow lithium ion mobility in the electrolyte, causing a temporary internal resistance increase.'}
            </p>

            <div className="my-4 p-3 bg-slate-950/80 rounded-lg border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">{isFr ? 'Impact autonomie froid :' : 'Cold range penalty:'}</span>
                <span className="text-amber-400 font-bold">-{coldRangeInfo.coldPenaltyPct} %</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-amber-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(coldRangeInfo.coldPenaltyPct * 2.5, 100)}%` }}
                ></div>
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
                <span>{isFr ? 'Autonomie dispo :' : 'Available range:'}</span>
                <span className="text-white font-bold">{coldRangeInfo.estimatedRangeKm} km</span>
              </div>
            </div>

            {/* Preconditioning Toggle */}
            <div className="pt-2">
              <button
                onClick={onTogglePreconditioning}
                className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-mono font-semibold transition-all shadow-sm ${
                  telemetry.isPreconditioning
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-900'
                    : 'bg-amber-950/60 text-amber-300 border border-amber-600/40 hover:bg-amber-900/60'
                }`}
              >
                {telemetry.isPreconditioning ? (
                  <>
                    <Flame className="w-4 h-4 text-emerald-400" />
                    <span>{isFr ? 'PRÉCONDITIONNEMENT ACTIF (+6% gain)' : 'PRECONDITIONING ACTIVE (+6% gain)'}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>{isFr ? 'ACTIVER PRÉCHAUFFAGE PACK' : 'ACTIVATE PACK PRECONDITIONING'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Longevity Directive */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isFr ? 'Directive Longévité Active' : 'Active Longevity Rule'}</span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isFr
                ? 'Conserver la recharge quotidienne à 80 % et préchauffer 20 min avant recharge rapide Superchargeur garantit une rétention SoH maximale (>89% à 3 ans).'
                : 'Maintaining 80% daily charge and preheating 20 min before DC Supercharging guarantees maximal SoH retention (>89% at 3 years).'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
