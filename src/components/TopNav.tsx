import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, RefreshCw } from 'lucide-react';
import { APP_POLE_GROUPS, getPoleForRoute, type AppPoleId } from '../data/appDomains';
import { assetUrl } from '../utils/assetUrl';
import { APP_BUILD_DATE, APP_VERSION } from '../utils/appUpdate';
import type { BuiltinRouteId } from '../types/app';

interface TopNavProps {
  activeRoute: BuiltinRouteId;
  onNavigate: (route: BuiltinRouteId) => void;
  onOpenAddApp: () => void;
  onCheckUpdate: () => void;
  isCheckingUpdate: boolean;
  hasUpdateReady: boolean;
}

export function TopNav({
  activeRoute,
  onNavigate,
  onOpenAddApp,
  onCheckUpdate,
  isCheckingUpdate,
  hasUpdateReady,
}: TopNavProps) {
  const [openPole, setOpenPole] = useState<AppPoleId | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const activePole = getPoleForRoute(activeRoute);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenPole(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPole(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSelectRoute = (route: BuiltinRouteId) => {
    setOpenPole(null);
    onNavigate(route);
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-slate-800 shadow-sm"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Brand Wordmark + Version + Date + MàJ */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectRoute('launcher')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400 rounded cursor-pointer"
          >
            <span className="bg-white rounded-md px-2 sm:px-2.5 py-1 shadow-xs flex items-center">
              <img
                src={assetUrl('/assets/runipsys/logo_runipsys.png')}
                alt="RUNIPSYS Hot runner systems"
                referrerPolicy="no-referrer"
                className="h-5 sm:h-6 w-auto object-contain"
              />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-bold text-xs sm:text-sm tracking-tight text-slate-100 flex items-center gap-1.5">
                <span className="hidden sm:inline">Suite Apps</span>
                <span className="text-[11px] font-mono font-extrabold text-sky-400">
                  {APP_VERSION}
                </span>
              </span>
              <span className="text-[10px] font-mono tabular-nums text-slate-400">
                {APP_BUILD_DATE}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onCheckUpdate}
            disabled={isCheckingUpdate}
            title={`Vérifier / appliquer une mise à jour (${APP_VERSION} · ${APP_BUILD_DATE})`}
            aria-label="Vérifier la mise à jour de l’application"
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
              hasUpdateReady
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60 hover:bg-emerald-500/30'
                : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <RefreshCw className={`w-3 h-3 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
            <span>{hasUpdateReady ? 'MàJ dispo' : 'MàJ'}</span>
          </button>
        </div>

        {/* Zone 2: Clean Pole-based navigation with dropdown menus */}
        <nav aria-label="Navigation par pôles" className="hidden md:flex items-center gap-2 lg:gap-4">
          <button
            type="button"
            onClick={() => handleSelectRoute('launcher')}
            className={`relative px-2.5 py-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'launcher' ? 'text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Lanceur
            {activeRoute === 'launcher' && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-400" />
            )}
          </button>

          {APP_POLE_GROUPS.map((pole) => {
            const isPoleActive = activePole === pole.id;
            const isOpen = openPole === pole.id;
            return (
              <div key={pole.id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenPole((prev) => (prev === pole.id ? null : pole.id))}
                  aria-expanded={isOpen}
                  className={`relative inline-flex items-center gap-1 px-2.5 py-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isPoleActive || isOpen ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>{pole.shortNavLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      isOpen ? 'rotate-180 text-sky-400' : 'text-slate-400'
                    }`}
                  />
                  {isPoleActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-400"
                    />
                  )}
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full mt-1 w-72 bg-white text-slate-900 border border-slate-300 rounded-xl shadow-xl overflow-hidden z-50">
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                      <p className="text-[11px] font-extrabold text-slate-900">{pole.title}</p>
                      <p className="text-[11px] text-slate-600">{pole.description}</p>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {pole.routes.map((item) => {
                        const isItemActive = activeRoute === item.route;
                        return (
                          <button
                            key={item.route}
                            type="button"
                            onClick={() => handleSelectRoute(item.route)}
                            className={`w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              isItemActive
                                ? 'bg-sky-50 text-sky-900'
                                : 'hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold truncate">{item.navLabel}</p>
                              <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                            </div>
                            {isItemActive && (
                              <span className="text-[10px] font-mono font-bold text-sky-700 shrink-0">
                                Actif
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAddApp}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Ajouter une app</span>
            <span className="sm:hidden">Ajouter</span>
          </button>
        </div>
      </div>

      {/* Mobile secondary nav strip (clean single-line scrollable across key modules) */}
      <div className="md:hidden bg-[#0F223D] border-t border-slate-800 px-4 flex items-center gap-4 overflow-x-auto">
        <button
          type="button"
          onClick={() => handleSelectRoute('launcher')}
          className={`py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
            activeRoute === 'launcher'
              ? 'border-sky-400 text-white'
              : 'border-transparent text-slate-300'
          }`}
        >
          Lanceur
        </button>
        {APP_POLE_GROUPS.flatMap((p) => p.routes).map((item) => {
          const isActive = activeRoute === item.route;
          return (
            <button
              key={`mob-${item.route}`}
              type="button"
              onClick={() => handleSelectRoute(item.route)}
              className={`py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive ? 'border-sky-400 text-white' : 'border-transparent text-slate-300'
              }`}
            >
              {item.navLabel}
            </button>
          );
        })}
      </div>
    </header>
  );
}
