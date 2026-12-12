import type {
  JobApplicationRecord,
  JobApplicationStatus,
  TargetCompanyWatch,
} from '../types/app';

export const JOB_STATUS_OPTIONS: JobApplicationStatus[] = [
  'À analyser',
  'À postuler',
  'Standby',
  'Envoyée',
  'À relancer',
  'Entretien',
  'Offre reçue',
  'En pause / Plus tard',
  'Pas intéressé',
  'NÉGATIF',
  'Poste pourvu',
  'Hors sujet',
];

export function isJobClosedStatus(status: JobApplicationStatus): boolean {
  return status === 'NÉGATIF' || status === 'Poste pourvu' || status === 'Hors sujet';
}

export function isJobStandbyStatus(status: JobApplicationStatus): boolean {
  return status === 'Standby' || status === 'En pause / Plus tard';
}

export function isJobIgnoredStatus(status: JobApplicationStatus): boolean {
  return status === 'Pas intéressé';
}

export function isJobSnoozedOrIgnoredStatus(status: JobApplicationStatus): boolean {
  return status === 'Standby' || status === 'En pause / Plus tard' || status === 'Pas intéressé';
}

export function isJobSentOrInProgressStatus(status: JobApplicationStatus): boolean {
  return (
    status === 'Envoyée' ||
    status === 'À relancer' ||
    status === 'Entretien' ||
    status === 'Offre reçue'
  );
}

export interface JobFollowUpAlert {
  level: 'urgent' | 'soon' | 'none';
  label: string;
  dueDate?: string;
}

export interface EffectiveNextStep {
  kind: 'interview' | 'relance' | 'standby' | 'apply' | 'custom';
  date: string;
  label: string;
  detail: string;
  isSuggestedDate: boolean;
  daysDiff: number | null;
  level: 'urgent' | 'soon' | 'planned' | 'none';
}

export function addDaysIso(isoDate: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return isoDate;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
  return dt.toISOString().slice(0, 10);
}

export function getIsoWeekday(isoDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
}

/**
 * Fenêtre autorisée pour les relances / rappels : du lundi après-midi au vendredi matin.
 * Samedi (6) -> Lundi (+2j), Dimanche (0) -> Lundi (+1j).
 */
export function clampToRelanceWorkday(isoDate: string): string {
  const wd = getIsoWeekday(isoDate);
  if (wd === 6) return addDaysIso(isoDate, 2);
  if (wd === 0) return addDaysIso(isoDate, 1);
  return isoDate;
}

export function computeAutoRelanceDate(baseIso: string, daysOffset = 7): string {
  if (!baseIso) return '';
  return clampToRelanceWorkday(addDaysIso(baseIso, daysOffset));
}

export function getRelanceTimeSlot(isoDate: string): {
  shortDay: string;
  slotLabel: string;
  time: string;
  isWeekend: boolean;
} {
  const wd = getIsoWeekday(isoDate);
  switch (wd) {
    case 1:
      return { shortDay: 'Lun.', slotLabel: 'apr.-midi', time: '14:00', isWeekend: false };
    case 2:
      return { shortDay: 'Mar.', slotLabel: '', time: '10:00', isWeekend: false };
    case 3:
      return { shortDay: 'Mer.', slotLabel: '', time: '10:00', isWeekend: false };
    case 4:
      return { shortDay: 'Jeu.', slotLabel: '', time: '10:00', isWeekend: false };
    case 5:
      return { shortDay: 'Ven.', slotLabel: 'matin', time: '09:30', isWeekend: false };
    case 6:
      return { shortDay: 'Sam.', slotLabel: 'décalé lun.', time: '14:00', isWeekend: true };
    case 0:
      return { shortDay: 'Dim.', slotLabel: 'décalé lun.', time: '14:00', isWeekend: true };
    default:
      return { shortDay: '', slotLabel: '', time: '10:00', isWeekend: false };
  }
}

export function formatRelanceWindowDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const [, m, d] = isoDate.split('-');
  const slot = getRelanceTimeSlot(isoDate);
  return `${slot.shortDay} ${d}/${m}${slot.slotLabel ? ` ${slot.slotLabel}` : ''}`.trim();
}

export function normalizeJobRelanceDates(
  jobs: JobApplicationRecord[]
): JobApplicationRecord[] {
  return jobs.map((job) => {
    let next = job;
    if (job.dateRelance && !job.dateEntretien) {
      const wd = getIsoWeekday(job.dateRelance);
      if (wd === 0 || wd === 6) {
        const clamped = clampToRelanceWorkday(job.dateRelance);
        const updateNextStep =
          job.prochaineEtapeDate === job.dateRelance ||
          /relancer/i.test(job.prochaineEtapeLabel || '');
        next = {
          ...next,
          dateRelance: clamped,
          prochaineEtapeDate: updateNextStep ? clamped : next.prochaineEtapeDate,
        };
      }
    }
    if (next.dateRappelStandby) {
      const wd = getIsoWeekday(next.dateRappelStandby);
      if (wd === 0 || wd === 6) {
        const clamped = clampToRelanceWorkday(next.dateRappelStandby);
        next = {
          ...next,
          dateRappelStandby: clamped,
          prochaineEtapeDate:
            next.prochaineEtapeDate === job.dateRappelStandby
              ? clamped
              : next.prochaineEtapeDate,
        };
      }
    }
    return next;
  });
}

export function diffDaysIso(fromIso: string, toIso: string): number | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromIso);
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toIso);
  if (!a || !b) return null;
  const msA = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const msB = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((msB - msA) / 86400000);
}

export function formatFrDate(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function getEffectiveNextStep(
  job: JobApplicationRecord,
  todayIso: string
): EffectiveNextStep | null {
  if (isJobClosedStatus(job.statut) || isJobIgnoredStatus(job.statut)) {
    return null;
  }

  // 0. Standby / Temporisée -> surface reminder date if provided
  if (isJobStandbyStatus(job.statut)) {
    const rawReminder = job.dateRappelStandby || job.prochaineEtapeDate || '';
    const reminderDate = rawReminder ? clampToRelanceWorkday(rawReminder) : '';
    if (!reminderDate) {
      return {
        kind: 'standby',
        date: '',
        label: `Standby ${job.entreprise}`,
        detail: 'En attente · date de rappel à définir',
        isSuggestedDate: false,
        daysDiff: null,
        level: 'none',
      };
    }
    const days = diffDaysIso(todayIso, reminderDate);
    const windowDate = formatRelanceWindowDate(reminderDate);
    let detail = `Rappel ${windowDate}`;
    let level: EffectiveNextStep['level'] = 'planned';
    if (days !== null) {
      if (days < 0) {
        detail = `Rappel dépassé de ${Math.abs(days)} j (${windowDate})`;
        level = 'urgent';
      } else if (days === 0) {
        detail = `Rappel Standby AUJOURD’HUI (${windowDate})`;
        level = 'urgent';
      } else if (days <= 3) {
        detail = `Rappel ${windowDate} (dans ${days} j)`;
        level = 'soon';
      } else {
        detail = `Rappel ${windowDate} (dans ${days} j)`;
        level = 'planned';
      }
    }
    return {
      kind: 'standby',
      date: reminderDate,
      label: `Rappel Standby ${job.entreprise}`,
      detail,
      isSuggestedDate: false,
      daysDiff: days,
      level,
    };
  }

  // 1. Interview upcoming or today
  if (job.dateEntretien && job.dateEntretien >= todayIso) {
    const days = diffDaysIso(todayIso, job.dateEntretien);
    return {
      kind: 'interview',
      date: job.dateEntretien,
      label: `Entretien ${job.entreprise}`,
      detail:
        days === 0
          ? `Aujourd’hui (${formatFrDate(job.dateEntretien)})`
          : `Le ${formatFrDate(job.dateEntretien)} (dans ${days} j)`,
      isSuggestedDate: false,
      daysDiff: days,
      level: days !== null && days <= 3 ? 'urgent' : 'soon',
    };
  }

  // 2. Sent application -> Relance target (explicit or auto J+7 ouvré, lun. apr.-midi → ven. matin)
  const isSent =
    job.statut === 'Envoyée' ||
    job.statut === 'À relancer' ||
    Boolean(job.dateEnvoi);
  if (isSent) {
    const explicitRelance = job.dateRelance;
    const rawTarget =
      explicitRelance || (job.dateEnvoi ? computeAutoRelanceDate(job.dateEnvoi, 7) : '');
    const targetRelance = rawTarget ? clampToRelanceWorkday(rawTarget) : '';
    if (targetRelance) {
      const days = diffDaysIso(todayIso, targetRelance);
      const isSuggested = !explicitRelance;
      const windowDate = formatRelanceWindowDate(targetRelance);
      let detail = windowDate;
      let level: EffectiveNextStep['level'] = 'planned';
      if (days !== null) {
        if (days < 0) {
          detail = `En retard de ${Math.abs(days)} j (${windowDate})`;
          level = 'urgent';
        } else if (days === 0) {
          detail = `À relancer AUJOURD’HUI (${windowDate})`;
          level = 'urgent';
        } else if (days <= 3) {
          detail = `${windowDate} (dans ${days} j${isSuggested ? ' · J+7 ouvré' : ''})`;
          level = 'soon';
        } else {
          detail = `Prévue ${windowDate} (dans ${days} j${isSuggested ? ' · J+7 ouvré' : ''})`;
          level = 'planned';
        }
      }
      return {
        kind: 'relance',
        date: targetRelance,
        label: `Relancer ${job.entreprise}`,
        detail,
        isSuggestedDate: isSuggested,
        daysDiff: days,
        level,
      };
    }
    return {
      kind: 'relance',
      date: '',
      label: `Fixer date de relance (${job.entreprise})`,
      detail: 'Candidature envoyée · date de relance à planifier',
      isSuggestedDate: true,
      daysDiff: null,
      level: 'soon',
    };
  }

  // 3. Not sent yet -> Custom prochaine étape or "À postuler"
  if (job.prochaineEtapeDate) {
    const days = diffDaysIso(todayIso, job.prochaineEtapeDate);
    const level: EffectiveNextStep['level'] =
      days !== null && days <= 0
        ? 'urgent'
        : days !== null && days <= 3
        ? 'soon'
        : 'planned';
    return {
      kind: 'apply',
      date: job.prochaineEtapeDate,
      label: job.prochaineEtapeLabel || `Envoyer candidature ${job.entreprise}`,
      detail:
        days === 0
          ? `Aujourd’hui (${formatFrDate(job.prochaineEtapeDate)})`
          : days !== null && days < 0
          ? `En retard de ${Math.abs(days)} j (${formatFrDate(job.prochaineEtapeDate)})`
          : `Pour le ${formatFrDate(job.prochaineEtapeDate)} (dans ${days} j)`,
      isSuggestedDate: false,
      daysDiff: days,
      level,
    };
  }

  return {
    kind: 'apply',
    date: '',
    label: `Postuler chez ${job.entreprise}`,
    detail: 'CV & message à envoyer (aucune date fixée)',
    isSuggestedDate: false,
    daysDiff: null,
    level: 'none',
  };
}

export function getJobFollowUpAlert(
  job: JobApplicationRecord,
  todayIso: string
): JobFollowUpAlert {
  const step = getEffectiveNextStep(job, todayIso);
  if (!step || step.level === 'none' || step.level === 'planned') {
    if (
      step &&
      (step.kind === 'relance' || step.kind === 'standby') &&
      step.date &&
      step.daysDiff !== null &&
      step.daysDiff <= 4
    ) {
      return {
        level: step.daysDiff <= 0 ? 'urgent' : 'soon',
        label: `${step.label} · ${step.detail}`,
        dueDate: step.date,
      };
    }
    return { level: 'none', label: '' };
  }

  return {
    level: step.level,
    label: `${step.label} · ${step.detail}`,
    dueDate: step.date || undefined,
  };
}

export const INITIAL_JOB_OFFERS: JobApplicationRecord[] = [
  // --- TOP CLASSEMENT (nettoyé : sans fausses dates ni salaires inventés) ---
  {
    id: 'job-alpee-indus',
    excelOrder: 4,
    scoreSur10: 9.5,
    compatibilitePct: 95,
    dateAjout: '',
    entreprise: 'ALPEE',
    adresse: 'Chambéry (73)',
    descriptionRapide: "Fabrication d'autres machines spécialisées",
    distanceTemps: '25 km / 25 min',
    poste: 'Ingénieur Méthodes Production / Industrialisation',
    descriptionPoste:
      "Accompagner les équipes de production dans l'amélioration des procédés, des gammes et des postes ; culture terrain ; fédérer les différents métiers.",
    tailleEntreprise: 'PME industrielle',
    profilRequis: 'Bac+2/3 à Ingénieur (VAE)',
    deplacements: 'Locaux / Atelier',
    autreInfo: 'Culture terrain & fédération métiers',
    refAnnonce: 'ALPEE-INDUS-73',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 1 an',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'N°1 du classement · À vérifier et compléter (lien, salaire réel, date envoi).',
    statut: 'À postuler',
    breakdown: {
      methodesIndus: 10,
      caoErpStd: 9.5,
      managementTerrain: 9.5,
      supplyChainAchats: 8.5,
      proximiteProfil: 10,
    },
    matchingSkills: [
      '17 ans BE / Méthodes / Industrialisation en machines & systèmes spéciaux à Méry (73)',
      'Standardisation gammes, études de temps, flux CAO SolidWorks → Access → ERP Cegid PMI',
      'Culture terrain forte : animation atelier, sécurité/ergonomie, formation monteurs & tourneurs',
      'Proximité idéale : 25 km / 25 min de La Biolle',
    ],
    matchedSituationIds: ['sit-5', 'sit-4', 'sit-7', 'sit-8'],
    gaps: ['Formaliser la transition sur équipements multi-secteurs hors plasturgie'],
    pitchConseille:
      'Mettre en avant le Reçu de buse 2P (temps ÷3 de 150→50 min sur NTJ, coût ÷2, +18,3 k€/an) et le flux continu SolidWorks→ERP sans ressaisie.',
    source: 'classement_maj',
  },
  {
    id: 'job-etudin-3d',
    excelOrder: 28,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '',
    entreprise: "ETUD'IN 3D",
    adresse: 'Haute-Savoie / Savoie (74/73)',
    descriptionRapide: 'Bureau d’études & projets industriels 3D',
    distanceTemps: '~35 km / 35 min',
    poste: 'Responsable de projets industriels',
    descriptionPoste:
      'Pilotage complet de projets industriels de conception 3D jusqu’à l’industrialisation, coordination technique et relation client.',
    tailleEntreprise: 'PME ingénierie',
    profilRequis: 'Bac+3 à +5 / Ingénieur',
    deplacements: 'Régionaux',
    autreInfo: 'Maîtrise SolidWorks / CAO clé',
    refAnnonce: 'ETUDIN-3D',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À postuler',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 9.5,
      managementTerrain: 8.5,
      supplyChainAchats: 7.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      '17 ans SolidWorks (référent CAO/PDM, ensembles complexes, simulations statiques/thermiques)',
      'Pilotage projets multi-pays du cahier des charges (CDCF) à la mise en série (Salon K2025)',
      'Interlocuteur technique principal clients/moulistes & résolution SAV complexe',
    ],
    matchedSituationIds: ['sit-1', 'sit-8', 'sit-3'],
    gaps: ['Vérifier périmètre exact fabrication interne vs bureau d’études pur'],
    pitchConseille:
      'Souligner la double casquette concepteur SolidWorks + pilote d’industrialisation capable de chiffrer, concevoir et faire fabriquer.',
    source: 'classement_maj',
  },
  {
    id: 'job-alpee-log',
    excelOrder: 24,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '',
    entreprise: 'ALPEE',
    adresse: 'Chambéry (73)',
    descriptionRapide: 'Machines spécialisées & flux industriels',
    distanceTemps: '25 km / 25 min',
    poste: 'Ingénieur Méthodes Logistiques',
    descriptionPoste:
      'Optimisation des flux internes, approvisionnement, implantation, ordonnancement et standardisation logistique.',
    tailleEntreprise: 'PME industrielle',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Locaux',
    autreInfo: 'Proche La Biolle',
    refAnnonce: 'ALPEE-LOG-73',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À postuler',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 8.5,
      managementTerrain: 8.5,
      supplyChainAchats: 9.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      'Gestion crise supply chain 40% composants + pilotage achats/transport 2,4 M€',
      'Ordonnancement multisite Europe (FR, IT, PT) / Chine et stock tampon SAV 12 000 pcs',
      'Nomenclatures, flux ERP Cegid PMI et regroupement logistique expéditions',
    ],
    matchedSituationIds: ['sit-2', 'sit-4', 'sit-7'],
    gaps: ['Préciser les outils d’implantation physique / WMS / Kanban terrain'],
    pitchConseille:
      'Démontrer la maîtrise complète du triptyque flux physiques (stock tampon, multi-atelier) + flux ERP (Cegid PMI) + achats (2,4 M€).',
    source: 'classement_maj',
  },
  {
    id: 'job-techniwood',
    excelOrder: 25,
    scoreSur10: 8.5,
    compatibilitePct: 85,
    dateAjout: '',
    entreprise: 'Techniwood (Léon Grosse)',
    adresse: 'Rumilly (74)',
    descriptionRapide: 'Industrialisation & construction bois modulaire',
    distanceTemps: '19 km / 22 min',
    poste: "Chef d'équipe Production",
    descriptionPoste:
      'Encadrement direct des équipes atelier, sécurité, ergonomie, tenue des cadences et amélioration continue 5S.',
    tailleEntreprise: 'Groupe Léon Grosse',
    profilRequis: 'Manager terrain / Indus.',
    deplacements: 'Site Rumilly',
    autreInfo: 'Proximité immédiate Rumilly',
    refAnnonce: 'TECHNIWOOD-74',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À postuler',
    breakdown: {
      methodesIndus: 8.0,
      caoErpStd: 7.5,
      managementTerrain: 9.5,
      supplyChainAchats: 8.0,
      proximiteProfil: 9.5,
    },
    matchingSkills: [
      'Encadrement opérationnel quotidien des monteurs & équipe de 7 personnes',
      'Sécurité, ergonomie des postes, standards visuels A3/5S et audits ISO 9001',
      'Arbitrage BE ↔ Production pour fiabiliser la fabricabilité',
    ],
    matchedSituationIds: ['sit-4', 'sit-5', 'sit-8'],
    gaps: ['Secteur construction bois vs métallurgie/plasturgie (compétences flux transférables)'],
    pitchConseille:
      'Valoriser le management de proximité, la réduction des aléas de montage et l’expérience terrain atelier.',
    source: 'classement_maj',
  },
  {
    id: 'job-initial-prodways',
    excelOrder: 20,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'Initial / Prodways (Wink)',
    adresse: 'Chavanod (74)',
    descriptionRapide: 'Fabrication additive industrielle & prototypage',
    distanceTemps: '26 km / 30 min',
    poste: 'Responsable Assemblage & Finitions',
    descriptionPoste:
      'Planifier, encadrer, former les équipes assemblage et finitions, assurer qualité et délais (CDQ).',
    tailleEntreprise: '100 / 300',
    profilRequis: 'Bac+2/3',
    deplacements: 'Sur site',
    autreInfo: 'Wink cabinet',
    refAnnonce: 'PRODWAYS-74',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Indiqué poste pourvu le 12/11 dans suivi Excel.',
    statut: 'Poste pourvu',
    breakdown: {
      methodesIndus: 8.0,
      caoErpStd: 7.5,
      managementTerrain: 9.0,
      supplyChainAchats: 7.5,
      proximiteProfil: 8.0,
    },
    matchingSkills: [
      'Pilotage montage 3 ateliers (FR, IT, PT) & formation monteurs aux nouveaux standards',
      'Qualité, gestion FNC/A3 et culture fabrication additive / polymères',
      'Proximité Chavanod (30 min)',
    ],
    matchedSituationIds: ['sit-4', 'sit-5'],
    gaps: ['Poste pourvu'],
    pitchConseille:
      'Mettre en avant la capacité à structurer un atelier de finition et à réduire les temps de cycle.',
    source: 'classement_maj',
  },
  {
    id: 'job-rumilly-ms',
    excelOrder: 30,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'Cabinet / Rumilly Industrie',
    adresse: 'Rumilly (74)',
    descriptionRapide: 'Conception & réalisation de machines spéciales',
    distanceTemps: '20 km / 25 min',
    poste: "Chargé d'affaires Machines Spéciales Rumilly",
    descriptionPoste:
      'Chiffrage, cahier des charges, suivi technique et coordination client/atelier jusqu’à réception.',
    tailleEntreprise: 'PME',
    profilRequis: 'Bac+3 à Ingénieur',
    deplacements: 'Clients régionaux',
    autreInfo: '',
    refAnnonce: 'MS-RUMILLY',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À analyser',
    breakdown: {
      methodesIndus: 8.0,
      caoErpStd: 8.5,
      managementTerrain: 7.5,
      supplyChainAchats: 7.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      'Référent cahiers des charges clients pendant 8 ans en BE + chiffrage projets',
      'SolidWorks ensembles complexes, arbitrage BE/atelier et relation client SAV',
      '20 km de La Biolle',
    ],
    matchedSituationIds: ['sit-1', 'sit-3', 'sit-5'],
    gaps: ['Dimension commerciale directe à illustrer via les projets moulistes & Salon K2025'],
    pitchConseille:
      'Insister sur la double compétence technique CAO + accompagnement client du CDC à la mise en service.',
    source: 'classement_maj',
  },
  {
    id: 'job-ge-appro',
    excelOrder: 31,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'GE Vernova',
    adresse: 'Aix-les-Bains (73)',
    descriptionRapide: 'Équipements haute tension / énergie',
    distanceTemps: '11 km / 20 min',
    poste: 'Responsable Approvisionnement',
    descriptionPoste:
      'Pilotage des approvisionnements, sécurisation fournisseurs, gestion des pénuries et performance OTD.',
    tailleEntreprise: '900+ (Grand groupe)',
    profilRequis: 'Bac+3 à +5 · Anglais B2+',
    deplacements: 'Ponctuels',
    autreInfo: 'À 15 min de la maison',
    refAnnonce: 'GE-APPRO-AIX',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À postuler',
    breakdown: {
      methodesIndus: 6.5,
      caoErpStd: 7.5,
      managementTerrain: 8.0,
      supplyChainAchats: 9.5,
      proximiteProfil: 8.5,
    },
    matchingSkills: [
      'Crise fournisseur unique 40% gérée sans rupture majeure (ABC/Pareto, matrice risques)',
      'Périmètre achats/transport 2,4 M€ & contrat acier 2,1 M€ / 3 ans',
      'Anglais courant B2+ (C1 écrit) dans un contexte international multi-sites',
    ],
    matchedSituationIds: ['sit-2', 'sit-4'],
    gaps: ['Environnement ERP SAP / grand groupe vs Cegid PMI (logique MRP/OTD identique)'],
    pitchConseille:
      'Mettre en avant les 40% de flux sécurisés en crise, l’encadrement de l’acheteur et la maîtrise technique qui permet de qualifier vite des équivalents.',
    source: 'classement_maj',
  },
  {
    id: 'job-coris-indus',
    excelOrder: 6,
    scoreSur10: 8.0,
    compatibilitePct: 80,
    dateAjout: '',
    entreprise: 'Coris Innov.',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Ingénierie, études techniques',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de Projet Industrialisation',
    descriptionPoste:
      'Forte dimension technique avec le pilotage de projets, la coordination des métiers et l’industrialisation.',
    tailleEntreprise: 'ESN Ingénierie',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Clients 74/73',
    autreInfo: 'Autocad / CAO',
    refAnnonce: 'CORIS-INDUS',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 3 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À analyser',
    breakdown: {
      methodesIndus: 8.5,
      caoErpStd: 8.5,
      managementTerrain: 8.0,
      supplyChainAchats: 7.0,
      proximiteProfil: 8.0,
    },
    matchingSkills: [
      'Pilotage complet Salon K2025 en 5 mois + goulottes (-45%) + reçu buse 2P',
      'SolidWorks expert + coordination multi-équipes',
    ],
    matchedSituationIds: ['sit-1', 'sit-5', 'sit-8'],
    gaps: ['Modèle société de conseil (missions chez clients) vs poste interne'],
    pitchConseille:
      'Valoriser l’adaptabilité multi-cultures (FR, IT, PT, CN) et la prise en main autonome de projets critiques.',
    source: 'classement_maj',
  },
  {
    id: 'job-alpha3i',
    excelOrder: 19,
    scoreSur10: 7.5,
    compatibilitePct: 75,
    dateAjout: '',
    entreprise: 'Alpha-3i',
    adresse: 'Annecy / Savoie',
    descriptionRapide: 'Solutions industrielles MES & matériel',
    distanceTemps: '35 km / 40 min',
    poste: 'Directeur de projets matériel',
    descriptionPoste:
      'Direction de projets techniques et déploiement matériel/industriel chez clients industriels.',
    tailleEntreprise: 'PME',
    profilRequis: 'Ingénieur / Expérimenté',
    deplacements: 'Fréquents',
    autreInfo: '',
    refAnnonce: 'ALPHA3I-DPM',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 10 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À analyser',
    breakdown: {
      methodesIndus: 7.5,
      caoErpStd: 7.5,
      managementTerrain: 8.5,
      supplyChainAchats: 7.0,
      proximiteProfil: 7.0,
    },
    matchingSkills: [
      'Direction opérationnelle de pôle multi-métiers et coordination clients internationaux',
      'Passerelles données atelier ↔ ERP (Cegid PMI / Access)',
    ],
    matchedSituationIds: ['sit-1', 'sit-4', 'sit-7'],
    gaps: ['Composante logiciels MES/IT à approfondir si dominante informatique'],
    pitchConseille:
      'Mettre en avant la double culture matériel industriel + structuration des systèmes d’information techniques.',
    source: 'classement_maj',
  },
  {
    id: 'job-dir-sc',
    excelOrder: 32,
    scoreSur10: 7.0,
    compatibilitePct: 70,
    dateAjout: '',
    entreprise: 'Confidentiel / Cabinet',
    adresse: 'Savoie / Haute-Savoie',
    descriptionRapide: 'Industrie manufacturière',
    distanceTemps: '30 - 45 min',
    poste: 'Directeur Supply Chain',
    descriptionPoste:
      'Stratégie achats, S&OP, planification multi-sites, logistique et pilotage des équipes supply.',
    tailleEntreprise: 'ETI / PME',
    profilRequis: 'Bac+5 · Expérience direction',
    deplacements: 'Multi-sites',
    autreInfo: '',
    refAnnonce: 'DIR-SC-7374',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 10 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À analyser',
    breakdown: {
      methodesIndus: 6.5,
      caoErpStd: 7.0,
      managementTerrain: 7.5,
      supplyChainAchats: 8.5,
      proximiteProfil: 5.5,
    },
    matchingSkills: [
      'Pilotage achats/logistique 2,4 M€, gestion crise 40% et ouverture atelier Italie',
      'Tableaux KPI OTD, stocks et S&OP hebdomadaire',
    ],
    matchedSituationIds: ['sit-2', 'sit-4'],
    gaps: ['Dimension stratégique "Directeur" pure vs profil hybride Produit/Indus/Supply'],
    pitchConseille:
      'Positionner les résultats concrets : 0 rupture majeure sur crise 40% et contrat acier 2,1 M€.',
    source: 'classement_maj',
  },
  {
    id: 'job-cp-outdoor',
    excelOrder: 33,
    scoreSur10: 6.5,
    compatibilitePct: 65,
    dateAjout: '',
    entreprise: 'Entreprise Secteur Outdoor',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Équipement sportif / Outdoor',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de projet développement produit Outdoor',
    descriptionPoste:
      'Développement nouveaux produits techniques, prototypage, essais, sourcing Asie/Europe et industrialisation.',
    tailleEntreprise: 'PME / ETI',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Fournisseurs',
    autreInfo: '',
    refAnnonce: 'OUTDOOR-74',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À analyser',
    breakdown: {
      methodesIndus: 7.0,
      caoErpStd: 7.5,
      managementTerrain: 6.5,
      supplyChainAchats: 6.5,
      proximiteProfil: 5.5,
    },
    matchingSkills: [
      'Développement produit complet (de la R&D aux brevets/CIR), essais banc & plasturgie/matériaux (DUT SGM)',
      'Sourcing et coordination usines Chine/Europe',
    ],
    matchedSituationIds: ['sit-1', 'sit-6', 'sit-8'],
    gaps: ['Codes spécifiques textile/sport outdoor vs mécanique/plasturgie industrielle'],
    pitchConseille:
      'Appuyer sur la connaissance polymères/matériaux (DUT SGM) et l’expérience développement produit de série avec l’Asie.',
    source: 'classement_maj',
  },
  {
    id: 'job-atral',
    excelOrder: 30,
    scoreSur10: 4.0,
    compatibilitePct: 40,
    dateAjout: '',
    entreprise: 'Atral',
    adresse: 'Crolles (38)',
    descriptionRapide: 'Électronique sécurité / alarme',
    distanceTemps: '58 km / 50 min',
    poste: 'Ingénieur Industrialisation PCB(A)',
    descriptionPoste:
      'Industrialisation cartes électroniques CMS/PCB(A), tests ICT/fonctionnels et procédés de soudure électronique.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Ingénieur Électronique',
    deplacements: 'Sur site',
    autreInfo: 'Spécialité PCB(A) éloignée',
    refAnnonce: 'ATRAL-PCBA',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 3 ans PCB(A)',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Cœur de métier électronique PCB(A) éloigné.',
    statut: 'Pas intéressé',
    breakdown: {
      methodesIndus: 5.5,
      caoErpStd: 4.0,
      managementTerrain: 5.0,
      supplyChainAchats: 4.0,
      proximiteProfil: 1.5,
    },
    matchingSkills: [
      'Méthodologie d’industrialisation, bancs d’essai et normes qualité ISO 9001',
    ],
    matchedSituationIds: ['sit-4', 'sit-7'],
    gaps: [
      'Expertise électronique PCB(A) / CMS / brasage absente du parcours',
      'Distance 58 km / 50 min vers Crolles',
    ],
    pitchConseille: 'À conserver uniquement si ouverture sur l’intégration mécanique/plasturgie des boîtiers.',
    source: 'classement_maj',
  },

  // --- AUTRES LIGNES DU EXCEL SUIVI DEMARCHES ---
  {
    id: 'job-antaes-data',
    excelOrder: 23,
    scoreSur10: 9.0,
    compatibilitePct: 90,
    dateAjout: '',
    entreprise: 'Antaes',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Consultant industrie & performance',
    distanceTemps: '35 km / 40 min',
    poste: 'Expert Chiffrage Temps, Data & Perf Industrielle',
    descriptionPoste:
      'Analyse temps de cycle, chiffrage gammes, structuration données techniques et performance industrielle.',
    tailleEntreprise: 'Cabinet conseil',
    profilRequis: 'Expert indus.',
    deplacements: 'Sans',
    autreInfo: '',
    refAnnonce: 'ANTAES-DATA',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '',
    statut: 'À analyser',
    breakdown: {
      methodesIndus: 9.5,
      caoErpStd: 9.5,
      managementTerrain: 8.0,
      supplyChainAchats: 8.5,
      proximiteProfil: 9.5,
    },
    matchingSkills: [
      'Études de temps & gains chiffrés (Reçu ÷3 150→50 min, Goulottes −45%)',
      'Base Access 52 tables / 7 555 entrées & automatisation gammes ERP',
      'Analyses DoE 2 078 lignes et tableaux KPI PDCA',
    ],
    matchedSituationIds: ['sit-5', 'sit-6', 'sit-7'],
    gaps: ['Statut consultant ESN vs poste en entreprise industrielle'],
    pitchConseille:
      'Mettre en avant la capacité rare à relier réalité chronométrée d’usinage et architecture base de données / ERP.',
    source: 'excel_initial',
  },
  {
    id: 'job-aktid-1',
    excelOrder: 1,
    scoreSur10: 5.5,
    compatibilitePct: 20,
    dateAjout: '2026-10-02',
    entreprise: 'Aktid',
    adresse: "Route de l'Épine - Chambéry",
    descriptionRapide: 'Centre de tri déchets (lignes mécanisées)',
    distanceTemps: '25 km / 30 min',
    poste: 'Acheteur industriel',
    descriptionPoste: 'Achats familles mécaniques et sous-traitance industrielle.',
    tailleEntreprise: '250 (170 fr.)',
    profilRequis: 'Bac+5',
    deplacements: 'Occasionnels',
    autreInfo: '',
    refAnnonce: 'AKTID-ACH',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '40 à 60 k€',
    experienceRequise: '> 3 ans',
    contact: 'Jordan L.',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '20% dans Excel initial (profil très axé achats purs).',
    statut: 'À analyser',
    breakdown: { methodesIndus: 4, caoErpStd: 5, managementTerrain: 6, supplyChainAchats: 8.5, proximiteProfil: 5 },
    matchingSkills: ['Périmètre achats 2,4 M€ & contrat acier 2,1 M€', 'Proximité Chambéry 25 km'],
    matchedSituationIds: ['sit-2'],
    gaps: ['Profil acheteur pur vs ingénieur méthodes/produit'],
    pitchConseille: 'Double expertise acheteur + lecture plans SolidWorks.',
    source: 'excel_initial',
  },
  {
    id: 'job-aktid-2',
    excelOrder: 2,
    scoreSur10: 6.5,
    compatibilitePct: 20,
    dateAjout: '2026-10-02',
    entreprise: 'Aktid',
    adresse: "Route de l'Épine - Chambéry",
    descriptionRapide: 'Centre de tri déchets',
    distanceTemps: '25 km / 30 min',
    poste: 'Ingénieur Référent Technique Machines Industrielles',
    descriptionPoste: 'Référent technique conception et fiabilité machines industrielles.',
    tailleEntreprise: '250 (170 fr.)',
    profilRequis: 'Bac +3',
    deplacements: 'Ponctuels Fr et intern. Anglais B2',
    autreInfo: '',
    refAnnonce: 'AKTID-REF',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '38 à 48 k€',
    experienceRequise: '> 3 ans',
    contact: 'Jordan L.',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Offre Aktid cohérente avec niveau Bac+3 + Anglais B2+.',
    statut: 'À analyser',
    breakdown: { methodesIndus: 7, caoErpStd: 8, managementTerrain: 7, supplyChainAchats: 5, proximiteProfil: 7 },
    matchingSkills: ['Référent CAO/technique 17 ans', 'Anglais B2+ international & SAV'],
    matchedSituationIds: ['sit-3', 'sit-7'],
    gaps: ['Salaire affiché (38–48 k€) en bas de fourchette'],
    pitchConseille: 'Référent technique capable de traiter BE, SAV et standardisation.',
    source: 'excel_initial',
  },
  {
    id: 'job-aktid-3',
    excelOrder: 3,
    scoreSur10: 5.0,
    compatibilitePct: 20,
    dateAjout: '2026-10-02',
    entreprise: 'Aktid',
    adresse: "Route de l'Épine - Chambéry",
    descriptionRapide: 'Centre de tri déchets',
    distanceTemps: '25 km / 30 min',
    poste: 'Chargé de Mise en Service Industrielle Fr.',
    descriptionPoste: 'Mise en service sur sites clients France.',
    tailleEntreprise: '250 (170 fr.)',
    profilRequis: 'Bac+2/3',
    deplacements: 'Voiture de fonction',
    autreInfo: '',
    refAnnonce: 'AKTID-MES',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '39 à 45 k€',
    experienceRequise: '> 3 ans',
    contact: 'Jordan L.',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Beaucoup de déplacements France.',
    statut: 'À analyser',
    breakdown: { methodesIndus: 5, caoErpStd: 5, managementTerrain: 6, supplyChainAchats: 4, proximiteProfil: 5 },
    matchingSkills: ['SAV terrain autonome (Pologne), diagnostic mécanique'],
    matchedSituationIds: ['sit-3'],
    gaps: ['Déplacements France fréquents'],
    pitchConseille: 'Expérience terrain & résolution 8D sur site client.',
    source: 'excel_initial',
  },
  {
    id: 'job-mnd',
    excelOrder: 5,
    scoreSur10: 6.0,
    compatibilitePct: 40,
    dateAjout: '2026-10-05',
    entreprise: 'MND',
    adresse: 'Ste-Hélène-du-Lac (73)',
    descriptionRapide: 'Transport par câble & enneigement',
    distanceTemps: '50 km / 45 min',
    poste: 'Chef de Projet Sénior',
    descriptionPoste: 'Pilotage grands projets équipements montagne / câble.',
    tailleEntreprise: '300',
    profilRequis: 'Bac+5',
    deplacements: 'Occasionnels',
    autreInfo: '',
    refAnnonce: 'MND-CPS',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '60 à 90 k€',
    experienceRequise: '> 15 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '40% dans Excel initial (distance 45 min + Bac+5).',
    statut: 'À analyser',
    breakdown: { methodesIndus: 6.5, caoErpStd: 6, managementTerrain: 7, supplyChainAchats: 6, proximiteProfil: 5 },
    matchingSkills: ['17 ans expérience industrielle & projets complexes multi-pays'],
    matchedSituationIds: ['sit-1', 'sit-4'],
    gaps: ['Trajet 50 km / 45 min + exigence Bac+5 / secteur câble'],
    pitchConseille: 'Expérience >15 ans et gestion projets à fort enjeu délai.',
    source: 'excel_initial',
  },
  {
    id: 'job-cts',
    excelOrder: 7,
    scoreSur10: 5.5,
    compatibilitePct: 30,
    dateAjout: '2026-10-06',
    entreprise: 'CTS',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Ingénierie, études techniques',
    distanceTemps: '35 km / 40 min',
    poste: "Chargé d'affaires achats - Bancs d'essai",
    descriptionPoste: "Achats & affaires techniques autour de bancs d'essai.",
    tailleEntreprise: 'PME',
    profilRequis: 'Bac+5',
    deplacements: 'Ponctuels',
    autreInfo: '',
    refAnnonce: 'CTS-BANCS',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: 'À négocier',
    experienceRequise: '> 2 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '30% dans Excel.',
    statut: 'À analyser',
    breakdown: { methodesIndus: 5.5, caoErpStd: 6, managementTerrain: 5, supplyChainAchats: 7, proximiteProfil: 5 },
    matchingSkills: ['Responsable banc essai moteur Rectimo + conception banc thermique 135 essais'],
    matchedSituationIds: ['sit-6', 'sit-2'],
    gaps: ['Double profil achats + bancs'],
    pitchConseille: 'Rare combinaison : 9 ans banc essai moteur + 2,4 M€ achats.',
    source: 'excel_initial',
  },
  {
    id: 'job-kali',
    excelOrder: 8,
    scoreSur10: 7.0,
    compatibilitePct: 60,
    dateAjout: '2026-10-06',
    entreprise: 'Kali (ClydeUnion Pumps)',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Conseil affaires & gestion / Pompes industrielles',
    distanceTemps: '35 km / 40 min',
    poste: 'Ingénieur Méthodes Industrialisation',
    descriptionPoste: 'Méthodes usinage / montage sur pompes haute pression.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Bac+3 à +5',
    deplacements: 'Site Annecy',
    autreInfo: '',
    refAnnonce: 'KALI-CLYDE',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '> 45 k€',
    experienceRequise: '> 3 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '60% dans Excel initial (note : Celeros/ClydeUnion indiqué poste pourvu sur une autre annonce).',
    statut: 'À analyser',
    breakdown: { methodesIndus: 8, caoErpStd: 7.5, managementTerrain: 7, supplyChainAchats: 6, proximiteProfil: 6.5 },
    matchingSkills: ['Méthodes usinage/tournage NTJ + haute pression 1000 bar', 'Nomenclatures & gammes ERP'],
    matchedSituationIds: ['sit-5', 'sit-7'],
    gaps: ['Vérifier si poste identique à Celeros pourvu'],
    pitchConseille: 'Maîtrise mécanique haute pression, étanchéité et usinage.',
    source: 'excel_initial',
  },
  {
    id: 'job-antaes-process',
    excelOrder: 9,
    scoreSur10: 6.5,
    compatibilitePct: 50,
    dateAjout: '2026-10-06',
    entreprise: 'Antaes',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Conseil ingénierie',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de Projet Indus. Process Investissement',
    descriptionPoste: 'Investissements machines, capex, lignes industrielles.',
    tailleEntreprise: 'Cabinet conseil',
    profilRequis: 'Ingénieur',
    deplacements: 'Clients',
    autreInfo: '',
    refAnnonce: 'ANTAES-INV',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '70 à 90 k€',
    experienceRequise: '> 7 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '50% dans Excel.',
    statut: 'À analyser',
    breakdown: { methodesIndus: 7, caoErpStd: 6, managementTerrain: 7, supplyChainAchats: 6.5, proximiteProfil: 6 },
    matchingSkills: ['Ouverture atelier Italie 2025, ROI outillage, projets multi-pays'],
    matchedSituationIds: ['sit-4', 'sit-1'],
    gaps: ['Expérience capex lourd / pharma-horlogerie souvent attendue à 70-90 k€'],
    pitchConseille: 'Chiffrage ROI concret et conduite de projets d’implantation.',
    source: 'excel_initial',
  },
  {
    id: 'job-mecalac-sup',
    excelOrder: 10,
    scoreSur10: 7.5,
    compatibilitePct: 82,
    dateAjout: '2026-10-08',
    entreprise: 'Mecalac',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Engins de chantier compacts',
    distanceTemps: '35 km / 40 min',
    poste: 'Superviseur de production',
    descriptionPoste: 'Supervision ligne montage / production engins.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Bac+2 à +5',
    deplacements: 'Site Annecy',
    autreInfo: '82% dans Excel',
    refAnnonce: 'MECALAC-SUP',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '45 - 55 k€',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '82% dans Excel initial (poste #3 du 1er classement).',
    statut: 'À analyser',
    breakdown: { methodesIndus: 7.5, caoErpStd: 7, managementTerrain: 9, supplyChainAchats: 7, proximiteProfil: 7.5 },
    matchingSkills: ['Encadrement monteurs, sécurité/ergonomie, KPIs cadence OTD'],
    matchedSituationIds: ['sit-4', 'sit-8'],
    gaps: ['Horaires équipe / cadence grande série assemblage engins'],
    pitchConseille: 'Proximité terrain avec les monteurs et gestion A3/5S.',
    source: 'excel_initial',
  },
  {
    id: 'job-pfeiffer',
    excelOrder: 18,
    scoreSur10: 6.5,
    compatibilitePct: 65,
    dateAjout: '2026-10-13',
    entreprise: 'Pfeiffer Vacuum',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Pompes à vide & instrumentation',
    distanceTemps: '35 km / 40 min',
    poste: 'Chef de produit',
    descriptionPoste: 'Gestion de gamme produit technique, roadmap, support commercial/usine.',
    tailleEntreprise: 'Grand groupe',
    profilRequis: 'Ingénieur / Expérience produit',
    deplacements: 'Internationaux ponctuels',
    autreInfo: '65% dans Excel',
    refAnnonce: 'PFEIFFER-CP',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '50 - 60 k€',
    experienceRequise: '> 5 ans',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: '65% dans Excel.',
    statut: 'À analyser',
    breakdown: { methodesIndus: 6.5, caoErpStd: 7, managementTerrain: 6, supplyChainAchats: 6, proximiteProfil: 7 },
    matchingSkills: ['Chef de projets produit 2019–2021 + Responsable produit 2024–2026', 'Salon K2025, Anglais B2+'],
    matchedSituationIds: ['sit-1', 'sit-8'],
    gaps: ['Technologie vide / semi-conducteurs vs canaux chauds'],
    pitchConseille: 'Capacité à baisser le coût d’une gamme tout en pilotant l’interface BE–Commerce.',
    source: 'excel_initial',
  },

  // --- POSTES CLOS / NEGATIFS / HORS SUJET (conservés pour historique Excel) ---
  {
    id: 'job-mecalac-ac',
    excelOrder: 11,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-08',
    entreprise: 'Mecalac',
    adresse: 'Annecy (74)',
    descriptionRapide: 'Engins de chantier',
    distanceTemps: '35 km / 40 min',
    poste: 'Ingénieur Méthodes et Amélioration continue',
    descriptionPoste: 'Méthodes et Lean atelier.',
    tailleEntreprise: 'ETI',
    profilRequis: 'Ingénieur',
    deplacements: '',
    autreInfo: '',
    refAnnonce: 'MECALAC-AC',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '2026-10-18',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-10-29',
    prochaineEtapeLabel: 'Réponse reçue',
    notes: 'NÉGATIF (retour du 29/10/2026).',
    statut: 'NÉGATIF',
    breakdown: { methodesIndus: 8, caoErpStd: 7, managementTerrain: 8, supplyChainAchats: 6, proximiteProfil: 7 },
    matchingSkills: ['Amélioration continue A3/5S/Value Analysis'],
    matchedSituationIds: ['sit-8', 'sit-5'],
    gaps: ['Candidature clôturée négativement'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-ge-gamme',
    excelOrder: 15,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-12',
    entreprise: 'GE',
    adresse: 'Aix-les-Bains (73)',
    descriptionRapide: 'Distribution énergie',
    distanceTemps: '11 km / 20 min',
    poste: 'Responsable technique gestion de gamme',
    descriptionPoste:
      'Garantir durablement la performance, la fiabilité, la compétitivité et la robustesse.',
    tailleEntreprise: '900',
    profilRequis: 'Ingénieur',
    deplacements: '',
    autreInfo: '',
    refAnnonce: 'réf. R5045867',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '',
    contact: 'RH GE',
    dateEnvoi: '2026-10-15',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-10-29',
    prochaineEtapeLabel: 'Poste pourvu',
    notes: 'NÉGATIF · poste pourvu le 29/10/2026.',
    statut: 'Poste pourvu',
    breakdown: { methodesIndus: 8, caoErpStd: 8, managementTerrain: 7, supplyChainAchats: 7, proximiteProfil: 8 },
    matchingSkills: ['Gestion de gamme, standardisation et fiabilité'],
    matchedSituationIds: ['sit-1', 'sit-7'],
    gaps: ['Poste pourvu'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-celeros',
    excelOrder: 17,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-13',
    entreprise: 'Celeros',
    adresse: 'Annecy (74)',
    descriptionRapide: 'ClydeUnion Pumps',
    distanceTemps: '35 km / 40 min',
    poste: 'Méthodes / Projets pompes',
    descriptionPoste: '',
    tailleEntreprise: 'ETI',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: 'CDI',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-11-12',
    prochaineEtapeLabel: 'Clos',
    notes: 'Poste pourvu le 12/11/2026.',
    statut: 'Poste pourvu',
    breakdown: { methodesIndus: 7, caoErpStd: 7, managementTerrain: 6, supplyChainAchats: 6, proximiteProfil: 6 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Poste pourvu'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-linkaccomp',
    excelOrder: 21,
    scoreSur10: 0,
    compatibilitePct: 0,
    dateAjout: '2026-10-20',
    entreprise: 'LIN Kaccomp',
    adresse: 'Rumilly (74)',
    descriptionRapide: '',
    distanceTemps: '20 km / 25 min',
    poste: 'Poste suivi Rumilly',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: '',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '2026-11-12',
    prochaineEtapeLabel: 'Clos',
    notes: 'Poste pourvu le 12/11/2026.',
    statut: 'Poste pourvu',
    breakdown: { methodesIndus: 6, caoErpStd: 6, managementTerrain: 6, supplyChainAchats: 5, proximiteProfil: 6 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Poste pourvu'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-elis',
    excelOrder: 12,
    scoreSur10: 1.0,
    compatibilitePct: 10,
    dateAjout: '2026-10-04',
    entreprise: 'Elis',
    adresse: 'Savoie',
    descriptionRapide: 'Blanchisserie / location linge',
    distanceTemps: '',
    poste: 'Offre écartée',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: '',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Hors sujet (noté dans Excel).',
    statut: 'Hors sujet',
    breakdown: { methodesIndus: 2, caoErpStd: 0, managementTerrain: 3, supplyChainAchats: 2, proximiteProfil: 1 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Activité hors sujet par rapport au profil ingénieur industriel'],
    pitchConseille: '',
    source: 'excel_initial',
  },
  {
    id: 'job-seab',
    excelOrder: 13,
    scoreSur10: 1.0,
    compatibilitePct: 10,
    dateAjout: '2026-10-04',
    entreprise: 'SEAB',
    adresse: '',
    descriptionRapide: '',
    distanceTemps: '',
    poste: 'Direction / Poste trop élevé',
    descriptionPoste: '',
    tailleEntreprise: '',
    profilRequis: '',
    deplacements: '',
    autreInfo: '',
    refAnnonce: '',
    lienAnnonce: '',
    contrat: '',
    salaire: '',
    experienceRequise: '',
    contact: '',
    dateEnvoi: '',
    dateRelance: '',
    dateEntretien: '',
    dateRemerciement: '',
    prochaineEtapeDate: '',
    prochaineEtapeLabel: '',
    notes: 'Noté "Poste trop haut pour moi" dans Excel.',
    statut: 'Hors sujet',
    breakdown: { methodesIndus: 3, caoErpStd: 2, managementTerrain: 3, supplyChainAchats: 2, proximiteProfil: 1 },
    matchingSkills: [],
    matchedSituationIds: [],
    gaps: ['Dimensionnement de poste supérieur au périmètre visé'],
    pitchConseille: '',
    source: 'excel_initial',
  },
];

export function exportJobsToCsv(jobs: JobApplicationRecord[]): string {
  const headers = [
    'Score /10',
    'Compatibilite %',
    'Date',
    'Entreprise / Cabinet',
    'Adresse',
    'Description rapide',
    'Distance / Temps',
    'Poste a pourvoir',
    'Description poste',
    'Taille entreprise',
    'Profil',
    'Deplacements',
    'Autre',
    'Ref annonce',
    'Lien annonce',
    'Contrat',
    'Salaire',
    'Experience',
    'Contact',
    'Date envoi',
    'Date relance',
    'Date entretien',
    'Date remerciement',
    'Prochaine etape',
    'Notes',
    'Statut',
  ];

  const esc = (v: string | number | undefined) => {
    const s = String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = jobs.map((j) =>
    [
      j.scoreSur10.toFixed(1).replace('.', ','),
      `${j.compatibilitePct}%`,
      j.dateAjout,
      j.entreprise,
      j.adresse,
      j.descriptionRapide,
      j.distanceTemps,
      j.poste,
      j.descriptionPoste,
      j.tailleEntreprise,
      j.profilRequis,
      j.deplacements,
      j.autreInfo,
      j.refAnnonce,
      j.lienAnnonce,
      j.contrat,
      j.salaire,
      j.experienceRequise,
      j.contact,
      j.dateEnvoi,
      j.dateRelance,
      j.dateEntretien,
      j.dateRemerciement,
      j.prochaineEtapeDate
        ? `${j.prochaineEtapeDate}${j.prochaineEtapeLabel ? ` (${j.prochaineEtapeLabel})` : ''}`
        : j.prochaineEtapeLabel,
      j.notes,
      j.statut,
    ]
      .map(esc)
      .join(';')
  );

  return `\uFEFF${headers.map(esc).join(';')}\r\n${rows.join('\r\n')}`;
}

export const INITIAL_TARGET_COMPANIES: TargetCompanyWatch[] = [
  {
    id: 'comp-veolia',
    name: 'Veolia',
    sector: 'Eau, Énergie, Déchets & Services Industriels',
    locations: 'Bureaux & sites partout (Chambéry, Aix-les-Bains, Annecy, Rhône-Alpes & France)',
    careerUrl: 'https://recrutement.veolia.fr',
    lastCheckedDate: '',
    checkFrequencyDays: 14,
    whyGoodFit:
      'Grand groupe multi-sites très implanté localement : postes Responsable Exploitation / Maintenance, Chef de Projet Travaux / Industrialisation, Méthodes & Achats Techniques.',
    notes: 'Filtrer sur Savoie (73) / Haute-Savoie (74) ou mobilité Rhône-Alpes.',
    favorite: true,
  },
  {
    id: 'comp-ge-vernova',
    name: 'GE Vernova (Grid Solutions)',
    sector: 'Énergie & Équipements Haute Tension',
    locations: 'Aix-les-Bains (73) — à 15 min de La Biolle',
    careerUrl: 'https://careers.gevernova.com',
    lastCheckedDate: '',
    checkFrequencyDays: 14,
    whyGoodFit:
      'Proximité immédiate, environnement international (Anglais B2+), postes Méthodes, Industrialisation, Supply Chain & Qualité.',
    notes: 'Rechercher "Aix-les-Bains" sur le portail carrières.',
    favorite: true,
  },
  {
    id: 'comp-ntn-europe',
    name: 'NTN Europe',
    sector: 'Mécanique de précision, Roulements & Industrie',
    locations: 'Annecy, Argonay, Seynod (74) · Chambéry',
    careerUrl: 'https://careers.ntn-europe.com',
    lastCheckedDate: '',
    checkFrequencyDays: 21,
    whyGoodFit:
      'Gros bassin industriel à 35 min : Méthodes usinage/assemblage, Bureau d’Études, Achats industriels et Amélioration continue.',
    notes: '',
    favorite: true,
  },
  {
    id: 'comp-mecalac',
    name: 'Mecalac',
    sector: 'Engins de chantier compacts',
    locations: 'Annecy-le-Vieux / Cran-Gevrier (74)',
    careerUrl: 'https://www.mecalac.com/fr/carrieres.html',
    lastCheckedDate: '',
    checkFrequencyDays: 21,
    whyGoodFit:
      'Assemblage mécanique, supervision production, méthodes industrielles et chiffrage/ERP.',
    notes: '',
    favorite: false,
  },
  {
    id: 'comp-pfeiffer',
    name: 'Pfeiffer Vacuum',
    sector: 'Pompes à vide & Instrumentation industrielle',
    locations: 'Annecy (74)',
    careerUrl: 'https://www.pfeiffer-vacuum.com/fr/carrieres/',
    lastCheckedDate: '',
    checkFrequencyDays: 30,
    whyGoodFit:
      'Chef de produit technique, Industrialisation mécanique, BE & Supply Chain.',
    notes: '',
    favorite: false,
  },
  {
    id: 'comp-somfy',
    name: 'Somfy',
    sector: 'Équipements mécatroniques & Habitat connecté',
    locations: 'Cluses (74) · Sites Haute-Savoie / Rhône-Alpes',
    careerUrl: 'https://careers.somfygroup.com',
    lastCheckedDate: '',
    checkFrequencyDays: 30,
    whyGoodFit:
      'Forte culture plasturgie, injection, industrialisation produit et coordination fournisseurs Asie/Europe.',
    notes: '',
    favorite: false,
  },
];

export interface CompanyWatchStatus {
  state: 'never' | 'due' | 'fresh';
  daysSince: number | null;
  nextDueDate: string;
  label: string;
}

export function getCompanyWatchStatus(
  company: TargetCompanyWatch,
  todayIso: string
): CompanyWatchStatus {
  if (!company.lastCheckedDate) {
    return {
      state: 'never',
      daysSince: null,
      nextDueDate: todayIso,
      label: 'Jamais vérifié',
    };
  }
  const last = new Date(`${company.lastCheckedDate}T00:00:00`);
  const today = new Date(`${todayIso}T00:00:00`);
  if (Number.isNaN(last.getTime()) || Number.isNaN(today.getTime())) {
    return {
      state: 'never',
      daysSince: null,
      nextDueDate: todayIso,
      label: 'Date à vérifier',
    };
  }
  const diffDays = Math.floor((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  const freq = Math.max(1, company.checkFrequencyDays || 14);
  const nextDueDate = addDaysIso(company.lastCheckedDate, freq);

  if (diffDays >= freq) {
    return {
      state: 'due',
      daysSince: diffDays,
      nextDueDate,
      label: `À revoir · il y a ${diffDays} j`,
    };
  }
  if (diffDays === 0) {
    return {
      state: 'fresh',
      daysSince: 0,
      nextDueDate,
      label: 'Vérifié aujourd’hui',
    };
  }
  if (diffDays < 0) {
    return {
      state: 'fresh',
      daysSince: diffDays,
      nextDueDate,
      label: `Planifié le ${company.lastCheckedDate}`,
    };
  }
  return {
    state: 'fresh',
    daysSince: diffDays,
    nextDueDate,
    label: `À jour · vu il y a ${diffDays} j`,
  };
}
