import { useMemo, useState } from 'react';
import { CalendarClock, Download, Layers, PackageCheck } from 'lucide-react';
import {
  evaluateSafetyStock,
  SHIFT_REGIMES,
  type SafetyStockResult,
  type ShiftRegimeId,
} from '../../utils/safetyStockCalc';

interface SafetyStockViewProps {
  onOpenOperations?: () => void;
  onOpenInteractiveProduct?: () => void;
}

function fmtInt(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  return Math.round(n).toLocaleString('fr-FR');
}

export function SafetyStockView({
  onOpenOperations,
  onOpenInteractiveProduct,
}: SafetyStockViewProps) {
  const [cycleTimeSec, setCycleTimeSec] = useState<number>(55);
  const [cavities, setCavities] = useState<number>(1);
  const [oeePct, setOeePct] = useState<number>(100);
  const [regimeId, setRegimeId] = useState<ShiftRegimeId>('2x8');
  const [hoursPerDay, setHoursPerDay] = useState<number>(16);
  const [daysPerWeek, setDaysPerWeek] = useState<number>(5);
  const [targetStockQty, setTargetStockQty] = useState<number>(12000);
  const [weeklyClientDemandQty, setWeeklyClientDemandQty] = useState<number>(0);

  const selectRegime = (id: Exclude<ShiftRegimeId, 'custom'>) => {
    setRegimeId(id);
    const spec = SHIFT_REGIMES.find((r) => r.id === id);
    if (spec) setHoursPerDay(spec.hoursPerDay);
  };

  const result: SafetyStockResult = useMemo(
    () =>
      evaluateSafetyStock({
        cycleTimeSec,
        cavities,
        oeePct,
        hoursPerDay,
        daysPerWeek,
        targetStockQty,
        weeklyClientDemandQty,
      }),
    [cycleTimeSec, cavities, oeePct, hoursPerDay, daysPerWeek, targetStockQty, weeklyClientDemandQty]
  );

  // Ramp-up curve comparing 1x8, 2x8, 3x8 (and current custom hours if custom)
  const shiftComparisons = useMemo(() => {
    const base = [
      { id: '1x8', label: '1×8 (8 h/j)', hours: 8, color: '#D97706' },
      { id: '2x8', label: '2×8 (16 h/j)', hours: 16, color: '#2563EB' },
      { id: '3x8', label: '3×8 (24 h/j)', hours: 24, color: '#059669' },
    ];
    return base.map((b) => ({
      ...b,
      res: evaluateSafetyStock({
        cycleTimeSec,
        cavities,
        oeePct,
        hoursPerDay: b.hours,
        daysPerWeek,
        targetStockQty,
        weeklyClientDemandQty,
      }),
    }));
  }, [cycleTimeSec, cavities, oeePct, daysPerWeek, targetStockQty, weeklyClientDemandQty]);

  const chartMaxDays = useMemo(() => {
    const slowDays = shiftComparisons[0]?.res.workingDaysNeeded ?? 20;
    const activeDays = result.workingDaysNeeded;
    const ref = Math.max(
      Number.isFinite(slowDays) ? slowDays : 25,
      Number.isFinite(activeDays) ? activeDays : 25,
      5
    );
    return Math.min(180, Math.ceil(ref * 1.1));
  }, [shiftComparisons, result.workingDaysNeeded]);

  const chartMaxQty = useMemo(() => {
    return Math.round(targetStockQty * 1.15);
  }, [targetStockQty]);

  const handleExportCsv = () => {
    const header = [
      'Regime',
      'Heures_par_jour',
      'Jours_par_semaine',
      'Cycle_s',
      'Empreintes',
      'TRS_pct',
      'Pcs_heure',
      'Pcs_jour',
      'Pcs_semaine',
      'Pcs_mois',
      'Expedition_semaine',
      'Gain_net_semaine',
      'Objectif_stock',
      'Heures_requises',
      'Jours_ouvres_requis',
      'Semaines_requises',
      'Jours_calendaires_estimes',
    ].join(';');

    const rows: string[] = [];
    for (const reg of SHIFT_REGIMES) {
      for (const d of [5, 6, 7]) {
        const r = evaluateSafetyStock({
          cycleTimeSec,
          cavities,
          oeePct,
          hoursPerDay: reg.hoursPerDay,
          daysPerWeek: d,
          targetStockQty,
          weeklyClientDemandQty,
        });
        rows.push(
          [
            reg.id,
            reg.hoursPerDay,
            d,
            cycleTimeSec,
            cavities,
            oeePct,
            r.partsPerHour.toFixed(2),
            r.partsPerDay.toFixed(0),
            r.partsPerWeek.toFixed(0),
            r.partsPerMonth.toFixed(0),
            weeklyClientDemandQty,
            r.netPartsPerWeek.toFixed(0),
            targetStockQty,
            Number.isFinite(r.hoursNeeded) ? r.hoursNeeded.toFixed(1) : 'Impossible',
            Number.isFinite(r.workingDaysNeeded) ? r.workingDaysNeeded.toFixed(2) : 'Impossible',
            Number.isFinite(r.weeksNeeded) ? r.weeksNeeded.toFixed(2) : 'Impossible',
            Number.isFinite(r.calendarDaysEstimate) ? r.calendarDaysEstimate.toFixed(1) : 'Impossible',
          ].join(';')
        );
      }
    }

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `runipsys_stock_securite_${targetStockQty}pcs_cycle${cycleTimeSec}s.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart SVG dimensions
  const W = 720;
  const H = 255;
  const padL = 68;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xForDay = (d: number) => padL + (Math.min(chartMaxDays, d) / chartMaxDays) * plotW;
  const yForQty = (q: number) => padT + plotH - (Math.min(chartMaxQty, q) / chartMaxQty) * plotH;

  return (
    <div className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
      {/* Sub-Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <PackageCheck className="w-5 h-5 text-emerald-600" />
              <span className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap">
                Stock de Sécurité Client
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
              <a href="#stock-calc" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Cadence &amp; Délai
              </a>
              <a href="#stock-courbe" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Montée en stock
              </a>
              <a href="#stock-matrice" className="hover:text-slate-950 whitespace-nowrap shrink-0">
                Tableau 1×8 / 2×8 / 3×8
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenInteractiveProduct && (
              <button
                type="button"
                onClick={onOpenInteractiveProduct}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-sky-700" />
                <span>Product Possibility</span>
              </button>
            )}
            {onOpenOperations && (
              <button
                type="button"
                onClick={onOpenOperations}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5 text-violet-700" />
                <span>Ordonnancement</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Telemetry & Quick Case Presets Strip */}
      <div className="bg-slate-100/90 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
            <span className="font-bold text-slate-950">Cycle {cycleTimeSec} s</span>
            <span className="text-slate-300">·</span>
            <span>{cavities} emp.</span>
            <span className="text-slate-300">·</span>
            <span>
              {regimeId === 'custom' ? `${hoursPerDay} h/j` : `${regimeId.toUpperCase()} (${hoursPerDay} h/j)`}
            </span>
            <span className="text-slate-300">·</span>
            <span>{daysPerWeek} j/sem</span>
            <span className="text-slate-300">·</span>
            <span>TRS {oeePct} %</span>
            <span className="text-slate-300">·</span>
            <span className="font-bold text-emerald-700">
              {fmtInt(targetStockQty)} pcs → {result.formattedWorkingDuration}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Exemples :</span>
            {[
              { label: '55 s · 2×8 · 5j · 12 000 pcs', tc: 55, reg: '2x8' as const, d: 5, q: 12000, cav: 1 },
              { label: '55 s · 3×8 · 7j · 12 000 pcs', tc: 55, reg: '3x8' as const, d: 7, q: 12000, cav: 1 },
              { label: '55 s · 1×8 · 5j · 12 000 pcs', tc: 55, reg: '1x8' as const, d: 5, q: 12000, cav: 1 },
              { label: '35 s · 4 emp · 3×8 · 50 000 pcs', tc: 35, reg: '3x8' as const, d: 5, q: 50000, cav: 4 },
            ].map((p) => {
              const active =
                cycleTimeSec === p.tc &&
                regimeId === p.reg &&
                daysPerWeek === p.d &&
                targetStockQty === p.q &&
                cavities === p.cav;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setCycleTimeSec(p.tc);
                    selectRegime(p.reg);
                    setDaysPerWeek(p.d);
                    setTargetStockQty(p.q);
                    setCavities(p.cav);
                  }}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white border-emerald-600 text-emerald-700 font-semibold'
                      : 'bg-white/80 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8">
        <section id="stock-calc" className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Panel (360px) */}
          <aside className="w-full lg:w-[360px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {/* Group 1: Cycle & Cavities */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="stock-cycle-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Temps de cycle total
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="stock-cycle-input"
                      type="number"
                      min={1}
                      max={600}
                      step={1}
                      value={cycleTimeSec}
                      onChange={(e) => setCycleTimeSec(Math.max(1, Number(e.target.value) || 1))}
                      className="w-20 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">sec</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Curseur temps de cycle en secondes"
                  min={5}
                  max={180}
                  step={1}
                  value={Math.min(180, cycleTimeSec)}
                  onChange={(e) => setCycleTimeSec(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="grid grid-cols-4 gap-1.5">
                  {[25, 40, 55, 75].map((tc) => (
                    <button
                      key={tc}
                      type="button"
                      onClick={() => setCycleTimeSec(tc)}
                      className={`py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        cycleTimeSec === tc
                          ? 'bg-emerald-600 text-white border-emerald-600 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {tc} s
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="stock-cavities-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Empreintes moule
                  </label>
                  <input
                    id="stock-cavities-input"
                    type="number"
                    min={1}
                    max={128}
                    step={1}
                    value={cavities}
                    onChange={(e) => setCavities(Math.max(1, Math.round(Number(e.target.value) || 1)))}
                    className="w-20 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 4, 8, 16].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCavities(c)}
                      className={`py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        cavities === c
                          ? 'bg-slate-900 text-white border-slate-900 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {c} emp
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Group 2: Shift Regime & Days/Week */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Temps travaillé par jour
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {SHIFT_REGIMES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => selectRegime(r.id)}
                      className={`py-2 px-1.5 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer ${
                        regimeId === r.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label htmlFor="stock-hours-day" className="text-xs text-slate-600">
                    Heures productives / jour
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="stock-hours-day"
                      type="number"
                      min={1}
                      max={24}
                      step={0.5}
                      value={hoursPerDay}
                      onChange={(e) => {
                        setRegimeId('custom');
                        setHoursPerDay(Math.max(1, Math.min(24, Number(e.target.value) || 8)));
                      }}
                      className="w-20 px-2 py-1 text-right text-sm font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">h/j</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Jours travaillés par semaine
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysPerWeek(d)}
                      className={`py-2 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer ${
                        daysPerWeek === d
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {d} j / sem
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Group 3: Safety Stock Target & OEE */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="stock-target-qty"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Objectif stock sécurité
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="stock-target-qty"
                      type="number"
                      min={10}
                      max={2000000}
                      step={500}
                      value={targetStockQty}
                      onChange={(e) =>
                        setTargetStockQty(Math.max(10, Math.round(Number(e.target.value) || 1000)))
                      }
                      className="w-28 px-2 py-1 text-right text-sm font-mono tabular-nums font-bold border border-slate-300 rounded bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">pcs</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[5000, 12000, 25000, 50000].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setTargetStockQty(q)}
                      className={`py-1 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        targetStockQty === q
                          ? 'bg-emerald-600 text-white border-emerald-600 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {(q / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="stock-oee-input"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    TRS / Rendement atelier
                  </label>
                  <span className="text-xs font-mono font-semibold text-slate-900">{oeePct} %</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[80, 85, 90, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setOeePct(pct)}
                      className={`py-1 text-xs font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        oeePct === pct
                          ? 'bg-slate-900 text-white border-slate-900 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {pct} %
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="stock-demand-input" className="text-xs font-semibold text-slate-700">
                    Expédition client / semaine
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id="stock-demand-input"
                      type="number"
                      min={0}
                      max={500000}
                      step={250}
                      value={weeklyClientDemandQty}
                      onChange={(e) =>
                        setWeeklyClientDemandQty(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-24 px-2 py-1 text-right text-xs font-mono tabular-nums font-semibold border border-slate-300 rounded bg-white"
                    />
                    <span className="text-[11px] font-mono text-slate-500">pcs/sem</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1500, 3000, 5000].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setWeeklyClientDemandQty(q)}
                      className={`py-1 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer ${
                        weeklyClientDemandQty === q
                          ? 'bg-slate-900 text-white border-slate-900 font-medium'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {q === 0 ? '0' : `${(q / 1000).toFixed(1)}k`}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Laisser à 0 pour une campagne dédiée au stock ; sinon calcule le gain net/semaine.
                </p>
              </div>
            </div>
          </aside>

          {/* Right Panel: KPIs + Chart */}
          <div className="flex-1 min-w-0 space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Constitution d’un stock de {fmtInt(targetStockQty)} pièces — Cycle {cycleTimeSec} s ({cavities}{' '}
                emp.)
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Régime {hoursPerDay} h/jour · {daysPerWeek} jours/semaine · TRS {oeePct} %
                {weeklyClientDemandQty > 0
                  ? ` · Expédition client ${fmtInt(weeklyClientDemandQty)} pcs/sem (net : +${fmtInt(
                      result.netPartsPerWeek
                    )} pcs/sem)`
                  : ' · Production 100 % dédiée au stock de sécurité'}
                .
              </p>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Cadence par heure
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {result.partsPerHour.toFixed(1)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">pcs/h</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {fmtInt(result.partsPerShift8h)} pcs / équipe 8h ({result.cyclesPerHour.toFixed(1)} cyc/h)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Production par jour ({hoursPerDay} h)
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                    {fmtInt(result.partsPerDay)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">pcs/j</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {weeklyClientDemandQty > 0
                    ? `Net stock : ${fmtInt(result.netPartsPerDay)} pcs/j ouvré`
                    : `${fmtInt(result.partsPerShift8h)} pcs × ${(hoursPerDay / 8).toFixed(1)} postes`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  Par semaine &amp; par mois
                </div>
                <div className="mt-2 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-blue-700">
                    {fmtInt(result.partsPerWeek)}
                  </span>
                  <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">pcs/sem</span>
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-500">
                  {weeklyClientDemandQty > 0
                    ? `Net : ${fmtInt(result.netPartsPerWeek)} pcs/sem · ${fmtInt(result.partsPerMonth)} /mois`
                    : `${fmtInt(result.partsPerMonth)} pcs/mois (base 4,33 sem)`}
                </div>
              </div>

              <div className="bg-white border border-emerald-300 bg-emerald-50/40 rounded-lg p-4">
                <div className="text-xs uppercase tracking-wider text-emerald-800 font-semibold">
                  Temps pour {fmtInt(targetStockQty)} pcs
                </div>
                <div className="mt-2 flex items-baseline">
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums ${
                      result.isNetBuildPositive ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {Number.isFinite(result.workingDaysNeeded)
                      ? result.workingDaysNeeded.toFixed(1)
                      : 'Impossible'}
                  </span>
                  {Number.isFinite(result.workingDaysNeeded) && (
                    <span className="text-xs uppercase font-mono text-emerald-700 ml-1.5">
                      j ouvrés
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-700">
                  {Number.isFinite(result.hoursNeeded)
                    ? `${result.hoursNeeded.toFixed(1)} h · ${result.weeksNeeded.toFixed(
                        2
                      )} sem (~${result.calendarDaysEstimate.toFixed(0)} j cal.)`
                    : 'Expédition ≥ production'}
                </div>
              </div>
            </div>

            {!result.isNetBuildPositive && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900">
                <span className="font-bold">✖ Stockage impossible en l’état : </span>
                l’expédition client hebdomadaire ({fmtInt(weeklyClientDemandQty)} pcs/sem) dépasse ou
                égale la capacité de production ({fmtInt(result.partsPerWeek)} pcs/sem). Passez en 3×8
                ou ajoutez des jours/semaine.
              </div>
            )}

            {/* Exact Duration Breakdown Strip */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Durée exacte travaillée
                </p>
                <p className="text-sm font-mono font-bold text-slate-900 mt-1">
                  {result.formattedWorkingDuration}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Heures machine nettes
                </p>
                <p className="text-sm font-mono font-bold text-slate-900 mt-1">
                  {Number.isFinite(result.hoursNeeded) ? `${result.hoursNeeded.toFixed(1)} h` : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Équipes de 8 h requises
                </p>
                <p className="text-sm font-mono font-bold text-slate-900 mt-1">
                  {Number.isFinite(result.shifts8hNeeded)
                    ? `${result.shifts8hNeeded.toFixed(1)} postes`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Délai calendaire estimé
                </p>
                <p className="text-sm font-mono font-bold text-emerald-700 mt-1">
                  {Number.isFinite(result.calendarDaysEstimate)
                    ? `${result.calendarDaysEstimate.toFixed(1)} jours (${result.monthsNeeded.toFixed(
                        2
                      )} mois)`
                    : '—'}
                </p>
              </div>
            </div>

            {/* Ramp-up Chart comparing 1x8, 2x8, 3x8 */}
            <div id="stock-courbe" className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Courbe de montée en stock (jours ouvrés) — comparaison 1×8 vs 2×8 vs 3×8
                  </h2>
                  <p className="text-xs text-slate-500">
                    Évolution du cumul net de pièces jusqu’à l’objectif de {fmtInt(targetStockQty)} pièces.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                {shiftComparisons.map((sc) => (
                  <div key={sc.id} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <span
                      className="w-3 h-0.5 inline-block"
                      style={{ backgroundColor: sc.color }}
                    />
                    <span className="font-semibold text-slate-800">{sc.label}</span>
                    <span className="text-slate-500">
                      (
                      {Number.isFinite(sc.res.workingDaysNeeded)
                        ? `${sc.res.workingDaysNeeded.toFixed(1)} j`
                        : '∞'}
                      )
                    </span>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[540px] h-auto">
                  {/* Y grid */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const q = chartMaxQty * frac;
                    const y = yForQty(q);
                    return (
                      <g key={frac}>
                        <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                        <text
                          x={padL - 8}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="10"
                          fill="#64748B"
                          fontFamily="monospace"
                        >
                          {fmtInt(q)}
                        </text>
                      </g>
                    );
                  })}

                  {/* X ticks */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const d = Math.round(chartMaxDays * frac);
                    const x = xForDay(d);
                    return (
                      <g key={frac}>
                        <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="#F1F5F9" strokeWidth="1" />
                        <text
                          x={x}
                          y={H - padB + 15}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#64748B"
                          fontFamily="monospace"
                        >
                          {d} j
                        </text>
                      </g>
                    );
                  })}

                  {/* Target stock horizontal dashed line */}
                  <line
                    x1={padL}
                    y1={yForQty(targetStockQty)}
                    x2={W - padR}
                    y2={yForQty(targetStockQty)}
                    stroke="#DC2626"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={padL + 6}
                    y={yForQty(targetStockQty) - 5}
                    fontSize="10"
                    fontWeight="700"
                    fill="#DC2626"
                    fontFamily="monospace"
                  >
                    Objectif stock = {fmtInt(targetStockQty)} pcs
                  </text>

                  {/* Lines for 1x8, 2x8, 3x8 */}
                  {shiftComparisons.map((sc) => {
                    if (!sc.res.isNetBuildPositive) return null;
                    const dEnd = Math.min(chartMaxDays, sc.res.workingDaysNeeded);
                    const qEnd = sc.res.netPartsPerDay * dEnd;
                    return (
                      <g key={sc.id}>
                        <line
                          x1={xForDay(0)}
                          y1={yForQty(0)}
                          x2={xForDay(dEnd)}
                          y2={yForQty(qEnd)}
                          stroke={sc.color}
                          strokeWidth={regimeId === sc.id ? 3 : 1.8}
                        />
                        {sc.res.workingDaysNeeded <= chartMaxDays && (
                          <circle
                            cx={xForDay(sc.res.workingDaysNeeded)}
                            cy={yForQty(targetStockQty)}
                            r="4.2"
                            fill={sc.color}
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* Complete Matrix 1x8 / 2x8 / 3x8 x 5 / 6 / 7 days */}
        <section id="stock-matrice" className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tableau récapitulatif complet : Régimes 1×8 / 2×8 / 3×8 × 5 / 6 / 7 jours
              </h2>
              <p className="text-xs text-slate-500">
                Cycle {cycleTimeSec} s · {cavities} empreinte{cavities > 1 ? 's' : ''} · TRS {oeePct} % ·
                Objectif {fmtInt(targetStockQty)} pièces. Cliquez sur une ligne pour appliquer le régime.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Régime &amp; Jours/sem</th>
                  <th className="py-3 px-3 text-right">Pcs / heure</th>
                  <th className="py-3 px-3 text-right">Pcs / jour</th>
                  <th className="py-3 px-3 text-right">Pcs / semaine</th>
                  <th className="py-3 px-3 text-right">Pcs / mois</th>
                  <th className="py-3 px-3 text-right">Heures pour {fmtInt(targetStockQty)}</th>
                  <th className="py-3 px-3 text-right">Jours ouvrés</th>
                  <th className="py-3 px-4 text-right">Semaines (calendaire)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {SHIFT_REGIMES.flatMap((reg) =>
                  [5, 6, 7].map((d) => {
                    const r = evaluateSafetyStock({
                      cycleTimeSec,
                      cavities,
                      oeePct,
                      hoursPerDay: reg.hoursPerDay,
                      daysPerWeek: d,
                      targetStockQty,
                      weeklyClientDemandQty,
                    });
                    const isActive = regimeId === reg.id && daysPerWeek === d;
                    return (
                      <tr
                        key={`${reg.id}-${d}`}
                        onClick={() => {
                          selectRegime(reg.id);
                          setDaysPerWeek(d);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isActive ? 'bg-emerald-50/90' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {reg.label} · {d} j/sem
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {r.partsPerHour.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {fmtInt(r.partsPerDay)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-blue-700">
                          {fmtInt(r.partsPerWeek)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {fmtInt(r.partsPerMonth)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {Number.isFinite(r.hoursNeeded) ? `${r.hoursNeeded.toFixed(1)} h` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-700">
                          {Number.isFinite(r.workingDaysNeeded)
                            ? `${r.workingDaysNeeded.toFixed(1)} j`
                            : 'Impossible'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                          {Number.isFinite(r.weeksNeeded)
                            ? `${r.weeksNeeded.toFixed(2)} sem (~${r.calendarDaysEstimate.toFixed(
                                0
                              )} j)`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
