export interface BatteryTelemetry {
  soh: number; // e.g. 95.2
  soc: number; // e.g. 78.5
  nominalCapacityKwh: number; // e.g. 100
  effectiveCapacityKwh: number; // e.g. 95.2
  rangeAtFullKm: number; // e.g. 538
  ambientTempC: number; // e.g. -3.0
  packTempC: number; // e.g. 14.5
  packVoltageV: number; // e.g. 382.4
  packCurrentA: number; // e.g. -14.2
  cycleCount: number; // e.g. 420
  odometerKm: number; // e.g. 64200
  location: string; // e.g. "Montréal, QC"
  recommendedChargeLimit: number; // e.g. 80
  fastChargeRatioPct: number; // e.g. 22
  isPreconditioning: boolean;
}

export interface CellGroupData {
  id: number;
  voltageV: number;
  tempC: number;
  impedanceMOhm: number;
}

export interface CellStats {
  minV: number;
  maxV: number;
  deltaMv: number;
  meanV: number;
  isBalanced: boolean;
}

export interface DegradationPoint {
  year: number;
  label: string;
  soh: number;
  projectedRangeKm: number;
  capacityKwh: number;
  deltaPct: number;
}

export interface CycleHistoryPoint {
  cycle: number;
  odometerKm: number;
  date: string;
  soh: number;
  chargeType: 'AC' | 'DC_FAST';
  avgTempC: number;
}

export interface SimulationParams {
  dailyKm: number;
  dcFastRatioPct: number;
  targetChargeLimitPct: number;
  ambientTempC: number;
  drivingStyle: 'chill' | 'normal' | 'sport';
  preconditioning: boolean;
}

export interface SimulationResult {
  projected3YrSoh: number;
  projected5YrSoh: number;
  deltaVsBaseline: number;
  annualDegradationRate: number;
  estimatedBatteryLifetimeKm: number;
  recommendations: string[];
}

export interface DbRecord {
  id: string;
  timestamp: string;
  vin: string;
  soh: number;
  capacityKwh: number;
  cycleCount: number;
  odometerKm: number;
  ambientTempC: number;
  deltaMv: number;
  recommendationsCount: number;
  notes: string;
}

export type TabType = 'overview' | 'projections' | 'simulation' | 'aicore' | 'tesla_api';

export type Language = 'fr' | 'en';
