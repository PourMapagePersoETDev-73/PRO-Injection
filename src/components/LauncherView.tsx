import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  ExternalLink,
  Link2,
  Pencil,
  Pin,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import logisticsFlowImg from '../assets/images/logistics_flow_factory_1795808512591.jpg';
import thermalGaugeImg from '../assets/images/thermal_precision_gauge_1795808512453.jpg';
import { buildAppUrl } from '../App';
import { PRODUCT_FAMILIES, type ProductFamilySpec } from '../data/interactiveProductData';
import type {
  AppCategory,
  LauncherAppItem,
  PlannerTask,
  SavedDilatationRecord,
  SavedProductStudy,
} from '../types/app';
import { assetUrl } from '../utils/assetUrl';
import { AppIcon } from './AppIcon';
import type { CompanyTabId } from './CompanyAndEnergyView';
import { GammeDetailModal } from './GammeDetailModal';
import { PWAInstallButton } from './PWAInstallButton';

interface LauncherViewProps {
  apps: LauncherAppItem[];
  studies: SavedProductStudy[];
  dilatationRecords: SavedDilatationRecord[];
  tasks: PlannerTask[];
  onLaunchApp: (app: LauncherAppItem) => void;
  onOpenCompany: (tab?: CompanyTabId) => void;
  onOpenIndustry40: () => void;
  onOpenThermoBar: () => void;
  onOpenTorque: () => void;
  onOpenBending: () => void;
  onOpenLzBending: () => void;
  onOpenNozzleBench: () => void;
  onOpenSafetyStock: () => void;
  onOpenCompanyFinance: () => void;
  onOpenAddApp: () => void;
  onEditApp: (app: LauncherAppItem) => void;
  onDeleteApp: (id: string) => void;
  onTogglePin: (id: string) => void;
  onCopyStandaloneLink: (app: LauncherAppItem) => void;
  onOpenStudy: (study: SavedProductStudy) => void;
  onSendPlateToDilatation: (lengthMm: number, label: string) => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (file: File) => void;
  onShareWorkspaceUrl: () => void;
}

const CATEGORIES: ('Toutes' | AppCategory)[] = [
  'Toutes',
  'Ingénierie',
  'Calcul',
  '3D & CAO',
  'Gestion',
  'Mes ajouts',
];

const APP_CARD_ILLUSTRATIONS: Record<string, { src: string; fit: 'cover' | 'contain' }> = {
  'interactive-product': {
    src: PRODUCT_FAMILIES[0].realisticImageUrl,
    fit: 'cover',
  },
  dilatation: { src: thermalGaugeImg, fit: 'cover' },
  thermobar: { src: thermalGaugeImg, fit: 'cover' },
  torque: { src: PRODUCT_FAMILIES[1].realisticImageUrl, fit: 'cover' },
  bending: { src: PRODUCT_FAMILIES[4].realisticImageUrl, fit: 'cover' },
  'lz-bending': { src: thermalGaugeImg, fit: 'cover' },
  'nozzle-heating-bench': { src: thermalGaugeImg, fit: 'cover' },
  'safety-stock': { src: logisticsFlowImg, fit: 'cover' },
  'modeler-3d': {
    src: PRODUCT_FAMILIES[3].realisticImageUrl,
    fit: 'cover',
  },
  operations: { src: logisticsFlowImg, fit: 'cover' },
  'my-scope': { src: assetUrl('/assets/runipsys/company/mery_hq.jpg'), fit: 'cover' },
  'company-finance': { src: assetUrl('/assets/runipsys/company/mery_hq.jpg'), fit: 'cover' },
  company: { src: assetUrl('/assets/runipsys/company/mery_hq.jpg'), fit: 'cover' },
  'industry-40': { src: assetUrl('/assets/runipsys/company/machine_super_ntj.jpg'), fit: 'cover' },
  planner: {
    src: PRODUCT_FAMILIES[2].realisticImageUrl,
    fit: 'cover',
  },
};

export function LauncherView({
  apps,
  studies,
  dilatationRecords,
  tasks,
  onLaunchApp,
  onOpenCompany,
  onOpenIndustry40,
  onOpenThermoBar,
  onOpenTorque,
  onOpenBending,
  onOpenLzBending,
  onOpenNozzleBench,
  onOpenSafetyStock,
  onOpenCompanyFinance,
  onOpenAddApp,
  onEditApp,
  onDeleteApp,
  onTogglePin,
  onCopyStandaloneLink,
  onOpenStudy,
  onSendPlateToDilatation,
  onExportWorkspace,
  onImportWorkspace,
  onShareWorkspaceUrl,
}: LauncherViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Toutes' | AppCategory>('Toutes');
  const [heroProdIdx, setHeroProdIdx] = useState(0);
  const [selectedGamme, setSelectedGamme] = useState<ProductFamilySpec | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeHeroProduct = PRODUCT_FAMILIES[heroProdIdx] ?? PRODUCT_FAMILIES[0];

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps
      .filter((app) => {
        if (categoryFilter !== 'Toutes' && app.category !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          app.title.toLowerCase().includes(q) ||
          app.subtitle.toLowerCase().includes(q) ||
          app.description.toLowerCase().includes(q) ||
          app.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [apps, search, categoryFilter]);

  const activeTasksCount = tasks.filter((t) => t.status !== 'done').length;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-8">
      {/* High-Contrast Hero Banner with Industrial Engineering Illustration */}
      <section className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-sky-400">
              Suite d’ingénierie plasturgie · Blocs chauds, dilatation, 3D &amp; ordonnancement atelier
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
              Poste de pilotage RUNIPSYS
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              Sélectionnez vos buses et gammes chaudes (dont RUNFLOW v3.1), calculez les dilatations
              et serrages, modélisez en 3D et orchestrez vos projets de l’étude à la livraison.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onOpenCompany('energy')}
                className="px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Comparatif Élec vs Hydraulique (-79 %) →
              </button>
              <button
                type="button"
                onClick={() => onOpenCompany('group')}
                className="px-3.5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Groupe RUNIPSYS &amp; Parc CNC →
              </button>
              <button
                type="button"
                onClick={onOpenIndustry40}
                className="px-3.5 py-2 text-xs font-bold text-emerald-300 bg-slate-800 hover:bg-slate-700 border border-emerald-700/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Industrie 4.0 · Capteurs →
              </button>
              <button
                type="button"
                onClick={onOpenThermoBar}
                className="px-3.5 py-2 text-xs font-bold text-blue-200 bg-slate-800 hover:bg-slate-700 border border-blue-600/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ThermoBar · 800–1200 bar →
              </button>
              <button
                type="button"
                onClick={onOpenTorque}
                className="px-3.5 py-2 text-xs font-bold text-sky-200 bg-slate-800 hover:bg-slate-700 border border-sky-600/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Couple Serrage M36 →
              </button>
              <button
                type="button"
                onClick={onOpenBending}
                className="px-3.5 py-2 text-xs font-bold text-indigo-200 bg-slate-800 hover:bg-slate-700 border border-indigo-600/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Flexion Tube Øi/Øe →
              </button>
              <button
                type="button"
                onClick={onOpenLzBending}
                className="px-3.5 py-2 text-xs font-bold text-cyan-200 bg-slate-800 hover:bg-slate-700 border border-cyan-500/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                L/Z &amp; Flexion ΔL →
              </button>
              <button
                type="button"
                onClick={onOpenNozzleBench}
                className="px-3.5 py-2 text-xs font-bold text-orange-200 bg-slate-800 hover:bg-slate-700 border border-orange-500/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Banc Chauffe Buse →
              </button>
              <button
                type="button"
                onClick={onOpenSafetyStock}
                className="px-3.5 py-2 text-xs font-bold text-emerald-200 bg-slate-800 hover:bg-slate-700 border border-emerald-600/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Stock Sécurité Client →
              </button>
              <button
                type="button"
                onClick={onOpenCompanyFinance}
                className="px-3.5 py-2 text-xs font-bold text-amber-200 bg-slate-800 hover:bg-slate-700 border border-amber-500/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Gestion &amp; Rentabilité →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-slate-700/80">
            <div>
              <p className="text-xs font-medium text-slate-300">Applications</p>
              <p className="text-2xl font-extrabold text-white font-mono tabular-nums mt-0.5">
                {apps.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300">Études sauvées</p>
              <p className="text-2xl font-extrabold text-sky-400 font-mono tabular-nums mt-0.5">
                {studies.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300">Calculs ΔL / Ø</p>
              <p className="text-2xl font-extrabold text-amber-400 font-mono tabular-nums mt-0.5">
                {dilatationRecords.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300">Jalons actifs</p>
              <p className="text-2xl font-extrabold text-emerald-400 font-mono tabular-nums mt-0.5">
                {activeTasksCount}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#07111F] text-white border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col justify-between">
          <div className="relative flex-1 min-h-[215px] overflow-hidden bg-[#07111F]">
            <img
              src={activeHeroProduct.realisticImageUrl}
              alt={`Système chaud RUNIPSYS ${activeHeroProduct.name}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-[#07111F]/20 to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B192C]/65 via-transparent to-transparent pointer-events-none" />

            <div className="absolute top-3 right-3 bg-white/95 rounded-lg px-2.5 py-1 border border-slate-300 shadow-xs">
              <img
                src={assetUrl('/assets/runipsys/logo_runipsys.png')}
                alt="RUNIPSYS Hot runner systems"
                referrerPolicy="no-referrer"
                className="h-6 w-auto object-contain"
              />
            </div>

            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-sky-400">
                  Système officiel RUNIPSYS · {activeHeroProduct.plateSummary}
                </p>
                <p className="text-sm font-extrabold text-white truncate">
                  {activeHeroProduct.name} ·{' '}
                  <span className="font-semibold text-slate-200">{activeHeroProduct.tagline}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGamme(activeHeroProduct)}
                className="px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 bg-white hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Plaques &amp; options →
              </button>
            </div>
          </div>

          <div className="px-3 py-2.5 bg-[#0B192C] border-t border-slate-800 flex items-center gap-1 overflow-x-auto">
            {PRODUCT_FAMILIES.map((prod, idx) => {
              const isSelected = idx === heroProdIdx;
              const shortLabel =
                prod.name === 'LATERAL NOZZLE'
                  ? 'LATERAL'
                  : prod.name === 'BI-MATERIAL'
                    ? 'BI-MAT'
                    : prod.name;
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => setHeroProdIdx(idx)}
                  className={`flex-1 px-2 py-1.5 text-[11px] font-extrabold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fiches Techniques Gammes : Plaques, Épaisseurs & Options d'intégration */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950">
              Fiches techniques Gammes RUNIPSYS · Plaques, épaisseurs &amp; options
            </h2>
            <p className="text-xs font-medium text-slate-600">
              Cliquez sur une gamme pour consulter les hauteurs de plaques, bloc chaud, vérins, entraxes et options (hors dimensionnement interne Interactive Product).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedGamme(PRODUCT_FAMILIES[0])}
            className="text-xs font-bold text-sky-800 hover:text-sky-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Comparer les encombrements →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {PRODUCT_FAMILIES.map((prod) => (
            <button
              key={prod.id}
              type="button"
              onClick={() => setSelectedGamme(prod)}
              className="group bg-white border border-slate-300 hover:border-sky-600 rounded-xl overflow-hidden text-left transition-all cursor-pointer shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="h-1 w-full" style={{ backgroundColor: prod.accentColor }} />
                <div className="h-32 bg-[#07111F] overflow-hidden relative border-b border-slate-200">
                  <img
                    src={prod.realisticImageUrl}
                    alt={prod.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
              </div>
              <div className="px-3 py-2.5 space-y-1">
                <p className="text-xs font-extrabold text-slate-950">{prod.name}</p>
                <p className="text-[11px] font-bold text-sky-800 truncate font-mono tabular-nums">
                  {prod.plateSummary}
                </p>
                <p className="text-[11px] font-medium text-slate-600 truncate">
                  Voir plaques, buses &amp; options →
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Toolbar: Search + Segmented Category Filter + Backup */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1.5 bg-slate-300/75 border border-slate-300 rounded-xl overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white shadow-xs'
                      : 'text-slate-800 hover:bg-white/70'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une app..."
                className="w-full pl-9 pr-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-700"
              />
            </div>

            <PWAInstallButton />

            <button
              type="button"
              onClick={onShareWorkspaceUrl}
              title="Partager le lien mobile à un collègue"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-sky-700" />
              <span>Partager</span>
            </button>

            <button
              type="button"
              onClick={onExportWorkspace}
              title="Exporter mes apps et études (JSON)"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exporter</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Importer un fichier workspace JSON"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Importer</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportWorkspace(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>

        {/* App Cards Grid */}
        {filteredApps.length === 0 ? (
          <div className="bg-white border border-slate-300 rounded-xl p-12 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              Aucune application ne correspond à cette recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('Toutes');
              }}
              className="px-4 py-2 text-xs font-bold text-sky-800 bg-sky-100 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredApps.map((app) => {
              const preview = app.builtinRoute
                ? APP_CARD_ILLUSTRATIONS[app.builtinRoute]
                : undefined;

              return (
                <article
                  key={app.id}
                  className="group bg-white border border-slate-300 hover:border-sky-600 rounded-xl overflow-hidden flex flex-col justify-between transition-colors shadow-xs"
                >
                  {/* Colored top accent bar + optional visual banner */}
                  <div>
                    <div
                      className="h-1.5 w-full"
                      style={{ backgroundColor: app.accentColor }}
                    />
                    {preview && (
                      <div className="h-32 bg-slate-100 border-b border-slate-200 overflow-hidden flex items-center justify-center">
                        <img
                          src={preview.src}
                          alt={app.title}
                          referrerPolicy="no-referrer"
                          className={
                            preview.fit === 'cover'
                              ? 'w-full h-full object-cover group-hover:scale-105 transition-transform'
                              : 'max-h-28 max-w-[90%] object-contain group-hover:scale-105 transition-transform'
                          }
                        />
                      </div>
                    )}
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-4">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: app.accentColor }}
                        >
                          <AppIcon name={app.icon} className="w-5 h-5" />
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onTogglePin(app.id)}
                            title={app.pinned ? 'Désépingler' : 'Épingler en haut'}
                            aria-label={app.pinned ? 'Désépingler' : 'Épingler'}
                            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                              app.pinned
                                ? 'text-sky-700 bg-sky-100'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>

                          {!app.isBuiltin && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditApp(app)}
                                title="Modifier l’app"
                                aria-label="Modifier"
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteApp(app.id)}
                                title="Supprimer l’app"
                                aria-label="Supprimer"
                                className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-600">
                          {app.category} ·{' '}
                          {app.isBuiltin
                            ? 'Module intégré'
                            : app.kind === 'formula'
                            ? 'Calculateur personnalisé'
                            : 'Outil web'}
                        </p>
                        <h2 className="text-lg font-extrabold text-slate-950 leading-snug">
                          {app.title}
                        </h2>
                        <p
                          className="text-xs font-bold"
                          style={{ color: app.accentColor }}
                        >
                          {app.subtitle}
                        </p>
                      </div>

                      <p className="text-sm text-slate-700 leading-relaxed">
                        {app.description}
                      </p>
                    </div>

                    <div className="pt-4 mt-5 border-t border-slate-200 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onLaunchApp(app)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Ouvrir l’outil</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onCopyStandaloneLink(app)}
                          title="Copier le lien autonome"
                          aria-label="Copier le lien autonome"
                          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={buildAppUrl(app, true)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ouvrir en autonome dans un nouvel onglet"
                          aria-label="Ouvrir en autonome"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Autonome</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Create new app card */}
            <button
              type="button"
              onClick={onOpenAddApp}
              className="border-2 border-dashed border-slate-400 hover:border-sky-600 bg-white/70 hover:bg-sky-50/60 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[260px] transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-xl bg-[#0B192C] text-white flex items-center justify-center">
                <Plus className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-[240px]">
                <p className="text-sm font-extrabold text-slate-950">
                  Ajouter une nouvelle app
                </p>
                <p className="text-xs font-medium text-slate-700 leading-relaxed">
                  Créez un calculateur paramétrique sur mesure ou épinglez un outil web.
                </p>
              </div>
            </button>
          </div>
        )}
      </section>

      {/* Recent Studies & Engineering Activity */}
      <section className="pt-4 border-t border-slate-300 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-950">
              Dernières études Interactive Product
            </h2>
            <span className="text-xs font-semibold text-slate-700">
              {studies.length} enregistrée{studies.length > 1 ? 's' : ''}
            </span>
          </div>

          {studies.length === 0 ? (
            <div className="bg-white border border-slate-300 rounded-xl p-6 text-xs text-slate-700">
              Aucune étude sauvegardée pour l’instant. Lancez Interactive Product pour en créer une.
            </div>
          ) : (
            <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-300 text-[11px] font-bold text-slate-700 bg-slate-100">
                      <th className="py-2.5 px-4">Projet</th>
                      <th className="py-2.5 px-3">Résine</th>
                      <th className="py-2.5 px-3 text-right">Vol/pt</th>
                      <th className="py-2.5 px-3 text-center">Buse</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {studies.slice(0, 5).map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-950 max-w-[220px] truncate">
                          {st.projectName}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {st.material} · {st.tipFamily}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {st.unitVolume.toFixed(1)} cm³
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-extrabold text-sky-800">
                          {st.nozzleLetter} (Cl.{st.nozzleClass})
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenStudy(st)}
                            className="text-xs font-bold text-sky-800 hover:text-sky-950 cursor-pointer"
                          >
                            Charger
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-950">
              Jalons Planificateur à venir
            </h2>
            <span className="text-xs font-semibold text-slate-700">
              {activeTasksCount} active{activeTasksCount > 1 ? 's' : ''}
            </span>
          </div>

          <div className="bg-white border border-slate-300 rounded-xl divide-y divide-slate-200 shadow-xs">
            {tasks
              .filter((t) => t.status !== 'done')
              .slice(0, 4)
              .map((task) => (
                <div key={task.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-600">
                      {task.phase} · {task.clientOrProject}
                    </p>
                    <p className="text-sm font-bold text-slate-950 truncate">
                      {task.title}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-semibold tabular-nums text-slate-800">
                      {task.dueDate}
                    </p>
                    <p
                      className={`text-[11px] font-bold mt-0.5 ${
                        task.priority === 'high'
                          ? 'text-red-700'
                          : task.priority === 'normal'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {task.priority === 'high'
                        ? 'Priorité haute'
                        : task.priority === 'normal'
                        ? 'Normale'
                        : 'Basse'}
                    </p>
                  </div>
                </div>
              ))}
            {activeTasksCount === 0 && (
              <div className="p-6 text-xs text-slate-700">
                Toutes les tâches planifiées sont terminées.
              </div>
            )}
          </div>
        </div>
      </section>

      <GammeDetailModal
        family={selectedGamme}
        onClose={() => setSelectedGamme(null)}
        onOpenInteractiveProduct={() => {
          const ip = apps.find((a) => a.builtinRoute === 'interactive-product');
          if (ip) onLaunchApp(ip);
        }}
        onSendPlateToDilatation={onSendPlateToDilatation}
      />
    </div>
  );
}
