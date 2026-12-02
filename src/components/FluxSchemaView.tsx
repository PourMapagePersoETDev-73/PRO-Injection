import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  Edit3,
  ExternalLink,
  Gauge,
  GitBranch,
  Layers,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Table2,
} from 'lucide-react';
import {
  computeEnterpriseTwin,
  computeStudyCrossAnalysis,
  DEFAULT_ENTERPRISE_TWIN_INPUT,
  DEFAULT_FLUX_EDGES,
  DEFAULT_FLUX_NODES,
  FLUX_LANES,
  FLUX_SCENARIOS,
  RPROJECT_SCREEN_MAPS,
  VALIDATION_LOOPS,
  type BeOfficeId,
  type ClientDestinationId,
  type DiClassId,
  type EnterpriseTwinInput,
  type EnterpriseTwinNodeLoad,
  type FluxNode,
  type FluxScenarioId,
  type StudyCrossInput,
} from '../data/defaultFluxSchema';
import type { OpsProjectCard, OpsWorkspaceState } from '../types/app';
import { exportFluxSchemaToPptx } from '../utils/exportFluxPptx';

const STORAGE_KEY_FLUX_NODES = 'runipsys_flux_schema_nodes_v2';

const STAGE_HEADERS = [
  '1. Commande',
  '2. Tri BE',
  '3. Étude BE',
  '4. Clients',
  '5. Pré-Nomencl. & Achat',
  '6. Pôle Lancement',
  '7. Montage',
  '8. Expédition → Client',
];

interface NodeRectPx {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FluxSchemaViewProps {
  opsState: OpsWorkspaceState;
  selectedProjectId: string;
  onSelectProjectId: (projectId: string) => void;
  onNavigateHubTab: (tab: 'board' | 'milestones' | 'twin' | 'logistics' | 'kpis') => void;
}

function inferDiClassFromProject(proj: OpsProjectCard): DiClassId {
  if (proj.productFamily === 'bi_material') return 'BIMAT';
  if (proj.productFamily === 'stepflow' || proj.productFamily === 'lateral_nozzle') return 'CL3';
  if (proj.nozzleCount >= 6) return 'CL2';
  return 'CL1';
}

function getNodeLiveBadge(
  nodeId: string,
  proj: OpsProjectCard | undefined,
  opsState: OpsWorkspaceState
): { text: string; tone: 'ok' | 'warn' | 'idle' } | null {
  if (!proj) return null;
  if (nodeId === 'cmd-eu' || nodeId === 'cmd-cn') {
    return proj.dataFlow.quoteStatus === 'approved'
      ? { text: 'Cde OK', tone: 'ok' }
      : { text: 'Offre', tone: 'warn' };
  }
  if (nodeId === 'resp-be' || nodeId === 'be-fr' || nodeId === 'be-cn') {
    return proj.dataFlow.studyStatus === 'done'
      ? { text: 'Étude OK', tone: 'ok' }
      : { text: 'En étude', tone: 'warn' };
  }
  if (nodeId === 'client-loop') {
    if (proj.dataFlow.cadStatus === 'released') return { text: 'Validé', tone: 'ok' };
    if (proj.dataFlow.cadStatus === 'review') return { text: 'Att. retour', tone: 'warn' };
    return { text: 'Ind 0', tone: 'idle' };
  }
  if (nodeId === 'prenomencl' || nodeId === 'achats-fourn') {
    const lowStock = opsState.stock.filter((s) => s.qty <= s.minQty).length;
    if (proj.dataFlow.bomStatus === 'released') {
      return lowStock > 0
        ? { text: `${lowStock} manquants`, tone: 'warn' }
        : { text: 'BOM OK', tone: 'ok' };
    }
    return { text: 'Prélancement', tone: 'idle' };
  }
  if (nodeId === 'pole-lancement') {
    return proj.columnId === 'col-mfg' || proj.columnId === 'col-asm' || proj.columnId === 'col-deliv'
      ? { text: 'Lancé', tone: 'ok' }
      : { text: 'Pré-lancement', tone: 'warn' };
  }
  if (nodeId === 'montage-eu' || nodeId === 'montage-suzhou') {
    const projParts = opsState.parts.filter((pt) => pt.projectId === proj.id);
    if (projParts.length === 0) return { text: `${opsState.parts.length} pcs`, tone: 'idle' };
    const ready = projParts.filter(
      (pt) => pt.stage === 'ready_assembly' || pt.stage === 'assembled'
    ).length;
    return ready === projParts.length
      ? { text: 'Prêt', tone: 'ok' }
      : { text: `${ready}/${projParts.length} pcs`, tone: 'warn' };
  }
  if (nodeId === 'expe-chine' || nodeId === 'expe-client') {
    if (proj.dataFlow.deliveryStatus === 'delivered') return { text: 'Livré', tone: 'ok' };
    if (proj.dataFlow.deliveryStatus === 'shipped') return { text: 'En transit', tone: 'warn' };
    return { text: proj.dueDate, tone: 'idle' };
  }
  return null;
}

export function FluxSchemaView({
  opsState,
  selectedProjectId,
  onSelectProjectId,
  onNavigateHubTab,
}: FluxSchemaViewProps) {
  const [nodes, setNodes] = useState<FluxNode[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_FLUX_NODES);
      if (raw) {
        const parsed = JSON.parse(raw) as FluxNode[];
        if (Array.isArray(parsed) && parsed.length === DEFAULT_FLUX_NODES.length) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_FLUX_NODES;
  });

  const [activeScenario, setActiveScenario] = useState<FluxScenarioId>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('resp-be');
  const [selectedLoopId, setSelectedLoopId] = useState<string>('b3');
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  // Jumeau Numérique de l'Entreprise (Le Flux) — 7 Interactive Sliders
  const [enterpriseInput, setEnterpriseInput] = useState<EnterpriseTwinInput>(
    DEFAULT_ENTERPRISE_TWIN_INPUT
  );
  const enterpriseResult = useMemo(
    () => computeEnterpriseTwin(enterpriseInput),
    [enterpriseInput]
  );

  // Connected Digital Twin Study Time Cross-Analysis State
  const connectedProject = useMemo(
    () => opsState.projects.find((p) => p.id === selectedProjectId) ?? opsState.projects[0],
    [opsState.projects, selectedProjectId]
  );

  const [studyInput, setStudyInput] = useState<StudyCrossInput>(() => ({
    nozzleCount: connectedProject?.nozzleCount ?? 8,
    diClass: connectedProject ? inferDiClassFromProject(connectedProject) : 'CL2',
    beOffice: 'BE_FR',
    clientIterations: 1,
    scenario: 'china_suzhou',
    destination: 'Portugal',
    earlyPreBom: true,
  }));

  // Sync studyInput when user selects a different live project from the Digital Twin
  const handlePickProject = (nextProjId: string) => {
    onSelectProjectId(nextProjId);
    const p = opsState.projects.find((item) => item.id === nextProjId);
    if (!p) return;
    setStudyInput((prev) => ({
      ...prev,
      nozzleCount: p.nozzleCount,
      diClass: inferDiClassFromProject(p),
      clientIterations: p.dataFlow.cadStatus === 'released' ? 1 : p.dataFlow.cadStatus === 'review' ? 2 : 1,
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FLUX_NODES, JSON.stringify(nodes));
    } catch {
      // ignore
    }
  }, [nodes]);

  const studyResult = useMemo(() => computeStudyCrossAnalysis(studyInput), [studyInput]);

  // Live Digital Twin Summary Metrics
  const twinSummary = useMemo(() => {
    const lowStockAlerts = opsState.stock.filter((s) => s.qty <= s.minQty).length;
    const activeShipments = opsState.shipments.filter((s) => s.status !== 'delivered').length;
    const allMiles = opsState.projects.flatMap((p) => p.milestones);
    const lateMiles = allMiles.filter((m) => m.status === 'late').length;
    const otdPct = allMiles.length
      ? Math.max(0, 100 - (lateMiles / allMiles.length) * 100)
      : 100;
    const partsInCnc = opsState.parts.filter(
      (pt) => pt.stage !== 'assembled'
    ).length;
    const beProjects = opsState.projects.filter(
      (p) => p.columnId === 'col-quote' || p.columnId === 'col-study' || p.columnId === 'col-cad'
    ).length;
    return {
      activeProjects: opsState.projects.length,
      beProjects,
      partsInShop: opsState.parts.length,
      partsInCnc,
      lowStockAlerts,
      activeShipments,
      otdPct,
    };
  }, [opsState]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0],
    [nodes, selectedNodeId]
  );

  const selectedLoop = useMemo(
    () => VALIDATION_LOOPS.find((l) => l.id === selectedLoopId) ?? VALIDATION_LOOPS[0],
    [selectedLoopId]
  );

  const handleUpdateSelectedNode = (patch: Partial<FluxNode>) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      prev.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n))
    );
  };

  const handleResetSchema = () => {
    setNodes(DEFAULT_FLUX_NODES);
    setActiveScenario('all');
    setSelectedNodeId('resp-be');
    setEnterpriseInput(DEFAULT_ENTERPRISE_TWIN_INPUT);
    setExportMessage('Schéma, curseurs du Jumeau Entreprise et boucles réinitialisés.');
    window.setTimeout(() => setExportMessage(null), 3000);
  };

  const handleExportPptx = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const scenarioLabel =
        activeScenario === 'all'
          ? 'Tous les flux Europe & Chine'
          : FLUX_SCENARIOS.find((s) => s.id === activeScenario)?.label ?? 'Global';
      const selectedProjectLabel = connectedProject
        ? `${connectedProject.refCode} · ${connectedProject.title}`
        : 'Simulation Standard';
      await exportFluxSchemaToPptx({
        lanes: FLUX_LANES,
        nodes,
        edges: DEFAULT_FLUX_EDGES,
        validationLoops: VALIDATION_LOOPS,
        scenarios: FLUX_SCENARIOS,
        screenMaps: RPROJECT_SCREEN_MAPS,
        activeScenarioLabel: scenarioLabel,
        selectedProjectLabel,
        studyInput,
        studyResult,
        enterpriseTwin: {
          input: enterpriseInput,
          result: enterpriseResult,
        },
        twinSummary: {
          activeProjects: twinSummary.activeProjects,
          partsInShop: twinSummary.partsInShop,
          lowStockAlerts: twinSummary.lowStockAlerts,
          activeShipments: twinSummary.activeShipments,
          otdPct: twinSummary.otdPct,
        },
      });
      setExportMessage(
        'PowerPoint expert (5 diapositives 100 % modifiables avec Jumeau Entreprise & graphique BE) téléchargé.'
      );
      window.setTimeout(() => setExportMessage(null), 5000);
    } finally {
      setIsExporting(false);
    }
  };

  // SVG Layout geometry (1340 x 696)
  const svgW = 1340;
  const laneLabelX = 12;
  const laneLabelW = 152;
  const canvasX = 176;
  const colW = 132;
  const colStep = 144;
  const laneHeights = [108, 108, 76, 108, 108, 108];
  const laneGap = 8;

  const { laneTops, svgH, nodeRects } = useMemo(() => {
    const tops: number[] = [];
    let yCur = 42;
    FLUX_LANES.forEach((_, idx) => {
      tops.push(yCur);
      yCur += (laneHeights[idx] ?? 108) + laneGap;
    });

    const rects: Record<string, NodeRectPx> = {};
    nodes.forEach((node) => {
      const laneIdx = FLUX_LANES.findIndex((l) => l.id === node.laneId);
      if (laneIdx === -1) return;
      const ly = tops[laneIdx];
      const lh = laneHeights[laneIdx] ?? 108;

      const siblings = nodes.filter(
        (n) => n.laneId === node.laneId && n.col === node.col
      );
      const hasTwo =
        siblings.length > 1 ||
        nodes.some((n) => n.laneId === node.laneId && (n.rowOffset ?? 0) > 0);

      const x = canvasX + node.col * colStep;
      const w = colW;
      const padY = 6;
      let y = ly + padY;
      let h = lh - padY * 2;

      if (hasTwo && siblings.length > 1) {
        const subH = (lh - padY * 3) / 2;
        y = ly + padY + (node.rowOffset ?? 0) * (subH + padY);
        h = subH;
      } else if (hasTwo && lh > 90) {
        h = Math.round(lh * 0.72);
        y = Math.round(ly + (lh - h) / 2);
      }

      rects[node.id] = { x, y, w, h };
    });

    return { laneTops: tops, svgH: yCur + 8, nodeRects: rects };
  }, [nodes]);

  const nodeLoadById = useMemo(() => {
    const map: Record<EnterpriseTwinNodeLoad['id'], EnterpriseTwinNodeLoad> = {
      tier2: enterpriseResult.nodeLoads[0],
      tier1: enterpriseResult.nodeLoads[1],
      be: enterpriseResult.nodeLoads[2],
      client_loop: enterpriseResult.nodeLoads[3],
      suzhou: enterpriseResult.nodeLoads[4],
      europe_shop: enterpriseResult.nodeLoads[5],
      logistics: enterpriseResult.nodeLoads[6],
    };
    return map;
  }, [enterpriseResult]);

  const pointMatrixCols = [2, 4, 8, 16, 24];

  const statusColors = (status: EnterpriseTwinNodeLoad['status']) =>
    status === 'sature'
      ? { bg: '#FEE2E2', stroke: '#DC2626', text: '#991B1B', badge: 'SATURÉ' }
      : status === 'tendu'
      ? { bg: '#FEF3C7', stroke: '#D97706', text: '#92400E', badge: 'TENDU' }
      : { bg: '#DCFCE7', stroke: '#059669', text: '#065F46', badge: 'FLUIDE' };

  return (
    <div className="space-y-6">
      {/* ENTERPRISE DIGITAL TWIN HEADER & PPTX EXPORT BAR */}
      <div className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-sky-700" />
              <h2 className="text-base sm:text-lg font-extrabold text-slate-950">
                Jumeau Numérique de l’Entreprise (Le Flux) : Supply Chain, Suivi BE &amp; KPI Live
              </h2>
            </div>
            <p className="text-xs text-slate-600 max-w-4xl">
              Pilotez le flux global RUNIPSYS (Rang 2 ↔ Rang 1 ↔ BE/Prod FR &amp; Suzhou ↔ Mouliste ↔ OEM) avec 7 curseurs temps réel, détection automatique de goulot, 12 KPI R-Project et export PowerPoint 5 diapositives.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPptx}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-sky-400" />
              <span>
                {isExporting
                  ? 'Génération PPTX (5 slides)...'
                  : 'Exporter PowerPoint (.pptx modifiable · 5 slides)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleResetSchema}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          </div>
        </div>

        {/* Connected Live Project & Workshop Telemetry Strip */}
        <div className="pt-3 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
            <label className="text-xs font-bold text-slate-800 whitespace-nowrap">
              Affaire active (R-Project) :
            </label>
            <select
              value={connectedProject?.id ?? ''}
              onChange={(e) => handlePickProject(e.target.value)}
              className="flex-1 min-w-[220px] px-3 py-1.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg"
            >
              {opsState.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.refCode} · {p.title} ({p.nozzleCount} pts · {p.client})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">En étude BE</div>
              <div className="font-mono font-extrabold text-indigo-700 tabular-nums">
                {twinSummary.beProjects}/{twinSummary.activeProjects} aff.
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">Pièces atelier</div>
              <div className="font-mono font-extrabold text-sky-700 tabular-nums">
                {twinSummary.partsInCnc} / {twinSummary.partsInShop} pcs
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">Stock &amp; Appro</div>
              <div
                className={`font-mono font-extrabold tabular-nums ${
                  twinSummary.lowStockAlerts > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {twinSummary.lowStockAlerts} alerte{twinSummary.lowStockAlerts > 1 ? 's' : ''}
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">Transports</div>
              <div className="font-mono font-extrabold text-teal-700 tabular-nums">
                {twinSummary.activeShipments} en cours
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-semibold text-slate-500">OTD Réel</div>
              <div className="font-mono font-extrabold text-emerald-700 tabular-nums">
                {twinSummary.otdPct.toFixed(0)} %
              </div>
            </div>
          </div>
        </div>
      </div>

      {exportMessage && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* SECTION A1: JUMEAU NUMÉRIQUE DE L'ENTREPRISE — CURSEURS DE SIMULATION & KPI LIVE */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-700" />
              1. Simulateur Jumeau Entreprise (7 Curseurs Temps Réel) &amp; Cockpit KPI R-Project
            </h3>
            <p className="text-xs text-slate-600">
              Déplacez les curseurs pour simuler la charge BE France/Chine, la saturation Suzhou vs FR/PT, l’impact de la Prénomenclature anticipée et le goulot d’étranglement sur le dessin ci-dessous.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEnterpriseInput(DEFAULT_ENTERPRISE_TWIN_INPUT)}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer"
            >
              Nominal (165 pts)
            </button>
            <button
              type="button"
              onClick={() =>
                setEnterpriseInput({
                  ...DEFAULT_ENTERPRISE_TWIN_INPUT,
                  ordersPointsPerMonth: 265,
                  avgClientIndices: 2.0,
                  earlyPreBomPct: 55,
                  supplierServicePct: 82,
                })
              }
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 cursor-pointer"
            >
              Pic Charge (265 pts)
            </button>
            <button
              type="button"
              onClick={() =>
                setEnterpriseInput({
                  ...DEFAULT_ENTERPRISE_TWIN_INPUT,
                  ordersPointsPerMonth: 210,
                  chinaSharePct: 80,
                  beEngineersCount: 6,
                  earlyPreBomPct: 90,
                  workshopCapacityPct: 110,
                })
              }
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 cursor-pointer"
            >
              Urgence Chine (80% Suzhou)
            </button>
          </div>
        </div>

        {/* 7 Sliders + Bottleneck Alert */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* 7 Interactive Sliders (7 cols) */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
            {/* Curseur 1 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">1. Volume Prise de Commande</span>
                <span className="font-mono font-extrabold text-sky-800 tabular-nums">
                  {enterpriseInput.ordersPointsPerMonth} pts/mois
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={340}
                step={5}
                value={enterpriseInput.ordersPointsPerMonth}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, ordersPointsPerMonth: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            {/* Curseur 2 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">2. Part Routage Chine / Suzhou</span>
                <span className="font-mono font-extrabold text-amber-700 tabular-nums">
                  {enterpriseInput.chinaSharePct} % CN / {100 - enterpriseInput.chinaSharePct} % EU
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={enterpriseInput.chinaSharePct}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, chinaSharePct: Number(e.target.value) }))
                }
                className="w-full accent-amber-600 cursor-pointer"
              />
            </div>

            {/* Curseur 3 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">3. Effectif Tech Pro BE (FR + CN)</span>
                <span className="font-mono font-extrabold text-indigo-800 tabular-nums">
                  {enterpriseInput.beEngineersCount} dessinateurs
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={1}
                value={enterpriseInput.beEngineersCount}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, beEngineersCount: Number(e.target.value) }))
                }
                className="w-full accent-indigo-700 cursor-pointer"
              />
            </div>

            {/* Curseur 4 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">4. Boucles Indices Client moy.</span>
                <span className="font-mono font-extrabold text-orange-700 tabular-nums">
                  {enterpriseInput.avgClientIndices.toFixed(1)} ind.
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={3}
                step={0.2}
                value={enterpriseInput.avgClientIndices}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, avgClientIndices: Number(e.target.value) }))
                }
                className="w-full accent-orange-600 cursor-pointer"
              />
            </div>

            {/* Curseur 5 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">5. Prénomenclature Anticipée</span>
                <span className="font-mono font-extrabold text-violet-800 tabular-nums">
                  {enterpriseInput.earlyPreBomPct} % dossiers
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={enterpriseInput.earlyPreBomPct}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, earlyPreBomPct: Number(e.target.value) }))
                }
                className="w-full accent-violet-700 cursor-pointer"
              />
            </div>

            {/* Curseur 6 */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">6. Taux Service Fournisseurs R1</span>
                <span className="font-mono font-extrabold text-teal-800 tabular-nums">
                  {enterpriseInput.supplierServicePct} %
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={100}
                step={2}
                value={enterpriseInput.supplierServicePct}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, supplierServicePct: Number(e.target.value) }))
                }
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            {/* Curseur 7 */}
            <div className="sm:col-span-2 space-y-1 pt-1 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">
                  7. Capacité Montage Atelier (Suzhou + France + Portugal)
                </span>
                <span className="font-mono font-extrabold text-emerald-800 tabular-nums">
                  {enterpriseInput.workshopCapacityPct} % capacité
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={140}
                step={5}
                value={enterpriseInput.workshopCapacityPct}
                onChange={(e) =>
                  setEnterpriseInput((p) => ({ ...p, workshopCapacityPct: Number(e.target.value) }))
                }
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Bottleneck Detector + 12 Live KPIs Cockpit (5 cols) */}
          <div className="xl:col-span-5 space-y-3">
            {/* Bottleneck Detector Card */}
            <div
              className={`rounded-xl border p-3.5 space-y-1.5 ${
                enterpriseResult.bottleneckLoadPct >= 98
                  ? 'bg-red-50 border-red-300 text-red-950'
                  : enterpriseResult.bottleneckLoadPct >= 82
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5">
                  {enterpriseResult.bottleneckLoadPct >= 82 ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <Gauge className="w-4 h-4 shrink-0" />
                  )}
                  Goulot principal détecté : {enterpriseResult.bottleneckName}
                </span>
                <span className="font-mono text-sm font-black tabular-nums">
                  {enterpriseResult.bottleneckLoadPct} %
                </span>
              </div>
              <p className="text-[11px] font-medium opacity-90">
                Action recommandée : {enterpriseResult.bottleneckAdvice}
              </p>
            </div>

            {/* 12 Live R-Project KPIs Compact Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { label: 'Pts Commandés / mois', val: `${enterpriseResult.pointsCdeMonth} pts`, tone: 'text-sky-900', bg: 'bg-sky-50 border-sky-200' },
                { label: 'Pts en Étude BE', val: `${enterpriseResult.pointsInBeStudy} pts`, tone: 'text-indigo-900', bg: 'bg-indigo-50 border-indigo-200' },
                { label: 'Pts Lancés / mois', val: `${enterpriseResult.pointsLaunchedMonth} pts`, tone: 'text-violet-900', bg: 'bg-violet-50 border-violet-200' },
                { label: 'Pts à Expédier', val: `${enterpriseResult.pointsToShip} pts`, tone: 'text-teal-900', bg: 'bg-teal-50 border-teal-200' },
                { label: 'Charge BE (FR+CN)', val: `${enterpriseResult.beLoadPct} %`, tone: enterpriseResult.beLoadPct >= 98 ? 'text-red-800' : 'text-indigo-950', bg: 'bg-white border-slate-200' },
                { label: 'Étude moy. / syst.', val: `${enterpriseResult.beHoursPerSystem} h`, tone: 'text-slate-950', bg: 'bg-white border-slate-200' },
                { label: 'Manquants Appros', val: `${enterpriseResult.shortageRatePct} %`, tone: enterpriseResult.shortageRatePct > 8 ? 'text-amber-800' : 'text-emerald-800', bg: 'bg-white border-slate-200' },
                { label: 'Gain Prénomenc.', val: `-${enterpriseResult.preBomGainDays} j`, tone: 'text-violet-900', bg: 'bg-white border-slate-200' },
                { label: 'Charge Suzhou (CN)', val: `${enterpriseResult.suzhouLoadPct} %`, tone: enterpriseResult.suzhouLoadPct >= 98 ? 'text-red-800' : 'text-amber-900', bg: 'bg-white border-slate-200' },
                { label: 'Charge Montage FR/PT', val: `${enterpriseResult.europeAssemblyLoadPct} %`, tone: enterpriseResult.europeAssemblyLoadPct >= 98 ? 'text-red-800' : 'text-teal-900', bg: 'bg-white border-slate-200' },
                { label: 'Cycle Bout-en-Bout', val: `${enterpriseResult.avgEndToEndDays} j`, tone: 'text-slate-950', bg: 'bg-white border-slate-200' },
                { label: 'OTD Projeté · FNC', val: `${enterpriseResult.projectedOtdPct}% · ${enterpriseResult.fncRiskPct}%`, tone: enterpriseResult.projectedOtdPct >= 90 ? 'text-emerald-800' : 'text-amber-800', bg: 'bg-emerald-50/70 border-emerald-200' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={`px-2.5 py-2 rounded-lg border ${kpi.bg}`}
                >
                  <div className="text-[10px] font-semibold text-slate-600 truncate">
                    {kpi.label}
                  </div>
                  <div className={`text-sm font-extrabold font-mono tabular-nums mt-0.5 ${kpi.tone}`}>
                    {kpi.val}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION A2: BEAU DESSIN ISOMÉTRIQUE DU FLUX ENTREPRISE (INSPIRED BY REFERENCE DIAGRAMS) */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-amber-600" />
              2. Schéma Visuel Isométrique du Flux Entreprise (Rang 2 ↔ RUNIPSYS FR/Suzhou ↔ Client OEM)
            </h3>
            <p className="text-xs text-slate-600">
              Jumeau visuel interactif double flux (Physique, Financier &amp; Information) : les jauges sur chaque usine et entrepôt s’animent selon vos curseurs. Cliquez sur un site pour ouvrir le module associé.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateHubTab('twin')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Ouvrir Simulateur Injection</span>
          </button>
        </div>

        {/* Crisp Vector Isometric Supply Chain Illustration */}
        <div className="border border-slate-200 rounded-xl bg-gradient-to-b from-slate-50/80 to-white p-2 sm:p-3 overflow-x-auto">
          <svg
            viewBox="0 0 1320 455"
            className="min-w-[1060px] w-full h-auto select-none"
            role="img"
            aria-label="Dessin isométrique du flux global RUNIPSYS de fournisseurs Rang 2 à client OEM"
          >
            <defs>
              <linearGradient id="isoTopPhysical" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <linearGradient id="isoBottomInfo" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#E0F2FE" />
              </linearGradient>
              <linearGradient id="isoFloorPad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F1F5F9" />
                <stop offset="100%" stopColor="#E2E8F0" />
              </linearGradient>
              <filter id="isoShadow" x="-10%" y="-10%" width="120%" height="130%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.12" />
              </filter>
            </defs>

            {/* TOP GIANT YELLOW ARROW: FLUX PHYSIQUES -> */}
            <g>
              <path
                d="M 30 22 L 1225 22 L 1225 10 L 1290 36 L 1225 62 L 1225 50 L 30 50 Z"
                fill="url(#isoTopPhysical)"
                stroke="#CA8A04"
                strokeWidth="1.8"
              />
              <text
                x="635"
                y="41"
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="800"
                fill="#713F12"
                letterSpacing="0.8"
              >
                FLUX PHYSIQUES → (Aciers · Composants · Usinage &amp; Montage Suzhou / FR / PT · Expéditions FR / IT / PT → OEM)
              </text>
            </g>

            {/* TIER 1: FOURNISSEUR DU FOURNISSEUR (RANG 2) */}
            <g
              onClick={() => onNavigateHubTab('logistics')}
              className="cursor-pointer"
            >
              {/* Isometric Pedestal */}
              <polygon
                points="125,285 215,245 215,295 125,335 35,295 35,245"
                fill="url(#isoFloorPad)"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
              <polygon points="35,245 125,205 215,245 125,285" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />

              {/* Smokestacks */}
              <g filter="url(#isoShadow)">
                <polygon points="135,132 146,128 146,195 135,199" fill="#B45309" />
                <polygon points="146,128 155,132 155,199 146,195" fill="#92400E" />
                <ellipse cx="145" cy="129" rx="10" ry="3.5" fill="#78350F" />
                <polygon points="161,142 172,138 172,202 161,206" fill="#B45309" />
                <polygon points="172,138 181,142 181,206 172,202" fill="#92400E" />
                <ellipse cx="171" cy="139" rx="10" ry="3.5" fill="#78350F" />
                {/* Smoke puffs */}
                <circle cx="152" cy="116" r="7" fill="#CBD5E1" opacity="0.7" />
                <circle cx="164" cy="108" r="9" fill="#E2E8F0" opacity="0.6" />
                <circle cx="179" cy="126" r="6" fill="#CBD5E1" opacity="0.65" />

                {/* Main Red-Roof Factory Body */}
                <polygon points="62,218 134,186 192,212 120,244" fill="#DC2626" stroke="#991B1B" strokeWidth="1" />
                {/* Sawtooth skylights */}
                <polygon points="78,211 102,200 102,188 78,199" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.8" />
                <polygon points="104,223 128,212 128,200 104,211" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.8" />
                {/* Front & Side Walls */}
                <polygon points="62,218 120,244 120,276 62,250" fill="#B91C1C" />
                <polygon points="120,244 192,212 192,244 120,276" fill="#7F1D1D" />
                {/* Windows */}
                <polygon points="132,244 146,238 146,252 132,258" fill="#BAE6FD" />
                <polygon points="154,234 168,228 168,242 154,248" fill="#BAE6FD" />
                {/* Orange loading dock + semi truck */}
                <polygon points="58,246 84,258 84,274 58,262" fill="#F97316" />
                <polygon points="88,262 126,279 138,272 100,255" fill="#F8FAFC" stroke="#475569" strokeWidth="0.9" />
                <polygon points="126,279 138,272 138,284 126,291" fill="#1E293B" />
                <polygon points="88,262 126,279 126,290 88,273" fill="#CBD5E1" />
              </g>

              {/* Tier 1 Label & Live Digital Twin Load Badge */}
              <text x="125" y="348" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F172A">
                Fournisseurs Rang 2
              </text>
              <text x="125" y="364" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#475569">
                Aciéries 1.2312 · 304L · Traitements
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.tier2.status);
                return (
                  <g>
                    <rect x="65" y="76" width="120" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="125" y="92" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={c.text}>
                      Charge {nodeLoadById.tier2.loadPct}% · {c.badge}
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* ORANGE BIDIRECTIONAL ARROW 1 <-> 2 */}
            <g>
              <path
                d="M 225 245 L 243 231 L 243 240 L 269 240 L 269 231 L 287 245 L 269 259 L 269 250 L 243 250 L 243 259 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1.2"
              />
              <text x="256" y="218" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                Physique
              </text>
              <text x="256" y="227" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                Fin. · Info
              </text>
            </g>

            {/* TIER 2: FOURNISSEURS RANG 1 */}
            <g
              onClick={() => onNavigateHubTab('logistics')}
              className="cursor-pointer"
            >
              <polygon points="300,245 385,205 470,245 385,285" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
              <g filter="url(#isoShadow)">
                {/* Lavender Warehouse */}
                <polygon points="335,202 390,174 442,198 387,226" fill="#C7D2FE" stroke="#6366F1" strokeWidth="1" />
                <polygon points="335,202 387,226 387,264 335,240" fill="#A5B4FC" />
                <polygon points="387,226 442,198 442,236 387,264" fill="#818CF8" />
                {/* Sawtooth roof block */}
                <polygon points="354,193 386,177 412,189 380,205" fill="#E0E7FF" />
                {/* Loading bay overhang & 2 Trucks */}
                <polygon points="336,246 358,256 358,266 336,256" fill="#312E81" />
                <polygon points="362,258 384,268 384,278 362,268" fill="#312E81" />
                {/* Truck 1 */}
                <polygon points="315,256 346,241 358,247 327,262" fill="#F8FAFC" stroke="#475569" strokeWidth="0.9" />
                <polygon points="315,256 327,262 327,274 315,268" fill="#94A3B8" />
                {/* Truck 2 */}
                <polygon points="342,268 373,253 385,259 354,274" fill="#F8FAFC" stroke="#475569" strokeWidth="0.9" />
                <polygon points="342,268 354,274 354,286 342,280" fill="#64748B" />
              </g>

              <text x="385" y="348" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F172A">
                Fournisseurs Rang 1
              </text>
              <text x="385" y="364" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#475569">
                YUDO Suzhou · FP Hydro · Stock ({enterpriseResult.shortageRatePct}% manq.)
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.tier1.status);
                return (
                  <g>
                    <rect x="320" y="76" width="130" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="385" y="92" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={c.text}>
                      Appro {nodeLoadById.tier1.loadPct}% · {c.badge}
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* ORANGE BIDIRECTIONAL ARROW 2 <-> 3 */}
            <g>
              <path
                d="M 480 245 L 498 231 L 498 240 L 524 240 L 524 231 L 542 245 L 524 259 L 524 250 L 498 250 L 498 259 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1.2"
              />
              <text x="511" y="218" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                Prénomenc.
              </text>
              <text x="511" y="227" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                &amp; Achats
              </text>
            </g>

            {/* TIER 3 (HERO CENTER): ENTREPRISE RUNIPSYS (BE FR/CN + SUZHOU + LANCEMENT FR/PT) */}
            <g
              onClick={() => onNavigateHubTab('board')}
              className="cursor-pointer"
            >
              {/* Large Central Isometric Campus Base */}
              <polygon
                points="550,245 665,186 780,245 665,306"
                fill="#EFF6FF"
                stroke="#2563EB"
                strokeWidth="1.6"
              />
              <g filter="url(#isoShadow)">
                {/* Main Teal/Navy RUNIPSYS Headquarters Building */}
                <polygon points="602,175 664,144 726,175 664,206" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
                {/* 3 architectural floors */}
                <polygon points="602,175 664,206 664,252 602,221" fill="#0F766E" />
                <polygon points="664,206 726,175 726,221 664,252" fill="#0B192C" />
                {/* Floor stripes */}
                <line x1="602" y1="190" x2="664" y2="221" stroke="#5EEAD4" strokeWidth="1.5" />
                <line x1="664" y1="221" x2="726" y2="190" stroke="#38BDF8" strokeWidth="1.5" />
                <line x1="602" y1="205" x2="664" y2="236" stroke="#5EEAD4" strokeWidth="1.5" />
                <line x1="664" y1="236" x2="726" y2="205" stroke="#38BDF8" strokeWidth="1.5" />

                {/* Orange Reception / Dispatch Dock */}
                <polygon points="588,218 620,234 620,252 588,236" fill="#F97316" />
                <polygon points="620,234 636,226 636,244 620,252" fill="#EA580C" />

                {/* Large Isometric Semi Truck & Forklift + Pallets (from image_40eee246.png) */}
                <polygon points="646,262 708,232 722,239 660,269" fill="#FFFFFF" stroke="#334155" strokeWidth="1" />
                <polygon points="646,262 660,269 660,285 646,278" fill="#E2E8F0" />
                <polygon points="660,269 722,239 722,255 660,285" fill="#CBD5E1" />
                {/* Red Tractor Cab */}
                <polygon points="710,236 726,244 726,258 710,250" fill="#DC2626" />
                <polygon points="726,244 736,239 736,253 726,258" fill="#991B1B" />
                {/* Pallets */}
                <rect x="615" y="256" width="14" height="10" fill="#D97706" stroke="#78350F" strokeWidth="0.8" />
                <rect x="631" y="264" width="14" height="10" fill="#F59E0B" stroke="#78350F" strokeWidth="0.8" />
                {/* Yellow Forklift */}
                <rect x="740" y="246" width="13" height="10" rx="2" fill="#EAB308" stroke="#854D0E" strokeWidth="0.9" />
                <line x1="740" y1="242" x2="740" y2="258" stroke="#1E293B" strokeWidth="2" />
              </g>

              {/* Center Label & Live Multi-Department Twin Pills */}
              <text x="665" y="346" textAnchor="middle" fontSize="14" fontWeight="900" fill="#DC2626">
                ENTREPRISE · RUNIPSYS
              </text>
              <text x="665" y="363" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E293B">
                {enterpriseResult.pointsCdeMonth} pts/m · BE {enterpriseResult.beLoadPct}% · Suzhou {enterpriseResult.suzhouLoadPct}% · FR/PT {enterpriseResult.europeAssemblyLoadPct}%
              </text>

              {/* Top Live Gauges Above Center Campus */}
              {(() => {
                const cBe = statusColors(nodeLoadById.be.status);
                const cSz = statusColors(nodeLoadById.suzhou.status);
                const cEu = statusColors(nodeLoadById.europe_shop.status);
                return (
                  <g>
                    <rect x="546" y="74" width="84" height="24" rx="5" fill={cBe.bg} stroke={cBe.stroke} strokeWidth="1.3" />
                    <text x="588" y="90" textAnchor="middle" fontSize="10" fontWeight="800" fill={cBe.text}>
                      BE {nodeLoadById.be.loadPct}%
                    </text>

                    <rect x="635" y="74" width="86" height="24" rx="5" fill={cSz.bg} stroke={cSz.stroke} strokeWidth="1.3" />
                    <text x="678" y="90" textAnchor="middle" fontSize="10" fontWeight="800" fill={cSz.text}>
                      Suzhou {nodeLoadById.suzhou.loadPct}%
                    </text>

                    <rect x="726" y="74" width="82" height="24" rx="5" fill={cEu.bg} stroke={cEu.stroke} strokeWidth="1.3" />
                    <text x="767" y="90" textAnchor="middle" fontSize="10" fontWeight="800" fill={cEu.text}>
                      FR/PT {nodeLoadById.europe_shop.loadPct}%
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* ORANGE BIDIRECTIONAL ARROW 3 <-> 4 */}
            <g>
              <path
                d="M 790 245 L 808 231 L 808 240 L 834 240 L 834 231 L 852 245 L 834 259 L 834 250 L 808 250 L 808 259 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1.2"
              />
              <text x="821" y="218" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                Expé CN→EU
              </text>
              <text x="821" y="227" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                &amp; Indices
              </text>
            </g>

            {/* TIER 4: CLIENT RANG 1 (MOULISTE FR / IT / PT) */}
            <g
              onClick={() => onNavigateHubTab('milestones')}
              className="cursor-pointer"
            >
              <polygon points="862,245 950,202 1038,245 950,288" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
              <g filter="url(#isoShadow)">
                {/* Modern Steel Blue Moldmaker Plant */}
                <polygon points="906,188 962,160 1014,186 958,214" fill="#93C5FD" stroke="#2563EB" strokeWidth="1" />
                <polygon points="906,188 958,214 958,252 906,226" fill="#3B82F6" />
                <polygon points="958,214 1014,186 1014,224 958,252" fill="#1D4ED8" />
                {/* Red Store/Factory fascia */}
                <polygon points="918,194 946,208 946,219 918,205" fill="#DC2626" />
                <text x="932" y="209" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FFFFFF">
                  MOULE
                </text>
                {/* Docks & Delivery Vans */}
                <rect x="888" y="246" width="16" height="9" rx="2" fill="#0F766E" />
                <rect x="910" y="256" width="16" height="9" rx="2" fill="#EAB308" />
                <rect x="934" y="264" width="18" height="10" rx="2" fill="#0284C7" />
              </g>

              <text x="950" y="348" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F172A">
                Client Rang 1 (Mouliste)
              </text>
              <text x="950" y="364" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#475569">
                France · Italie · Portugal · Ind {enterpriseInput.avgClientIndices.toFixed(1)}
              </text>
              {(() => {
                const c = statusColors(nodeLoadById.logistics.status);
                return (
                  <g>
                    <rect x="880" y="76" width="140" height="24" rx="5" fill={c.bg} stroke={c.stroke} strokeWidth="1.4" />
                    <text x="950" y="92" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={c.text}>
                      Transit {nodeLoadById.logistics.loadPct}% · {enterpriseResult.avgEndToEndDays} j
                    </text>
                  </g>
                );
              })()}
            </g>

            {/* ORANGE BIDIRECTIONAL ARROW 4 <-> 5 */}
            <g>
              <path
                d="M 1048 245 L 1066 231 L 1066 240 L 1092 240 L 1092 231 L 1110 245 L 1092 259 L 1092 250 L 1066 250 L 1066 259 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1.2"
              />
              <text x="1079" y="218" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                Série
              </text>
              <text x="1079" y="227" textAnchor="middle" fontSize="8.8" fontWeight="700" fill="#C2410C">
                &amp; SAV
              </text>
            </g>

            {/* TIER 5: CLIENT RANG 2 (TRANSFORMATEUR / OEM) */}
            <g
              onClick={() => onNavigateHubTab('kpis')}
              className="cursor-pointer"
            >
              <polygon points="1120,245 1205,205 1290,245 1205,285" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" />
              <g filter="url(#isoShadow)">
                {/* OEM Assembly Plant + Retail Hall */}
                <polygon points="1162,195 1208,172 1252,193 1206,216" fill="#86EFAC" stroke="#16A34A" strokeWidth="1" />
                <polygon points="1162,195 1206,216 1206,252 1162,231" fill="#10B981" />
                <polygon points="1206,216 1252,193 1252,229 1206,252" fill="#047857" />
                {/* Press bays */}
                <polygon points="1172,220 1196,232 1196,244 1172,232" fill="#064E3B" />
                <polygon points="1216,222 1242,209 1242,224 1216,237" fill="#D1FAE5" />
                {/* Cars / Finished goods */}
                <rect x="1152" y="252" width="16" height="8" rx="2" fill="#1E293B" />
                <rect x="1174" y="260" width="16" height="8" rx="2" fill="#0284C7" />
                <rect x="1196" y="254" width="16" height="8" rx="2" fill="#DC2626" />
              </g>

              <text x="1205" y="348" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F172A">
                Client Rang 2 (OEM)
              </text>
              <text x="1205" y="364" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#475569">
                Transformateur · Stellantis · OP Mob.
              </text>
              <g>
                <rect
                  x="1138"
                  y="76"
                  width="134"
                  height="24"
                  rx="5"
                  fill={enterpriseResult.projectedOtdPct >= 90 ? '#DCFCE7' : '#FEF3C7'}
                  stroke={enterpriseResult.projectedOtdPct >= 90 ? '#059669' : '#D97706'}
                  strokeWidth="1.4"
                />
                <text
                  x="1205"
                  y="92"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="800"
                  fill={enterpriseResult.projectedOtdPct >= 90 ? '#065F46' : '#92400E'}
                >
                  OTD {enterpriseResult.projectedOtdPct}% · FNC {enterpriseResult.fncRiskPct}%
                </text>
              </g>
            </g>

            {/* LEGEND FOR ORANGE DOUBLE ARROW */}
            <g>
              <path
                d="M 445 385 L 457 377 L 457 382 L 483 382 L 483 377 L 495 385 L 483 393 L 483 388 L 457 388 L 457 393 Z"
                fill="#F97316"
                stroke="#9A3412"
                strokeWidth="1"
              />
              <text x="505" y="389" fontSize="11" fontWeight="700" fill="#334155">
                Flux bilatéraux : Physique, Financier &amp; Information (CEGID ↔ R-Project ↔ Client / Fournisseur)
              </text>
            </g>

            {/* BOTTOM GIANT SKY-BLUE ARROW: <- FLUX D'INFORMATIONS */}
            <g>
              <path
                d="M 1290 412 L 95 412 L 95 400 L 30 426 L 95 452 L 95 440 L 1290 440 Z"
                fill="url(#isoBottomInfo)"
                stroke="#0284C7"
                strokeWidth="1.8"
              />
              <text
                x="675"
                y="431"
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                fill="#0C4A6E"
                letterSpacing="0.6"
              >
                ← FLUX D&apos;INFORMATIONS (Commande Client · Tri Resp. BE · Boucles Indices 0/A/B/C · Prénomenclature · Achats CEGID)
              </text>
            </g>
          </svg>
        </div>
      </section>

      {/* SECTION B: CARTOGRAPHIE OPÉRATIONNELLE R-PROJECT & BOUCLES DE VALIDATION */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-700" />
              3. Cartographie Opérationnelle R-Project : Tri BE, Boucles de Validation &amp; Routage Suzhou / Europe
            </h3>
            <p className="text-xs text-slate-600">
              Les pastilles sur chaque bloc reflètent en temps réel l’avancement de l’affaire connectée ({connectedProject?.refCode}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tous les flux' },
                { id: 'europe', label: '100% Europe' },
                { id: 'china_suzhou', label: 'Chine Suzhou → FR / IT / PT' },
                { id: 'mixed', label: 'Mixte Chine + EU' },
              ] as const
            ).map((sc) => {
              const active = activeScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveScenario(sc.id)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Swimlane SVG */}
        <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/40 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="min-w-[1160px] w-full h-auto select-none"
            role="img"
            aria-label="Schéma opérationnel R-Project avec boucles de validation BE, Prénomenclature, Lancement France et Montage Suzhou"
          >
            <defs>
              {DEFAULT_FLUX_EDGES.map((edge) => (
                <marker
                  key={`m-${edge.id}`}
                  id={`arrow-${edge.id}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill={`#${edge.colorHex}`} />
                </marker>
              ))}
              {DEFAULT_FLUX_EDGES.filter((e) => e.bidirectional).map((edge) => (
                <marker
                  key={`ms-${edge.id}`}
                  id={`arrow-start-${edge.id}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="1"
                  refY="4"
                  orient="auto"
                >
                  <path d="M7,1 L0,4 L7,7 Z" fill={`#${edge.colorHex}`} />
                </marker>
              ))}
            </defs>

            {STAGE_HEADERS.map((lbl, idx) => {
              const cx = canvasX + idx * colStep;
              return (
                <g key={lbl}>
                  <rect x={cx} y={8} width={colW} height={24} rx={6} fill="#E2E8F0" />
                  <text
                    x={cx + colW / 2}
                    y={24}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#1E293B"
                  >
                    {lbl}
                  </text>
                </g>
              );
            })}

            {FLUX_LANES.map((lane, idx) => {
              const ly = laneTops[idx];
              const lh = laneHeights[idx] ?? 108;
              return (
                <g key={lane.id}>
                  <rect
                    x={canvasX - 8}
                    y={ly}
                    width={svgW - canvasX}
                    height={lh}
                    rx={8}
                    fill={`#${lane.bgHex}`}
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                  <rect
                    x={laneLabelX}
                    y={ly}
                    width={laneLabelW}
                    height={lh}
                    rx={8}
                    fill={`#${lane.accentHex}`}
                  />
                  <text
                    x={laneLabelX + laneLabelW / 2}
                    y={ly + lh / 2 - 5}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {lane.label}
                  </text>
                  <text
                    x={laneLabelX + laneLabelW / 2}
                    y={ly + lh / 2 + 12}
                    textAnchor="middle"
                    fontSize="9.2"
                    fontWeight="500"
                    fill="#E2E8F0"
                  >
                    {lane.sublabel}
                  </text>
                </g>
              );
            })}

            {DEFAULT_FLUX_EDGES.map((edge) => {
              const fromRect = nodeRects[edge.from];
              const toRect = nodeRects[edge.to];
              if (!fromRect || !toRect) return null;

              const isActive =
                activeScenario === 'all' || edge.scenarios.includes(activeScenario);
              const sameCol = Math.abs(fromRect.x - toRect.x) < 4;

              let dPath = '';
              let labelX = 0;
              let labelY = 0;

              if (sameCol) {
                const x1 = fromRect.x + fromRect.w / 2;
                const y1 = fromRect.y + fromRect.h;
                const x2 = toRect.x + toRect.w / 2;
                const y2 = toRect.y;
                dPath = `M ${x1} ${y1} L ${x2} ${y2}`;
                labelX = (x1 + x2) / 2;
                labelY = (y1 + y2) / 2;
              } else {
                const x1 = fromRect.x + fromRect.w;
                const y1 = fromRect.y + fromRect.h / 2;
                const x2 = toRect.x;
                const y2 = toRect.y + toRect.h / 2;
                const mx = (x1 + x2) / 2;
                dPath = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
                labelX = mx;
                labelY = (y1 + y2) / 2;
              }

              return (
                <g key={edge.id} opacity={isActive ? 1 : 0.16}>
                  <path
                    d={dPath}
                    fill="none"
                    stroke={`#${edge.colorHex}`}
                    strokeWidth={edge.isValidationLoop ? 2.4 : isActive ? 2 : 1.2}
                    strokeDasharray={edge.dashed ? '5,4' : undefined}
                    markerEnd={`url(#arrow-${edge.id})`}
                    markerStart={
                      edge.bidirectional ? `url(#arrow-start-${edge.id})` : undefined
                    }
                  />
                  {edge.label && (
                    <g>
                      <rect
                        x={labelX - 30}
                        y={labelY - 8}
                        width={60}
                        height={15}
                        rx={3}
                        fill="#FFFFFF"
                        fillOpacity="0.95"
                        stroke={`#${edge.colorHex}`}
                        strokeOpacity="0.45"
                        strokeWidth="0.8"
                      />
                      <text
                        x={labelX}
                        y={labelY + 3}
                        textAnchor="middle"
                        fontSize="8.1"
                        fontWeight="700"
                        fill={`#${edge.colorHex}`}
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {nodes.map((node) => {
              const rect = nodeRects[node.id];
              if (!rect) return null;
              const isActive =
                activeScenario === 'all' || node.scenarios.includes(activeScenario);
              const isSelected = selectedNode?.id === node.id;
              const liveBadge = getNodeLiveBadge(node.id, connectedProject, opsState);

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                  opacity={isActive ? 1 : 0.25}
                >
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={rect.w}
                    height={rect.h}
                    rx={7}
                    fill={`#${node.fillHex}`}
                    stroke={isSelected ? '#0B192C' : `#${node.borderHex}`}
                    strokeWidth={isSelected ? 2.8 : 1.5}
                  />
                  <foreignObject
                    x={rect.x + 4}
                    y={rect.y + 3}
                    width={rect.w - 8}
                    height={rect.h - 6}
                  >
                    <div className="w-full h-full flex flex-col items-center justify-center text-center leading-tight px-0.5">
                      <div className="text-[10px] font-extrabold text-slate-950 line-clamp-2">
                        {node.title}
                      </div>
                      <div
                        className="text-[8.3px] font-bold mt-0.5 truncate max-w-full"
                        style={{ color: `#${node.borderHex}` }}
                      >
                        {node.actor}
                      </div>
                      {liveBadge ? (
                        <div
                          className={`text-[7.8px] font-mono font-bold mt-0.5 truncate max-w-full ${
                            liveBadge.tone === 'ok'
                              ? 'text-emerald-800'
                              : liveBadge.tone === 'warn'
                              ? 'text-amber-800'
                              : 'text-slate-600'
                          }`}
                        >
                          ● {liveBadge.text} · {node.durationHint}
                        </div>
                      ) : (
                        <div className="text-[8px] text-slate-600 truncate max-w-full">
                          {node.durationHint}
                        </div>
                      )}
                    </div>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Validation Loops B1..B5 Strip */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
              Boucles de Validation &amp; Points de Contrôle BE / Supply Chain (B1 → B5)
            </h4>
            <span className="text-[11px] text-slate-500">
              Cliquez sur une boucle pour voir son impact temps BE &amp; parade R-Project
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
            {VALIDATION_LOOPS.map((lp) => {
              const active = selectedLoop.id === lp.id;
              return (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => setSelectedLoopId(lp.id)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-50 border-amber-500'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-amber-900">{lp.code}</span>
                    <span className="font-mono text-[11px] text-red-700">
                      +{lp.studyTimeImpactHours}h / +{lp.calendarDaysImpact}j
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-950 mt-1 leading-snug">
                    {lp.title}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">
                    {lp.fromActor} ↔ {lp.toActor}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="font-bold text-amber-950 block">Déclencheur R-Project ({selectedLoop.code}) :</span>
              <span className="font-mono text-slate-800">{selectedLoop.rProjectTrigger}</span>
            </div>
            <div>
              <span className="font-bold text-red-800 block">Risque de blocage :</span>
              <span className="text-slate-800">{selectedLoop.blockingRisk}</span>
            </div>
            <div>
              <span className="font-bold text-emerald-900 block">Parade experte :</span>
              <span className="text-slate-900 font-medium">{selectedLoop.mitigation}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C: CROISEMENT TEMPS D'ÉTUDE BE × BOUCLES VALIDATION × CHEMIN CRITIQUE */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-700" />
              4. Croisement Temps d’Étude BE × Complexité × Boucles de Validation × Délai Global
            </h3>
            <p className="text-xs text-slate-600">
              Modèle quantitatif croisant charge ingénierie (Tech Pro / Vérificateur), allers-retours Indices client, Prénomenclature anticipée et route Suzhou / Europe.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-sky-800">
            Synchronisé sur {studyInput.nozzleCount} pts · {studyInput.diClass}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Simulator Controls (4 cols) */}
          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-slate-800">Nombre de points (buses)</span>
                <span className="font-mono font-extrabold text-sky-800">
                  {studyInput.nozzleCount} pts
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={32}
                value={studyInput.nozzleCount}
                onChange={(e) =>
                  setStudyInput((prev) => ({ ...prev, nozzleCount: Number(e.target.value) }))
                }
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Classe DI</label>
                <select
                  value={studyInput.diClass}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      diClass: e.target.value as DiClassId,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="CL1">CL1 Standard</option>
                  <option value="CL2">CL2 Multi-zones</option>
                  <option value="CL3">CL3 Complexe / VG</option>
                  <option value="BIMAT">Bimatière / Dilat.</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tri Responsable BE</label>
                <select
                  value={studyInput.beOffice}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      beOffice: e.target.value as BeOfficeId,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="BE_FR">BE France</option>
                  <option value="BE_CN">BE Chine</option>
                  <option value="BE_MIX">Mixte BE FR + CN</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Boucles allers-retours Client (Indices)
              </label>
              <div className="grid grid-cols-4 gap-1">
                {[0, 1, 2, 3].map((it) => (
                  <button
                    key={it}
                    type="button"
                    onClick={() =>
                      setStudyInput((prev) => ({ ...prev, clientIterations: it }))
                    }
                    className={`py-1.5 font-mono font-bold rounded border cursor-pointer ${
                      studyInput.clientIterations === it
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {it === 0 ? 'Ind 0' : it === 1 ? 'Ind A' : it === 2 ? 'Ind B' : 'Ind C'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Route Lancement</label>
                <select
                  value={studyInput.scenario}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      scenario: e.target.value as Exclude<FluxScenarioId, 'all'>,
                    }))
                  }
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="europe">100% Europe</option>
                  <option value="china_suzhou">Montage Suzhou</option>
                  <option value="mixed">Mixte Chine + EU</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Destination Client</label>
                <select
                  value={studyInput.destination}
                  onChange={(e) =>
                    setStudyInput((prev) => ({
                      ...prev,
                      destination: e.target.value as ClientDestinationId,
                    }))
                  }
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-md font-semibold"
                >
                  <option value="France">France</option>
                  <option value="Italie">Italie</option>
                  <option value="Portugal">Portugal</option>
                  <option value="Chine / Asie">Chine / Asie</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between p-2.5 rounded-lg bg-violet-50 border border-violet-200 cursor-pointer">
              <div>
                <span className="font-bold text-violet-950 block">
                  Prénomenclature anticipée (dès Ind A)
                </span>
                <span className="text-[11px] text-violet-800">
                  Lance les achats fournisseurs en parallèle des retours client
                </span>
              </div>
              <input
                type="checkbox"
                checked={studyInput.earlyPreBom}
                onChange={(e) =>
                  setStudyInput((prev) => ({ ...prev, earlyPreBom: e.target.checked }))
                }
                className="w-4 h-4 accent-violet-700"
              />
            </label>
          </div>

          {/* Right: Live Engineering Hours, Critical Path & Cross-Matrix (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-[11px] font-semibold text-indigo-900">Temps d’étude BE total</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-indigo-950 mt-0.5">
                  {studyResult.totalBeHours.toFixed(1)} h
                </div>
                <div className="text-[11px] text-indigo-800 font-mono">
                  {studyResult.beEngineerWeekLoadPct}% d’1 semaine (39h)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-semibold text-amber-900">Surcoût Boucles Client</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-amber-950 mt-0.5">
                  +{studyResult.iterationReworkHours.toFixed(1)} h
                </div>
                <div className="text-[11px] text-amber-800 font-mono">
                  +{studyResult.clientWaitDays} j d’attente retour
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200">
                <div className="text-[11px] font-semibold text-violet-900">Gain Prénomenclature</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-violet-950 mt-0.5">
                  -{studyResult.earlyPreBomOverlapDaysSaved} j
                </div>
                <div className="text-[11px] text-violet-800">
                  {studyInput.earlyPreBom ? 'Recouvrement actif' : 'Mode séquentiel'}
                </div>
              </div>

              <div
                className={`p-3.5 rounded-xl border ${
                  studyResult.otdStatus === 'optimal'
                    ? 'bg-emerald-50 border-emerald-300'
                    : studyResult.otdStatus === 'vigilance'
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-red-50 border-red-300'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-800">Chemin Critique Global</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-slate-950 mt-0.5">
                  {studyResult.totalLeadTimeDays} j
                </div>
                <div className="text-[11px] font-mono text-slate-700">
                  ≈ {(studyResult.totalLeadTimeDays / 5).toFixed(1)} sem. ({studyInput.destination})
                </div>
              </div>
            </div>

            {/* Visual Critical Path Gantt Bar */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-slate-900">
                  Décomposition Chemin Critique Bout-en-Bout ({studyResult.totalLeadTimeDays} jours ouvrés)
                </span>
                <span
                  className={`font-bold flex items-center gap-1 ${
                    studyResult.otdStatus === 'optimal'
                      ? 'text-emerald-700'
                      : studyResult.otdStatus === 'vigilance'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {studyResult.otdStatus !== 'optimal' && (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  )}
                  {studyResult.otdComment}
                </span>
              </div>

              <div className="h-7 rounded-lg overflow-hidden flex border border-slate-300 bg-white">
                {studyResult.criticalPathBreakdown.map((seg) => {
                  const pct = (seg.days / Math.max(1, studyResult.totalLeadTimeDays)) * 100;
                  return (
                    <div
                      key={seg.step}
                      title={`${seg.step} : ${seg.days} j (${seg.owner})`}
                      className="h-full flex items-center justify-center text-[10px] font-mono font-bold text-white px-1 truncate border-r border-white/30"
                      style={{ width: `${pct}%`, backgroundColor: seg.colorHex }}
                    >
                      {seg.days}j
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                {studyResult.criticalPathBreakdown.map((seg) => (
                  <div key={seg.step} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: seg.colorHex }}
                    />
                    <span className="font-semibold text-slate-800 truncate">{seg.step}</span>
                    <span className="font-mono font-bold text-slate-950 ml-auto">
                      {seg.days}j
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cross Matrix: Nb Points × Client Validation Indices */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-900">
                  Matrice Croisée : Temps d’Étude BE (h) &amp; Délai Total (j) selon Nb Points × Indice Client
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Classe {studyInput.diClass} · {studyInput.beOffice}
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                      <th className="py-2 px-2.5 font-bold">Boucle Validation</th>
                      {pointMatrixCols.map((pts) => (
                        <th key={pts} className="py-2 px-2.5 font-bold text-right font-mono">
                          {pts} pts
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {[0, 1, 2, 3].map((iter) => {
                      const label =
                        iter === 0
                          ? 'Ind 0 (direct)'
                          : iter === 1
                          ? 'Ind A (1 retour)'
                          : iter === 2
                          ? 'Ind B (2 retours)'
                          : 'Ind C (3 retours)';
                      return (
                        <tr key={iter} className="hover:bg-slate-50">
                          <td className="py-2 px-2.5 font-bold text-slate-900">{label}</td>
                          {pointMatrixCols.map((pts) => {
                            const cell = computeStudyCrossAnalysis({
                              ...studyInput,
                              nozzleCount: pts,
                              clientIterations: iter,
                            });
                            const isCurrent =
                              studyInput.clientIterations === iter &&
                              Math.abs(studyInput.nozzleCount - pts) <=
                                (pts <= 4 ? 1 : pts <= 8 ? 2 : 4);
                            return (
                              <td
                                key={pts}
                                className={`py-2 px-2.5 text-right font-mono tabular-nums ${
                                  isCurrent
                                    ? 'bg-sky-100 font-extrabold text-sky-950'
                                    : 'text-slate-700'
                                }`}
                              >
                                <div>{cell.totalBeHours.toFixed(1)} h</div>
                                <div className="text-[10px] text-slate-500">
                                  {cell.totalLeadTimeDays} j
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION D: ÉDITEUR DE BLOC + SCÉNARIOS & CARTOGRAPHIE ÉCRANS R-PROJECT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm font-extrabold text-slate-950">
                Personnaliser le bloc sélectionné
              </h3>
            </div>
            {selectedNode && (
              <button
                type="button"
                onClick={() => onNavigateHubTab(selectedNode.linkedHubTab)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
              >
                <span>Ouvrir module lié</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>

          {selectedNode && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Titre du bloc
                </label>
                <input
                  type="text"
                  value={selectedNode.title}
                  onChange={(e) => handleUpdateSelectedNode({ title: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md font-bold text-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Acteur / Service
                  </label>
                  <input
                    type="text"
                    value={selectedNode.actor}
                    onChange={(e) => handleUpdateSelectedNode({ actor: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Délai / Jalon type
                  </label>
                  <input
                    type="text"
                    value={selectedNode.durationHint}
                    onChange={(e) =>
                      handleUpdateSelectedNode({ durationHint: e.target.value })
                    }
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Écran R-Project / Outil associé
                </label>
                <input
                  type="text"
                  value={selectedNode.toolScreen}
                  onChange={(e) =>
                    handleUpdateSelectedNode({ toolScreen: e.target.value })
                  }
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Règle de validation / Gate
                </label>
                <input
                  type="text"
                  value={selectedNode.validationRule}
                  onChange={(e) =>
                    handleUpdateSelectedNode({ validationRule: e.target.value })
                  }
                  className="w-full px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-md text-amber-950 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description / Actions clés
                </label>
                <textarea
                  rows={2}
                  value={selectedNode.details}
                  onChange={(e) => handleUpdateSelectedNode({ details: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-slate-800 leading-relaxed"
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Table2 className="w-4 h-4 text-sky-700" />
              <h3 className="text-sm font-extrabold text-slate-950">
                Scénarios de Lancement France &amp; Expéditions Chine / Suzhou / Europe
              </h3>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                    <th className="py-2 px-2.5 font-bold">Scénario</th>
                    <th className="py-2 px-2.5 font-bold">Tri BE</th>
                    <th className="py-2 px-2.5 font-bold">Montage</th>
                    <th className="py-2 px-2.5 font-bold">Expédition → Client</th>
                    <th className="py-2 px-2.5 font-bold text-right">Délai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {FLUX_SCENARIOS.map((sc) => (
                    <tr
                      key={sc.id}
                      onClick={() => {
                        setActiveScenario(sc.id);
                        if (sc.id !== 'all') {
                          setStudyInput((prev) => ({ ...prev, scenario: sc.id as Exclude<FluxScenarioId, 'all'> }));
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        activeScenario === sc.id ? 'bg-sky-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-2.5 font-bold text-slate-950">
                        <div>{sc.label}</div>
                        <div className="text-[11px] font-mono text-sky-700">
                          {sc.rProjectFlag}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-slate-700">{sc.beOwner}</td>
                      <td className="py-2 px-2.5 text-slate-700">{sc.assemblySite}</td>
                      <td className="py-2 px-2.5 font-medium text-emerald-800">
                        {sc.shippingRoute}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums font-bold text-slate-900">
                        {sc.leadTimeWeeks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-300 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-950">
              Correspondance Écrans R-Project 2018 &amp; CEGID V16
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                    <th className="py-2 px-2.5 font-bold">Étape du flux</th>
                    <th className="py-2 px-2.5 font-bold">Écran R-Project</th>
                    <th className="py-2 px-2.5 font-bold">Champs clés</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {RPROJECT_SCREEN_MAPS.map((row) => (
                    <tr key={row.flowStage} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-bold text-slate-900">
                        {row.flowStage}
                      </td>
                      <td className="py-2 px-2.5 font-semibold text-sky-800">
                        {row.moduleName}
                      </td>
                      <td className="py-2 px-2.5 text-slate-600">{row.keyFields}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
