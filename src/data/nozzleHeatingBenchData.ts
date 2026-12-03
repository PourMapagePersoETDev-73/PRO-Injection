export interface HeaterBandSpec {
  id: string;
  refCode: string;
  heightMm: number;
  costEur: number;
  powerW: number;
  stages: number;
  wPerMm: number;
  costPerMmEur: number;
  /** Empirical max spacing after H50 head collar (p.15 Acte 1, THC middle, ±20°C limit) */
  empiricalMaxGapAfterH50Mm: number;
  isNew2020?: boolean;
}

/** Catalogue colliers Zoppas Acier Buse B Ø37 mm (CR Runipsys Déc 2020, pages 4 & 36–37) */
export const ZOPPAS_B37_BANDS: HeaterBandSpec[] = [
  {
    id: 'cc50',
    refCode: 'R0304370',
    heightMm: 50,
    costEur: 16.0,
    powerW: 230,
    stages: 1,
    wPerMm: 4.6,
    costPerMmEur: 0.32,
    empiricalMaxGapAfterH50Mm: 145,
  },
  {
    id: 'cc90',
    refCode: 'R0304371',
    heightMm: 90,
    costEur: 17.9,
    powerW: 420,
    stages: 1,
    wPerMm: 4.67,
    costPerMmEur: 0.2,
    empiricalMaxGapAfterH50Mm: 160,
  },
  {
    id: 'cc130',
    refCode: 'R0304372',
    heightMm: 130,
    costEur: 19.6,
    powerW: 600,
    stages: 2,
    wPerMm: 4.62,
    costPerMmEur: 0.15,
    empiricalMaxGapAfterH50Mm: 150,
  },
  {
    id: 'cc170',
    refCode: 'R0304373',
    heightMm: 170,
    costEur: 21.1,
    powerW: 770,
    stages: 2,
    wPerMm: 4.53,
    costPerMmEur: 0.12,
    empiricalMaxGapAfterH50Mm: 160,
  },
  {
    id: 'cc210',
    refCode: 'R0304374',
    heightMm: 210,
    costEur: 23.6,
    powerW: 950,
    stages: 3,
    wPerMm: 4.52,
    costPerMmEur: 0.11,
    empiricalMaxGapAfterH50Mm: 140,
  },
  {
    id: 'cc250',
    refCode: 'R0304375',
    heightMm: 250,
    costEur: 25.5,
    powerW: 1150,
    stages: 3,
    wPerMm: 4.6,
    costPerMmEur: 0.1,
    empiricalMaxGapAfterH50Mm: 140,
  },
  {
    id: 'cc290',
    refCode: 'R0304376',
    heightMm: 290,
    costEur: 26.7,
    powerW: 1300,
    stages: 3,
    wPerMm: 4.48,
    costPerMmEur: 0.09,
    empiricalMaxGapAfterH50Mm: 140,
  },
  {
    id: 'cc330',
    refCode: 'R0304377',
    heightMm: 330,
    costEur: 31.0,
    powerW: 1500,
    stages: 4,
    wPerMm: 4.55,
    costPerMmEur: 0.09,
    empiricalMaxGapAfterH50Mm: 124,
  },
  {
    id: 'cc380',
    refCode: 'NEW-H380 (2020)',
    heightMm: 380,
    costEur: 39.0,
    powerW: 1725,
    stages: 4,
    wPerMm: 4.54,
    costPerMmEur: 0.1,
    empiricalMaxGapAfterH50Mm: 120,
    isNew2020: true,
  },
];

export interface NozzleLengthReference {
  id: string;
  zMm: number;
  bodyLengthColdMm: number;
  label: string;
  monoHeatupMin: number;
  multiHeatupMin: number;
}

export const BENCH_NOZZLE_STANDARDS: NozzleLengthReference[] = [
  {
    id: 'z156',
    zMm: 156,
    bodyLengthColdMm: 105.54,
    label: 'Z = 156 mm (L_CB = 105,5 mm)',
    monoHeatupMin: 15,
    multiHeatupMin: 14,
  },
  {
    id: 'z260',
    zMm: 260,
    bodyLengthColdMm: 208.22,
    label: 'Z = 260 mm (L_CB = 208,2 mm)',
    monoHeatupMin: 19,
    multiHeatupMin: 15,
  },
  {
    id: 'z520',
    zMm: 520,
    bodyLengthColdMm: 468.22,
    label: 'Z = 520 mm (L_CB = 468,2 mm)',
    monoHeatupMin: 37,
    multiHeatupMin: 15,
  },
  {
    id: 'z832',
    zMm: 832,
    bodyLengthColdMm: 780.22,
    label: 'Z = 832 mm (L_CB = 780,2 mm)',
    monoHeatupMin: 52,
    multiHeatupMin: 16,
  },
];

export interface BandConfigInput {
  heightMm: number;
  /** Position thermocouple en % depuis le côté embout/tête du collier (10..90%) */
  thcPosPct: number;
}

export interface BenchmarkTrialPreset {
  id: string;
  essaiCode: string;
  acte: 'Acte 1' | 'Acte 2' | 'Déploiement';
  title: string;
  zMm: number;
  bodyLengthMm: number;
  heatingMode: 'multizone' | 'monozone';
  supplier: 'zoppas' | 'acim';
  bands: BandConfigInput[];
  /** Gaps in mm: [tipOffset, ...betweenBands, lastBandToDI] */
  tipOffsetMm: number;
  gapsBetweenMm: number[];
  gapToDiMm: number;
  bagueThermalBridge: boolean;
  gripacimGrease: boolean;
  protectiveTube: boolean;
  horizontalMount: boolean;
  excessTape3M: boolean;
  measuredPeakC: number;
  measuredMinC: number;
  verdict: 'Conforme' | 'Limite' | 'Non conforme';
  observation: string;
}

/** Essais représentatifs issus des matrices Acte 1 (1–52), Acte 2 (53–127) & Déploiement p.27–47 */
export const BENCHMARK_TRIALS: BenchmarkTrialPreset[] = [
  {
    id: 'essai-13',
    essaiCode: 'Essai 13 · STD',
    acte: 'Acte 1',
    title: '156 Multi Standard (50 / 7 / 50)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 50, thcPosPct: 43 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [7],
    gapToDiMm: 4,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 266,
    measuredMinC: 244,
    verdict: 'Conforme',
    observation: 'Configuration historique suréquipée (2 zones pour 105,5 mm).',
  },
  {
    id: 'essai-15',
    essaiCode: 'Essai 15 · Nv Multi',
    acte: 'Acte 1',
    title: '156 Monozone Optimisé (CC50 seul · écart DI 74 mm)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [{ heightMm: 50, thcPosPct: 20 }],
    tipOffsetMm: 2,
    gapsBetweenMm: [],
    gapToDiMm: 54,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 271,
    measuredMinC: 248,
    verdict: 'Conforme',
    observation: 'Suppression complète de la zone 2 ! Gain 16 €/buse + 1 voie régulateur.',
  },
  {
    id: 'essai-58-cc90',
    essaiCode: 'Essai 58 · CC90 Tête',
    acte: 'Acte 2',
    title: '156 CC90 en tête (Acim Jouanin · alerte pic)',
    zMm: 156,
    bodyLengthMm: 105.54,
    heatingMode: 'multizone',
    supplier: 'acim',
    bands: [{ heightMm: 90, thcPosPct: 11 }],
    tipOffsetMm: 2,
    gapsBetweenMm: [],
    gapToDiMm: 14,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 303,
    measuredMinC: 250,
    verdict: 'Non conforme',
    observation: 'CC90 en tête génère un pic à ~295–303 °C (>275 °C) : proscrit près de la bague thermique.',
  },
  {
    id: 'essai-9-260',
    essaiCode: 'Essai 9 · STD 260',
    acte: 'Acte 1',
    title: '260 Multi Standard (50 / 30 / 130)',
    zMm: 260,
    bodyLengthMm: 208.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 25 },
      { heightMm: 130, thcPosPct: 50 },
    ],
    tipOffsetMm: 5,
    gapsBetweenMm: [30],
    gapToDiMm: 18,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 292,
    measuredMinC: 246,
    verdict: 'Limite',
    observation: 'Écart 30 mm trop faible : surchauffe à l’arrière du collier de tête (~275–292 °C).',
  },
  {
    id: 'nv-260-opt',
    essaiCode: 'Déploiement 260',
    acte: 'Déploiement',
    title: '260 Nouvelle Répartition (50 / 63 / 50 / 62)',
    zMm: 260,
    bodyLengthMm: 208.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 50, thcPosPct: 50 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [63],
    gapToDiMm: 62,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 270,
    measuredMinC: 241,
    verdict: 'Conforme',
    observation: 'Remplace le CC130 par un CC50 : profil parfaitement contenu dans 230–270 °C.',
  },
  {
    id: 'essai-17-520',
    essaiCode: 'Essai 17 · STD 520',
    acte: 'Acte 1',
    title: '520 Multi Standard 3 zones (50 / 40 / 170 / 40 / 170)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 170, thcPosPct: 44 },
      { heightMm: 170, thcPosPct: 62 },
    ],
    tipOffsetMm: 10,
    gapsBetweenMm: [40, 40],
    gapToDiMm: 18,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 268,
    measuredMinC: 242,
    verdict: 'Conforme',
    observation: 'Standard 3 zones : homogène mais coûteux (58,2 € colliers + 3 voies régul).',
  },
  {
    id: 'nv-520-opt',
    essaiCode: 'Déploiement 520',
    acte: 'Déploiement',
    title: '520 Nouvelle Répartition 2 zones (50 / 73 / 290 / 72)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 290, thcPosPct: 50 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [73],
    gapToDiMm: 72,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 260,
    measuredMinC: 237,
    verdict: 'Conforme',
    observation: 'Suppression 1 zone complète (-18,6 à -21,7 €/buse) ! Conforme ±20 °C.',
  },
  {
    id: 'essai-75-520-150',
    essaiCode: 'Essai 75 / 29 · Limite',
    acte: 'Acte 2',
    title: '520 Espacement excessif 150–177 mm (chute <220 °C)',
    zMm: 520,
    bodyLengthMm: 468.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 210, thcPosPct: 29 },
    ],
    tipOffsetMm: 2,
    gapsBetweenMm: [50],
    gapToDiMm: 177,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 268,
    measuredMinC: 214,
    verdict: 'Non conforme',
    observation: 'Écart vers DI = 177 mm (>120 mm max) : chute brutale sous 215 °C (figeage résine).',
  },
  {
    id: 'essai-33-832',
    essaiCode: 'Essai 33 · STD 832',
    acte: 'Acte 1',
    title: '832 Multi Standard (50 / 30 / 330 / 30 / 330 / 30)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 330, thcPosPct: 50 },
      { heightMm: 330, thcPosPct: 46 },
    ],
    tipOffsetMm: 5,
    gapsBetweenMm: [30, 30],
    gapToDiMm: 30,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 267,
    measuredMinC: 233,
    verdict: 'Conforme',
    observation: '3 zones serrées à 30 mm (78 € de colliers).',
  },
  {
    id: 'nv-832-opt',
    essaiCode: 'Déploiement 832',
    acte: 'Déploiement',
    title: '832 Nouvelle Répartition (50 / 77 / 250 / 85 / 250 / 85)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 250, thcPosPct: 50 },
      { heightMm: 250, thcPosPct: 50 },
    ],
    tipOffsetMm: 10,
    gapsBetweenMm: [77, 85],
    gapToDiMm: 85,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 266,
    measuredMinC: 231,
    verdict: 'Conforme',
    observation: 'Descente CC330→CC250 (-11 €/buse), écarts 77/85/85 mm validés à ±20 °C.',
  },
  {
    id: 'essai-113-832-fail',
    essaiCode: 'Essai 113 · 2 Zones 832',
    acte: 'Acte 2',
    title: '832 en 2 zones seulement (50 / 100 / 330 / 319)',
    zMm: 832,
    bodyLengthMm: 780.22,
    heatingMode: 'multizone',
    supplier: 'zoppas',
    bands: [
      { heightMm: 50, thcPosPct: 20 },
      { heightMm: 330, thcPosPct: 48 },
    ],
    tipOffsetMm: 10,
    gapsBetweenMm: [100],
    gapToDiMm: 319,
    bagueThermalBridge: false,
    gripacimGrease: true,
    protectiveTube: true,
    horizontalMount: true,
    excessTape3M: false,
    measuredPeakC: 274,
    measuredMinC: 118,
    verdict: 'Non conforme',
    observation: 'Écart 319 mm vers DI catastrophique : chute à 118 °C au milieu du gap !',
  },
];

/**
 * Tableau officiel Déploiement Page 38 (Actuel vs Nouvelle Répartition Direction 26/11/2020)
 * Volume 2019 Buse B Multizone : 1410 Easytip + 389 Techtip = 1799 buses
 */
export interface DeploymentBracketRow {
  id: string;
  oldMinMm: number;
  oldMaxMm: number;
  oldCc1: number;
  oldCc2: number;
  oldCc3: number;
  oldZones: number;
  oldNbEasy: number;
  oldNbTech: number;
  oldCostEur: number;
  newMinMm: number;
  newMaxMm: number;
  newCc1: number;
  newCc2: number;
  newCc3: number;
  newZones: number;
  newNbEasy: number;
  newNbTech: number;
  newCostEur: number;
  highlightNote?: string;
}

export const DEPLOYMENT_MATRIX_P38: DeploymentBracketRow[] = [
  { id: 'b01', oldMinMm: 46, oldMaxMm: 92.15, oldCc1: 50, oldCc2: 0, oldCc3: 0, oldZones: 1, oldNbEasy: 25, oldNbTech: 11, oldCostEur: 816.4, newMinMm: 46, newMaxMm: 111.5, newCc1: 50, newCc2: 0, newCc3: 0, newZones: 1, newNbEasy: 65, newNbTech: 23, newCostEur: 1993.2, highlightNote: 'Passage 1→2 zones décalé à 111,5 mm' },
  { id: 'b02', oldMinMm: 92.15, oldMaxMm: 102.5, oldCc1: 90, oldCc2: 0, oldCc3: 0, oldZones: 1, oldNbEasy: 16, oldNbTech: 7, oldCostEur: 564.65, newMinMm: 111.5, newMaxMm: 241.5, newCc1: 50, newCc2: 50, newCc3: 0, newZones: 2, newNbEasy: 517, newNbTech: 228, newCostEur: 33749.5, highlightNote: 'H90 supprimé en tête + CC50+50 couvre jusqu’à 241,5 mm' },
  { id: 'b03', oldMinMm: 102.5, oldMaxMm: 142.5, oldCc1: 50, oldCc2: 50, oldCc3: 0, oldZones: 2, oldNbEasy: 120, oldNbTech: 50, oldCostEur: 7701, newMinMm: 241.5, newMaxMm: 281.5, newCc1: 50, newCc2: 90, newCc3: 0, newZones: 2, newNbEasy: 152, newNbTech: 15, newCostEur: 7882.4 },
  { id: 'b04', oldMinMm: 142.5, oldMaxMm: 182.5, oldCc1: 50, oldCc2: 90, oldCc3: 0, oldZones: 2, oldNbEasy: 150, oldNbTech: 65, oldCostEur: 10148, newMinMm: 281.5, newMaxMm: 341.5, newCc1: 50, newCc2: 130, newCc3: 0, newZones: 2, newNbEasy: 177, newNbTech: 39, newCostEur: 10562.4 },
  { id: 'b05', oldMinMm: 182.5, oldMaxMm: 222.5, oldCc1: 50, oldCc2: 130, oldCc3: 0, oldZones: 2, oldNbEasy: 185, oldNbTech: 100, oldCostEur: 13936.5, newMinMm: 341.5, newMaxMm: 381.5, newCc1: 50, newCc2: 170, newCc3: 0, newZones: 2, newNbEasy: 97, newNbTech: 8, newCostEur: 5292 },
  { id: 'b06', oldMinMm: 222.5, oldMaxMm: 262.5, oldCc1: 50, oldCc2: 170, oldCc3: 0, oldZones: 2, oldNbEasy: 177, oldNbTech: 29, oldCostEur: 10382.4, newMinMm: 381.5, newMaxMm: 421.5, newCc1: 50, newCc2: 210, newCc3: 0, newZones: 2, newNbEasy: 110, newNbTech: 27, newCostEur: 7247.3 },
  { id: 'b07', oldMinMm: 262.5, oldMaxMm: 302.5, oldCc1: 50, oldCc2: 210, oldCc3: 0, oldZones: 2, oldNbEasy: 132, oldNbTech: 8, oldCostEur: 7406, newMinMm: 421.5, newMaxMm: 461.5, newCc1: 50, newCc2: 250, newCc3: 0, newZones: 2, newNbEasy: 58, newNbTech: 8, newCostEur: 3616.8, highlightNote: 'Économie 1 zone entière (421,5→461,5 mm)' },
  { id: 'b08', oldMinMm: 302.5, oldMaxMm: 342.5, oldCc1: 50, oldCc2: 250, oldCc3: 0, oldZones: 2, oldNbEasy: 108, oldNbTech: 35, oldCostEur: 7836.4, newMinMm: 461.5, newMaxMm: 501.5, newCc1: 50, newCc2: 290, newCc3: 0, newZones: 2, newNbEasy: 39, newNbTech: 3, newCostEur: 2352, highlightNote: 'Économie 1 zone entière (461,5→501,5 mm)' },
  { id: 'b09', oldMinMm: 342.5, oldMaxMm: 382.5, oldCc1: 50, oldCc2: 290, oldCc3: 0, oldZones: 2, oldNbEasy: 99, oldNbTech: 8, oldCostEur: 5992, newMinMm: 501.5, newMaxMm: 541.5, newCc1: 50, newCc2: 330, newCc3: 0, newZones: 2, newNbEasy: 40, newNbTech: 8, newCostEur: 2894.4, highlightNote: 'Économie 1 zone entière (501,5→541,5 mm)' },
  { id: 'b10', oldMinMm: 382.5, oldMaxMm: 422.5, oldCc1: 50, oldCc2: 290, oldCc3: 0, oldZones: 2, oldNbEasy: 108, oldNbTech: 27, oldCostEur: 7560, newMinMm: 541.5, newMaxMm: 591.5, newCc1: 50, newCc2: 380, newCc3: 0, newZones: 2, newNbEasy: 50, newNbTech: 14, newCostEur: 4371.2, highlightNote: 'Nouveau CC380 · Suppression zone 3 jusqu’à 591,5 mm !' },
  { id: 'b11', oldMinMm: 422.5, oldMaxMm: 475, oldCc1: 50, oldCc2: 170, oldCc3: 170, oldZones: 3, oldNbEasy: 72, oldNbTech: 10, oldCostEur: 6408.3, newMinMm: 591.5, newMaxMm: 651.5, newCc1: 50, newCc2: 170, newCc3: 170, newZones: 3, newNbEasy: 26, newNbTech: 16, newCostEur: 3282.3 },
  { id: 'b12', oldMinMm: 475, oldMaxMm: 555, oldCc1: 50, oldCc2: 210, oldCc3: 210, oldZones: 3, oldNbEasy: 73, oldNbTech: 15, oldCostEur: 7317.2, newMinMm: 651.5, newMaxMm: 691.5, newCc1: 50, newCc2: 170, newCc3: 210, newZones: 3, newNbEasy: 24, newNbTech: 0, newCostEur: 1935.6 },
  { id: 'b13', oldMinMm: 555, oldMaxMm: 635, oldCc1: 50, oldCc2: 250, oldCc3: 250, oldZones: 3, oldNbEasy: 62, oldNbTech: 18, oldCostEur: 6956, newMinMm: 691.5, newMaxMm: 731.5, newCc1: 50, newCc2: 210, newCc3: 210, newZones: 3, newNbEasy: 26, newNbTech: 0, newCostEur: 2161.9 },
  { id: 'b14', oldMinMm: 635, oldMaxMm: 715, oldCc1: 50, oldCc2: 290, oldCc3: 290, oldZones: 3, oldNbEasy: 51, oldNbTech: 6, oldCostEur: 5092.95, newMinMm: 731.5, newMaxMm: 771.5, newCc1: 50, newCc2: 210, newCc3: 250, newZones: 3, newNbEasy: 14, newNbTech: 0, newCostEur: 1190.7 },
  { id: 'b15', oldMinMm: 715, oldMaxMm: 855, oldCc1: 50, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 22, oldNbTech: 0, oldCostEur: 2154.9, newMinMm: 771.5, newMaxMm: 811.5, newCc1: 50, newCc2: 250, newCc3: 250, newZones: 3, newNbEasy: 3, newNbTech: 0, newCostEur: 260.85 },
  { id: 'b16', oldMinMm: 855, oldMaxMm: 898, oldCc1: 90, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 0, oldNbTech: 0, oldCostEur: 0, newMinMm: 811.5, newMaxMm: 851.5, newCc1: 50, newCc2: 250, newCc3: 290, newZones: 3, newNbEasy: 2, newNbTech: 0, newCostEur: 176.3 },
  { id: 'b17', oldMinMm: 898, oldMaxMm: 938, oldCc1: 130, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 4, oldNbTech: 0, oldCostEur: 406.2, newMinMm: 851.5, newMaxMm: 891.5, newCc1: 50, newCc2: 290, newCc3: 290, newZones: 3, newNbEasy: 0, newNbTech: 0, newCostEur: 0 },
  { id: 'b18', oldMinMm: 938, oldMaxMm: 978, oldCc1: 170, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 3, oldNbTech: 0, oldCostEur: 309.15, newMinMm: 891.5, newMaxMm: 931.5, newCc1: 50, newCc2: 290, newCc3: 330, newZones: 3, newNbEasy: 4, newNbTech: 0, newCostEur: 374.6 },
  { id: 'b19', oldMinMm: 978, oldMaxMm: 1018, oldCc1: 210, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 2, oldNbTech: 0, oldCostEur: 211.1, newMinMm: 931.5, newMaxMm: 971.5, newCc1: 50, newCc2: 330, newCc3: 330, newZones: 3, newNbEasy: 3, newNbTech: 0, newCostEur: 293.85 },
  { id: 'b20', oldMinMm: 1018, oldMaxMm: 1200, oldCc1: 250, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 1, oldNbTech: 0, oldCostEur: 107.45, newMinMm: 971.5, newMaxMm: 1021.5, newCc1: 50, newCc2: 330, newCc3: 380, newZones: 3, newNbEasy: 2, newNbTech: 0, newCostEur: 211.9 },
  { id: 'b21', oldMinMm: 1200, oldMaxMm: 1211.5, oldCc1: 250, oldCc2: 330, oldCc3: 330, oldZones: 3, oldNbEasy: 0, oldNbTech: 0, oldCostEur: 0, newMinMm: 1021.5, newMaxMm: 1131.5, newCc1: 50, newCc2: 380, newCc3: 380, newZones: 3, newNbEasy: 1, newNbTech: 0, newCostEur: 113.95 },
];

export const OFFICIAL_2019_SUMMARY = {
  totalNozzles: 1799,
  easyCount: 1410,
  techCount: 389,
  oldTotalCostEur: 101305.6,
  newTotalCostEur: 89962.15,
  annualSavingEur: 11343.45,
  oldZone1To2Mm: 102.5,
  newZone1To2Mm: 111.5,
  oldZone2To3Mm: 422.5,
  newZone2To3Mm: 591.5,
};

export interface ResinFlowSpec {
  id: 'pp_pe' | 'abs_ps' | 'pa66' | 'pc';
  label: string;
  meltDensityGcm3: number;
  cpJPerGK: number;
  typicalSetpointC: number;
  shearHeatFactor: number;
  description: string;
}

export const RESIN_FLOW_PROFILES: ResinFlowSpec[] = [
  {
    id: 'pp_pe',
    label: 'PP / PE (Easytip)',
    meltDensityGcm3: 0.76,
    cpJPerGK: 2.45,
    typicalSetpointC: 230,
    shearHeatFactor: 0.55,
    description: 'Forte capacité calorifique Cp (~2,45 J/g·K) : fort effet caloporteur dans les espacements.',
  },
  {
    id: 'abs_ps',
    label: 'ABS / PS (Easytip)',
    meltDensityGcm3: 0.94,
    cpJPerGK: 1.95,
    typicalSetpointC: 245,
    shearHeatFactor: 0.85,
    description: 'Viscosité moyenne, bon équilibre advection / échauffement par cisaillement.',
  },
  {
    id: 'pa66',
    label: 'PA66 (Techtip)',
    meltDensityGcm3: 0.98,
    cpJPerGK: 2.35,
    typicalSetpointC: 285,
    shearHeatFactor: 1.15,
    description: 'Fenêtre fusion étroite : sensible aux points froids (<250 °C) en phase de pause cycle.',
  },
  {
    id: 'pc',
    label: 'PC / PMMA (Techtip)',
    meltDensityGcm3: 1.04,
    cpJPerGK: 1.85,
    typicalSetpointC: 300,
    shearHeatFactor: 1.5,
    description: 'Très visqueux : cisaillement notable en tête, sensible aux pics >320 °C (dégradation).',
  },
];

export interface ProtocolStationSet {
  zMm: number;
  bodyLengthMonoMm: number;
  bodyLengthMultiMm: number;
  /** Cotes mesurées depuis l'extrémité avant (mm), issues de Protocole1-PositionsTHC */
  monoStationsMm: number[];
  multiStationsMm: number[];
  /** Indices de trous utilisés pour la régulation standard (vert sur Protocole1) */
  monoRegulatedXMm: number[];
  multiRegulatedXMm: number[];
  /** Référence Access BDD : X1TC=-21, X2TC, X3TC */
  accessBaselineDesc: string;
}

export const PROTOCOL_CBMOX_DRILLINGS: ProtocolStationSet[] = [
  {
    zMm: 156,
    bodyLengthMonoMm: 107,
    bodyLengthMultiMm: 106.07,
    monoStationsMm: [23, 45, 53, 83, 95],
    multiStationsMm: [21, 23, 45, 53, 83, 113.07],
    monoRegulatedXMm: [95],
    multiRegulatedXMm: [21, 45],
    accessBaselineDesc: 'L102,5 : CC1 50 (X1=-21) + CC2 50 (X2=45)',
  },
  {
    zMm: 260,
    bodyLengthMonoMm: 209.79,
    bodyLengthMultiMm: 209.79,
    monoStationsMm: [30, 67, 85, 97, 127, 157, 187, 197.79],
    multiStationsMm: [21, 37, 67, 85, 97, 127, 157, 187, 216.79],
    monoRegulatedXMm: [197.79],
    multiRegulatedXMm: [21, 85],
    accessBaselineDesc: 'L182,5–222,5 : CC1 50 (X1=-21) + CC2 130/170 (X2=85/105)',
  },
  {
    zMm: 520,
    bodyLengthMonoMm: 469.07,
    bodyLengthMultiMm: 469.07,
    monoStationsMm: [27, 77, 100, 127, 170, 227, 277, 302, 327, 377, 427, 457.07],
    multiStationsMm: [21, 27, 77, 105, 127, 177, 227, 277, 302, 327, 377, 427, 476.07],
    monoRegulatedXMm: [457.07],
    multiRegulatedXMm: [21, 105, 302],
    accessBaselineDesc: 'L475 : CC1 50 (X1=-21) + CC2 210 (X2=125) + CC3 210 (X3=355)',
  },
  {
    zMm: 832,
    bodyLengthMonoMm: 780.22,
    bodyLengthMultiMm: 780.22,
    monoStationsMm: [30, 89, 139, 180, 189, 239, 289, 339, 389, 439, 489, 539, 555, 589, 639, 689, 745, 768.22],
    multiStationsMm: [21, 39, 89, 139, 180, 189, 239, 289, 339, 389, 439, 489, 539, 555, 589, 639, 689, 739, 787.22],
    monoRegulatedXMm: [768.22],
    multiRegulatedXMm: [21, 180, 555],
    accessBaselineDesc: 'L715–855 : CC1 50 (X1=-21) + CC2 330 (X2=180) + CC3 330 (X3=555)',
  },
];

