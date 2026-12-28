import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { OverviewTab } from './components/OverviewTab';
import { DegradationTab } from './components/DegradationTab';
import { SimulationTab } from './components/SimulationTab';
import { AiCoreTab } from './components/AiCoreTab';
import { TeslaApiTab } from './components/TeslaApiTab';
import { PdfReportModal } from './components/PdfReportModal';
import {
  BatteryTelemetry,
  CellGroupData,
  CellStats,
  DegradationPoint,
  CycleHistoryPoint,
  TabType,
  Language,
} from './types';
import {
  generateCellPackTelemetry,
  calculateCellGroupStats,
  calculateZBatteryMlProjections,
  generateCycleHistory,
} from './utils/batteryCalculations';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [language, setLanguage] = useState<Language>('fr');
  const [selectedVehicle, setSelectedVehicle] = useState('Model S 100kWh (Montréal)');
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  // Initial deterministic state matching Grok review for Monsieur Zoubirou
  const [telemetry, setTelemetry] = useState<BatteryTelemetry>({
    soh: 95.2,
    soc: 78.5,
    nominalCapacityKwh: 100,
    effectiveCapacityKwh: 95.2,
    rangeAtFullKm: 538,
    ambientTempC: -3.0,
    packTempC: 14.5,
    packVoltageV: 382.4,
    packCurrentA: -14.2,
    cycleCount: 420,
    odometerKm: 64200,
    location: 'Montréal, QC',
    recommendedChargeLimit: 80,
    fastChargeRatioPct: 22,
    isPreconditioning: true,
  });

  const [cells, setCells] = useState<CellGroupData[]>(() =>
    generateCellPackTelemetry(3.980, 14.5)
  );

  const [cellStats, setCellStats] = useState<CellStats>(() =>
    calculateCellGroupStats(generateCellPackTelemetry(3.980, 14.5))
  );

  const [projections, setProjections] = useState<DegradationPoint[]>(() =>
    calculateZBatteryMlProjections(95.2, 100)
  );

  const [cycleHistory, setCycleHistory] = useState<CycleHistoryPoint[]>(() =>
    generateCycleHistory()
  );

  // Fetch live state from backend on mount
  useEffect(() => {
    fetch('/api/telemetry')
      .then((res) => {
        if (!res.ok) throw new Error('API unavailable');
        return res.json();
      })
      .then((data) => {
        if (data.telemetry) setTelemetry(data.telemetry);
        if (data.cells) setCells(data.cells);
        if (data.cellStats) setCellStats(data.cellStats);
        if (data.projections) setProjections(data.projections);
        if (data.cycleHistory) setCycleHistory(data.cycleHistory);
      })
      .catch((err) => {
        console.warn('Backend telemetry fetch fallback to local engine:', err);
      });
  }, []);

  // Preconditioning toggle handler
  const handleTogglePreconditioning = () => {
    const nextVal = !telemetry.isPreconditioning;
    const nextPackTemp = nextVal ? 14.5 : 2.5;

    setTelemetry((prev) => ({
      ...prev,
      isPreconditioning: nextVal,
      packTempC: nextPackTemp,
    }));

    // Post to backend
    fetch('/api/telemetry/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isPreconditioning: nextVal,
        packTempC: nextPackTemp,
      }),
    }).catch(() => {});
  };

  // Vehicle profile change
  const handleSelectVehicle = (vehicleName: string) => {
    setSelectedVehicle(vehicleName);
    let nominalKwh = 100;
    if (vehicleName.includes('Cybertruck')) nominalKwh = 123;
    else if (vehicleName.includes('Model 3') || vehicleName.includes('Model Y')) nominalKwh = 78.1;

    const effective = Number(((nominalKwh * telemetry.soh) / 100).toFixed(1));
    const range = Math.round((effective / 17.7) * 100);

    setTelemetry((prev) => ({
      ...prev,
      nominalCapacityKwh: nominalKwh,
      effectiveCapacityKwh: effective,
      rangeAtFullKm: range,
    }));

    setProjections(calculateZBatteryMlProjections(telemetry.soh, nominalKwh));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* 1. Header Bar */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        language={language}
        onLanguageChange={setLanguage}
        onOpenPdfModal={() => setIsPdfModalOpen(true)}
        selectedVehicle={selectedVehicle}
        onSelectVehicle={handleSelectVehicle}
      />

      {/* 2. Main Viewport Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'overview' && (
          <OverviewTab
            telemetry={telemetry}
            cellStats={cellStats}
            cells={cells}
            language={language}
            onTogglePreconditioning={handleTogglePreconditioning}
            onNavigateToAiCore={() => setActiveTab('aicore')}
          />
        )}

        {activeTab === 'projections' && (
          <DegradationTab
            projections={projections}
            cycleHistory={cycleHistory}
            language={language}
          />
        )}

        {activeTab === 'simulation' && (
          <SimulationTab
            currentSoh={telemetry.soh}
            language={language}
          />
        )}

        {activeTab === 'aicore' && (
          <AiCoreTab
            telemetry={telemetry}
            language={language}
          />
        )}

        {activeTab === 'tesla_api' && (
          <TeslaApiTab
            telemetry={telemetry}
            language={language}
            onUpdateTelemetry={(patch) => setTelemetry((prev) => ({ ...prev, ...patch }))}
          />
        )}
      </main>

      {/* 3. Footer */}
      <footer className="no-print border-t border-slate-900 bg-slate-950/80 py-4 text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-semibold">Z-TESLA IA_AUTO_BATTERY v1.0</span>
            <span>·</span>
            <span>NetSecurePro IA</span>
            <span>·</span>
            <span>Souveraineté Locale & Offline</span>
          </div>
          <div>
            <span>Client : Monsieur Zoubirou · Montréal, QC</span>
          </div>
        </div>
      </footer>

      {/* 4. PDF Certificate Modal */}
      <PdfReportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        telemetry={telemetry}
        cellStats={cellStats}
        projections={projections}
        language={language}
      />
    </div>
  );
}
