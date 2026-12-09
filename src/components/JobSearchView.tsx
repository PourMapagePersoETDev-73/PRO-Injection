import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Loader2,
  Mail,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ENGINEERING_SITUATIONS } from '../data/cvProfileData';
import {
  exportJobsToCsv,
  getJobFollowUpAlert,
  isJobClosedStatus,
  JOB_STATUS_OPTIONS,
} from '../data/jobSearchData';
import type { JobApplicationRecord, JobApplicationStatus } from '../types/app';

export type JobTrackerTabId = 'ranking' | 'excel' | 'submit' | 'planning';

interface JobSearchViewProps {
  jobs: JobApplicationRecord[];
  onChangeJobs: (jobs: JobApplicationRecord[]) => void;
  onOpenSituation: (situationId: string) => void;
  onOpenCalendar?: () => void;
  onResetJobs?: () => void;
  initialTab?: JobTrackerTabId;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1).replace('.', ',');
}

function getStatusTextClass(status: JobApplicationStatus): string {
  switch (status) {
    case 'Entretien':
    case 'Offre reçue':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'À relancer':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'Envoyée':
      return 'text-sky-800 bg-sky-50 border-sky-200';
    case 'À postuler':
      return 'text-indigo-800 bg-indigo-50 border-indigo-200';
    case 'NÉGATIF':
    case 'Poste pourvu':
    case 'Hors sujet':
      return 'text-slate-500 bg-slate-100 border-slate-200';
    default:
      return 'text-slate-700 bg-slate-50 border-slate-200';
  }
}

export function JobSearchView({
  jobs,
  onChangeJobs,
  onOpenSituation,
  onOpenCalendar,
  onResetJobs,
  initialTab = 'ranking',
}: JobSearchViewProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [activeTab, setActiveTab] = useState<JobTrackerTabId>(initialTab);
  const [hideClosed, setHideClosed] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id ?? '');

  // AI Submit state
  const [submitUrl, setSubmitUrl] = useState('');
  const [submitText, setSubmitText] = useState('');
  const [autoPlanRelance, setAutoPlanRelance] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeWarning, setAnalyzeWarning] = useState<string | null>(null);
  const [lastCreatedJobId, setLastCreatedJobId] = useState<string | null>(null);

  // Manual entry state
  const [manualOpen, setManualOpen] = useState(false);
  const [mEntreprise, setMEntreprise] = useState('');
  const [mPoste, setMPoste] = useState('');
  const [mAdresse, setMAdresse] = useState('');
  const [mDistance, setMDistance] = useState('');
  const [mContrat, setMContrat] = useState('CDI');
  const [mSalaire, setMSalaire] = useState('');
  const [mLien, setMLien] = useState('');
  const [mScore, setMScore] = useState('7.5');
  const [mStatut, setMStatut] = useState<JobApplicationStatus>('À postuler');
  const [mDateEnvoi, setMDateEnvoi] = useState('');
  const [mNotes, setMNotes] = useState('');

  const situationsById = useMemo(
    () => new Map(ENGINEERING_SITUATIONS.map((s) => [s.id, s])),
    []
  );

  // Statistics
  const stats = useMemo(() => {
    const active = jobs.filter((j) => !isJobClosedStatus(j.statut));
    const closed = jobs.length - active.length;
    const best = active.reduce((max, j) => (j.scoreSur10 > max ? j.scoreSur10 : max), 0);
    const alerts = active
      .map((j) => ({ job: j, alert: getJobFollowUpAlert(j, todayIso) }))
      .filter((x) => x.alert.level !== 'none');
    const interviews = active.filter(
      (j) => j.statut === 'Entretien' || Boolean(j.dateEntretien)
    ).length;
    return {
      total: jobs.length,
      activeCount: active.length,
      closedCount: closed,
      bestScore: best,
      alerts,
      urgentCount: alerts.filter((a) => a.alert.level === 'urgent').length,
      interviews,
    };
  }, [jobs, todayIso]);

  // Filtered & Ranked jobs for Classement tab
  const rankedJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...jobs]
      .filter((j) => {
        if (hideClosed && isJobClosedStatus(j.statut)) return false;
        if (q) {
          const blob = `${j.entreprise} ${j.poste} ${j.adresse} ${j.descriptionRapide} ${j.notes} ${j.matchingSkills.join(' ')}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.scoreSur10 !== a.scoreSur10) return b.scoreSur10 - a.scoreSur10;
        return a.excelOrder - b.excelOrder;
      });
  }, [jobs, hideClosed, searchQuery]);

  // Filtered jobs for Excel tab
  const excelJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...jobs]
      .filter((j) => {
        if (hideClosed && isJobClosedStatus(j.statut)) return false;
        if (statusFilter !== 'ALL' && j.statut !== statusFilter) return false;
        if (q) {
          const blob = `${j.entreprise} ${j.poste} ${j.adresse} ${j.descriptionPoste} ${j.contact} ${j.notes}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.excelOrder - b.excelOrder);
  }, [jobs, hideClosed, statusFilter, searchQuery]);

  const selectedJob = useMemo(() => {
    return (
      jobs.find((j) => j.id === selectedJobId) ??
      rankedJobs[0] ??
      jobs[0] ??
      null
    );
  }, [jobs, rankedJobs, selectedJobId]);

  const updateJob = (id: string, patch: Partial<JobApplicationRecord>) => {
    onChangeJobs(jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  };

  const deleteJob = (id: string) => {
    onChangeJobs(jobs.filter((j) => j.id !== id));
    if (selectedJobId === id) {
      setSelectedJobId('');
    }
  };

  const handleMarkSentToday = (job: JobApplicationRecord) => {
    const relance = addDaysIso(todayIso, 7);
    updateJob(job.id, {
      statut: 'Envoyée',
      dateEnvoi: todayIso,
      dateRelance: job.dateRelance || relance,
      prochaineEtapeDate: relance,
      prochaineEtapeLabel: `Relancer ${job.entreprise}`,
    });
  };

  const handleMarkFollowedUpToday = (job: JobApplicationRecord) => {
    const nextCheck = addDaysIso(todayIso, 7);
    updateJob(job.id, {
      statut: 'Envoyée',
      dateRelance: todayIso,
      prochaineEtapeDate: nextCheck,
      prochaineEtapeLabel: `Suivi relance ${job.entreprise}`,
      notes: job.notes
        ? `${job.notes} · Relancée le ${todayIso}`
        : `Relancée le ${todayIso}`,
    });
  };

  const handleDownloadCsv = () => {
    const csv = exportJobsToCsv(jobs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suivi-candidatures-alberto-${todayIso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAnalyzeWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzeError(null);
    setAnalyzeWarning(null);

    if (!submitUrl.trim() && !submitText.trim()) {
      setAnalyzeError("Collez un lien d'annonce ou le texte complet de l'offre.");
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/jobs/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: submitUrl.trim(),
          rawText: submitText.trim(),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAnalyzeError(
          payload.error || `Erreur serveur HTTP ${res.status} lors de l'analyse.`
        );
        return;
      }

      const a = payload.analysis;
      if (!a || typeof a.poste !== 'string') {
        setAnalyzeError("Réponse d'analyse invalide reçue du serveur.");
        return;
      }

      if (payload.urlWarning) {
        setAnalyzeWarning(payload.urlWarning);
      }

      const nextOrder =
        jobs.reduce((m, j) => (j.excelOrder > m ? j.excelOrder : m), 0) + 1;
      const newId = `job-ai-${Date.now()}`;
      const scoreNum = Math.max(0, Math.min(10, Number(a.scoreSur10) || 6));
      const pctNum = Math.max(
        0,
        Math.min(100, Math.round(Number(a.compatibilitePct) || scoreNum * 10))
      );

      const created: JobApplicationRecord = {
        id: newId,
        excelOrder: nextOrder,
        scoreSur10: scoreNum,
        compatibilitePct: pctNum,
        dateAjout: todayIso,
        entreprise: a.entreprise || 'Entreprise à préciser',
        adresse: a.adresse || 'Savoie / Haute-Savoie',
        descriptionRapide: a.descriptionRapide || '',
        distanceTemps: a.distanceTemps || '',
        poste: a.poste,
        descriptionPoste: a.descriptionPoste || '',
        tailleEntreprise: a.tailleEntreprise || '',
        profilRequis: a.profilRequis || '',
        deplacements: a.deplacements || '',
        autreInfo: a.autreInfo || '',
        refAnnonce: a.refAnnonce || '',
        lienAnnonce: submitUrl.trim(),
        contrat: a.contrat || 'CDI',
        salaire: a.salaire || 'À négocier',
        experienceRequise: a.experienceRequise || '',
        contact: a.contact || '',
        dateEnvoi: '',
        dateRelance: '',
        dateEntretien: '',
        dateRemerciement: '',
        prochaineEtapeDate: autoPlanRelance ? addDaysIso(todayIso, 2) : '',
        prochaineEtapeLabel: autoPlanRelance
          ? `Préparer & envoyer candidature ${a.entreprise || ''}`.trim()
          : '',
        notes: `Analysée automatiquement le ${todayIso}.`,
        statut: scoreNum >= 6 ? 'À postuler' : 'À analyser',
        breakdown: {
          methodesIndus: Number(a.breakdown?.methodesIndus) || 6,
          caoErpStd: Number(a.breakdown?.caoErpStd) || 6,
          managementTerrain: Number(a.breakdown?.managementTerrain) || 6,
          supplyChainAchats: Number(a.breakdown?.supplyChainAchats) || 6,
          proximiteProfil: Number(a.breakdown?.proximiteProfil) || 6,
        },
        matchingSkills: Array.isArray(a.matchingSkills) ? a.matchingSkills : [],
        matchedSituationIds: Array.isArray(a.matchedSituationIds)
          ? a.matchedSituationIds
          : [],
        gaps: Array.isArray(a.gaps) ? a.gaps : [],
        pitchConseille: a.pitchConseille || '',
        source: 'ia_url',
      };

      onChangeJobs([created, ...jobs]);
      setSelectedJobId(newId);
      setLastCreatedJobId(newId);
      setSubmitUrl('');
      setSubmitText('');
    } catch {
      setAnalyzeError(
        "Impossible de joindre le serveur d'analyse (/api/jobs/analyze). Vérifiez votre connexion ou utilisez la saisie manuelle."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddManualJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mEntreprise.trim() || !mPoste.trim()) return;
    const score = Math.max(0, Math.min(10, Number(mScore.replace(',', '.')) || 7));
    const nextOrder =
      jobs.reduce((m, j) => (j.excelOrder > m ? j.excelOrder : m), 0) + 1;
    const newId = `job-man-${Date.now()}`;
    const relance = mDateEnvoi ? addDaysIso(mDateEnvoi, 7) : '';

    const created: JobApplicationRecord = {
      id: newId,
      excelOrder: nextOrder,
      scoreSur10: score,
      compatibilitePct: Math.round(score * 10),
      dateAjout: todayIso,
      entreprise: mEntreprise.trim(),
      adresse: mAdresse.trim(),
      descriptionRapide: '',
      distanceTemps: mDistance.trim(),
      poste: mPoste.trim(),
      descriptionPoste: '',
      tailleEntreprise: '',
      profilRequis: '',
      deplacements: '',
      autreInfo: '',
      refAnnonce: '',
      lienAnnonce: mLien.trim(),
      contrat: mContrat.trim() || 'CDI',
      salaire: mSalaire.trim(),
      experienceRequise: '',
      contact: '',
      dateEnvoi: mDateEnvoi,
      dateRelance: relance,
      dateEntretien: '',
      dateRemerciement: '',
      prochaineEtapeDate: relance || addDaysIso(todayIso, 2),
      prochaineEtapeLabel: mDateEnvoi
        ? `Relancer ${mEntreprise.trim()}`
        : `Postuler chez ${mEntreprise.trim()}`,
      notes: mNotes.trim(),
      statut: mStatut,
      breakdown: {
        methodesIndus: score,
        caoErpStd: score,
        managementTerrain: score,
        supplyChainAchats: Math.max(4, score - 0.5),
        proximiteProfil: score,
      },
      matchingSkills: ['Saisie manuelle · lien CV / VAE à affiner'],
      matchedSituationIds: ['sit-4', 'sit-5'],
      gaps: [],
      pitchConseille:
        'Appuyer sur 17 ans SolidWorks/Méthodes et les gains chiffrés (-45% goulottes, ÷2 reçu buse).',
      source: 'manuel',
    };

    onChangeJobs([created, ...jobs]);
    setSelectedJobId(newId);
    setLastCreatedJobId(newId);
    setMEntreprise('');
    setMPoste('');
    setMAdresse('');
    setMDistance('');
    setMSalaire('');
    setMLien('');
    setMDateEnvoi('');
    setMNotes('');
    setManualOpen(false);
    setActiveTab('ranking');
  };

  const planningRows = useMemo(() => {
    return jobs
      .filter((j) => !isJobClosedStatus(j.statut))
      .map((j) => ({
        job: j,
        alert: getJobFollowUpAlert(j, todayIso),
      }))
      .sort((a, b) => {
        const rank = (lvl: 'urgent' | 'soon' | 'none') =>
          lvl === 'urgent' ? 0 : lvl === 'soon' ? 1 : 2;
        const diff = rank(a.alert.level) - rank(b.alert.level);
        if (diff !== 0) return diff;
        const da = a.alert.dueDate || a.job.prochaineEtapeDate || '9999-12-31';
        const db = b.alert.dueDate || b.job.prochaineEtapeDate || '9999-12-31';
        if (da !== db) return da.localeCompare(db);
        return b.job.scoreSur10 - a.job.scoreSur10;
      });
  }, [jobs, todayIso]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Band */}
      <section className="bg-[#0B192C] text-white rounded-xl border border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400">
              Espace Personnel · Alberto OTTAVIANI · La Biolle (73410)
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Suivi Candidatures, Analyse CV/VAE & Classement
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Tableau Excel FT/VAE intégré, compatibilité pondérée par rapport à votre CV et vos 8
              situations UTT, analyse IA de nouvelles offres (URL ou texte) et suivi des envois &
              relances.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Planning Unifié ({stats.alerts.length} alertes)
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Exporter CSV Excel
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Soumettre une offre
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-800">
          <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-400">Offres actives / clos</p>
            <p className="text-lg font-extrabold tabular-nums text-white mt-0.5">
              {stats.activeCount}{' '}
              <span className="text-xs font-semibold text-slate-400">
                actives · {stats.closedCount} clos
              </span>
            </p>
          </div>
          <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-400">Meilleure compatibilité</p>
            <p className="text-lg font-extrabold tabular-nums text-emerald-400 mt-0.5">
              {formatScore(stats.bestScore)} / 10
            </p>
          </div>
          <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-400">Alertes relance & envoi</p>
            <p
              className={`text-lg font-extrabold tabular-nums mt-0.5 ${
                stats.urgentCount > 0 ? 'text-amber-400' : 'text-sky-400'
              }`}
            >
              {stats.alerts.length}{' '}
              <span className="text-xs font-semibold text-slate-400">
                dont {stats.urgentCount} urgente(s)
              </span>
            </p>
          </div>
          <div className="bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-slate-400">Entretiens & suivis</p>
            <p className="text-lg font-extrabold tabular-nums text-white mt-0.5">
              {stats.interviews}{' '}
              <span className="text-xs font-semibold text-slate-400">en cours</span>
            </p>
          </div>
        </div>
      </section>

      {/* Navigation Tabs + Global Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'ranking' as const, label: 'Classement & Analyse CV', icon: Award },
            { id: 'excel' as const, label: 'Tableau Suivi Excel', icon: FileSpreadsheet },
            { id: 'submit' as const, label: 'Soumettre Offre (Lien / Texte + IA)', icon: Sparkles },
            {
              id: 'planning' as const,
              label: `Planning Envois & Relances (${stats.alerts.length})`,
              icon: Bell,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B192C] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {(activeTab === 'ranking' || activeTab === 'excel') && (
          <div className="flex flex-wrap items-center gap-2.5 px-1">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrer entreprise, poste, ville..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 w-56"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideClosed}
                onChange={(e) => setHideClosed(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              Masquer les postes clos ({stats.closedCount})
            </label>
          </div>
        )}
      </div>

      {/* TAB 1: CLASSEMENT & ANALYSE CV */}
      {activeTab === 'ranking' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Ranked Table */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Classement mis à jour ({rankedJobs.length} offres)
                </h2>
                <p className="text-[11px] text-slate-500">
                  {hideClosed
                    ? 'En retirant les postes clos · Cliquez sur une ligne pour ouvrir le lien avec votre CV & VAE.'
                    : 'Toutes les offres affichées · Cliquez sur une ligne pour voir l’analyse détaillée.'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    <th className="py-2.5 px-3 w-14 text-center">Rang</th>
                    <th className="py-2.5 px-3">Poste & Entreprise</th>
                    <th className="py-2.5 px-3 w-28 text-right">Compatibilité</th>
                    <th className="py-2.5 px-3 w-36">Statut & Suivi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {rankedJobs.map((job, idx) => {
                    const rankNum = idx + 1;
                    const isSelected = selectedJob?.id === job.id;
                    const alert = getJobFollowUpAlert(job, todayIso);
                    const medal =
                      rankNum === 1 ? '🥇' : rankNum === 2 ? '🥈' : rankNum === 3 ? '🥉' : null;
                    return (
                      <tr
                        key={job.id}
                        onClick={() => setSelectedJobId(job.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-sky-50/90' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-3 text-center font-extrabold tabular-nums text-slate-700">
                          {medal ? (
                            <span className="text-base" title={`Rang ${rankNum}`}>
                              {medal}
                            </span>
                          ) : (
                            <span>{rankNum}</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-extrabold text-slate-950 leading-snug">
                            {job.entreprise} — {job.poste}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {[job.adresse, job.distanceTemps, job.contrat, job.salaire]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                          {alert.level !== 'none' && (
                            <p
                              className={`text-[11px] font-bold mt-1 flex items-center gap-1 ${
                                alert.level === 'urgent' ? 'text-amber-700' : 'text-sky-700'
                              }`}
                            >
                              <Bell className="w-3 h-3 shrink-0" />
                              {alert.label}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex flex-col items-end gap-1">
                            <span
                              className={`text-sm font-extrabold tabular-nums ${
                                job.scoreSur10 >= 8.5
                                  ? 'text-emerald-700'
                                  : job.scoreSur10 >= 7
                                  ? 'text-sky-700'
                                  : job.scoreSur10 >= 5
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {formatScore(job.scoreSur10)}
                              <span className="text-[11px] font-semibold text-slate-400"> /10</span>
                            </span>
                            <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  job.scoreSur10 >= 8.5
                                    ? 'bg-emerald-600'
                                    : job.scoreSur10 >= 7
                                    ? 'bg-sky-600'
                                    : job.scoreSur10 >= 5
                                    ? 'bg-amber-500'
                                    : 'bg-slate-400'
                                }`}
                                style={{ width: `${Math.min(100, job.scoreSur10 * 10)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-bold border rounded ${getStatusTextClass(
                              job.statut
                            )}`}
                          >
                            {job.statut}
                          </span>
                          {job.dateEnvoi && (
                            <p className="text-[10px] font-mono text-slate-500 mt-1 tabular-nums">
                              Envoi : {job.dateEnvoi}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {rankedJobs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                        Aucune offre ne correspond aux filtres actuels.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Panel: CV + VAE Analysis for Selected Offer */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5 xl:sticky xl:top-20">
            {selectedJob ? (
              <>
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-slate-500">
                      <span>{selectedJob.entreprise}</span>
                      {selectedJob.refAnnonce && <span>· {selectedJob.refAnnonce}</span>}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 leading-snug">
                      {selectedJob.poste}
                    </h3>
                    <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {selectedJob.adresse || 'Localisation à préciser'}
                      </span>
                      {selectedJob.distanceTemps && (
                        <span>· {selectedJob.distanceTemps}</span>
                      )}
                      {selectedJob.salaire && <span>· {selectedJob.salaire}</span>}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-2xl font-extrabold tabular-nums text-[#0B192C]">
                      {formatScore(selectedJob.scoreSur10)}
                      <span className="text-xs font-bold text-slate-400">/10</span>
                    </div>
                    <p className="text-[11px] font-mono font-bold text-sky-700 tabular-nums">
                      {selectedJob.compatibilitePct}% match CV
                    </p>
                  </div>
                </div>

                {/* Quick Status & Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedJob.statut}
                    onChange={(e) =>
                      updateJob(selectedJob.id, {
                        statut: e.target.value as JobApplicationStatus,
                      })
                    }
                    className="text-xs font-bold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                  >
                    {JOB_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleMarkSentToday(selectedJob)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Envoyée aujourd’hui (+Relance J+7)
                  </button>

                  {selectedJob.lienAnnonce && (
                    <a
                      href={selectedJob.lienAnnonce}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg"
                    >
                      Annonce <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {/* 5-Axis Breakdown */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                    Décomposition Compatibilité CV Alberto
                  </h4>
                  {[
                    {
                      label: 'Méthodes & Industrialisation',
                      val: selectedJob.breakdown.methodesIndus,
                    },
                    {
                      label: 'CAO SolidWorks · Access · ERP Cegid',
                      val: selectedJob.breakdown.caoErpStd,
                    },
                    {
                      label: 'Management & Culture Terrain',
                      val: selectedJob.breakdown.managementTerrain,
                    },
                    {
                      label: 'Supply Chain & Achats (2,4 M€)',
                      val: selectedJob.breakdown.supplyChainAchats,
                    },
                    {
                      label: 'Proximité Profil & Trajet La Biolle',
                      val: selectedJob.breakdown.proximiteProfil,
                    },
                  ].map((axis) => (
                    <div key={axis.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{axis.label}</span>
                        <span className="font-mono font-bold tabular-nums text-slate-900">
                          {formatScore(axis.val)} / 10
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sky-600 rounded-full transition-all"
                          style={{ width: `${Math.min(100, axis.val * 10)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Matching CV Skills */}
                {selectedJob.matchingSkills.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Points forts CV face à l’offre
                    </h4>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {selectedJob.matchingSkills.map((sk, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">•</span>
                          <span>{sk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Linked VAE Situations */}
                {selectedJob.matchedSituationIds.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                      Preuves VAE UTT à montrer en entretien
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedJob.matchedSituationIds.map((sitId) => {
                        const sit = situationsById.get(sitId);
                        if (!sit) return null;
                        return (
                          <button
                            key={sitId}
                            type="button"
                            onClick={() => onOpenSituation(sitId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-sky-50 text-slate-800 hover:text-sky-800 border border-slate-200 hover:border-sky-300 rounded-lg transition-colors cursor-pointer"
                          >
                            <span>
                              Sit. {sit.number} · {sit.shortTitle}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Gaps & Pitch */}
                {selectedJob.gaps.length > 0 && (
                  <div className="space-y-1 bg-amber-50/70 border border-amber-200 rounded-lg p-3">
                    <h4 className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Points de vigilance / Écarts
                    </h4>
                    <ul className="space-y-0.5 text-xs text-amber-900">
                      {selectedJob.gaps.map((g, i) => (
                        <li key={i}>• {g}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedJob.pitchConseille && (
                  <div className="space-y-1 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <h4 className="text-xs font-extrabold text-slate-900">
                      Pitch & angle d’attaque conseillé
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {selectedJob.pitchConseille}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Sélectionnez une offre dans le tableau pour afficher l’analyse CV/VAE.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TABLEAU SUIVI EXCEL */}
      {activeTab === 'excel' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-bold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="ALL">Tous les statuts ({jobs.length})</option>
                {JOB_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-500 tabular-nums">
                {excelJobs.length} ligne(s) affichée(s)
              </span>
            </div>

            <div className="flex items-center gap-2">
              {onResetJobs && (
                <button
                  type="button"
                  onClick={onResetJobs}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Réinitialiser Excel
                </button>
              )}
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#0B192C] text-white hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exporter CSV (Excel FR)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                  <th className="py-2.5 px-2.5">Score</th>
                  <th className="py-2.5 px-2.5">%</th>
                  <th className="py-2.5 px-2.5">Entreprise / Cabinet</th>
                  <th className="py-2.5 px-2.5">Adresse & Dist.</th>
                  <th className="py-2.5 px-2.5 min-w-[200px]">Poste à pourvoir</th>
                  <th className="py-2.5 px-2.5">Contrat / Salaire</th>
                  <th className="py-2.5 px-2.5">Contact</th>
                  <th className="py-2.5 px-2.5">Date envoi</th>
                  <th className="py-2.5 px-2.5">Date relance</th>
                  <th className="py-2.5 px-2.5">Date entretien</th>
                  <th className="py-2.5 px-2.5">Remerciement</th>
                  <th className="py-2.5 px-2.5">Prochaine étape</th>
                  <th className="py-2.5 px-2.5 min-w-[180px]">Notes</th>
                  <th className="py-2.5 px-2.5">Statut</th>
                  <th className="py-2.5 px-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {excelJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-2 px-2.5 font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatScore(job.scoreSur10)}/10
                    </td>
                    <td className="py-2 px-2.5 font-mono tabular-nums text-slate-600">
                      {job.compatibilitePct}%
                    </td>
                    <td className="py-2 px-2.5 font-bold text-slate-900 whitespace-nowrap">
                      {job.entreprise}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600 whitespace-nowrap">
                      <div>{job.adresse || '—'}</div>
                      {job.distanceTemps && (
                        <div className="text-[10px] text-slate-400">{job.distanceTemps}</div>
                      )}
                    </td>
                    <td className="py-2 px-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedJobId(job.id);
                          setActiveTab('ranking');
                        }}
                        className="font-bold text-sky-700 hover:underline text-left cursor-pointer"
                      >
                        {job.poste}
                      </button>
                      {job.descriptionRapide && (
                        <div className="text-[10px] text-slate-500">{job.descriptionRapide}</div>
                      )}
                    </td>
                    <td className="py-2 px-2.5 whitespace-nowrap text-slate-700">
                      <div>{job.contrat || '—'}</div>
                      <div className="text-[10px] text-slate-500">{job.salaire}</div>
                    </td>
                    <td className="py-2 px-2.5">
                      <input
                        type="text"
                        value={job.contact}
                        onChange={(e) => updateJob(job.id, { contact: e.target.value })}
                        placeholder="Nom / email"
                        className="w-28 px-1.5 py-1 text-xs border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <input
                        type="date"
                        value={job.dateEnvoi}
                        onChange={(e) => updateJob(job.id, { dateEnvoi: e.target.value })}
                        className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <input
                        type="date"
                        value={job.dateRelance}
                        onChange={(e) => updateJob(job.id, { dateRelance: e.target.value })}
                        className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <input
                        type="date"
                        value={job.dateEntretien}
                        onChange={(e) => updateJob(job.id, { dateEntretien: e.target.value })}
                        className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <input
                        type="date"
                        value={job.dateRemerciement}
                        onChange={(e) => updateJob(job.id, { dateRemerciement: e.target.value })}
                        className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5 space-y-1">
                      <input
                        type="date"
                        value={job.prochaineEtapeDate}
                        onChange={(e) =>
                          updateJob(job.id, { prochaineEtapeDate: e.target.value })
                        }
                        className="px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-white block"
                      />
                      <input
                        type="text"
                        value={job.prochaineEtapeLabel}
                        onChange={(e) =>
                          updateJob(job.id, { prochaineEtapeLabel: e.target.value })
                        }
                        placeholder="Action..."
                        className="w-36 px-1.5 py-1 text-[11px] border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <input
                        type="text"
                        value={job.notes}
                        onChange={(e) => updateJob(job.id, { notes: e.target.value })}
                        className="w-48 px-1.5 py-1 text-xs border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2 px-2.5">
                      <select
                        value={job.statut}
                        onChange={(e) =>
                          updateJob(job.id, {
                            statut: e.target.value as JobApplicationStatus,
                          })
                        }
                        className={`px-2 py-1 text-xs font-bold border rounded ${getStatusTextClass(
                          job.statut
                        )}`}
                      >
                        {JOB_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => deleteJob(job.id)}
                        title="Supprimer cette ligne"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SOUMETTRE UNE NOUVELLE OFFRE (URL / TEXTE + IA + MANUEL) */}
      {activeTab === 'submit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAnalyzeWithAi}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-600" />
                  Soumettre une offre par lien internet ou copier-coller
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  L’analyse extrait les champs du tableau Excel, calcule la distance depuis La
                  Biolle (73410), score la compatibilité sur 10 et lie vos situations VAE UTT.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Lien internet de l’annonce (URL)
              </label>
              <input
                type="url"
                value={submitUrl}
                onChange={(e) => setSubmitUrl(e.target.value)}
                placeholder="https://www.hellowork.com/... ou https://candidat.francetravail.fr/..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Ou copier-coller le texte de l’offre (recommandé si LinkedIn/Indeed bloque l’accès)
              </label>
              <textarea
                rows={8}
                value={submitText}
                onChange={(e) => setSubmitText(e.target.value)}
                placeholder="Collez ici l’intitulé du poste, l’entreprise, le lieu, les missions, le profil recherché et le salaire..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPlanRelance}
                onChange={(e) => setAutoPlanRelance(e.target.checked)}
                className="rounded border-slate-300 text-sky-600"
              />
              Planifier automatiquement une échéance d’envoi à J+2 dans le planning
            </label>

            {analyzeError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 font-medium">
                {analyzeError}
              </div>
            )}
            {analyzeWarning && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 font-medium">
                {analyzeWarning}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white rounded-lg cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyse Gemini + CV en cours...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyser, remplir le tableau & classer
                  </>
                )}
              </button>

              {lastCreatedJobId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedJobId(lastCreatedJobId);
                    setActiveTab('ranking');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Offre ajoutée — Voir dans le classement
                </button>
              )}
            </div>
          </form>

          {/* Manual Quick Entry Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-slate-700" />
                  Saisie manuelle rapide (hors-ligne)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ajoutez une offre manuellement à tout moment sans connexion IA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualOpen((v) => !v)}
                className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
              >
                {manualOpen ? 'Réduire' : 'Déplier'}
              </button>
            </div>

            {(manualOpen || true) && (
              <form onSubmit={handleAddManualJob} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Entreprise / Cabinet *
                    </label>
                    <input
                      required
                      type="text"
                      value={mEntreprise}
                      onChange={(e) => setMEntreprise(e.target.value)}
                      placeholder="Ex: ALPEE, NTN SNR..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Poste à pourvoir *
                    </label>
                    <input
                      required
                      type="text"
                      value={mPoste}
                      onChange={(e) => setMPoste(e.target.value)}
                      placeholder="Ex: Ingénieur Industrialisation"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Adresse / Ville</label>
                    <input
                      type="text"
                      value={mAdresse}
                      onChange={(e) => setMAdresse(e.target.value)}
                      placeholder="Ex: Annecy (74)"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Distance / Temps
                    </label>
                    <input
                      type="text"
                      value={mDistance}
                      onChange={(e) => setMDistance(e.target.value)}
                      placeholder="Ex: 25 km / 25 min"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Contrat</label>
                    <input
                      type="text"
                      value={mContrat}
                      onChange={(e) => setMContrat(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Salaire</label>
                    <input
                      type="text"
                      value={mSalaire}
                      onChange={(e) => setMSalaire(e.target.value)}
                      placeholder="Ex: 48 - 55 k€"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Score estimé (/10)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="10"
                      value={mScore}
                      onChange={(e) => setMScore(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Statut</label>
                    <select
                      value={mStatut}
                      onChange={(e) => setMStatut(e.target.value as JobApplicationStatus)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                    >
                      {JOB_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Date d’envoi (optionnel)
                    </label>
                    <input
                      type="date"
                      value={mDateEnvoi}
                      onChange={(e) => setMDateEnvoi(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Lien annonce</label>
                    <input
                      type="url"
                      value={mLien}
                      onChange={(e) => setMLien(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <input
                    type="text"
                    value={mNotes}
                    onChange={(e) => setMNotes(e.target.value)}
                    placeholder="Commentaire rapide..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 text-xs font-bold bg-[#0B192C] hover:bg-slate-800 text-white rounded-lg cursor-pointer"
                >
                  Ajouter manuellement au suivi & classement
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PLANNING ENVOIS, RELANCES & ALERTES */}
      {activeTab === 'planning' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-950">
                File de suivi : envois de courriers, alertes de relance & entretiens
              </h2>
              <p className="text-xs text-slate-600">
                Chaque date saisie ici remonte automatiquement dans votre module{' '}
                <strong>Planning Unifié, Mon Jardin & Widget PC</strong>.
              </p>
            </div>
            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#0B192C] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Voir tout sur le Calendrier Unifié
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {planningRows.map(({ job, alert }) => (
              <div
                key={job.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-sky-700">
                      {formatScore(job.scoreSur10)}/10
                    </span>
                    <span className="text-sm font-extrabold text-slate-950">
                      {job.entreprise} — {job.poste}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold border rounded ${getStatusTextClass(
                        job.statut
                      )}`}
                    >
                      {job.statut}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    {alert.level !== 'none' && (
                      <span
                        className={`font-bold inline-flex items-center gap-1 ${
                          alert.level === 'urgent' ? 'text-amber-700' : 'text-sky-700'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                        {alert.label}
                      </span>
                    )}
                    <span className="font-mono">
                      Envoi : <strong>{job.dateEnvoi || 'Non envoyée'}</strong>
                    </span>
                    <span className="font-mono">
                      Relance : <strong>{job.dateRelance || '—'}</strong>
                    </span>
                    <span className="font-mono">
                      Entretien : <strong>{job.dateEntretien || '—'}</strong>
                    </span>
                    <span className="font-mono">
                      Remerciement : <strong>{job.dateRemerciement || '—'}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMarkSentToday(job)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Envoyée ajd (+J+7)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkFollowedUpToday(job)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-lg cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Relancée ajd
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateJob(job.id, {
                        dateRemerciement: todayIso,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                  >
                    Remerciement envoyé
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJobId(job.id);
                      setActiveTab('ranking');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                  >
                    Fiche CV
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
