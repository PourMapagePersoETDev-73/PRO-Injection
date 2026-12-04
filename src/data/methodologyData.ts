import type { BuiltinRouteId } from '../types/app';

export type MethodCategory =
  | 'Cadrage & Processus'
  | 'Qualité & Statistiques'
  | 'Achats & Flux'
  | 'Lean & Résolution';

export type MethodVisualKey =
  | 'kraljic'
  | 'anova'
  | 'aps'
  | 'bpm'
  | 'amdec'
  | 'msp'
  | 'vsm'
  | 'pareto'
  | 'ishikawa'
  | 'smed';

export interface MethodologyConcept {
  id: string;
  name: string;
  shortName: string;
  category: MethodCategory;
  visualKey: MethodVisualKey;
  tagline: string;
  definition: string;
  whenToUse: string;
  keyFormulaOrRule: string;
  steps: string[];
  industrialExample: string;
  pitfallToAvoid: string;
  relatedCalculator?: {
    label: string;
    route: BuiltinRouteId;
  };
}

export interface MethodFlowStep {
  id: string;
  stepNumber: string;
  title: string;
  roleSummary: string;
  durationHint: string;
  tools: { conceptId: string; label: string }[];
  objective: string;
  checklist: string[];
  concreteExample: string;
  deliverable: string;
  trapToAvoid: string;
  linkedRoute?: {
    label: string;
    route: BuiltinRouteId;
  };
}

export interface MethodScenario {
  id: string;
  situationTitle: string;
  userPromptExample: string;
  domainLabel: string;
  summary: string;
  steps: MethodFlowStep[];
}

export const METHODOLOGY_CONCEPTS: MethodologyConcept[] = [
  {
    id: 'kraljic',
    name: 'Matrice de Kraljic (Portefeuille Achats)',
    shortName: 'Matrice de Kraljic',
    category: 'Achats & Flux',
    visualKey: 'kraljic',
    tagline: 'Segmenter les achats selon Impact Financier × Risque d’Approvisionnement',
    definition:
      'Outil stratégique créé par Peter Kraljic pour classer les familles d’achats ou fournisseurs en 4 quadrants (Simples, Effet de Levier, Goulots, Stratégiques) afin d’adapter la politique d’achat, les stocks de sécurité et le sourcing.',
    whenToUse:
      'Lors de la refonte d’un panel fournisseurs, du choix sourcing Europe vs Chine, ou pour sécuriser des composants critiques à long délai.',
    keyFormulaOrRule:
      'Axe Y = Impact coût/marge (CA acheté, poids BOM) · Axe X = Risque marché (mono-source, délai, technicité)',
    steps: [
      'Lister les familles d’articles achetés (matière, colliers, usinage, électronique).',
      'Noter chaque famille de 0 à 100 sur l’Impact Financier et le Risque d’Approvisionnement.',
      'Positionner sur les 4 quadrants et appliquer la stratégie dédiée (stock, double source, contrat cadre).',
    ],
    industrialExample:
      'Chez RUNIPSYS : les colliers chauffants multizone Zoppas ou pointeaux traités DLC sont « Stratégiques » (double source + stock sécurité), alors que la visserie standard est « Simple » (commande groupée / Kanban).',
    pitfallToAvoid:
      'Traiter un article « Goulot » (petit prix mais 16 semaines de délai ou mono-fournisseur) comme un achat simple : une rupture de joint ou connecteur bloque tout un bloc chaud à 15 k€.',
    relatedCalculator: {
      label: 'Simuler Stock Sécurité Client',
      route: 'safety-stock',
    },
  },
  {
    id: 'anova',
    name: 'ANOVA (Analyse de la Variance)',
    shortName: 'ANOVA (Test F)',
    category: 'Qualité & Statistiques',
    visualKey: 'anova',
    tagline: 'Comparer plusieurs groupes / machines / lots pour prouver une différence réelle',
    definition:
      'Test statistique qui décompose la dispersion totale d’une mesure entre la variance inter-groupes (écart entre moyennes) et la variance intra-groupe (bruit naturel), via le ratio F de Fisher et la p-value.',
    whenToUse:
      'Pour savoir si 3 tours CNC, 3 opérateurs, 3 lots de matière ou 3 positions de thermocouple produisent des résultats statistiquement différents ou si l’écart n’est que du bruit.',
    keyFormulaOrRule:
      'F = Variance inter-groupes (CM_inter) / Variance intra-groupe (CM_intra) · Si p < 0,05 → facteur significatif',
    steps: [
      'Formuler H0 (toutes les moyennes sont égales) et H1 (au moins un groupe diffère).',
      'Mesurer un échantillon équilibré dans chaque groupe (ex. n = 8 pièces par machine).',
      'Calculer SC_inter, SC_intra, le ratio F et vérifier si p < 0,05 avant d’agir.',
    ],
    industrialExample:
      'Comparaison de l’alésage Ø21 H7 de corps de buse sur 3 centres d’usinage (Méry, Italie, Portugal) : l’ANOVA révèle si le site Portugal décale la moyenne ou si seule la dispersion d’outil augmente.',
    pitfallToAvoid:
      'Conclure uniquement en regardant 2 moyennes sans mesurer la dispersion interne (bruit) ou sans vérifier la normalité et la stabilité temporelle des prélèvements.',
    relatedCalculator: {
      label: 'Banc Chauffe Buse (THC & essais)',
      route: 'nozzle-heating-bench',
    },
  },
  {
    id: 'aps',
    name: 'APS (Analyse Préliminaire de la Situation)',
    shortName: 'APS',
    category: 'Cadrage & Processus',
    visualKey: 'aps',
    tagline: 'Poser le diagnostic factuel 0 avant de lancer une étude, un audit ou un chantier',
    definition:
      'Démarche structurée de cadrage initial visant à comprendre le contexte réel, séparer les faits des hypothèses, quantifier les enjeux (Coût, Qualité, Délai, Sécurité) et délimiter le périmètre exact d’action.',
    whenToUse:
      'Au tout début d’un projet méthodes, d’un contrôle processus pièce, d’un problème récurrent ou avant d’investir dans un outillage ou logiciel.',
    keyFormulaOrRule:
      'Trépied APS : Faits mesurés (QQOQCCP) + Périmètre IN/OUT + Enjeux chiffrés + Parties prenantes',
    steps: [
      'Observer le terrain réel (Gemba) et collecter les données brutes existantes (FNC, temps, rebuts).',
      'Renseigner le QQOQCCP et tracer la frontière exacte (ce qui est dans le périmètre vs hors périmètre).',
      'Valider l’objectif chiffré (ex. réduire le taux FNC de 4,2 % à < 1,5 %) et choisir la méthode aval (AMDEC, BPM, 8D).',
    ],
    industrialExample:
      'Avant de modifier les colliers chauffants d’une buse Z520, l’APS recense le volume annuel (1 799 buses), les pannes SAV réelles, le budget régulateurs et les limites ±20 °C attendues par la Direction.',
    pitfallToAvoid:
      'Sauter directement à la solution technique (« on va changer de machine ») sans avoir vérifié si le défaut provient du réglage, du fournisseur ou de la gamme.',
  },
  {
    id: 'bpm',
    name: 'BPM — Business Process Management (Gestion des Processus Métiers)',
    shortName: 'BPM / Processus',
    category: 'Cadrage & Processus',
    visualKey: 'bpm',
    tagline: 'Modéliser, piloter et automatiser les flux transverses entre services',
    definition:
      'Discipline de management qui consiste à cartographier les processus de bout en bout (acteurs, tâches, décisions, données ERP/CAO), mesurer leurs goulets et temps de passage, puis les optimiser de manière continue.',
    whenToUse:
      'Quand plusieurs services s’échangent des fichiers (Devis → BE → Méthodes → Achats → Atelier → Contrôle) avec des ressaisies, attentes ou pertes d’information.',
    keyFormulaOrRule:
      'Cycle BPM : Modéliser (BPMN / Swimlanes) → Exécuter → Mesurer (Lead Time, ressaisies) → Améliorer / Automatiser',
    steps: [
      'Identifier les couloirs d’acteurs (Swimlanes) et les points de passage (handoffs).',
      'Tracer les événements, tâches, passerelles de décision (« Conforme ? Oui/Non ») et systèmes SI (SolidWorks, Access, Cegid PMI).',
      'Supprimer les ressaisies manuelles et poser des KPI de fluidité sur chaque transition.',
    ],
    industrialExample:
      'Suppression de la ressaisie manuelle entre SolidWorks, Access et l’ERP Cegid PMI via une passerelle de pré-nomenclature : gain de 35 % de temps de traitement et zéro erreur de référence.',
    pitfallToAvoid:
      'Modéliser un processus théorique idéal (« tel qu’on aimerait qu’il soit ») au lieu de cartographier d’abord le flux réel avec ses contournements et retours.',
    relatedCalculator: {
      label: 'Voir Mon Flux & Périmètre RUNIPSYS',
      route: 'my-scope',
    },
  },
  {
    id: 'amdec',
    name: 'AMDEC (Produit / Processus)',
    shortName: 'AMDEC · IPR',
    category: 'Qualité & Statistiques',
    visualKey: 'amdec',
    tagline: 'Anticiper les modes de défaillance et prioriser par criticité IPR = G × O × D',
    definition:
      'Analyse préventive systématique identifiant pour chaque étape ou composant les modes de défaillance potentiels, leurs causes, leurs effets client et les barrières de détection.',
    whenToUse:
      'Lors de la conception d’une nouvelle buse, la validation d’une gamme d’usinage/contrôle ou suite à un retour client grave.',
    keyFormulaOrRule:
      'IPR = Gravité (1–10) × Occurrence (1–10) × Détection (1–10) · Action obligatoire dès IPR ≥ 100 ou G ≥ 8',
    steps: [
      'Décomposer le processus opération par opération (débit, tournage, frettage, contrôle final).',
      'Coter Gravité (G), Occurrence (O) et non-Détection (D) sur une grille 1 à 10.',
      'Définir des actions réduisant O (Poka-Yoke, outillage) ou D (contrôle auto) puis recoter l’IPR résiduel.',
    ],
    industrialExample:
      'Frettage d’une buse en 2 parties : Mode = jeu positif (+0,1 mm) au lieu de serré (-0,2 mm) → Effet = fuite polymère à 1 000 bar → Action = contrôle tampon Entre/N’entre pas + gabarit presse.',
    pitfallToAvoid:
      'Se contenter d’ajouter un « contrôle visuel opérateur » (qui baisse à peine D) au lieu de supprimer la cause racine (baisser O).',
    relatedCalculator: {
      label: 'Simuler L/Z & Fuite frettage',
      route: 'lz-bending',
    },
  },
  {
    id: 'msp',
    name: 'MSP / SPC (Cp, Cpk & Cartes de Contrôle)',
    shortName: 'MSP · Cp / Cpk',
    category: 'Qualité & Statistiques',
    visualKey: 'msp',
    tagline: 'Piloter la dérive d’un procédé avant qu’il ne produise de pièces hors tolérance',
    definition:
      'Méthode statistique mesurant l’aptitude intrinsèque d’une machine (Cp) et son centrage réel dans l’intervalle de tolérance (Cpk) au fil de la production.',
    whenToUse:
      'Pour qualifier un processus d’usinage CNC, suivre une cote critique (alésage, concentricité, jeu buse) et fixer la fréquence de contrôle.',
    keyFormulaOrRule:
      'Cp = (TS − TI) / (6σ) · Cpk = min[(TS − μ)/(3σ) ; (μ − TI)/(3σ)] · Cible industrielle : Cpk ≥ 1,33 (auto ≥ 1,67)',
    steps: [
      'Prélever 30 à 50 pièces consécutives en conditions stabilisées et vérifier l’absence de dérive.',
      'Calculer moyenne μ et écart-type σ, puis en déduire Cp (dispersion) et Cpk (centrage).',
      'Si Cp est bon mais Cpk faible : recentrer le correcteur outil ; si Cp < 1,33 : réduire le bruit machine/process.',
    ],
    industrialExample:
      'Sur un alésage Ø21 ± 0,025 mm, une machine avec σ = 0,004 mm donne Cp = 2,08, mais un décalage outil de +0,012 mm fait chuter le Cpk à 1,08 : un simple recentrage d’outil restaure la capabilité.',
    pitfallToAvoid:
      'Calculer un Cpk sur un lot déjà trié à 100 % ou sur seulement 5 pièces (sous-estimation massive du risque de rebut).',
  },
  {
    id: 'vsm',
    name: 'VSM (Value Stream Mapping / Cartographie des Flux)',
    shortName: 'VSM · Lead Time',
    category: 'Achats & Flux',
    visualKey: 'vsm',
    tagline: 'Visualiser flux matière + flux d’information pour traquer les temps morts',
    definition:
      'Représentation normalisée d’une famille de produits du fournisseur au client, confrontant le Temps à Valeur Ajoutée (transformation réelle) au Temps de Traversée total (stocks + attentes).',
    whenToUse:
      'Pour réduire les délais clients (OTD), diminuer les encours atelier (WIP) et repérer où dorment les pièces entre deux opérations.',
    keyFormulaOrRule:
      'Efficience de flux (%) = Σ Temps Valeur Ajoutée (VA) / Lead Time total (VA + NVA) × 100',
    steps: [
      'Remonter le flux physique à pied de l’expédition jusqu’à la réception matière et relever les stocks tampons.',
      'Tracer le flux d’information (ERP, planning, lancements) au-dessus des postes.',
      'Dessiner la VSM future en supprimant les ruptures de flux (Kanban, regroupement îlot, lissage).',
    ],
    industrialExample:
      'Une buse ne nécessite que 2,4 h d’usinage/montage (VA) mais met 18 jours à sortir à cause des attentes entre tournage, traitement thermique sous-traité et métrologie : efficience = 1,7 %.',
    pitfallToAvoid:
      'Accélérer de 10 % la vitesse de coupe CNC (qui ne touche qu’à la VA) alors que 95 % du délai vient de l’attente entre postes.',
    relatedCalculator: {
      label: 'Ouvrir Ordonnancement & Jumeau Flux',
      route: 'operations',
    },
  },
  {
    id: 'pareto',
    name: 'Diagramme de Pareto (Loi 80/20 & ABC)',
    shortName: 'Pareto 80/20',
    category: 'Achats & Flux',
    visualKey: 'pareto',
    tagline: 'Concentrer 80 % de l’effort sur les 20 % de causes ou références les plus critiques',
    definition:
      'Classement décroissant des causes de défauts, temps d’arrêt ou coûts d’achat avec courbe cumulée pour séparer l’essentiel (classe A) de l’accessoire (classes B et C).',
    whenToUse:
      'Avant de lancer un plan d’action FNC/SAV, pour prioriser les références de stock ou cibler les pannes machines.',
    keyFormulaOrRule:
      'Classe A = 0–80 % du cumul (prioritaire) · Classe B = 80–95 % · Classe C = 95–100 %',
    steps: [
      'Collecter les occurrences ou coûts (€ / heures) par type de défaut ou référence.',
      'Trier par ordre décroissant et calculer le % cumulé.',
      'Attaquer en priorité les 2 à 3 barres de tête qui représentent ~80 % du problème.',
    ],
    industrialExample:
      'Sur les 1 799 buses B multizone, 3 tranches de longueurs (111–341 mm) concentrent plus de 65 % des volumes : optimiser leurs colliers rapporte l’essentiel des 11,3 k€/an.',
    pitfallToAvoid:
      'Compter uniquement en nombre d’incidents sans pondérer par le coût financier ou la gravité (10 vis manquantes ≠ 1 distributeur fendu).',
  },
  {
    id: 'ishikawa',
    name: '8D, Ishikawa (5M), 5 Pourquoi & Rapport A3',
    shortName: '8D · 5M · A3',
    category: 'Lean & Résolution',
    visualKey: 'ishikawa',
    tagline: 'Éradiquer une non-conformité jusqu’à sa cause racine vérifiée',
    definition:
      'Boîte à outils combinée de résolution de problème : le 8D structure les 8 étapes (de la sécurisation client D3 à la capitalisation D8), Ishikawa (5M) balaye toutes les causes possibles, les 5 Pourquoi remontent à la cause racine et le A3 synthétise tout sur une page.',
    whenToUse:
      'Dès qu’une pièce non conforme sort du processus, qu’une réclamation client tombe ou qu’un défaut récurrent apparaît en atelier.',
    keyFormulaOrRule:
      'Sécuriser (D3) → Explorer 5M (Ishikawa) → Creuser (5 Pourquoi) → Prouver (essai/ANOVA) → Pérenniser (Standard/AMDEC)',
    steps: [
      'D1–D3 : Constituer l’équipe, décrire le défaut (QQOQCCP) et bloquer les lots suspects (tri).',
      'D4 : Tracer les 5M (Matière, Machine, Méthode, Milieu, Main-d’œuvre) et enchaîner 5 Pourquoi sur la branche suspecte.',
      'D5–D8 : Valider l’action corrective par un test mesuré, mettre à jour la gamme/AMDEC et clôturer sur fiche A3.',
    ],
    industrialExample:
      'Fuite au nez de buse sur moule client : 5M pointe « Méthode & Machine » → 5 Pourquoi révèle l’absence de contrôle de la cote de précharge à froid (-0,25 mm) avant montage.',
    pitfallToAvoid:
      'S’arrêter au premier « erreur opérateur » au lieu de demander « Pourquoi l’opérateur a-t-il pu monter la pièce à l’envers ? » (absence de détrompeur).',
  },
  {
    id: 'smed',
    name: 'Lean Terrain : 5S, SMED & Kanban',
    shortName: '5S · SMED · Kanban',
    category: 'Lean & Résolution',
    visualKey: 'smed',
    tagline: 'Réduire les temps de changement de série et sécuriser le poste physique',
    definition:
      'Triptyque opérationnel d’atelier : 5S ordonne et standardise le poste, SMED convertit les réglages internes (machine arrêtée) en tâches externes (en temps masqué), et Kanban déclenche le réapprovisionnement par consommation réelle.',
    whenToUse:
      'Quand les changements d’outillage CNC ou moule pénalisent la capacité, ou quand les postes perdent du temps à chercher outils/gabarits.',
    keyFormulaOrRule:
      'SMED : 1. Observer → 2. Séparer Interne/Externe → 3. Convertir Interne → Externe → 4. Simplifier bridages',
    steps: [
      '5S : Trier l’inutile (Seiri), ranger à vue (Seiton), nettoyer/inspecter (Seiso), standardiser, maintenir.',
      'SMED : Filmer un changement de série CNC, sortir la préparation d’outils/mors hors temps machine.',
      'Kanban : Dimensionner les bacs tampons selon consommation × délai + sécurité (zéro rupture de composants C).',
    ],
    industrialExample:
      'Pré-réglage des porte-outils et bridage zéro-point sur centre CNC : temps de changement de série réduit de 45 min à 14 min, augmentant le TRS sans acheter de machine.',
    pitfallToAvoid:
      'Réduire le 5S à un simple « grand ménage » annuel sans implanter d’emplacements repérés ni de standards visuels maintenus.',
  },
];

export const METHOD_SCENARIOS: MethodScenario[] = [
  {
    id: 'control-part-process',
    situationTitle: 'Je dois contrôler la fabrication d’une pièce & son processus',
    userPromptExample: '« Je dois sécuriser et contrôler une pièce usinée/assemblée et son process de fabrication »',
    domainLabel: 'Qualité · Méthodes · Industrialisation',
    summary:
      'Enchaînement structuré en 5 étapes pour passer du cadrage du besoin à la gamme de contrôle sous maîtrise statistique.',
    steps: [
      {
        id: 'cp-1',
        stepNumber: '01',
        title: 'Cadrer le besoin & les exigences critiques (APS)',
        roleSummary: 'Méthodes / Qualité',
        durationHint: '0,5 jour',
        tools: [{ conceptId: 'aps', label: 'APS · QQOQCCP' }],
        objective:
          'Définir précisément quelle pièce est contrôlée, sur quelles cotes fonctionnelles, à quel volume annuel et avec quels enjeux client/sécurité.',
        checklist: [
          'Rassembler plan 2D/3D, tolérances critiques (ISO GPS) et historique FNC/SAV.',
          'Identifier les clients internes/externes (ex. étanchéité buse 1 000 bar, jeu frettage).',
          'Valider les critères d’acceptation avant de rédiger la gamme.',
        ],
        concreteExample:
          'Corps de buse B Ø37 : cotes critiques identifiées = alésage Ø21 H7, longueur totale L_CB ±0,02 mm à froid et état de surface portée embout.',
        deliverable: 'Fiche APS cadrée + Liste des Caractéristiques Critiques (CTC)',
        trapToAvoid:
          'Contrôler 30 cotes non fonctionnelles au pied à coulisse tout en oubliant la cote critique d’étanchéité.',
      },
      {
        id: 'cp-2',
        stepNumber: '02',
        title: 'Cartographier le flux de fabrication & points de mesure (BPM)',
        roleSummary: 'Méthodes / Atelier',
        durationHint: '0,5–1 jour',
        tools: [
          { conceptId: 'bpm', label: 'BPM · Swimlanes' },
          { conceptId: 'vsm', label: 'VSM Flux' },
        ],
        objective:
          'Visualiser chaque opération dans l’ordre réel (Débit → CNC → Traitement → Métrologie → Montage), les responsables et les passages ERP.',
        checklist: [
          'Tracer les étapes et points de contrôle intermédiaires (auto-contrôle vs contrôle volant vs métrologie).',
          'Repérer où une non-conformité serait irréversible (ex. après traitement thermique ou frettage).',
          'Vérifier la circulation de l’ordre de fabrication et fiche suiveuse dans l’ERP.',
        ],
        concreteExample:
          'Placer le contrôle Ø21 et concentricité AVANT le traitement thermique / frettage pour ne pas valoriser une pièce déjà hors cote.',
        deliverable: 'Logigramme / BPMN du processus avec jalons de contrôle',
        trapToAvoid:
          'Ne contrôler qu’en bout de ligne une fois toute la valeur ajoutée consommée.',
        linkedRoute: {
          label: 'Voir Mon Flux & Périmètre',
          route: 'my-scope',
        },
      },
      {
        id: 'cp-3',
        stepNumber: '03',
        title: 'Analyser les risques de dérive & hiérarchiser (AMDEC + Pareto)',
        roleSummary: 'Méthodes / BE / Régleurs',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'amdec', label: 'AMDEC Processus (IPR)' },
          { conceptId: 'pareto', label: 'Pareto FNC' },
        ],
        objective:
          'Lister ce qui peut dériver à chaque opération (usure plaquette, flexion outil, serrage mandrin, erreur opérateur) et traiter les IPR ≥ 100.',
        checklist: [
          'Coter Gravité, Occurrence et Détection pour chaque mode de défaillance.',
          'Croiser avec le Pareto des rebuts passés sur pièces similaires.',
          'Ajouter des détrompeurs physiques (Poka-Yoke) ou réglages bornés sur les risques majeurs.',
        ],
        concreteExample:
          'Risque de flexion barre/foret profond Ø21 (IPR 144) → imposition d’un cycle brise-copeaux + contrôle concentricité 1ère pièce.',
        deliverable: 'Tableau AMDEC Processus + Plan d’actions réduction IPR',
        trapToAvoid:
          'Mettre la même fréquence de contrôle partout au lieu de concentrer la surveillance sur les hauts IPR.',
      },
      {
        id: 'cp-4',
        stepNumber: '04',
        title: 'Valider la capabilité & tester les écarts (ANOVA + MSP)',
        roleSummary: 'Qualité / Métrologie',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'anova', label: 'ANOVA (Machines/Lots)' },
          { conceptId: 'msp', label: 'MSP · Cp / Cpk' },
        ],
        objective:
          'Prouver statistiquement que le procédé tient la tolérance (Cpk ≥ 1,33) et qu’il n’y a pas d’écart caché entre machines, équipes ou lots.',
        checklist: [
          'Mesurer 30 pièces consécutives et calculer Cp / Cpk sur les cotes critiques.',
          'Réaliser une ANOVA si plusieurs CNC, moules ou sous-traitants fabriquent la même pièce.',
          'Ajuster les bornes de carte de contrôle et calibrer les moyens de mesure.',
        ],
        concreteExample:
          'ANOVA sur 3 lots de tubes frettés : détection d’un écart significatif (F = 6,8 · p < 0,01) entre fournisseur EU et CN → ajustement du serrage de référence.',
        deliverable: 'Rapport de capabilité (Cp/Cpk) + Verdict ANOVA inter-sources',
        trapToAvoid:
          'Valider un processus sur 2 ou 3 pièces « bonnes » au démarrage sans vérifier la dispersion sur série.',
      },
      {
        id: 'cp-5',
        stepNumber: '05',
        title: 'Déployer la gamme de contrôle, standards & boucle FNC (5S / 8D)',
        roleSummary: 'Production / Qualité',
        durationHint: 'Continu',
        tools: [
          { conceptId: 'smed', label: '5S & Standard Poste' },
          { conceptId: 'ishikawa', label: '8D / 5M si dérive' },
        ],
        objective:
          'Rendre le contrôle simple, rapide et répétable au poste (tampons Entre/N’entre pas, visuels clairs) et définir la réaction immédiate en cas d’écart.',
        checklist: [
          'Rédiger la gamme de contrôle visuelle (fréquence, instrument étalonné, seuils verts/rouges).',
          'Installer le poste en 5S (gabarits dédiés à portée de main).',
          'Définir la règle d’escalade 8D / FNC en cas de point hors carte.',
        ],
        concreteExample:
          'Tampon lisse Ø21 H7 + comparateur longueur L_CB avec fiche réflexe « si > +0,015 mm : vérifier usure plaquette + décalage correcteur ».',
        deliverable: 'Gamme de contrôle validée + Plan de surveillance série',
        trapToAvoid:
          'Laisser des consignes ambiguës sans définir qui arrête la machine et comment isoler le lot.',
      },
    ],
  },
  {
    id: 'quality-incident',
    situationTitle: 'Une non-conformité ou réclamation client survient (FNC / SAV)',
    userPromptExample: '« J’ai une fuite, un rebut récurrent ou un écart dimensionnel en série »',
    domainLabel: 'Résolution de Problèmes · Qualité',
    summary:
      'Parcours rapide de confinement puis d’éradication définitive de la cause racine sans bricolage.',
    steps: [
      {
        id: 'qi-1',
        stepNumber: '01',
        title: 'Sécuriser & factualiser (APS + D1–D3)',
        roleSummary: 'Qualité / Atelier',
        durationHint: '< 24 h',
        tools: [
          { conceptId: 'aps', label: 'APS Factuel' },
          { conceptId: 'ishikawa', label: '8D · D1–D3' },
        ],
        objective: 'Protéger immédiatement le client (tri du stock/encours) et décrire le défaut sans interprétation.',
        checklist: [
          'Bloquer et trier les pièces en stock, en cours et en transit.',
          'Quantifier combien de pièces touchées, sur quel lot et quelle machine.',
        ],
        concreteExample:
          'Isoler le lot de 40 buses présentant une marque sur cône d’étanchéité avant expédition client.',
        deliverable: 'Lot bloqué + Fiche D1–D3 QQOQCCP',
        trapToAvoid: 'Modifier un réglage machine avant même d’avoir conservé une pièce défectueuse témoin.',
      },
      {
        id: 'qi-2',
        stepNumber: '02',
        title: 'Explorer toutes les pistes (Ishikawa 5M + Pareto)',
        roleSummary: 'Méthodes / Régleurs',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'ishikawa', label: 'Ishikawa 5M' },
          { conceptId: 'pareto', label: 'Pareto Historique' },
        ],
        objective: 'Balayer Matière, Machine, Méthode, Milieu, Main-d’œuvre sans oublier de facteur caché.',
        checklist: [
          'Réunir opérateur, régleur et méthodes devant la pièce.',
          'Vérifier matière, outillage, programme CNC, température atelier et gamme.',
        ],
        concreteExample:
          'Le 5M identifie à la fois une température d’huile hydraulique élevée (Milieu) et une tolérance de jeu trop large (Méthode).',
        deliverable: 'Diagramme 5M pondéré par probabilité',
        trapToAvoid: 'Se focaliser uniquement sur l’humain et ignorer les dérives machine ou matière.',
      },
      {
        id: 'qi-3',
        stepNumber: '03',
        title: 'Prouver la cause racine (5 Pourquoi + ANOVA)',
        roleSummary: 'Méthodes / Banc Essais',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'ishikawa', label: '5 Pourquoi' },
          { conceptId: 'anova', label: 'ANOVA / Essai' },
        ],
        objective: 'Reproduire le défaut ou prouver statistiquement quel paramètre explique la variance.',
        checklist: [
          'Enchaîner 5 Pourquoi jusqu’à la défaillance système ou méthode.',
          'Tester par essai comparatif / ANOVA (ex. ancien lot vs nouveau lot).',
        ],
        concreteExample:
          'L’ANOVA confirme que la variabilité provient du fournisseur de joints (F = 9,4) et non du tour CNC.',
        deliverable: 'Cause racine prouvée par essai ou statistique',
        trapToAvoid: 'Appliquer 4 correctifs en même temps sans savoir lequel résout réellement le problème.',
      },
      {
        id: 'qi-4',
        stepNumber: '04',
        title: 'Corriger durablement & capitaliser (A3 + AMDEC)',
        roleSummary: 'Méthodes / BE',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'ishikawa', label: 'Rapport A3 · D8' },
          { conceptId: 'amdec', label: 'Mise à jour AMDEC' },
        ],
        objective: 'Verrouiller la solution dans les standards CAO/ERP et vérifier son efficacité sur 30 jours.',
        checklist: [
          'Mettre à jour plan, gamme Cegid PMI et grille AMDEC.',
          'Synthétiser le retour d’expérience sur une fiche A3 partagée.',
        ],
        concreteExample:
          'Ajout d’une cote de contrôle réception fournisseur + mise à jour du standard SolidWorks.',
        deliverable: 'Fiche A3 clôturée + AMDEC révisée',
        trapToAvoid: 'Clôturer le 8D sans mettre à jour le standard documentaire.',
      },
    ],
  },
  {
    id: 'supplier-sourcing',
    situationTitle: 'Sécuriser un fournisseur ou arbitrer Europe vs Chine',
    userPromptExample: '« Je dois optimiser mes approvisionnements, délais et risques fournisseurs »',
    domainLabel: 'Achats · Supply Chain · Risques',
    summary:
      'Méthode structurée pour segmenter les achats (Kraljic), évaluer la capabilité fournisseur et calibrer les stocks.',
    steps: [
      {
        id: 'ss-1',
        stepNumber: '01',
        title: 'Analyser les dépenses & criticités (APS + Pareto ABC)',
        roleSummary: 'Achats / Méthodes',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'aps', label: 'APS Besoin' },
          { conceptId: 'pareto', label: 'Pareto ABC' },
        ],
        objective: 'Extraire les 20 % de références qui pèsent 80 % du chiffre d’achats ou bloquent l’OTD.',
        checklist: [
          'Classer les articles par montant annuel et par fréquence de rupture.',
          'Mesurer les délais réels (Chine ~2 mois mer / France ou Europe ~2–6 semaines).',
        ],
        concreteExample:
          'Identifier que 12 références d’ébauches et colliers représentent 78 % du risque de retard montage.',
        deliverable: 'Extraction ABC pondérée coût × retard',
        trapToAvoid: 'Comparer uniquement le prix unitaire départ usine sans intégrer transport et rupture.',
      },
      {
        id: 'ss-2',
        stepNumber: '02',
        title: 'Positionner sur la Matrice de Kraljic',
        roleSummary: 'Achats / Direction',
        durationHint: '0,5 jour',
        tools: [{ conceptId: 'kraljic', label: 'Matrice Kraljic' }],
        objective: 'Affecter chaque famille dans un des 4 quadrants et décider la stratégie adaptée.',
        checklist: [
          'Évaluer Impact Marge (Y) et Risque Approvisionnement (X).',
          'Décider : double sourcing (Stratégique), stock tampon (Goulot), mise en concurrence (Levier).',
        ],
        concreteExample:
          'Passer les corps de buse complexes en double sourcing Europe + Chine sécurisé plutôt qu’en mono-source.',
        deliverable: 'Cartographie Kraljic & plan d’action par quadrant',
        trapToAvoid: 'Laisser un fournisseur unique sur un article Stratégique ou Goulot.',
      },
      {
        id: 'ss-3',
        stepNumber: '03',
        title: 'Qualifier le process fournisseur (AMDEC + ANOVA)',
        roleSummary: 'Qualité Fournisseur',
        durationHint: '1–2 jours',
        tools: [
          { conceptId: 'amdec', label: 'AMDEC Réception' },
          { conceptId: 'anova', label: 'ANOVA Lots' },
        ],
        objective: 'Vérifier que les échantillons initiaux (EI) et les lots série restent homogènes.',
        checklist: [
          'Contrôler la capabilité sur les cotes d’interface (filetage, portée joint).',
          'Comparer lot pilote vs lot série via ANOVA.',
        ],
        concreteExample:
          'Validation des tolérances filetage M36×1,50 et dureté sur acier 1.2312 avant bascule volume.',
        deliverable: 'Rapport EI validé + Plan de contrôle entrée',
        trapToAvoid: 'Valider un fournisseur sur 1 prototype parfait sans auditer son contrôle série.',
      },
      {
        id: 'ss-4',
        stepNumber: '04',
        title: 'Modéliser le flux & le stock de sécurité (BPM + Stock)',
        roleSummary: 'Supply Chain / Ordo',
        durationHint: '0,5 jour',
        tools: [
          { conceptId: 'bpm', label: 'BPM Flux Appro' },
          { conceptId: 'vsm', label: 'VSM Transit' },
        ],
        objective: 'Caler les seuils de réapprovisionnement dans l’ERP selon les délais de transport réels.',
        checklist: [
          'Paramétrer les points de commande et stocks mini/sécurité.',
          'Suivre les écarts de délai de transit (douane, maritime, routier).',
        ],
        concreteExample:
          'Constitution d’un réservoir de 12 000 pièces sur 8 semaines avant passage en sourcing décalé.',
        deliverable: 'Flux approvisionnement + Seuils sécurité ERP',
        trapToAvoid: 'Oublier le temps de dédouanement et de contrôle réception dans le calcul du point de commande.',
        linkedRoute: {
          label: 'Ouvrir Stock Sécurité Client',
          route: 'safety-stock',
        },
      },
    ],
  },
  {
    id: 'lean-workshop',
    situationTitle: 'Réduire les délais atelier & fluidifier le flux administratif/production',
    userPromptExample: '« Trop d’attentes entre BE, lancement et usinage CNC ; je veux fluidifier »',
    domainLabel: 'Lean · BPM · Performance Atelier',
    summary:
      'Attaquer simultanément les temps de traversée administratifs (BPM) et les goulets physiques atelier (VSM + SMED).',
    steps: [
      {
        id: 'lw-1',
        stepNumber: '01',
        title: 'Mesurer la situation initiale (APS + VSM)',
        roleSummary: 'Méthodes / Ordo',
        durationHint: '1 jour',
        tools: [
          { conceptId: 'aps', label: 'APS' },
          { conceptId: 'vsm', label: 'VSM Actuelle' },
        ],
        objective: 'Mesurer le vrai ratio Valeur Ajoutée / Lead Time total entre commande et expédition.',
        checklist: [
          'Relever les encours devant chaque machine et poste BE.',
          'Chronométrer les temps réels de saisie, réglage et usinage.',
        ],
        concreteExample:
          'Constat de 4 jours perdus entre validation SolidWorks et création gamme dans Cegid PMI.',
        deliverable: 'Carte VSM état actuel chiffrée',
        trapToAvoid: 'Optimiser un poste qui n’est pas le goulet.',
      },
      {
        id: 'lw-2',
        stepNumber: '02',
        title: 'Éliminer les ressaisies transverses (BPM)',
        roleSummary: 'Méthodes / IT / BE',
        durationHint: '1–2 jours',
        tools: [{ conceptId: 'bpm', label: 'BPM Swimlanes' }],
        objective: 'Fluidifier les transitions entre services et automatiser les passages de données.',
        checklist: [
          'Supprimer les doubles saisies CAO ↔ Access ↔ ERP.',
          'Clarifier les règles de validation « Bon pour lancement ».',
        ],
        concreteExample:
          'Mise en place du flux automatique Nomenclature SolidWorks → Pré-gamme ERP.',
        deliverable: 'Processus BPM cible sans ressaisie',
        trapToAvoid: 'Automatiser un mauvais processus sans l’avoir simplifié d’abord.',
      },
      {
        id: 'lw-3',
        stepNumber: '03',
        title: 'Libérer de la capacité sur le goulet (Pareto + SMED + 5S)',
        roleSummary: 'Atelier / Méthodes',
        durationHint: '2 jours',
        tools: [
          { conceptId: 'pareto', label: 'Pareto Arrêts' },
          { conceptId: 'smed', label: 'SMED + 5S' },
        ],
        objective: 'Transformer les réglages machines arrêtées en préparation externe et standardiser le poste.',
        checklist: [
          'Identifier les 20 % d’arrêts causant 80 % de perte TRS.',
          'Externaliser montage mors/outils et équiper le poste en 5S.',
        ],
        concreteExample:
          'Gain de 30 min par changement de série sur tour CNC grâce à un chariot SMED dédié.',
        deliverable: 'Standard changement de série + Gain TRS mesuré',
        trapToAvoid: 'Ne pas mesurer le temps de réglage avant/après.',
        linkedRoute: {
          label: 'Ouvrir Jumeau & Ordonnancement',
          route: 'operations',
        },
      },
    ],
  },
];
