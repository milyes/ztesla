/**
 * Battery calculations and Z-BatteryML v0.3 degradation models
 * for Z-Tesla IA_AUTO_BATTERY system.
 */

export interface BatteryTelemetry {
  soh: number; // Percentage e.g. 95.2
  soc: number; // Current charge percentage e.g. 78.5
  nominalCapacityKwh: number; // e.g. 100
  effectiveCapacityKwh: number; // e.g. 95.2
  rangeAtFullKm: number; // e.g. 538
  ambientTempC: number; // e.g. -3.0
  packTempC: number; // e.g. 14.5
  packVoltageV: number; // e.g. 382.4
  packCurrentA: number; // e.g. -12.4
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

export interface SimulationParams {
  dailyKm: number; // 10 to 180 km/day
  dcFastRatioPct: number; // 0 to 100%
  targetChargeLimitPct: number; // 60 to 100%
  ambientTempC: number; // -30 to 45 °C
  drivingStyle: 'chill' | 'normal' | 'sport';
  preconditioning: boolean;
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

/**
 * Calculates effective battery capacity from nominal and SoH.
 */
export function calculateEffectiveCapacity(nominalKwh: number, sohPct: number): number {
  return Number(((nominalKwh * sohPct) / 100).toFixed(1));
}

/**
 * Calculates rated range at 100% SoC based on effective capacity and standard consumption.
 * Base Tesla Long Range consumption: ~17.7 kWh / 100 km (or 5.65 km / kWh).
 */
export function calculateRangeAtFull(effectiveCapacityKwh: number, efficiencyKwhPer100Km = 17.7): number {
  if (efficiencyKwhPer100Km <= 0) return 0;
  return Math.round((effectiveCapacityKwh / efficiencyKwhPer100Km) * 100);
}

/**
 * Calculates current real-world estimated range taking ambient temperature and preconditioning into account.
 * Li-ion battery chemical kinetics slow down significantly below 0°C.
 */
export function calculateTempAdjustedRange(
  baseRangeKm: number,
  currentSocPct: number,
  ambientTempC: number,
  isPreconditioned: boolean
): { estimatedRangeKm: number; coldPenaltyPct: number } {
  const currentNominalRange = (baseRangeKm * currentSocPct) / 100;
  
  let penaltyPct = 0;
  if (ambientTempC < 15) {
    // Progressive winter penalty
    if (ambientTempC >= 0) {
      penaltyPct = (15 - ambientTempC) * 0.7; // ~0% to 10.5%
    } else {
      // Below 0°C (e.g. -3°C to -25°C)
      penaltyPct = 10.5 + Math.abs(ambientTempC) * 1.3;
    }
    
    // Active preconditioning reclaims ~55% of the cold losses
    if (isPreconditioned) {
      penaltyPct *= 0.45;
    }
  }

  // Cap penalty at realistic automotive boundary (50% max extreme cold)
  penaltyPct = Math.min(Math.max(penaltyPct, 0), 50);
  const estimatedRangeKm = Math.round(currentNominalRange * (1 - penaltyPct / 100));

  return {
    estimatedRangeKm,
    coldPenaltyPct: Number(penaltyPct.toFixed(1)),
  };
}

/**
 * Computes cell voltage metrics (min, max, delta, mean, standard deviation).
 */
export function calculateCellGroupStats(cells: CellGroupData[]): {
  minV: number;
  maxV: number;
  deltaMv: number;
  meanV: number;
  isBalanced: boolean;
} {
  if (cells.length === 0) {
    return { minV: 0, maxV: 0, deltaMv: 0, meanV: 0, isBalanced: true };
  }

  let minV = cells[0].voltageV;
  let maxV = cells[0].voltageV;
  let sumV = 0;

  for (const c of cells) {
    if (c.voltageV < minV) minV = c.voltageV;
    if (c.voltageV > maxV) maxV = c.voltageV;
    sumV += c.voltageV;
  }

  const meanV = sumV / cells.length;
  const deltaMv = Math.round((maxV - minV) * 1000);
  // An EV pack is well-balanced if delta < 25 mV
  const isBalanced = deltaMv <= 25;

  return {
    minV: Number(minV.toFixed(3)),
    maxV: Number(maxV.toFixed(3)),
    deltaMv,
    meanV: Number(meanV.toFixed(3)),
    isBalanced,
  };
}

/**
 * Generates the 96 cell groups telemetry data for a Tesla battery pack.
 * Balanced around nominal voltage (e.g., 3.980V) with realistic micro-deviations.
 */
export function generateCellPackTelemetry(baseVoltage = 3.980, tempBase = 14.5): CellGroupData[] {
  const cells: CellGroupData[] = [];
  for (let i = 1; i <= 96; i++) {
    // Generate slight pseudo-random variance between -6mV and +6mV (total ~12mV delta)
    const variance = (Math.sin(i * 0.73) * 0.004) + (Math.cos(i * 1.41) * 0.002);
    const voltageV = Number((baseVoltage + variance).toFixed(3));
    // Center cells run slightly warmer than perimeter cells
    const tempOffset = Math.sin((i / 96) * Math.PI) * 1.8;
    const tempC = Number((tempBase + tempOffset).toFixed(1));
    const impedanceMOhm = Number((1.12 + Math.abs(Math.sin(i)) * 0.15).toFixed(2));
    
    cells.push({
      id: i,
      voltageV,
      tempC,
      impedanceMOhm,
    });
  }
  return cells;
}

/**
 * Z-BatteryML v0.3 projection model:
 * Calculates 4-year degradation forecast based on vehicle parameters.
 * Reference: Year 0 = 95.2%, Year 3 = 89.3% (-5.9% degradation in Montreal conditions).
 */
export function calculateZBatteryMlProjections(
  currentSoh: number = 95.2,
  nominalCapacityKwh: number = 100,
  efficiencyKwhPer100Km: number = 17.7
): DegradationPoint[] {
  // Montreal baseline rate coefficients
  const yearLosses = [0, 2.1, 4.0, 5.9, 7.7];

  return yearLosses.map((loss, idx) => {
    const projectedSoh = Number((currentSoh - loss).toFixed(1));
    const capacityKwh = calculateEffectiveCapacity(nominalCapacityKwh, projectedSoh);
    const projectedRangeKm = calculateRangeAtFull(capacityKwh, efficiencyKwhPer100Km);

    return {
      year: idx,
      label: idx === 0 ? 'Actuel (2026)' : `Année +${idx} (${2026 + idx})`,
      soh: projectedSoh,
      projectedRangeKm,
      capacityKwh,
      deltaPct: Number((-loss).toFixed(1)),
    };
  });
}

/**
 * Calculates customized what-if degradation over 3 years given driver habits.
 */
export function calculateWhatIfSimulation(
  currentSoh: number,
  params: SimulationParams
): {
  projected3YrSoh: number;
  projected5YrSoh: number;
  deltaVsBaseline: number; // positive = better retention, negative = worse
  annualDegradationRate: number; // %/year
  estimatedBatteryLifetimeKm: number;
  recommendations: string[];
} {
  // Baseline degradation in Montreal climate: ~1.97% / year
  let annualRate = 1.97;

  // 1. Mileage factor (baseline: 40 km/day -> ~14,600 km/year)
  const kmPerYear = params.dailyKm * 365;
  const mileageFactor = (kmPerYear - 14600) / 100000; // each 10,000 km extra adds ~0.15% degradation
  annualRate += mileageFactor * 0.15;

  // 2. DC Fast charging factor (baseline: 20% DC)
  if (params.dcFastRatioPct > 20) {
    annualRate += ((params.dcFastRatioPct - 20) / 80) * 0.45;
  } else {
    annualRate -= ((20 - params.dcFastRatioPct) / 20) * 0.15; // benefit of AC charging
  }

  // 3. Target charge limit factor (baseline: 80%)
  if (params.targetChargeLimitPct > 80) {
    annualRate += ((params.targetChargeLimitPct - 80) / 20) * 0.65;
  } else if (params.targetChargeLimitPct < 80) {
    annualRate -= ((80 - params.targetChargeLimitPct) / 20) * 0.20;
  }

  // 4. Ambient temperature & Preconditioning factor
  if (params.ambientTempC < 0) {
    if (!params.preconditioning) {
      annualRate += 0.35; // Cold charging without preconditioning causes lithium plating risk
    } else {
      annualRate -= 0.10; // Conditioning protects pack chemistry
    }
  }

  // 5. Driving style factor
  if (params.drivingStyle === 'sport') {
    annualRate += 0.28;
  } else if (params.drivingStyle === 'chill') {
    annualRate -= 0.18;
  }

  // Constrain realistic rates
  annualRate = Math.max(0.8, Math.min(4.5, annualRate));

  const projected3YrSoh = Number((currentSoh - annualRate * 3).toFixed(1));
  const projected5YrSoh = Number((currentSoh - annualRate * 5).toFixed(1));
  
  // Baseline at Year 3 is 89.3%
  const deltaVsBaseline = Number((projected3YrSoh - 89.3).toFixed(1));

  // Estimated km until 70% warranty threshold
  const remainingSohTo70 = Math.max(0, currentSoh - 70);
  const yearsTo70 = remainingSohTo70 / annualRate;
  const estimatedBatteryLifetimeKm = Math.round(yearsTo70 * kmPerYear);

  // Recommendations generator
  const recommendations: string[] = [];
  if (params.targetChargeLimitPct > 80) {
    recommendations.push("Réduire la limite quotidienne à 80 % pour ralentir le stress calendaire sur la cathode.");
  }
  if (!params.preconditioning && params.ambientTempC <= 0) {
    recommendations.push("Activer systématiquement le préconditionnement 20 min avant le départ ou la recharge rapide en hiver.");
  }
  if (params.dcFastRatioPct > 35) {
    recommendations.push("Privilégier la recharge lente AC (Niveau 2 à domicile) pour minimiser l'échauffement thermique et la résistance interne.");
  }
  if (params.drivingStyle === 'sport') {
    recommendations.push("Adopter le mode Conduite 'Chill' lors des trajets d'hiver pour lisser les pics de courant de décharge.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Vos habitudes de conduite et de recharge sont optimales pour maximiser la longévité de votre batterie.");
  }

  return {
    projected3YrSoh,
    projected5YrSoh,
    deltaVsBaseline,
    annualDegradationRate: Number(annualRate.toFixed(2)),
    estimatedBatteryLifetimeKm,
    recommendations,
  };
}

/**
 * Generates sample cycle history for the vehicle (showing SoH over time).
 */
export function generateCycleHistory(): CycleHistoryPoint[] {
  const history: CycleHistoryPoint[] = [];
  const totalCycles = 420;
  const startSoh = 99.8;
  const currentSoh = 95.2;
  const startDate = new Date('2023-04-15');

  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const fraction = i / steps;
    const cycle = Math.round(fraction * totalCycles);
    const odometerKm = Math.round(fraction * 64200);
    // Non-linear gentle degradation
    const soh = Number((startSoh - (startSoh - currentSoh) * Math.pow(fraction, 0.85)).toFixed(1));
    const dateObj = new Date(startDate.getTime() + fraction * (3.65 * 240 * 24 * 3600 * 1000));
    const date = dateObj.toISOString().split('T')[0];
    const isDc = i % 4 === 0;
    // Ambient temperatures throughout Quebec seasons
    const month = dateObj.getMonth();
    const avgTempC = month >= 11 || month <= 2 ? -6.5 : (month >= 5 && month <= 8 ? 22.0 : 8.0);

    history.push({
      cycle,
      odometerKm,
      date,
      soh,
      chargeType: isDc ? 'DC_FAST' : 'AC',
      avgTempC,
    });
  }

  return history;
}
