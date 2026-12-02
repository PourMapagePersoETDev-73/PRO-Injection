import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  ExternalLink,
  Factory,
  GitBranch,
  Layers,
  ShieldCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import type { BuiltinRouteId } from '../types/app';

interface MyRolePerimeterViewProps {
  onNavigate: (route: BuiltinRouteId) => void;
}

type RoleHatId = 'all' | 'indus' | 'standard' | 'rnd_prod' | 'sav_support';

interface FlowStageScope {
  id: string;
  stepNum: number;
  shortTitle: string;
  fullTitle: string;
  raciBadge: string;
  raciTone: 'pilot' | 'arbitre' | 'support';
  hats: Exclude<RoleHatId, 'all'>[];
  perimeterSummary: string;
  concreteActions: string[];
  tools: string[];
  interfaces: string;
  cvProof: string;
  linkedRoute: Exclude<BuiltinRouteId, 'launcher' | 'custom-app'>;
  linkedLabel: string;
}

const ROLE_HATS: { id: RoleHatId; label: string; period: string }[] = [
  { id: 'all', label: 'Vue Globale (Mon Périmètre)', period: '2008 – 2026' },
  { id: 'indus', label: 'Resp. Produit & Indus.', period: '2024 – 2026' },
  { id: 'standard', label: 'Resp. Standardisation & CAO→ERP', period: '2022 – 2024' },
  { id: 'rnd_prod', label: 'Chef de Projets Produit', period: '2019 – 2022' },
  { id: 'sav_support', label: 'Support SAV, Commerce & Usines', period: 'Transverse' },
];

const FLOW_STAGES: FlowStageScope[] = [
  {
    id: 'stage-cdc',
    stepNum: 1,
    shortTitle: 'Commerce & CDC',
    fullTitle: '1. Cahiers des Charges (CDC/CDCF) & Support Commerce',
    raciBadge: 'Référent & Support',
    raciTone: 'support',
    hats: ['indus', 'sav_support', 'rnd_prod'],
    perimeterSummary:
      'Analyse technique des cahiers des charges clients, faisabilité des solutions spéciales et appui direct aux commerciaux.',
    concreteActions: [
      'Revue CDC / CDCF clients moulistes & OEM dès l’amont',
      'Arbitrage solutions standard vs conceptions spécifiques',
      'Appui technique aux commerciaux sur les appels d’offres complexes',
    ],
    tools: ['SolidWorks', 'Interactive Product', 'R-Project Commercial'],
    interfaces: 'Commerciaux EU/CN · Clients Moulistes · OEM',
    cvProof: 'Référent cahiers des charges clients depuis 2008 (BE → Indus.)',
    linkedRoute: 'interactive-product',
    linkedLabel: 'Ouvrir Interactive Product',
  },
  {
    id: 'stage-be-std',
    stepNum: 2,
    shortTitle: 'Tri & Règles BE',
    fullTitle: '2. Règles de Conception Communes, Gammes Types & Vérification',
    raciBadge: 'Pilote & Arbitre',
    raciTone: 'pilot',
    hats: ['standard', 'indus'],
    perimeterSummary:
      'Définition des standards BE, règles de conception communes, référentiel produit et formation des équipes études FR/Chine.',
    concreteActions: [
      'Rédaction des règles de conception communes & standards ISO 9001',
      'Calculs critiques : dilatation, L/Z < 3, pression 1200 bar & serrage',
      'Arbitrage technique entre BE, Production et Achats',
    ],
    tools: ['SolidWorks PDM', 'ThermoBar', 'Simulateur L/Z & Serrage'],
    interfaces: 'Resp. BE · Tech Pro FR / Chine · Vérificateurs',
    cvProof: 'Référentiel produit & règles BE déployés sur équipes multisites',
    linkedRoute: 'lz-bending',
    linkedLabel: 'Ouvrir L/Z & Buse 2 parties',
  },
  {
    id: 'stage-cao',
    stepNum: 3,
    shortTitle: 'CAO SolidWorks',
    fullTitle: '3. Conception Modulaire, Pièces Paramétrables & Feature Palette',
    raciBadge: 'Architecte CAO',
    raciTone: 'pilot',
    hats: ['standard', 'rnd_prod'],
    perimeterSummary:
      '17 ans d’expertise SolidWorks : bibliothèques, équations, configurateurs et réduction du nombre de références.',
    concreteActions: [
      'Création de « feature palettes », équations et pièces paramétrables',
      'Standardisation des gammes (moins de références à gérer en stock)',
      'Conception de nouvelles architectures série (Buse 2 parties, Goulottes)',
    ],
    tools: ['SolidWorks (PDM, Simulation, Équations)', 'Modélisateur 3D'],
    interfaces: 'Bureau d’Études · Méthodes · Propriété Industrielle (CIR)',
    cvProof: 'Buse 2 parties : temps ÷ 3 (150→50 min), coût ÷ 2 (+18 360 €)',
    linkedRoute: 'modeler-3d',
    linkedLabel: 'Ouvrir Modélisateur 3D',
  },
  {
    id: 'stage-erp',
    stepNum: 4,
    shortTitle: 'Flux CAO → ERP',
    fullTitle: '4. Automatisation Flux SolidWorks → Access → Cegid PMI (ERP)',
    raciBadge: 'Pilote Flux Data',
    raciTone: 'pilot',
    hats: ['standard'],
    perimeterSummary:
      'Fiabilisation bout-en-bout des métadonnées techniques : gammes et ordres de fabrication générés sans ressaisie.',
    concreteActions: [
      'Pilotage des paramètres d’usinage directement dans la 3D SolidWorks',
      'Passerelle automatisée SolidWorks → Access → ERP Cegid PMI',
      'Suppression des ressaisies manuelles → baisse nette des erreurs d’OF',
    ],
    tools: ['SolidWorks PDM', 'Base Access', 'Cegid PMI V16'],
    interfaces: 'BE · Méthodes · Pôle Lancement · Ordo Atelier',
    cvProof: 'Gammes et OF générés sans ressaisie · moins d’erreurs fabrication',
    linkedRoute: 'operations',
    linkedLabel: 'Ouvrir Jumeau Entreprise (Flux)',
  },
  {
    id: 'stage-supply',
    stepNum: 5,
    shortTitle: 'Supply & Sourcing',
    fullTitle: '5. Prénomenclature, Achats Techniques & Sourcing Mondial',
    raciBadge: 'Co-Pilote & Crise',
    raciTone: 'arbitre',
    hats: ['indus', 'standard'],
    perimeterSummary:
      'Restructuration et sécurisation des flux d’approvisionnement, pilotage de l’acheteur dans l’équipe transverse et gestion de crise.',
    concreteActions: [
      'Management transverse pôle Achats & sécurisation fournisseurs clés',
      'Sourcing mondial & équilibrage fabrication Europe / Chine (Suzhou)',
      'Prénomenclature anticipée & gestion des composants critiques',
    ],
    tools: ['Cegid PMI', 'Planning Fournisseurs', 'R-Project Appro'],
    interfaces: 'Achats (équipe 7 pers.) · Fournisseurs R1/R2 · Suzhou',
    cvProof: 'Crise Supply Chain : 40 % des flux restructurés et sécurisés',
    linkedRoute: 'operations',
    linkedLabel: 'Voir Supply & Manquants',
  },
  {
    id: 'stage-launch',
    stepNum: 6,
    shortTitle: 'Indus. & Lancement',
    fullTitle: '6. Industrialisation, Arbitrage Lancement & Mise en Série',
    raciBadge: 'Pilote Indus.',
    raciTone: 'pilot',
    hats: ['indus', 'rnd_prod'],
    perimeterSummary:
      'Passage fluide du prototype / dossier BE vers l’atelier : études de temps, gammes d’usinage et arbitrage priorités.',
    concreteActions: [
      'Arbitrage hebdomadaire entre BE, Production (Ordo) et Achats',
      'Industrialisation des nouveaux produits (Goulottes, Colliers chauffants)',
      'Suivi Gantt, analyse de risques AMDEC et réduction coûts de revient',
    ],
    tools: ['Gantt', 'AMDEC', 'Trello / Ordo', 'Bancs d’essai'],
    interfaces: 'Pôle Lancement FR · Usinage CNC · Rhéologie',
    cvProof: 'Goulottes -45 % coût (+24 750 €) · Colliers chauffants (+11 000 €)',
    linkedRoute: 'company',
    linkedLabel: 'Voir Usine & Parc CNC',
  },
  {
    id: 'stage-assembly',
    stepNum: 7,
    shortTitle: 'Montage 3 Pays',
    fullTitle: '7. Encadrement Montage, Qualité, Sécurité & Ergonomie (FR / IT / PT)',
    raciBadge: 'Manager Terrain',
    raciTone: 'pilot',
    hats: ['indus', 'sav_support'],
    perimeterSummary:
      'Proximité terrain quotidienne : encadrement des monteurs, qualité, sécurité, ergonomie des postes et coordination 3 pays.',
    concreteActions: [
      'Management opérationnel transverse (7 pers. · qualité, achats, rhéo, montage)',
      'Amélioration ergonomie & sécurité des postes de montage (5S)',
      'Formation des équipes aux nouveaux standards de montage & tests',
    ],
    tools: ['5S', 'A3', 'Bancs de tests thermiques/étanchéité', 'Industrie 4.0'],
    interfaces: 'Monteurs FR · Filiales Italie & Portugal · Qualité',
    cvProof: 'Management 7 personnes sur 3 pays · proximité terrain quotidienne',
    linkedRoute: 'industry-40',
    linkedLabel: 'Ouvrir Industrie 4.0',
  },
  {
    id: 'stage-sav',
    stepNum: 8,
    shortTitle: 'SAV & Amélioration',
    fullTitle: '8. Interlocuteur Principal SAV, Usines & Boucle Amélioration Continue',
    raciBadge: 'Interlocuteur Clé',
    raciTone: 'arbitre',
    hats: ['indus', 'sav_support'],
    perimeterSummary:
      'Résolution durable des aléas de vie série (ex. SAV complexe en Pologne) et réinjection du retour terrain dans les standards BE.',
    concreteActions: [
      'Interlocuteur technique principal du SAV, des commerciaux et des usines',
      'Résolution de problèmes complexes sur site (A3, AMDEC, cause racine)',
      'Boucle fermée : retour SAV → mise à jour gammes & règles SolidWorks',
    ],
    tools: ['A3 / AMDEC / SWOT', 'FNC', 'Simulateur Injection', 'ThermoBar'],
    interfaces: 'SAV Europe (Pologne, FR, IT, PT) · Clients OEM · BE',
    cvProof: 'SAV complexe Pologne résolu durablement · -50% réclamations (expérience antérieure)',
    linkedRoute: 'thermobar',
    linkedLabel: 'Ouvrir ThermoBar',
  },
];

const TRANSVERSE_TEAM = [
  { role: 'Qualité & Conformité', scope: 'Contrôles, FNC, ISO 9001, A3 / AMDEC', site: 'FR · IT · PT' },
  { role: 'Achats & Sourcing', scope: 'Fournisseurs R1/R2, sécurisation flux, coûts', site: 'EU & Chine' },
  { role: 'Rhéologie & Thermique', scope: 'Validation écoulement, équilibrage, simulations', site: 'BE / Support' },
  { role: 'Montage & Bancs d’essai', scope: 'Encadrement terrain, sécurité, ergonomie, 5S', site: 'Méry · PT · IT' },
];

const IMPACT_PROOFS = [
  {
    title: 'Reçu / Buse en 2 parties',
    year: '2022',
    metric: 'Temps ÷ 3 (150 → 50 min) · Coût ÷ 2',
    gain: '+18 360 € / an',
    detail: 'Re-conception modulaire standardisée pour usinage rapide et montage simplifié.',
    route: 'lz-bending' as const,
  },
  {
    title: 'Goulottes (Chemins de câbles)',
    year: '2020',
    metric: '-45 % de coût de production',
    gain: '+24 750 € / an',
    detail: 'Projet transverse R&D + industrialisation série, simplification assemblage atelier.',
    route: 'company' as const,
  },
  {
    title: 'Colliers chauffants',
    year: '2021',
    metric: 'Optimisation thermique & gamme',
    gain: '+11 000 € / an',
    detail: 'Performance thermique améliorée et rationalisation des références.',
    route: 'thermobar' as const,
  },
  {
    title: 'Crise Supply Chain & Flux CAO→ERP',
    year: '2022–2025',
    metric: '40 % des flux sécurisés · Zéro ressaisie',
    gain: 'Fiabilité OF & OTD',
    detail: 'Flux SolidWorks → Access → Cegid PMI générant gammes et OF automatiquement.',
    route: 'operations' as const,
  },
];

const CAREER_TIMELINE = [
  { period: '2024 – mars 2026', role: 'Responsable produit et industrialisation', detail: 'Management 7 pers. (3 pays), industrialisation, sourcing mondial, ergonomie montage, SAV complexe (Pologne).' },
  { period: '2022 – 2024', role: 'Responsable standardisation', detail: 'Règles communes BE, flux SolidWorks → Access → ERP sans ressaisie, arbitrage BE/Prod/Achats, 40 % flux sécurisés.' },
  { period: '2019 – 2021', role: 'Chef de projets produit', detail: 'Projets R&D série (goulottes -45 %, colliers, buse 2 parties), brevets, marques, CIR.' },
  { period: '2016 – 2018', role: 'Technicien standardisation', detail: 'Métadonnées SolidWorks–ERP, bancs d’essai, migrations logicielles.' },
  { period: '2008 – 2016', role: 'Technicien bureau d’études', detail: 'Référent cahiers des charges clients, conception SolidWorks d’ensembles complexes.' },
];

export function MyRolePerimeterView({ onNavigate }: MyRolePerimeterViewProps) {
  const [activeHat, setActiveHat] = useState<RoleHatId>('all');
  const [selectedStageId, setSelectedStageId] = useState<string>('stage-erp');

  const selectedStage = useMemo(
    () => FLOW_STAGES.find((s) => s.id === selectedStageId) ?? FLOW_STAGES[0],
    [selectedStageId]
  );

  const isStageHighlighted = (stage: FlowStageScope) =>
    activeHat === 'all' || stage.hats.includes(activeHat);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* HERO HEADER: ALBERTO OTTAVIANI PERIMETER & PROFILE */}
      <section className="rounded-2xl bg-[#0B192C] text-white border border-slate-800 p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
              <Compass className="w-4 h-4" />
              <span>ALBERTO OTTAVIANI · RUNIPSYS EUROPE (MÉRY 73) · 2008 – 2026</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Mon Flux, Mon Périmètre &amp; Mon Rôle Transverse
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              De la revue du cahier des charges client jusqu’au SAV sur site : un rôle pivot entre{' '}
              <strong className="text-white">Bureau d’Études</strong>,{' '}
              <strong className="text-white">Standardisation CAO → ERP</strong>,{' '}
              <strong className="text-white">Achats / Supply Chain</strong> et{' '}
              <strong className="text-white">Montage multi-sites (FR · IT · PT)</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('operations')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Ouvrir Jumeau Entreprise (Flux)</span>
            </button>
          </div>
        </div>

        {/* 4 Key Proof Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-700/80">
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-medium">Expérience RUNIPSYS</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-white mt-0.5">
              17 ans
            </div>
            <div className="text-[11px] text-sky-400">BE · Standardisation · Indus.</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-medium">Équipe Transverse</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-400 mt-0.5">
              7 pers. · 3 pays
            </div>
            <div className="text-[11px] text-slate-300">Qualité · Achats · Rhéo · Montage</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-medium">Crise Supply Chain</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-amber-400 mt-0.5">
              40 % sécurisés
            </div>
            <div className="text-[11px] text-slate-300">Flux restructurés &amp; sourcing</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="text-[11px] text-slate-400 font-medium">Gains Directs Série</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-sky-400 mt-0.5">
              +54 110 €
            </div>
            <div className="text-[11px] text-slate-300">Buse 2P · Goulottes · Colliers</div>
          </div>
        </div>
      </section>

      {/* ROLE / HAT SELECTOR */}
      <section className="bg-white border border-slate-300 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-700" />
              1. Cartographie de Mon Rôle &amp; Périmètre dans le Flux Global (Cliquez une étape)
            </h2>
            <p className="text-xs text-slate-600">
              Filtrez par « casquette » pour isoler vos responsabilités à chaque étape, puis cliquez sur un bloc du flux pour voir votre RACI, vos livrables et vos outils.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ROLE_HATS.map((hat) => {
              const active = activeHat === hat.id;
              return (
                <button
                  key={hat.id}
                  type="button"
                  onClick={() => setActiveHat(hat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <span>{hat.label}</span>
                  <span className="ml-1.5 text-[10px] opacity-75 font-mono">{hat.period}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* INTERACTIVE SVG FLOW MAP SHOWING ALBERTO'S SCOPE & TRANSVERSE BRIDGES */}
        <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-3 overflow-x-auto">
          <svg
            viewBox="0 0 1320 330"
            className="min-w-[1040px] w-full h-auto select-none"
            role="img"
            aria-label="Positionnement du périmètre et du rôle d'Alberto Ottaviani dans le flux RUNIPSYS"
          >
            {/* Top Bridge: Périmètre Transverse & Arbitrage */}
            <rect
              x="180"
              y="14"
              width="970"
              height="44"
              rx="8"
              fill="#EFF6FF"
              stroke="#1D4ED8"
              strokeWidth="1.6"
              strokeDasharray="6,3"
            />
            <text x="665" y="33" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1E3A8A">
              PÉRIMÈTRE D’ARBITRAGE TRANSVERSE : BE ↔ STANDARDISATION CAO/ERP ↔ ACHATS ↔ PRODUCTION ↔ SAV (3 PAYS · 7 PERS.)
            </text>
            <text x="665" y="49" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#3B82F6">
              Management opérationnel · Standards ISO 9001 · Sécurité &amp; Ergonomie terrain · Résolution aléas vie série
            </text>

            {/* Connecting Vertical Ties from Top Bridge to Stages 2..8 */}
            {[2, 3, 4, 5, 6, 7, 8].map((step) => {
              const cx = 24 + (step - 1) * 161 + 72;
              return (
                <line
                  key={`tie-${step}`}
                  x1={cx}
                  y1={58}
                  x2={cx}
                  y2={84}
                  stroke="#60A5FA"
                  strokeWidth="1.6"
                  strokeDasharray="3,3"
                />
              );
            })}

            {/* 8 Flow Stages */}
            {FLOW_STAGES.map((stage, idx) => {
              const x = 24 + idx * 161;
              const y = 84;
              const w = 144;
              const h = 152;
              const highlighted = isStageHighlighted(stage);
              const isSelected = selectedStage.id === stage.id;
              const toneColors =
                stage.raciTone === 'pilot'
                  ? { header: '#0B192C', border: '#0284C7', bg: '#FFFFFF', badgeBg: '#DBEAFE', badgeText: '#1E3A8A' }
                  : stage.raciTone === 'arbitre'
                  ? { header: '#B45309', border: '#D97706', bg: '#FFFBEB', badgeBg: '#FEF3C7', badgeText: '#92400E' }
                  : { header: '#334155', border: '#64748B', bg: '#F8FAFC', badgeBg: '#E2E8F0', badgeText: '#334155' };

              return (
                <g
                  key={stage.id}
                  onClick={() => setSelectedStageId(stage.id)}
                  className="cursor-pointer"
                  opacity={highlighted ? 1 : 0.28}
                >
                  {/* Arrow connector to next stage */}
                  {idx < FLOW_STAGES.length - 1 && (
                    <path
                      d={`M ${x + w} ${y + h / 2} L ${x + w + 12} ${y + h / 2}`}
                      stroke="#475569"
                      strokeWidth="2"
                    />
                  )}
                  {idx < FLOW_STAGES.length - 1 && (
                    <polygon
                      points={`${x + w + 10},${y + h / 2 - 4} ${x + w + 17},${y + h / 2} ${x + w + 10},${y + h / 2 + 4}`}
                      fill="#475569"
                    />
                  )}

                  {/* Stage Card */}
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={9}
                    fill={toneColors.bg}
                    stroke={isSelected ? '#0284C7' : toneColors.border}
                    strokeWidth={isSelected ? 3.2 : 1.4}
                  />
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={34}
                    rx={9}
                    fill={toneColors.header}
                  />
                  <rect x={x} y={y + 24} width={w} height={10} fill={toneColors.header} />

                  <text x={x + w / 2} y={y + 15} textAnchor="middle" fontSize="9.2" fontWeight="700" fill="#93C5FD">
                    ÉTAPE {stage.stepNum}
                  </text>
                  <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize="10.8" fontWeight="800" fill="#FFFFFF">
                    {stage.shortTitle}
                  </text>

                  {/* RACI Role Tag */}
                  <rect
                    x={x + 12}
                    y={y + 44}
                    width={w - 24}
                    height={20}
                    rx={4}
                    fill={toneColors.badgeBg}
                  />
                  <text
                    x={x + w / 2}
                    y={y + 57}
                    textAnchor="middle"
                    fontSize="9.3"
                    fontWeight="800"
                    fill={toneColors.badgeText}
                  >
                    {stage.raciBadge}
                  </text>

                  <foreignObject x={x + 8} y={y + 70} width={w - 16} height={74}>
                    <div className="text-[10px] text-slate-700 leading-snug text-center font-medium">
                      {stage.concreteActions[0]}
                    </div>
                  </foreignObject>
                </g>
              );
            })}

            {/* Bottom Feedback Loop: Amélioration Continue Terrain & SAV -> Standards BE */}
            <path
              d="M 1220 242 L 1220 286 L 257 286 L 257 244"
              fill="none"
              stroke="#059669"
              strokeWidth="2.4"
            />
            <polygon points="252,248 257,237 262,248" fill="#059669" />
            <rect x="445" y="271" width="585" height="28" rx="6" fill="#ECFDF5" stroke="#059669" strokeWidth="1.4" />
            <text x="737" y="289" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#065F46">
              ← BOUCLE AMÉLIORATION CONTINUE : Retour SAV &amp; Terrain → A3 / AMDEC → Mise à jour Standards SolidWorks &amp; Gammes ERP
            </text>
          </svg>
        </div>

        {/* SELECTED STAGE DEEP-DIVE PANEL */}
        <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-[#0B192C] text-white text-[11px] font-bold">
                Étape {selectedStage.stepNum} · {selectedStage.raciBadge}
              </span>
              <span className="text-xs font-semibold text-slate-600">
                {selectedStage.interfaces}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-slate-950">
              {selectedStage.fullTitle}
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              {selectedStage.perimeterSummary}
            </p>
            <div className="pt-1 flex flex-wrap gap-1.5">
              {selectedStage.tools.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[11px] font-mono font-semibold text-slate-800"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-1.5">
            <div className="text-xs font-extrabold text-slate-900">
              Missions &amp; Livrables concrets :
            </div>
            <ul className="space-y-1.5 text-xs text-slate-800">
              {selectedStage.concreteActions.map((act) => (
                <li key={act} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 flex flex-col justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3.5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Preuve Terrain / CV
              </div>
              <p className="text-xs font-bold text-slate-900 mt-1 leading-snug">
                {selectedStage.cvProof}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(selectedStage.linkedRoute)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
            >
              <span>{selectedStage.linkedLabel}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: MON FLUX DIGITAL SIGNATURE : SOLIDWORKS -> ACCESS -> CEGID ERP */}
      <section className="bg-white border border-slate-300 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-700" />
            2. Mon Architecture Données Techniques : Flux CAO SolidWorks → Access → ERP Cegid PMI
          </h2>
          <p className="text-xs text-slate-600">
            Suppression des ressaisies entre Bureau d’Études, Achats et Production : les paramètres d’usinage et nomenclatures sont pilotés dès la 3D.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          {[
            {
              step: '1. SolidWorks 3D & PDM',
              icon: Cpu,
              accent: 'border-sky-300 bg-sky-50/70',
              titleColor: 'text-sky-900',
              bullets: [
                'Feature palettes & équations',
                'Pièces paramétrables & configurateurs',
                'Paramètres usinage embarqués dans le 3D',
              ],
            },
            {
              step: '2. Base Access & Standards',
              icon: Layers,
              accent: 'border-indigo-300 bg-indigo-50/70',
              titleColor: 'text-indigo-900',
              bullets: [
                'Métadonnées PDM contrôlées',
                'Codification & référentiel produit',
                'Gammes types & règles communes BE',
              ],
            },
            {
              step: '3. Cegid PMI (ERP)',
              icon: Database,
              accent: 'border-violet-300 bg-violet-50/70',
              titleColor: 'text-violet-900',
              bullets: [
                'Nomenclatures & BOM automatiques',
                'Gammes & Ordres de Fabrication (OF) générés sans ressaisie',
                'Moins d’erreurs d’approvisionnement & d’usinage',
              ],
            },
            {
              step: '4. Atelier & Multi-Sites',
              icon: Factory,
              accent: 'border-emerald-300 bg-emerald-50/70',
              titleColor: 'text-emerald-900',
              bullets: [
                'Ordo atelier CNC (FR / Suzhou / PT)',
                'Prénomenclature rapide vers Achats',
                'Réduction des délais & fiabilité qualité',
              ],
            },
          ].map((block, idx) => {
            const Icon = block.icon;
            return (
              <div key={block.step} className="relative flex items-stretch gap-2">
                <div className={`flex-1 rounded-xl border p-4 space-y-2 ${block.accent}`}>
                  <div className={`flex items-center gap-2 text-xs font-extrabold ${block.titleColor}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{block.step}</span>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-800">
                    {block.bullets.map((b) => (
                      <li key={b}>• {b}</li>
                    ))}
                  </ul>
                </div>
                {idx < 3 && (
                  <div className="hidden md:flex items-center text-slate-400">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: RÉSULTATS CHIFFRÉS + ÉQUIPE TRANSVERSE + PARCOURS 2008-2026 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Industrial & Financial Gains (7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-300 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              3. Preuves d’Impact Industriel &amp; Projets Clés
            </h2>
            <span className="text-xs font-mono font-bold text-emerald-800">
              Gains directs &amp; robustesse flux
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {IMPACT_PROOFS.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onNavigate(item.route)}
                className="text-left rounded-xl border border-slate-200 hover:border-sky-400 bg-slate-50/70 hover:bg-white p-4 space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold text-slate-500">{item.year}</span>
                  <span className="font-extrabold text-emerald-700">{item.gain}</span>
                </div>
                <div className="text-sm font-extrabold text-slate-950">{item.title}</div>
                <div className="text-xs font-bold text-sky-800">{item.metric}</div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{item.detail}</p>
              </button>
            ))}
          </div>

          {/* Transverse Team (7 people / 3 countries) */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-700" />
              Management Transverse (7 personnes · France, Italie, Portugal + coordination Chine)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRANSVERSE_TEAM.map((t) => (
                <div
                  key={t.role}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-950">{t.role}</span>
                    <span className="text-[10px] font-mono font-bold text-sky-800">{t.site}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">{t.scope}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Career Arc & Methodology Pillars (5 cols) */}
        <section className="lg:col-span-5 bg-white border border-slate-300 rounded-xl p-5 space-y-4">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" />
            4. Évolution &amp; Légitimité Terrain (2008 – 2026)
          </h2>

          <div className="space-y-2.5">
            {CAREER_TIMELINE.map((step, i) => (
              <div
                key={step.period}
                className={`p-3 rounded-xl border ${
                  i === 0
                    ? 'bg-sky-50/70 border-sky-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-950">{step.role}</span>
                  <span className="text-[10px] font-mono font-bold text-sky-800 shrink-0">
                    {step.period}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-[#0B192C] text-white space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-sky-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Boîte à Outils Méthodes &amp; Terrain</span>
            </div>
            <p className="text-slate-200 leading-relaxed">
              <Wrench className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
              A3 · AMDEC · SWOT · 5S · ISO 9001 · Ergonomie postes · SolidWorks PDM · Access · Cegid PMI · Trello · Génie Industriel (VAE 2026).
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
