import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEffectiveCapacity,
  calculateRangeAtFull,
  calculateTempAdjustedRange,
  calculateCellGroupStats,
  generateCellPackTelemetry,
  calculateZBatteryMlProjections,
  calculateWhatIfSimulation,
} from './batteryCalculations';

test('calculateEffectiveCapacity correctly computes effective kWh for Tesla 100kWh pack', () => {
  const effective = calculateEffectiveCapacity(100, 95.2);
  assert.equal(effective, 95.2);
});

test('calculateRangeAtFull correctly produces ~538 km for 95.2 kWh effective capacity', () => {
  const range = calculateRangeAtFull(95.2, 17.7);
  assert.equal(range, 538);
});

test('calculateTempAdjustedRange applies Montreal winter penalty and preconditioning rebate', () => {
  // Cold unconditioned at -3°C
  const unconditioned = calculateTempAdjustedRange(538, 100, -3.0, false);
  assert.ok(unconditioned.coldPenaltyPct > 10, 'Winter penalty should exceed 10%');
  assert.ok(unconditioned.estimatedRangeKm < 538, 'Estimated cold range should be less than 538');

  // Cold conditioned at -3°C
  const conditioned = calculateTempAdjustedRange(538, 100, -3.0, true);
  assert.ok(conditioned.coldPenaltyPct < unconditioned.coldPenaltyPct, 'Preconditioning should reduce penalty');
  assert.ok(conditioned.estimatedRangeKm > unconditioned.estimatedRangeKm, 'Conditioned range should be higher');
});

test('calculateCellGroupStats computes delta mV and pack balance', () => {
  const cells = generateCellPackTelemetry(3.980, 14.5);
  assert.equal(cells.length, 96, 'Should generate 96 cell series groups');

  const stats = calculateCellGroupStats(cells);
  assert.ok(stats.minV > 3.9, 'Min voltage should be above 3.9V');
  assert.ok(stats.maxV < 4.05, 'Max voltage should be under 4.05V');
  assert.ok(stats.deltaMv <= 25, 'Well-balanced pack should have delta <= 25 mV');
  assert.equal(stats.isBalanced, true, 'Pack should be marked balanced');
});

test('calculateZBatteryMlProjections returns 89.3% SoH at year 3 matching Grok and Z-Tesla specs', () => {
  const projections = calculateZBatteryMlProjections(95.2, 100, 17.7);
  assert.equal(projections.length, 5);
  assert.equal(projections[0].soh, 95.2);
  assert.equal(projections[3].soh, 89.3); // Exactly 89.3% at Year 3
  assert.equal(projections[3].deltaPct, -5.9); // -5.9% degradation
});

test('calculateWhatIfSimulation calculates benefits of 80% charge limit and preconditioning', () => {
  const simOptimal = calculateWhatIfSimulation(95.2, {
    dailyKm: 40,
    dcFastRatioPct: 15,
    targetChargeLimitPct: 80,
    ambientTempC: -3.0,
    drivingStyle: 'chill',
    preconditioning: true,
  });

  const simAggressive = calculateWhatIfSimulation(95.2, {
    dailyKm: 120,
    dcFastRatioPct: 80,
    targetChargeLimitPct: 100,
    ambientTempC: -3.0,
    drivingStyle: 'sport',
    preconditioning: false,
  });

  assert.ok(simOptimal.projected3YrSoh > simAggressive.projected3YrSoh, 'Optimal habits should preserve higher SoH');
  assert.ok(simOptimal.annualDegradationRate < simAggressive.annualDegradationRate, 'Optimal rate should be lower');
});
