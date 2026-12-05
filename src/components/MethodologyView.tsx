import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Link2,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  METHOD_SCENARIOS,
  METHODOLOGY_CONCEPTS,
  type MethodCategory,
  type MethodologyConcept,
} from '../data/methodologyData';
import type { BuiltinRouteId } from '../types/app';
import { MethodologyVisual } from './MethodologyVisuals';

interface MethodologyViewProps {
  onNavigate?: (route: BuiltinRouteId) => void;
}

type MethodologyTab = 'flow' | 'library';

const CONCEPT_CATEGORIES: ('Tous' | MethodCategory)[] = [
  'Tous',
  'Cadrage & Analyse Fonctionnelle',
  'Qualité & Risques (AMDEC / MSP)',
  'Achats & Flux',
  'Lean & Résolution',
];

export function MethodologyView({ onNavigate }: MethodologyViewProps) {
  const [activeTab, setActiveTab] = useState<MethodologyTab>('flow');

  // Interactive Scenario Flow state
  const [scenarioId, setScenarioId] = useState<string>(METHOD_SCENARIOS[0].id);
  const [activeStepId, setActiveStepId] = useState<string>(METHOD_SCENARIOS[0].steps[0].id);
  const [expandAllSteps, setExpandAllSteps] = useState<boolean>(false);
  const [checkedChecklist, setCheckedChecklist] = useState<Record<string, boolean>>({});
  const [situationQuery, setSituationQuery] = useState<string>('');

  // Concept Library state + navigation history
  const [categoryFilter, setCategoryFilter] = useState<'Tous' | MethodCategory>('Tous');
  const [conceptSearch, setConceptSearch] = useState<string>('');
  const [focusedConceptId, setFocusedConceptId] = useState<string>('amdec');
  const [conceptHistory, setConceptHistory] = useState<string[]>([]);

  const activeScenario = useMemo(
    () => METHOD_SCENARIOS.find((s) => s.id === scenarioId) ?? METHOD_SCENARIOS[0],
    [scenarioId]
  );

  const handleSelectScenario = (id: string) => {
    const sc = METHOD_SCENARIOS.find((s) => s.id === id);
    setScenarioId(id);
    if (sc && sc.steps.length > 0) {
      setActiveStepId(sc.steps[0].id);
    }
  };

  const handleMatchSituation = () => {
    const q = situationQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('fournisseur') || q.includes('achat') || q.includes('chine') || q.includes('kraljic') || q.includes('stock')) {
      handleSelectScenario('supplier-sourcing');
    } else if (q.includes('fuite') || q.includes('probl') || q.includes('rebut') || q.includes('fnc') || q.includes('8d') || q.includes('sav')) {
      handleSelectScenario('quality-incident');
    } else if (q.includes('délai') || q.includes('atelier') || q.includes('lean') || q.includes('vsm') || q.includes('smed') || q.includes('bpm')) {
      handleSelectScenario('lean-workshop');
    } else {
      handleSelectScenario('control-part-process');
    }
  };

  const openConceptDetail = (conceptId: string, pushHistory = true) => {
    if (pushHistory && activeTab === 'library' && focusedConceptId !== conceptId) {
      setConceptHistory((prev) => [...prev, focusedConceptId]);
    }
    setCategoryFilter('Tous');
    setConceptSearch('');
    setFocusedConceptId(conceptId);
    setActiveTab('library');
  };

  const handleSelectDirectoryConcept = (conceptId: string) => {
    if (focusedConceptId !== conceptId) {
      setConceptHistory((prev) => [...prev, focusedConceptId]);
    }
    setFocusedConceptId(conceptId);
  };

  const goBackConcept = () => {
    setConceptHistory((prev) => {
      if (prev.length === 0) return prev;
      const lastId = prev[prev.length - 1];
      setCategoryFilter('Tous');
      setConceptSearch('');
      setFocusedConceptId(lastId);
      return prev.slice(0, -1);
    });
  };

  const filteredConcepts = useMemo(() => {
    const q = conceptSearch.trim().toLowerCase();
    return METHODOLOGY_CONCEPTS.filter((c) => {
      if (categoryFilter !== 'Tous' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.definition.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.industrialExample.toLowerCase().includes(q) ||
        (c.standardRef ?? '').toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, conceptSearch]);

  const focusedConcept: MethodologyConcept = useMemo(
    () =>
      filteredConcepts.find((c) => c.id === focusedConceptId) ??
      METHODOLOGY_CONCEPTS.find((c) => c.id === focusedConceptId) ??
      filteredConcepts[0] ??
      METHODOLOGY_CONCEPTS[0],
    [filteredConcepts, focusedConceptId]
  );

  const prevConceptLabel = useMemo(() => {
    if (conceptHistory.length === 0) return null;
    const prevId = conceptHistory[conceptHistory.length - 1];
    return METHODOLOGY_CONCEPTS.find((c) => c.id === prevId)?.shortName ?? prevId;
  }, [conceptHistory]);

  const toggleChecklistItem = (key: string) => {
    setCheckedChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalChecklistCount = activeScenario.steps.reduce((sum, st) => sum + st.checklist.length, 0);
  const doneChecklistCount = activeScenario.steps.reduce(
    (sum, st) =>
      sum + st.checklist.filter((_, idx) => checkedChecklist[`${st.id}-${idx}`]).length,
    0
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <header className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Méthodes &amp; Génie Industriel · RUNIPSYS V1.3</span>
            <span aria-hidden="true">·</span>
            <span>Bête à cornes · Pieuvre · QQOQCCP · AMDEC IEC 60812 · Kraljic · ANOVA · APS · BPM</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 text-balance">
            Méthodologie &amp; Boîte à Outils Interactive
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Déroulez un flux méthode pas à pas, naviguez entre les concepts amont/aval et utilisez directement
            l’outil interactif intégré de chaque méthode pour la réaliser.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-300 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('flow')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'flow'
                ? 'bg-[#0B192C] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>1. Flux Méthode Interactif</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'library'
                ? 'bg-[#0B192C] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>2. Définitions &amp; Outils ({METHODOLOGY_CONCEPTS.length})</span>
          </button>
        </div>
      </header>

      {/* TAB 1: INTERACTIVE METHOD FLOW */}
      {activeTab === 'flow' && (
        <div className="space-y-6">
          {/* Scenario selector & custom situation matcher */}
          <section className="bg-white border border-slate-300 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950">
                  Choisissez votre situation ou décrivez votre besoin
                </h2>
                <p className="text-xs text-slate-600">
                  L’assistant génère d’abord le flux d’étapes ordonné, puis cliquez sur chaque bloc pour
                  développer la checklist, ouvrir les définitions et manipuler les outils.
                </p>
              </div>

              <div className="flex items-center gap-2 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={situationQuery}
                    onChange={(e) => setSituationQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleMatchSituation();
                    }}
                    placeholder="Ex: contrôler fabrication pièce, fournisseur Chine, fuite..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleMatchSituation}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-600 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Cibler</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {METHOD_SCENARIOS.map((sc) => {
                const active = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSelectScenario(sc.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      active
                        ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                        : 'bg-slate-50 text-slate-900 border-slate-300 hover:border-sky-600 hover:bg-white'
                    }`}
                  >
                    <div className="space-y-1">
                      <span
                        className={`text-[10px] font-bold ${
                          active ? 'text-sky-300' : 'text-sky-800'
                        }`}
                      >
                        {sc.domainLabel}
                      </span>
                      <p className="text-xs font-extrabold leading-snug">{sc.situationTitle}</p>
                    </div>
                    <p
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {sc.steps.length} étapes · Cliquer pour dérouler →
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Visual Interactive Pipeline Flow */}
          <section className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="space-y-1">
                <p className="text-xs font-bold text-sky-800">{activeScenario.userPromptExample}</p>
                <h2 className="text-lg font-extrabold text-slate-950">
                  {activeScenario.situationTitle}
                </h2>
                <p className="text-xs text-slate-600">{activeScenario.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5 rounded-lg tabular-nums">
                  Progression : {doneChecklistCount} / {totalChecklistCount} actions
                </span>
                <button
                  type="button"
                  onClick={() => setExpandAllSteps((v) => !v)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {expandAllSteps ? 'Vue étape ciblée' : 'Tout déplier'}
                </button>
              </div>
            </div>

            {/* Clickable Horizontal Workflow Diagram */}
            <div className="overflow-x-auto pb-2">
              <div className="flex items-stretch gap-2 min-w-[780px]">
                {activeScenario.steps.map((st, idx) => {
                  const isActive = st.id === activeStepId;
                  const stepDoneCount = st.checklist.filter(
                    (_, cIdx) => checkedChecklist[`${st.id}-${cIdx}`]
                  ).length;
                  const allDone = stepDoneCount === st.checklist.length;
                  return (
                    <div key={st.id} className="flex items-center flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveStepId(st.id)}
                        className={`w-full h-full p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isActive
                            ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-sm'
                            : allDone
                            ? 'bg-emerald-50 border-emerald-300 text-slate-950 hover:border-emerald-500'
                            : 'bg-slate-50 border-slate-300 text-slate-900 hover:border-sky-600 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-mono font-extrabold ${
                              isActive
                                ? 'text-sky-400'
                                : allDone
                                ? 'text-emerald-700'
                                : 'text-sky-800'
                            }`}
                          >
                            ÉTAPE {st.stepNumber}
                          </span>
                          <span
                            className={`text-[10px] font-mono tabular-nums ${
                              isActive ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {stepDoneCount}/{st.checklist.length}
                          </span>
                        </div>

                        <p className="text-xs font-extrabold leading-snug">{st.title}</p>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {st.tools.map((tl) => (
                            <span
                              key={tl.conceptId}
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                isActive
                                  ? 'bg-sky-900/60 text-sky-200 border-sky-700'
                                  : 'bg-white text-slate-700 border-slate-300'
                              }`}
                            >
                              {tl.label}
                            </span>
                          ))}
                        </div>
                      </button>

                      {idx < activeScenario.steps.length - 1 && (
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mx-1" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Expandable Step Details */}
            <div className="space-y-4">
              {activeScenario.steps.map((st) => {
                const isExpanded = expandAllSteps || st.id === activeStepId;
                return (
                  <article
                    key={`detail-${st.id}`}
                    className={`border rounded-xl transition-colors ${
                      isExpanded ? 'border-sky-600 bg-white' : 'border-slate-300 bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveStepId(st.id)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-extrabold text-sky-800 shrink-0">
                          {st.stepNumber}
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-950 truncate">
                          {st.title}
                        </h3>
                        <span className="hidden sm:inline text-xs text-slate-500">
                          · {st.roleSummary} ({st.durationHint})
                        </span>
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-2 border-t border-slate-200 space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                          {/* Left: Objective + Actionable Checklist */}
                          <div className="lg:col-span-7 space-y-3">
                            <p className="text-xs text-slate-700 leading-relaxed">
                              <strong className="text-slate-950">Objectif :</strong> {st.objective}
                            </p>

                            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                              <p className="text-xs font-extrabold text-slate-900">
                                Actions terrain à dérouler
                              </p>
                              <div className="space-y-1.5">
                                {st.checklist.map((item, idx) => {
                                  const key = `${st.id}-${idx}`;
                                  const done = Boolean(checkedChecklist[key]);
                                  return (
                                    <label
                                      key={key}
                                      className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer select-none py-0.5"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={done}
                                        onChange={() => toggleChecklistItem(key)}
                                        className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                                      />
                                      <span className={done ? 'line-through text-slate-500' : ''}>
                                        {item}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* Right: Example, Deliverable, Trap, Linked Tools */}
                          <div className="lg:col-span-5 space-y-3 text-xs">
                            <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1">
                              <p className="font-extrabold text-sky-950">Exemple appliqué</p>
                              <p className="text-slate-800 leading-relaxed">{st.concreteExample}</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-0.5">
                                <p className="font-bold text-emerald-900">Livrable attendu</p>
                                <p className="text-slate-800">{st.deliverable}</p>
                              </div>
                              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-0.5">
                                <p className="font-bold text-amber-900">Piège à éviter</p>
                                <p className="text-slate-800">{st.trapToAvoid}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {st.tools.map((tl) => (
                                <button
                                  key={`go-${tl.conceptId}`}
                                  type="button"
                                  onClick={() => openConceptDetail(tl.conceptId, false)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 border border-sky-300 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                  <span>Définition &amp; Outil : {tl.label}</span>
                                </button>
                              ))}

                              {st.linkedRoute && onNavigate && (
                                <button
                                  type="button"
                                  onClick={() => onNavigate(st.linkedRoute!.route)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
                                >
                                  <span>{st.linkedRoute.label}</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: CONCEPTS, DEFINITIONS & INTERACTIVE TOOLS LIBRARY */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          {/* Category Filter + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1.5 bg-white border border-slate-300 rounded-xl overflow-x-auto shadow-xs">
              {CONCEPT_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B192C] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={conceptSearch}
                onChange={(e) => setConceptSearch(e.target.value)}
                placeholder="Rechercher AMDEC, Bête à cornes, Pieuvre..."
                className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Directory List */}
            <aside className="xl:col-span-4 bg-white border border-slate-300 rounded-2xl divide-y divide-slate-200 overflow-hidden shadow-xs">
              {filteredConcepts.map((c) => {
                const active = c.id === focusedConcept.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectDirectoryConcept(c.id)}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      active ? 'bg-[#0B192C] text-white' : 'hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p
                        className={`text-[10px] font-bold ${
                          active ? 'text-sky-300' : 'text-sky-800'
                        }`}
                      >
                        {c.category}
                      </p>
                      <p className="text-xs font-extrabold truncate">{c.shortName}</p>
                      <p
                        className={`text-[11px] line-clamp-1 ${
                          active ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {c.tagline}
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 ${
                        active ? 'text-sky-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
              {filteredConcepts.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-600">
                  Aucun concept trouvé pour cette recherche.
                </div>
              )}
            </aside>

            {/* Right Interactive Concept Workspace */}
            <section className="xl:col-span-8 bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
              {/* Breadcrumb Back Navigation */}
              {prevConceptLabel && (
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={goBackConcept}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour à « {prevConceptLabel} »</span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-500">
                    Navigation croisée ({conceptHistory.length})
                  </span>
                </div>
              )}

              {/* Title + Norme + External Calculator */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-sky-800">{focusedConcept.category}</span>
                    {focusedConcept.standardRef && (
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                        {focusedConcept.standardRef}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-950">{focusedConcept.name}</h2>
                  <p className="text-xs font-semibold text-slate-600">{focusedConcept.tagline}</p>
                </div>

                {focusedConcept.relatedCalculator && onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate(focusedConcept.relatedCalculator!.route)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{focusedConcept.relatedCalculator.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Definition & Rule */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <h3 className="text-xs font-extrabold text-slate-950">Définition &amp; Rôle</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {focusedConcept.definition}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <h3 className="text-xs font-extrabold text-slate-950">Quand l’utiliser &amp; Règle clé</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {focusedConcept.whenToUse}
                  </p>
                  <p className="text-[11px] font-mono font-bold text-sky-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 mt-1">
                    {focusedConcept.keyFormulaOrRule}
                  </p>
                </div>
              </div>

              {/* 3 Pillars / Enjeux */}
              {focusedConcept.pillars && focusedConcept.pillars.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {focusedConcept.pillars.map((pl) => (
                    <div
                      key={pl.title}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1"
                    >
                      <h4 className="text-xs font-extrabold text-slate-950">{pl.title}</h4>
                      <p className="text-[11.5px] text-slate-700 leading-snug">{pl.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Prerequisite Callout with Direct Clickable Links (e.g., Bête à cornes, Pieuvre inside AMDEC) */}
              {focusedConcept.prerequisitesNote && (
                <div className="p-4 bg-sky-50/80 border border-sky-300 rounded-xl space-y-2.5">
                  <div className="flex items-start gap-2">
                    <Link2 className="w-4 h-4 text-sky-800 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-xs font-extrabold text-sky-950">
                        {focusedConcept.prerequisitesNote.title}
                      </h3>
                      <p className="text-xs text-slate-800 leading-relaxed">
                        {focusedConcept.prerequisitesNote.text}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    {focusedConcept.prerequisitesNote.conceptLinks.map((lnk) => (
                      <button
                        key={`pre-${lnk.conceptId}`}
                        type="button"
                        onClick={() => openConceptDetail(lnk.conceptId, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors cursor-pointer shadow-xs"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Ouvrir définition &amp; outil : {lnk.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive Tool for Doing It */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-slate-950 inline-flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-800" />
                    <span>Outil Interactif pour le Réaliser ({focusedConcept.shortName})</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Modifiez les curseurs, champs ou tableaux ci-dessous
                  </span>
                </div>
                <MethodologyVisual visualKey={focusedConcept.visualKey} />
              </div>

              {/* Optional Sample Table (e.g., AMDEC practical example) */}
              {focusedConcept.sampleTable && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-slate-950">
                    {focusedConcept.sampleTable.title}
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-200">
                          {focusedConcept.sampleTable.headers.map((h) => (
                            <th key={h} className="px-2.5 py-2 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {focusedConcept.sampleTable.rows.map((row, rIdx) => (
                          <tr key={`st-row-${rIdx}`}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={`st-cell-${rIdx}-${cIdx}`}
                                className={`px-2.5 py-2 ${
                                  cIdx === 0 ? 'font-bold text-slate-950' : 'text-slate-700'
                                } ${
                                  cIdx >= 4 && cIdx <= 7 ? 'font-mono font-bold text-center' : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Steps + Example + Trap */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <h3 className="text-xs font-extrabold text-slate-950">
                    Démarche en {focusedConcept.steps.length} étapes
                  </h3>
                  <ol className="space-y-1.5 text-xs text-slate-700">
                    {focusedConcept.steps.map((st, idx) => (
                      <li key={`cstep-${idx}`} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="space-y-3">
                  <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1">
                    <h3 className="text-xs font-extrabold text-sky-950">
                      Exemple concret RUNIPSYS / Usine
                    </h3>
                    <p className="text-xs text-slate-800 leading-relaxed">
                      {focusedConcept.industrialExample}
                    </p>
                  </div>
                  <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl space-y-1">
                    <h3 className="text-xs font-extrabold text-amber-950">Piège classique</h3>
                    <p className="text-xs text-amber-950 leading-relaxed">
                      {focusedConcept.pitfallToAvoid}
                    </p>
                  </div>
                </div>
              </div>

              {/* Related Concepts Cross-Links (Amont / Complément / Aval) */}
              {focusedConcept.relatedConcepts.length > 0 && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  <h3 className="text-xs font-extrabold text-slate-950 inline-flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-sky-800" />
                    <span>Concepts &amp; Outils Liés (Amont · Complément · Aval)</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {focusedConcept.relatedConcepts.map((rel) => {
                      const relColor =
                        rel.relation === 'Amont'
                          ? 'bg-sky-100 text-sky-900 border-sky-300'
                          : rel.relation === 'Aval'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-slate-100 text-slate-800 border-slate-300';
                      return (
                        <button
                          key={`rel-${rel.conceptId}-${rel.label}`}
                          type="button"
                          onClick={() => openConceptDetail(rel.conceptId, true)}
                          className="p-3.5 bg-slate-50 hover:bg-white border border-slate-200 hover:border-sky-600 rounded-xl text-left transition-all cursor-pointer flex flex-col justify-between gap-2 group"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded border ${relColor}`}
                              >
                                {rel.relation}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-700 transition-colors" />
                            </div>
                            <p className="text-xs font-extrabold text-slate-950">{rel.label}</p>
                            <p className="text-[11px] text-slate-600 leading-snug">{rel.summary}</p>
                          </div>
                          <span className="text-[11px] font-bold text-sky-800 group-hover:underline">
                            Définition &amp; Outil →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
