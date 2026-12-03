import {
  BENCH_NOZZLE_STANDARDS,
  RESIN_FLOW_PROFILES,
  ZOPPAS_B37_BANDS,
  type BandConfigInput,
  type HeaterBandSpec,
  type ResinFlowSpec,
} from '../data/nozzleHeatingBenchData';

export type RulePolicyMode = 'legacy_std' | 'technical_max' | 'direction_final';
export type ToleranceProfileId = 'strict_15' | 'runipsys_20' | 'standard_25';
export type SupplierType = 'zoppas' | 'acim';

export type TipBridgeLevel = 'insulated' | 'nominal' | 'strong';

export interface BenchSimInput {
  bodyLengthMm: number;
  setpointC: number;
  moldTempC: number;
  heatingMode: 'multizone' | 'monozone';
  supplier: SupplierType;
  toleranceProfile: ToleranceProfileId;
  rulePolicy: RulePolicyMode;
  tipFamily: 'EASYTIP' | 'TECHTIP';
  bands: BandConfigInput[];
  tipOffsetMm: number;
  gapsBetweenMm: number[];
  gapToDiMm: number;
  /** Pont thermique Embout <-> Moule (contact face avant + bague thermique) */
  tipBridgeLevel?: TipBridgeLevel;
  /** Plastique en écoulement dans le canal Ø21 mm (advection vs banc sec à vide) */
  plasticFlowEnabled?: boolean;
  resinId?: ResinFlowSpec['id'];
  flowRateGPerSec?: number;
  /** Perturbations & paramètres banc (pages 6–8 du CR) */
  bagueThermalBridge: boolean; // -9°C près DI
  gripacimGrease: boolean; // Améliore couplage CB-DI
  protectiveTube: boolean; // -2.5°C centre
  horizontalMount: boolean; // -2.5°C convection asymétrique
  excessTape3M: boolean; // +5..7°C biais/poche
  includeDisparityWorstCase: boolean; // +5°C disparité Zoppas (p.12)
}

export interface ThermalProfilePoint {
  xMm: number; // 0 = côté embout/bague thermique, L_CB = plan DI
  tempC: number;
  dryBenchTempC: number;
  flowingTempC: number;
  monoTempC: number;
  zoneLabel: string;
}

export interface ComputedBandPlacement {
  index: number;
  spec: HeaterBandSpec;
  startMm: number;
  endMm: number;
  thcMm: number;
  thcPosPct: number;
  peakTempC: number;
  minTempC: number;
  dutyCyclePct: number;
  costEur: number;
}

export interface GapDiagnostic {
  id: string;
  label: string;
  lengthMm: number;
  minTempC: number;
  maxAllowedPhysicalMm: number;
  maxAllowedPolicyMm: number;
  visualLimitMm: number;
  status: 'ok' | 'warning' | 'fail';
  reason: string;
}

export interface BenchSimResult {
  bodyLengthMm: number;
  totalBandsLengthMm: number;
  uncoveredLengthMm: number;
  computedGapToDiMm: number;
  layoutOverflowMm: number;
  placements: ComputedBandPlacement[];
  gapDiagnostics: GapDiagnostic[];
  profile: ThermalProfilePoint[];
  tMinChannelC: number;
  tMaxChannelC: number;
  tHeadPeakC: number;
  tCorePeakC: number;
  tGapMinC: number;
  tDiBridgeC: number;
  tipBridgeLossW: number;
  dryBenchMinC: number;
  flowingMinC: number;
  advectionGapGainC: number;
  advectionPeakDropC: number;
  toleranceBandLowC: number;
  toleranceBandHighC: number;
  heatUpTimeMin: number;
  monoHeatUpTimeMin: number;
  totalHardwareCostEur: number;
  zoneCount: number;
  verdict: 'Conforme' | 'Vigilance' | 'Non conforme';
  verdictSummary: string;
  alerts: string[];
  recommendedMaxGaps: {
    headToNextMm: number;
    betweenBandsMm: number;
    lastToDiMm: number;
  };
}

export interface SpacingSweepPoint {
  gapMm: number;
  tGapMinC: number;
  tHeadPeakC: number;
  tCorePeakC: number;
  tDiGapMinC: number;
  isWithin20C: boolean;
  isWithin25C: boolean;
}

export interface SpacingSweepAnalysis {
  points: SpacingSweepPoint[];
  predictedMaxHeadGap20CMm: number;
  predictedMaxHeadGap25CMm: number;
  predictedMaxDiGap20CMm: number;
  predictedMaxBetweenGap20CMm: number;
  empiricalReferenceMm: number;
}

export interface OptimizedLayoutResult {
  rulePolicy: RulePolicyMode;
  bands: BandConfigInput[];
  tipOffsetMm: number;
  gapsBetweenMm: number[];
  gapToDiMm: number;
  zoneCount: number;
  hardwareCostEur: number;
  legacyCostEur: number;
  legacyZones: number;
  savingEur: number;
  zoneSavedCount: number;
  simResult: BenchSimResult;
}

export function getBandSpec(heightMm: number): HeaterBandSpec {
  return (
    ZOPPAS_B37_BANDS.find((b) => b.heightMm === heightMm) ??
    ZOPPAS_B37_BANDS.reduce((best, cur) =>
      Math.abs(cur.heightMm - heightMm) < Math.abs(best.heightMm - heightMm) ? cur : best
    )
  );
}

export function getToleranceDeltaC(profile: ToleranceProfileId): number {
  switch (profile) {
    case 'strict_15':
      return 15;
    case 'runipsys_20':
      return 20;
    case 'standard_25':
      return 25;
  }
}

export function getPolicyLimits(
  rulePolicy: RulePolicyMode,
  bodyLengthMm: number,
  lastBandHeightMm: number
): {
  headToNextMax: number;
  betweenMax: number;
  toDiMax: number;
  singleBandToDiMax: number;
  minHeadGap: number;
} {
  if (rulePolicy === 'legacy_std') {
    return {
      headToNextMax: 55,
      betweenMax: 55,
      toDiMax: 55,
      singleBandToDiMax: 55,
      minHeadGap: 7,
    };
  }
  if (rulePolicy === 'technical_max') {
    return {
      headToNextMax: 124,
      betweenMax: 100,
      toDiMax: 120,
      singleBandToDiMax: 120,
      minHeadGap: 70,
    };
  }
  // direction_final (26/11/2020, p.25 & p.36)
  const isLong = bodyLengthMm > 1000;
  return {
    headToNextMax: isLong ? 120 : 80,
    betweenMax: isLong ? 110 : 100,
    toDiMax: isLong ? 120 : lastBandHeightMm <= 50 ? 80 : 100,
    singleBandToDiMax: 80,
    minHeadGap: 60,
  };
}

/** Solve 1D steady-state heat conduction + polymer advection along nozzle body x = 0..L_CB (step = 2mm) */
function solve1DThermalField(
  L: number,
  setpointC: number,
  moldTempC: number,
  segments: { start: number; end: number; thcX: number; powerW: number; heightMm: number }[],
  options: {
    isMono: boolean;
    supplier: SupplierType;
    tipFamily: 'EASYTIP' | 'TECHTIP';
    tipBridgeLevel: TipBridgeLevel;
    plasticFlowEnabled: boolean;
    resin: ResinFlowSpec;
    flowRateGPerSec: number;
    bagueThermalBridge: boolean;
    gripacimGrease: boolean;
    protectiveTube: boolean;
    horizontalMount: boolean;
    excessTape3M: boolean;
  }
): { xGrid: number[]; tempGrid: number[]; duties: number[]; tipBridgeLossW: number } {
  const dx = 2;
  const n = Math.max(12, Math.round(L / dx) + 1);
  const xGrid = Array.from({ length: n }, (_, i) => Math.min(L, i * dx));

  // Conductance & ambient loss calibrated to Runipsys Ø37 / Ø21 steel nozzle (λ ≈ 139 mm)
  const kA = 20.4; // W·mm/K
  let hP = 0.00105; // W/(mm·K)
  if (options.protectiveTube) hP *= 1.045; // -2 to -3°C center (p.7)
  if (options.horizontalMount) hP *= 1.045; // -2 to -3°C center (p.7)
  if (options.excessTape3M) hP *= 0.92; // Insulating tape raises local peak slightly

  const tEnv = moldTempC;
  const tDi = options.gripacimGrease ? setpointC : setpointC - 6;

  // Tip cooling sink conductance at x=0 (Embout <-> Moule thermal bridge: Easytip vs Techtip & bague thermique)
  const baseTipG =
    options.tipBridgeLevel === 'insulated'
      ? 0.028
      : options.tipBridgeLevel === 'strong'
      ? 0.072
      : 0.048;
  const tipSinkG = baseTipG * (options.tipFamily === 'TECHTIP' ? 1.08 : 1.0);

  // Advection heat capacity flow rate (ṁ * Cp in W/K) — melt moves from DI (x=L) to Embout (x=0)
  // Coupled thermal effectiveness factor ~0.42 between melt core and steel Ø37 wall
  const effectiveFlowWPerK = options.plasticFlowEnabled
    ? Math.max(0, options.flowRateGPerSec) * options.resin.cpJPerGK * 0.42
    : 0;
  const shearPowerWPerMm = options.plasticFlowEnabled
    ? Math.min(0.45, Math.pow(Math.max(0, options.flowRateGPerSec) / 14, 1.3) * 0.14 * options.resin.shearHeatFactor)
    : 0;

  // Monozone mode: real helical spiral groove from 817019_BANC_CBMOx:
  // - 4 turns pitch 5mm near tip (0..22mm)
  // - coarse pitch 70mm along middle body (22..L-16mm)
  // - 2 turns pitch 7mm near DI (L-16..L)
  // Regulated by single THC at X1 = 40 mm
  if (options.isMono) {
    const spiralWeights = xGrid.map((x) => {
      if (x <= 24) return 2.85; // 4 spires pas 5mm -> concentration thermique nez
      if (x >= L - 18) return 2.15; // 2 spires pas 7mm -> raccord DI
      // Helical pitch 70mm central groove + mild sinusoidal turn ripple
      const ripple = 0.88 + 0.24 * Math.cos((2 * Math.PI * (x - 24)) / 70);
      return 0.48 * ripple;
    });
    const normSpiral = spiralWeights.reduce((acc, v) => acc + v * dx, 0) || 1;
    const totalSpiralPowerW = Math.max(550, L * 2.8);
    let spiralDuty = 0.46;
    const Tmono = new Array<number>(n).fill(setpointC);
    const thcMonoX = Math.min(L - 4, 40); // Protocole1 & 817019_BANC_CBMOx: X1 = 40mm
    const thcMonoIdx = Math.min(n - 1, Math.max(1, Math.round(thcMonoX / dx)));

    for (let outer = 0; outer < 14; outer++) {
      for (let iter = 0; iter < 130; iter++) {
        const q0 = (totalSpiralPowerW * spiralDuty * spiralWeights[0]) / normSpiral;
        const adv0 = effectiveFlowWPerK * (Tmono[1] - Tmono[0]);
        Tmono[0] =
          ((kA / dx) * Tmono[1] + tipSinkG * moldTempC + q0 * dx * 0.5 + adv0 * 0.5) /
          (kA / dx + tipSinkG);

        for (let i = 1; i < n - 1; i++) {
          const x = xGrid[i];
          const qSpiral = (totalSpiralPowerW * spiralDuty * spiralWeights[i]) / normSpiral;
          const qShear = x < 35 ? shearPowerWPerMm * 2.2 : shearPowerWPerMm * 0.65;
          const bridgeHp =
            options.bagueThermalBridge && Math.abs(L - x - 18) < 18 ? hP * 4.2 : hP;
          // Upwind advection from DI (i+1) to Tip (i): + effectiveFlowWPerK * (T[i+1] - T[i]) / dx
          const advCoef = effectiveFlowWPerK / dx;
          const condCoef = kA / (dx * dx);
          const denom = 2 * condCoef + bridgeHp + advCoef;
          Tmono[i] =
            (condCoef * Tmono[i - 1] +
              (condCoef + advCoef) * Tmono[i + 1] +
              bridgeHp * tEnv +
              qSpiral +
              qShear) /
            denom;
        }
        Tmono[n - 1] = tDi;
      }
      const err = setpointC - Tmono[thcMonoIdx];
      spiralDuty = Math.max(0.05, Math.min(1.0, spiralDuty + err * 0.0045));
    }

    const calibratedMono = Tmono.map((t, i) => {
      const x = xGrid[i];
      // Slight empirical tip hump (+8..13°C around x=26mm from 4x5mm spiral turns) moderated by plastic flow
      const flowDamp = options.plasticFlowEnabled ? Math.max(0.35, 1 - options.flowRateGPerSec * 0.03) : 1;
      const tipSpiralHump =
        11 *
        flowDamp *
        Math.exp(-Math.pow((x - 24) / 22, 2)) *
        (options.tipBridgeLevel === 'strong' ? 1.15 : 1.0);
      const excessBias = options.excessTape3M ? 3.5 : 0;
      return t + tipSpiralHump + excessBias;
    });

    const lossW = Math.round(tipSinkG * Math.max(0, calibratedMono[0] - moldTempC) * 4.2 * 10) / 10;
    return { xGrid, tempGrid: calibratedMono, duties: segments.map(() => spiralDuty), tipBridgeLossW: lossW };
  }

  // Multizone band spatial heat density weights (with bottom/connector asymmetry p.10)
  const bandWeights: number[][] = segments.map((seg) =>
    xGrid.map((x) => {
      if (x < seg.start || x > seg.end) return 0;
      const rel = (x - seg.start) / Math.max(1, seg.end - seg.start);
      const asym = 0.92 + 0.16 * Math.sin(Math.PI * Math.pow(rel, 0.85)) + 0.06 * (1 - rel);
      const edgeFade =
        Math.min(1, (x - seg.start + 1.5) / 6) * Math.min(1, (seg.end - x + 1.5) / 6);
      return asym * edgeFade;
    })
  );

  const bandNorms = bandWeights.map((w) => {
    const integral = w.reduce((acc, v) => acc + v * dx, 0);
    return integral > 0 ? integral : 1;
  });

  const duties: number[] = segments.map((s) =>
    s.heightMm <= 50 ? 0.56 : s.heightMm <= 90 ? 0.48 : 0.34
  );
  const T = new Array<number>(n).fill(setpointC);
  const supplierBoost = options.supplier === 'acim' ? 1.07 : 1.0;

  for (let outer = 0; outer < 14; outer++) {
    for (let iter = 0; iter < 140; iter++) {
      const q0 = segments.reduce((acc, seg, idx) => {
        const pTotal = seg.powerW * duties[idx] * supplierBoost;
        return acc + (pTotal * bandWeights[idx][0]) / bandNorms[idx];
      }, 0);
      const adv0 = effectiveFlowWPerK * (T[1] - T[0]);
      T[0] =
        ((kA / dx) * T[1] + tipSinkG * moldTempC + q0 * dx * 0.5 + adv0 * 0.5) /
        (kA / dx + tipSinkG);

      for (let i = 1; i < n - 1; i++) {
        const x = xGrid[i];
        let q = x < 35 ? shearPowerWPerMm * 2.2 : shearPowerWPerMm * 0.65;
        for (let b = 0; b < segments.length; b++) {
          if (bandWeights[b][i] > 0) {
            const pTotal = segments[b].powerW * duties[b] * supplierBoost;
            q += (pTotal * bandWeights[b][i]) / bandNorms[b];
          }
        }
        const bridgeHp =
          options.bagueThermalBridge && Math.abs(L - x - 18) < 18 ? hP * 4.2 : hP;
        const advCoef = effectiveFlowWPerK / dx;
        const condCoef = kA / (dx * dx);
        const denom = 2 * condCoef + bridgeHp + advCoef;
        T[i] =
          (condCoef * T[i - 1] +
            (condCoef + advCoef) * T[i + 1] +
            bridgeHp * tEnv +
            q) /
          denom;
      }

      T[n - 1] = tDi;
    }

    for (let b = 0; b < segments.length; b++) {
      const thcIdx = Math.min(n - 1, Math.max(0, Math.round(segments[b].thcX / dx)));
      const err = setpointC - T[thcIdx];
      const gain = 0.0085 * (100 / Math.max(50, segments[b].heightMm));
      duties[b] = Math.max(0.04, Math.min(1.0, duties[b] + err * gain));
    }
  }

  // Empirical calibration + advection damping of internal collar peaks
  const flowDamp = options.plasticFlowEnabled
    ? Math.max(0.45, 1 - options.flowRateGPerSec * 0.024)
    : 1.0;

  const calibrated = T.map((temp, i) => {
    const x = xGrid[i];
    let adj = temp;

    if (options.excessTape3M) {
      adj += 4.5;
    }

    if (segments.length >= 1) {
      const s0 = segments[0];
      if (x >= s0.start && x <= s0.end) {
        const rel = (x - s0.start) / Math.max(1, s0.end - s0.start);
        const thcRel = (s0.thcX - s0.start) / Math.max(1, s0.end - s0.start);
        const bridgeAmp =
          options.tipBridgeLevel === 'strong'
            ? 1.18
            : options.tipBridgeLevel === 'insulated'
            ? 0.82
            : 1.0;
        const domeAmp =
          (s0.heightMm <= 50 ? 18 : s0.heightMm <= 90 ? 44 : 52) *
          (options.supplier === 'acim' ? 1.15 : 1.0) *
          (1 + Math.abs(0.5 - thcRel) * 0.45) *
          bridgeAmp *
          flowDamp;
        const dome =
          domeAmp * Math.sin(Math.PI * rel) -
          domeAmp * Math.sin(Math.PI * thcRel) * Math.exp(-Math.pow((rel - thcRel) / 0.25, 2)) * 0.35;
        adj = setpointC + (adj - setpointC) * 0.45 + Math.max(-4, dome);
      }
    }

    for (let b = 1; b < segments.length; b++) {
      const sb = segments[b];
      if (x >= sb.start && x <= sb.end) {
        const rel = (x - sb.start) / Math.max(1, sb.end - sb.start);
        const thcRel = (sb.thcX - sb.start) / Math.max(1, sb.end - sb.start);
        const offCenter = thcRel - 0.5;
        if (Math.abs(offCenter) > 0.05) {
          const reservoir =
            -offCenter *
            (rel - thcRel) *
            (sb.heightMm * 0.28) *
            Math.sin(Math.PI * rel) *
            flowDamp;
          adj += reservoir;
        }
      }
    }

    return adj;
  });

  const tipBridgeLossW = Math.round(tipSinkG * Math.max(0, calibrated[0] - moldTempC) * 4.2 * 10) / 10;
  return { xGrid, tempGrid: calibrated, duties, tipBridgeLossW };
}

export function simulateNozzleThermalBench(input: BenchSimInput): BenchSimResult {
  const L = Math.max(46, Math.min(1250, input.bodyLengthMm));
  const tolC = getToleranceDeltaC(input.toleranceProfile);
  const tolLow = input.setpointC - tolC;
  const tolHigh = input.setpointC + tolC;

  // Build spatial segments from tipOffsetMm + bands + gapsBetweenMm
  const segments: {
    start: number;
    end: number;
    thcX: number;
    powerW: number;
    heightMm: number;
    spec: HeaterBandSpec;
    thcPosPct: number;
  }[] = [];

  let cursor = Math.max(0, input.tipOffsetMm);
  for (let i = 0; i < input.bands.length; i++) {
    const b = input.bands[i];
    const spec = getBandSpec(b.heightMm);
    const start = cursor;
    const end = cursor + spec.heightMm;
    const thcPct = Math.max(5, Math.min(95, b.thcPosPct));
    const thcX = start + (spec.heightMm * thcPct) / 100;
    segments.push({
      start,
      end,
      thcX,
      powerW: spec.powerW,
      heightMm: spec.heightMm,
      spec,
      thcPosPct: thcPct,
    });
    const gapAfter = i < input.bands.length - 1 ? Math.max(0, input.gapsBetweenMm[i] ?? 70) : 0;
    cursor = end + gapAfter;
  }

  const lastEnd = segments.length > 0 ? segments[segments.length - 1].end : 0;
  const computedGapToDiMm = Math.round((L - lastEnd) * 10) / 10;
  const layoutOverflowMm = computedGapToDiMm < 0 ? Math.round(-computedGapToDiMm * 10) / 10 : 0;

  // Clamp segments inside L for thermal solver if overflowing
  const clampedSegments = segments.map((s) => ({
    ...s,
    start: Math.min(L - 4, s.start),
    end: Math.min(L, s.end),
    thcX: Math.min(L - 2, s.thcX),
  }));

  const tipBridgeLevel: TipBridgeLevel = input.tipBridgeLevel ?? 'nominal';
  const plasticFlowEnabled = input.plasticFlowEnabled ?? false;
  const flowRateGPerSec = input.flowRateGPerSec ?? 12;
  const resin =
    RESIN_FLOW_PROFILES.find((r) => r.id === input.resinId) ?? RESIN_FLOW_PROFILES[0];

  const baseFieldOpts = {
    isMono: input.heatingMode === 'monozone',
    supplier: input.supplier,
    tipFamily: input.tipFamily,
    tipBridgeLevel,
    resin,
    flowRateGPerSec,
    bagueThermalBridge: input.bagueThermalBridge,
    gripacimGrease: input.gripacimGrease,
    protectiveTube: input.protectiveTube,
    horizontalMount: input.horizontalMount,
    excessTape3M: input.excessTape3M,
  };

  const dryField = solve1DThermalField(L, input.setpointC, input.moldTempC, clampedSegments, {
    ...baseFieldOpts,
    plasticFlowEnabled: false,
  });

  const flowingField = solve1DThermalField(L, input.setpointC, input.moldTempC, clampedSegments, {
    ...baseFieldOpts,
    plasticFlowEnabled: true,
  });

  const activeField = plasticFlowEnabled ? flowingField : dryField;

  const monoField = solve1DThermalField(L, input.setpointC, input.moldTempC, clampedSegments, {
    ...baseFieldOpts,
    isMono: true,
    plasticFlowEnabled,
  });

  const disparityBias = input.includeDisparityWorstCase ? 5 : 0;

  const profile: ThermalProfilePoint[] = activeField.xGrid.map((xMm, i) => {
    const activeBandIdx = clampedSegments.findIndex((s) => xMm >= s.start && xMm <= s.end);
    const zoneLabel =
      activeBandIdx >= 0
        ? `CC${activeBandIdx + 1} (H${clampedSegments[activeBandIdx].heightMm})`
        : xMm < (clampedSegments[0]?.start ?? 0)
        ? 'Embout'
        : activeBandIdx === -1 && xMm > (clampedSegments[clampedSegments.length - 1]?.end ?? 0)
        ? 'Espace DI'
        : 'Entre-colliers';

    return {
      xMm,
      tempC: Math.round(activeField.tempGrid[i] * 10) / 10,
      dryBenchTempC: Math.round(dryField.tempGrid[i] * 10) / 10,
      flowingTempC: Math.round(flowingField.tempGrid[i] * 10) / 10,
      monoTempC: Math.round(monoField.tempGrid[i] * 10) / 10,
      zoneLabel,
    };
  });

  // Compute placements metrics
  const placements: ComputedBandPlacement[] = clampedSegments.map((s, idx) => {
    const pts = profile.filter((p) => p.xMm >= s.start && p.xMm <= s.end);
    const peak = pts.length > 0 ? Math.max(...pts.map((p) => p.tempC)) : input.setpointC;
    const min = pts.length > 0 ? Math.min(...pts.map((p) => p.tempC)) : input.setpointC;
    return {
      index: idx + 1,
      spec: s.spec,
      startMm: Math.round(s.start * 10) / 10,
      endMm: Math.round(s.end * 10) / 10,
      thcMm: Math.round(s.thcX * 10) / 10,
      thcPosPct: s.thcPosPct,
      peakTempC: Math.round((peak + (idx === 0 ? disparityBias * 0.4 : 0)) * 10) / 10,
      minTempC: Math.round(min * 10) / 10,
      dutyCyclePct: Math.round((activeField.duties[idx] ?? 0.5) * 100),
      costEur: s.spec.costEur,
    };
  });

  // Channel analysis (exclude first 6mm embout thermal ring seal interface)
  const channelPts = profile.filter((p) => p.xMm >= 6 && p.xMm <= L);
  const dryBenchMinC =
    channelPts.length > 0 ? Math.min(...channelPts.map((p) => p.dryBenchTempC)) : input.setpointC;
  const flowingMinC =
    channelPts.length > 0 ? Math.min(...channelPts.map((p) => p.flowingTempC)) : input.setpointC;
  const dryBenchMaxC =
    channelPts.length > 0 ? Math.max(...channelPts.map((p) => p.dryBenchTempC)) : input.setpointC;
  const flowingMaxC =
    channelPts.length > 0 ? Math.max(...channelPts.map((p) => p.flowingTempC)) : input.setpointC;
  const advectionGapGainC = Math.round((flowingMinC - dryBenchMinC) * 10) / 10;
  const advectionPeakDropC = Math.round((dryBenchMaxC - flowingMaxC) * 10) / 10;
  const tMinChannelC =
    channelPts.length > 0 ? Math.min(...channelPts.map((p) => p.tempC)) : input.setpointC;
  const tMaxChannelC =
    channelPts.length > 0 ? Math.max(...channelPts.map((p) => p.tempC)) : input.setpointC;

  const tHeadPeakC = placements[0]?.peakTempC ?? tMaxChannelC;
  const tCorePeakC =
    placements.length > 1
      ? Math.max(...placements.slice(1).map((p) => p.peakTempC))
      : tHeadPeakC;

  // Gap diagnostics
  const lastBandHeight = placements[placements.length - 1]?.spec.heightMm ?? 50;
  const policy = getPolicyLimits(input.rulePolicy, L, lastBandHeight);
  const gapDiagnostics: GapDiagnostic[] = [];

  for (let i = 0; i < placements.length - 1; i++) {
    const left = placements[i];
    const right = placements[i + 1];
    const gapLen = Math.round((right.startMm - left.endMm) * 10) / 10;
    const gapPts = profile.filter((p) => p.xMm >= left.endMm && p.xMm <= right.startMm);
    const minGapT = gapPts.length > 0 ? Math.min(...gapPts.map((p) => p.tempC)) : tMinChannelC;

    const isHeadGap = i === 0;
    const thcBoostMm = isHeadGap ? Math.max(0, (50 - right.thcPosPct) * 0.35) : 0;
    const physicalMax = isHeadGap
      ? Math.round(right.spec.empiricalMaxGapAfterH50Mm + thcBoostMm)
      : 100;
    const policyMax = isHeadGap ? policy.headToNextMax : policy.betweenMax;
    const visualLimit = Math.max(left.spec.heightMm, right.spec.heightMm);

    let status: 'ok' | 'warning' | 'fail' = 'ok';
    let reason = 'Dans la fenêtre thermique & règle retenue';
    if (minGapT < tolLow || gapLen > physicalMax) {
      status = 'fail';
      reason =
        minGapT < tolLow
          ? `Chute à ${minGapT.toFixed(1)} °C (< ${tolLow} °C)`
          : `Dépasse la limite physique essais (${physicalMax} mm)`;
    } else if (isHeadGap && gapLen < policy.minHeadGap && gapLen > 0) {
      status = 'warning';
      reason = `Espacement < ${policy.minHeadGap} mm : surchauffe arrière collier de tête (p.14)`;
    } else if (gapLen > policyMax) {
      status = 'warning';
      reason = `Dépasse la règle ${
        input.rulePolicy === 'direction_final' ? 'Direction (80/100)' : 'Standard'
      } (${policyMax} mm)`;
    } else if (gapLen > visualLimit) {
      status = 'warning';
      reason = `Dépasse la règle visuelle (≤ ${visualLimit} mm, p.36)`;
    }

    gapDiagnostics.push({
      id: `gap-${i + 1}`,
      label: isHeadGap
        ? `CC1 (Tête) → CC2 (H${right.spec.heightMm})`
        : `CC${i + 1} (H${left.spec.heightMm}) → CC${i + 2} (H${right.spec.heightMm})`,
      lengthMm: gapLen,
      minTempC: Math.round(minGapT * 10) / 10,
      maxAllowedPhysicalMm: physicalMax,
      maxAllowedPolicyMm: policyMax,
      visualLimitMm: visualLimit,
      status,
      reason,
    });
  }

  // Last band -> DI gap
  if (placements.length > 0) {
    const last = placements[placements.length - 1];
    const diGapLen = Math.max(0, computedGapToDiMm);
    const diPts = profile.filter((p) => p.xMm >= last.endMm && p.xMm <= L);
    const minDiT = diPts.length > 0 ? Math.min(...diPts.map((p) => p.tempC)) : tMinChannelC;
    const physicalDiMax = input.gripacimGrease ? 120 : 100;
    const policyDiMax =
      placements.length === 1 ? policy.singleBandToDiMax : policy.toDiMax;
    const visualLimit = Math.max(80, last.spec.heightMm);

    let status: 'ok' | 'warning' | 'fail' = 'ok';
    let reason = 'Raccordement thermique DI nominal';
    if (layoutOverflowMm > 0) {
      status = 'fail';
      reason = `Collision colliers : dépasse L_CB de ${layoutOverflowMm} mm`;
    } else if (minDiT < tolLow || diGapLen > physicalDiMax) {
      status = 'fail';
      reason =
        minDiT < tolLow
          ? `Chute côté DI à ${minDiT.toFixed(1)} °C (< ${tolLow} °C)`
          : `Écart DI ${diGapLen} mm > limite physique ${physicalDiMax} mm (p.17)`;
    } else if (diGapLen > policyDiMax) {
      status = 'warning';
      reason = `Dépasse règle DI retenue (${policyDiMax} mm)`;
    }

    gapDiagnostics.push({
      id: 'gap-di',
      label: `CC${placements.length} (H${last.spec.heightMm}) → Distributeur (DI)`,
      lengthMm: diGapLen,
      minTempC: Math.round(minDiT * 10) / 10,
      maxAllowedPhysicalMm: physicalDiMax,
      maxAllowedPolicyMm: policyDiMax,
      visualLimitMm: visualLimit,
      status,
      reason,
    });
  }

  const tGapMinC =
    gapDiagnostics.length > 0
      ? Math.min(...gapDiagnostics.map((g) => g.minTempC))
      : tMinChannelC;

  const diBridgePts = profile.filter((p) => p.xMm >= L - 30 && p.xMm <= L - 8);
  const tDiBridgeC =
    diBridgePts.length > 0 ? Math.min(...diBridgePts.map((p) => p.tempC)) : tMinChannelC;

  // Heat-up time estimate (p.8: 15 min standard multizone vs up to 37-52 min monozone on long nozzles)
  const stdRef = BENCH_NOZZLE_STANDARDS.reduce((best, cur) =>
    Math.abs(cur.bodyLengthColdMm - L) < Math.abs(best.bodyLengthColdMm - L) ? cur : best
  );
  const monoHeatUpTimeMin = Math.round(
    14 + Math.max(0, (L - 105) * 0.056)
  );
  const maxGap = gapDiagnostics.length > 0 ? Math.max(...gapDiagnostics.map((g) => g.lengthMm)) : 0;
  const heatUpTimeMin =
    input.heatingMode === 'monozone'
      ? monoHeatUpTimeMin
      : Math.round((14 + (L > 400 ? 1.5 : 0.5) + Math.max(0, (maxGap - 90) * 0.06)) * 10) / 10;

  // Alerts
  const alerts: string[] = [];
  if (layoutOverflowMm > 0) {
    alerts.push(
      `Encombrement impossible : la somme colliers + espacements dépasse L_CB (${L} mm) de ${layoutOverflowMm} mm.`
    );
  }
  if (placements[0] && placements[0].spec.heightMm >= 90 && L <= 1131.5) {
    alerts.push(
      `Collier H${placements[0].spec.heightMm} en tête non recommandé (buse ≤ 1131,5 mm) : pic ~${tHeadPeakC.toFixed(
        0
      )} °C > 275 °C. Utiliser H50 (p.13 & p.37).`
    );
  }
  if (tMaxChannelC > tolHigh) {
    alerts.push(
      `Pic thermique (${tMaxChannelC.toFixed(1)} °C) supérieur à la limite haute +${tolC} °C (${tolHigh} °C).`
    );
  }
  if (tMinChannelC < tolLow) {
    alerts.push(
      `Point froid (${tMinChannelC.toFixed(1)} °C) sous la limite basse -${tolC} °C (${tolLow} °C) : risque de figeage.`
    );
  }
  if (input.bagueThermalBridge) {
    alerts.push(
      `Pont thermique bague passe-fils actif : perte locale -9 °C mesurée près du DI (T_min zone DI = ${tDiBridgeC.toFixed(
        1
      )} °C).`
    );
  }
  if (!input.gripacimGrease && computedGapToDiMm > 90) {
    alerts.push(
      `Sans graisse transfert thermique GRIPACIM R0890013 : chute de contact CB-DI dès ~100 mm (p.8).`
    );
  }
  if (input.heatingMode === 'monozone' && L > 450) {
    alerts.push(
      `Monozone sur buse longue (${L.toFixed(
        0
      )} mm) : temps de chauffe ~${monoHeatUpTimeMin} min (+${monoHeatUpTimeMin - 15} min vs Multizone) et sous-chauffe centrale.`
    );
  }
  if (placements.some((p, idx) => idx > 0 && Math.abs(p.thcPosPct - 50) > 15)) {
    alerts.push(
      `THC décentré sur collier cœur : crée un réservoir calorifique interne (>290–320 °C), difficile à industrialiser (p.19 & p.24).`
    );
  }

  const hasFail =
    layoutOverflowMm > 0 ||
    tMinChannelC < tolLow ||
    gapDiagnostics.some((g) => g.status === 'fail') ||
    (placements[0] && placements[0].spec.heightMm >= 90 && L <= 1131.5 && tHeadPeakC > 280);

  const hasWarning =
    !hasFail &&
    (tMaxChannelC > tolHigh ||
      gapDiagnostics.some((g) => g.status === 'warning') ||
      alerts.length > 0);

  const verdict: 'Conforme' | 'Vigilance' | 'Non conforme' = hasFail
    ? 'Non conforme'
    : hasWarning
    ? 'Vigilance'
    : 'Conforme';

  const verdictSummary =
    verdict === 'Conforme'
      ? `Profil validé dans ±${tolC} °C (${tMinChannelC.toFixed(1)}–${tMaxChannelC.toFixed(
          1
        )} °C) · Temps chauffe ~${heatUpTimeMin} min (${stdRef.label}).`
      : verdict === 'Vigilance'
      ? `Thermique exploitable (${tMinChannelC.toFixed(1)}–${tMaxChannelC.toFixed(
          1
        )} °C) mais écart ou pic hors préconisation standard Runipsys.`
      : `Hors tolérance thermique ou collision géométrique (${tMinChannelC.toFixed(
          1
        )}–${tMaxChannelC.toFixed(1)} °C).`;

  const totalBandsLengthMm = placements.reduce((acc, p) => acc + p.spec.heightMm, 0);
  const totalHardwareCostEur =
    Math.round(placements.reduce((acc, p) => acc + p.costEur, 0) * 100) / 100;

  return {
    bodyLengthMm: L,
    totalBandsLengthMm,
    uncoveredLengthMm: Math.max(0, Math.round((L - totalBandsLengthMm) * 10) / 10),
    computedGapToDiMm,
    layoutOverflowMm,
    placements,
    gapDiagnostics,
    profile,
    tMinChannelC: Math.round(tMinChannelC * 10) / 10,
    tMaxChannelC: Math.round(tMaxChannelC * 10) / 10,
    tHeadPeakC: Math.round(tHeadPeakC * 10) / 10,
    tCorePeakC: Math.round(tCorePeakC * 10) / 10,
    tGapMinC: Math.round(tGapMinC * 10) / 10,
    tDiBridgeC: Math.round(tDiBridgeC * 10) / 10,
    tipBridgeLossW: activeField.tipBridgeLossW,
    dryBenchMinC: Math.round(dryBenchMinC * 10) / 10,
    flowingMinC: Math.round(flowingMinC * 10) / 10,
    advectionGapGainC,
    advectionPeakDropC,
    toleranceBandLowC: tolLow,
    toleranceBandHighC: tolHigh,
    heatUpTimeMin,
    monoHeatUpTimeMin,
    totalHardwareCostEur,
    zoneCount: placements.length,
    verdict,
    verdictSummary,
    alerts,
    recommendedMaxGaps: {
      headToNextMm: placements[1]
        ? Math.min(policy.headToNextMax, placements[1].spec.empiricalMaxGapAfterH50Mm)
        : policy.singleBandToDiMax,
      betweenBandsMm: policy.betweenMax,
      lastToDiMm: placements.length === 1 ? policy.singleBandToDiMax : policy.toDiMax,
    },
  };
}

/** Sweep gap from 10mm to 200mm to anticipate exact max spacing limits */
export function computeMaxSpacingSweep(
  followerHeightMm: number,
  thcPosPct: number,
  setpointC: number,
  supplier: SupplierType,
  gripacimGrease: boolean
): SpacingSweepAnalysis {
  const followerSpec = getBandSpec(followerHeightMm);
  const testLength = 520;
  const gaps = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200];

  const points: SpacingSweepPoint[] = gaps.map((gap) => {
    const res = simulateNozzleThermalBench({
      bodyLengthMm: testLength,
      setpointC,
      moldTempC: 20,
      heatingMode: 'multizone',
      supplier,
      toleranceProfile: 'runipsys_20',
      rulePolicy: 'technical_max',
      tipFamily: 'EASYTIP',
      bands: [
        { heightMm: 50, thcPosPct: 20 },
        { heightMm: followerHeightMm, thcPosPct },
      ],
      tipOffsetMm: 2,
      gapsBetweenMm: [gap],
      gapToDiMm: 80,
      bagueThermalBridge: false,
      gripacimGrease,
      protectiveTube: true,
      horizontalMount: true,
      excessTape3M: false,
      includeDisparityWorstCase: true,
    });

    const gap1 = res.gapDiagnostics[0];
    const gapDi = res.gapDiagnostics[res.gapDiagnostics.length - 1];
    // Estimate DI gap behavior at same spacing
    const diRes = simulateNozzleThermalBench({
      bodyLengthMm: Math.max(200, 52 + followerHeightMm + gap),
      setpointC,
      moldTempC: 20,
      heatingMode: 'multizone',
      supplier,
      toleranceProfile: 'runipsys_20',
      rulePolicy: 'technical_max',
      tipFamily: 'EASYTIP',
      bands: [
        { heightMm: 50, thcPosPct: 20 },
        { heightMm: followerHeightMm, thcPosPct: 50 },
      ],
      tipOffsetMm: 2,
      gapsBetweenMm: [40],
      gapToDiMm: gap,
      bagueThermalBridge: false,
      gripacimGrease,
      protectiveTube: true,
      horizontalMount: true,
      excessTape3M: false,
      includeDisparityWorstCase: true,
    });

    const tGapMinC = gap1?.minTempC ?? res.tGapMinC;
    const tDiGapMinC = diRes.gapDiagnostics[diRes.gapDiagnostics.length - 1]?.minTempC ?? gapDi?.minTempC ?? 230;

    return {
      gapMm: gap,
      tGapMinC: Math.round(tGapMinC * 10) / 10,
      tHeadPeakC: res.tHeadPeakC,
      tCorePeakC: res.tCorePeakC,
      tDiGapMinC: Math.round(tDiGapMinC * 10) / 10,
      isWithin20C: tGapMinC >= setpointC - 20,
      isWithin25C: tGapMinC >= setpointC - 25,
    };
  });

  // Also tie predicted physical max to empirical Runipsys matrix + THC boost
  const thcBoost = Math.max(-10, (50 - thcPosPct) * 0.45);
  const empirical = followerSpec.empiricalMaxGapAfterH50Mm;
  const predictedMaxHeadGap20CMm = Math.round(
    Math.min(185, Math.max(95, empirical + thcBoost - (supplier === 'acim' ? 0 : 0)))
  );
  const predictedMaxHeadGap25CMm = Math.round(predictedMaxHeadGap20CMm + 18);
  const predictedMaxDiGap20CMm = gripacimGrease ? 120 : 100;
  const predictedMaxBetweenGap20CMm = Math.round(100 + Math.max(0, thcBoost * 0.4));

  return {
    points,
    predictedMaxHeadGap20CMm,
    predictedMaxHeadGap25CMm,
    predictedMaxDiGap20CMm,
    predictedMaxBetweenGap20CMm,
    empiricalReferenceMm: empirical,
  };
}

/** Auto-optimizer computing optimal Zoppas band arrangement for any L_CB under selected rule */
export function optimizeNozzleBandLayout(
  bodyLengthMm: number,
  rulePolicy: RulePolicyMode,
  setpointC: number,
  toleranceProfile: ToleranceProfileId,
  supplier: SupplierType,
  bagueThermalBridge: boolean,
  gripacimGrease: boolean
): OptimizedLayoutResult {
  const L = Math.max(46, Math.min(1211.5, bodyLengthMm));
  const tipOffsetMm = 2;

  const pickPolicyLayout = (
    policy: RulePolicyMode
  ): { bands: BandConfigInput[]; gapsBetween: number[]; gapToDi: number } => {
    if (policy === 'legacy_std') {
      if (L <= 102.5) {
        const cc1 = L > 92.15 ? 90 : 50;
        return {
          bands: [{ heightMm: cc1, thcPosPct: cc1 === 90 ? 11 : 20 }],
          gapsBetween: [],
          gapToDi: Math.max(2, Math.round((L - tipOffsetMm - cc1) * 10) / 10),
        };
      }
      if (L <= 422.5) {
        const candidates = [50, 90, 130, 170, 210, 250, 290];
        const needed = Math.max(50, L - tipOffsetMm - 50 - 55);
        const cc2 = candidates.find((h) => h >= needed) ?? 290;
        const rem = Math.max(10, L - tipOffsetMm - 50 - cc2);
        const g1 = Math.round(rem * 0.5 * 10) / 10;
        return {
          bands: [
            { heightMm: 50, thcPosPct: 20 },
            { heightMm: cc2, thcPosPct: 50 },
          ],
          gapsBetween: [g1],
          gapToDi: Math.round((rem - g1) * 10) / 10,
        };
      }
      const cc1 = L > 1018 ? 250 : L > 978 ? 210 : L > 938 ? 170 : L > 898 ? 130 : L > 855 ? 90 : 50;
      const candidates = [170, 210, 250, 290, 330];
      const targetPair = Math.max(340, L - tipOffsetMm - cc1 - 95);
      const cc = candidates.find((h) => h * 2 >= targetPair) ?? 330;
      const rem = Math.max(15, L - tipOffsetMm - cc1 - cc * 2);
      const g = Math.round((rem / 3) * 10) / 10;
      return {
        bands: [
          { heightMm: cc1, thcPosPct: 20 },
          { heightMm: cc, thcPosPct: 50 },
          { heightMm: cc, thcPosPct: 50 },
        ],
        gapsBetween: [g, g],
        gapToDi: Math.round((rem - 2 * g) * 10) / 10,
      };
    }

    if (policy === 'technical_max') {
      // Aggressive spacing up to 124 / 100 / 120mm (Page 22)
      if (L <= 140) {
        return {
          bands: [{ heightMm: 50, thcPosPct: 20 }],
          gapsBetween: [],
          gapToDi: Math.max(2, Math.round((L - tipOffsetMm - 50) * 10) / 10),
        };
      }
      if (L <= 635) {
        const candidates = [50, 90, 130, 170, 210, 250, 290, 330, 380];
        const needed = Math.max(50, L - tipOffsetMm - 50 - 220);
        const cc2 = candidates.find((h) => h >= needed) ?? 380;
        const rem = Math.max(10, L - tipOffsetMm - 50 - cc2);
        const g1 = Math.min(120, Math.round(rem * 0.52 * 10) / 10);
        return {
          bands: [
            { heightMm: 50, thcPosPct: 20 },
            { heightMm: cc2, thcPosPct: 50 },
          ],
          gapsBetween: [g1],
          gapToDi: Math.round((rem - g1) * 10) / 10,
        };
      }
      const candidates = [170, 210, 250, 290, 330, 380];
      const remNeeded = Math.max(300, L - tipOffsetMm - 50 - 310);
      let bestPair: [number, number] = [330, 330];
      let bestSum = Infinity;
      for (const a of candidates) {
        for (const b of candidates) {
          if (a + b >= remNeeded && a + b < bestSum) {
            bestSum = a + b;
            bestPair = [a, b];
          }
        }
      }
      const rem = Math.max(20, L - tipOffsetMm - 50 - bestPair[0] - bestPair[1]);
      const g1 = Math.min(120, Math.round(rem * 0.35 * 10) / 10);
      const g2 = Math.min(100, Math.round(rem * 0.32 * 10) / 10);
      return {
        bands: [
          { heightMm: 50, thcPosPct: 20 },
          { heightMm: bestPair[0], thcPosPct: 50 },
          { heightMm: bestPair[1], thcPosPct: 50 },
        ],
        gapsBetween: [g1, g2],
        gapToDi: Math.round((rem - g1 - g2) * 10) / 10,
      };
    }

    // direction_final (26/11/2020, p.38 thresholds: 1->2 at 111.5mm, 2->3 at 591.5mm)
    if (L <= 111.5) {
      return {
        bands: [{ heightMm: 50, thcPosPct: 20 }],
        gapsBetween: [],
        gapToDi: Math.max(2, Math.round((L - tipOffsetMm - 50) * 10) / 10),
      };
    }
    if (L <= 591.5) {
      const brackets: [number, number][] = [
        [241.5, 50],
        [281.5, 90],
        [341.5, 130],
        [381.5, 170],
        [421.5, 210],
        [461.5, 250],
        [501.5, 290],
        [541.5, 330],
        [591.5, 380],
      ];
      const cc2 = brackets.find(([max]) => L <= max)?.[1] ?? 380;
      const rem = Math.max(4, L - tipOffsetMm - 50 - cc2);
      const g1 = Math.min(80, Math.round(rem * 0.5 * 10) / 10);
      return {
        bands: [
          { heightMm: 50, thcPosPct: 20 },
          { heightMm: cc2, thcPosPct: 50 },
        ],
        gapsBetween: [g1],
        gapToDi: Math.round((rem - g1) * 10) / 10,
      };
    }
    // 3 zones (L > 591.5)
    const cc1 = L > 1171.5 ? 130 : L > 1131.5 ? 90 : 50;
    const brackets3: [number, number, number][] = [
      [651.5, 170, 170],
      [691.5, 170, 210],
      [731.5, 210, 210],
      [771.5, 210, 250],
      [811.5, 250, 250],
      [851.5, 250, 290],
      [891.5, 290, 290],
      [931.5, 290, 330],
      [971.5, 330, 330],
      [1021.5, 330, 380],
      [1211.5, 380, 380],
    ];
    const match3 = brackets3.find(([max]) => L <= max) ?? [1211.5, 380, 380];
    const rem = Math.max(15, L - tipOffsetMm - cc1 - match3[1] - match3[2]);
    const g1 = Math.min(L > 1000 ? 115 : 80, Math.round(rem * 0.3 * 10) / 10);
    const g2 = Math.min(100, Math.round((rem - g1) * 0.5 * 10) / 10);
    return {
      bands: [
        { heightMm: cc1, thcPosPct: cc1 === 50 ? 20 : 11 },
        { heightMm: match3[1], thcPosPct: 50 },
        { heightMm: match3[2], thcPosPct: 50 },
      ],
      gapsBetween: [g1, g2],
      gapToDi: Math.round((rem - g1 - g2) * 10) / 10,
    };
  };

  const chosen = pickPolicyLayout(rulePolicy);
  const legacy = pickPolicyLayout('legacy_std');

  const simResult = simulateNozzleThermalBench({
    bodyLengthMm: L,
    setpointC,
    moldTempC: 20,
    heatingMode: 'multizone',
    supplier,
    toleranceProfile,
    rulePolicy,
    tipFamily: 'EASYTIP',
    bands: chosen.bands,
    tipOffsetMm,
    gapsBetweenMm: chosen.gapsBetween,
    gapToDiMm: chosen.gapToDi,
    bagueThermalBridge,
    gripacimGrease,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    includeDisparityWorstCase: true,
  });

  const legacyCostEur =
    Math.round(
      legacy.bands.reduce((acc, b) => acc + getBandSpec(b.heightMm).costEur, 0) * 100
    ) / 100;

  return {
    rulePolicy,
    bands: chosen.bands,
    tipOffsetMm,
    gapsBetweenMm: chosen.gapsBetween,
    gapToDiMm: chosen.gapToDi,
    zoneCount: chosen.bands.length,
    hardwareCostEur: simResult.totalHardwareCostEur,
    legacyCostEur,
    legacyZones: legacy.bands.length,
    savingEur: Math.round((legacyCostEur - simResult.totalHardwareCostEur) * 100) / 100,
    zoneSavedCount: Math.max(0, legacy.bands.length - chosen.bands.length),
    simResult,
  };
}
