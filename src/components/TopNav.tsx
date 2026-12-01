import { Plus } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';
import type { BuiltinRouteId } from '../types/app';

interface TopNavProps {
  activeRoute: BuiltinRouteId;
  onNavigate: (route: BuiltinRouteId) => void;
  onOpenAddApp: () => void;
}

const NAV_ITEMS: { id: Exclude<BuiltinRouteId, 'custom-app'>; label: string }[] = [
  { id: 'launcher', label: 'Lanceur' },
  { id: 'interactive-product', label: 'Product' },
  { id: 'dilatation', label: 'Dilatation' },
  { id: 'thermobar', label: 'ThermoBar' },
  { id: 'modeler-3d', label: '3D' },
  { id: 'operations', label: 'Ordo & Jumeau' },
  { id: 'company', label: 'Groupe & Énergie' },
];

export function TopNav({ activeRoute, onNavigate, onOpenAddApp }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('launcher')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded cursor-pointer"
        >
          <span className="bg-white rounded-md px-2.5 py-1 shadow-xs flex items-center">
            <img
              src={assetUrl('/assets/runipsys/logo_runipsys.png')}
              alt="RUNIPSYS Hot runner systems"
              referrerPolicy="no-referrer"
              className="h-6 w-auto object-contain"
            />
          </span>
          <span className="hidden sm:inline font-bold text-sm tracking-tight text-slate-200">
            Suite Apps
          </span>
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeRoute === item.id ||
              (item.id === 'operations' && activeRoute === 'planner');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAddApp}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une app</span>
          </button>
        </div>
      </div>

      {/* Mobile secondary nav strip (single-line scrollable) */}
      <div className="md:hidden bg-[#0F223D] border-t border-slate-800 px-4 flex items-center gap-5 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-sky-400 text-white'
                  : 'border-transparent text-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
