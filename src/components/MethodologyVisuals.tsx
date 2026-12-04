import { useMemo, useState } from 'react';
import type { MethodVisualKey } from '../data/methodologyData';

interface MethodologyVisualProps {
  visualKey: MethodVisualKey;
}

function KraljicInteractiveVisual() {
  const items = [
    { id: 'colliers', name: 'Colliers Multizone Zoppas', risk: 78, impact: 84, note: 'Technicité élevée · double source recommandée' },
    { id: 'acier', name: 'Acier 1.2344 / 1.2312 (Usiné CN)', risk: 64, impact: 76, note: 'Délai transport Chine vs EU · stock tampon' },
    { id: 'joints', name: 'Connecteurs / Joints FKM', risk: 74, impact: 28, note: 'Faible coût unitaire mais bloquant (Goulot)' },
    { id: 'ebauches', name: 'Ébauches Buse Standard B/C', risk: 26, impact: 72, note: 'Effet de levier · mise en concurrence volume' },
    { id: 'visserie', name: 'Visserie & Goupilles Std', risk: 18, impact: 18, note: 'Achat simple · Kanban / commande ouverte' },
  ];

  const [selectedId, setSelectedId] = useState<string>('colliers');
  const [customRisk, setCustomRisk] = useState<number>(78);
  const [customImpact, setCustomImpact] = useState<number>(84);

  const selectItem = (id: string) => {
    const found = items.find((i) => i.id === id);
    if (!found) return;
    setSelectedId(id);
    setCustomRisk(found.risk);
    setCustomImpact(found.impact);
  };

  const quadrant =
    customImpact >= 50 && customRisk >= 50
      ? { label: 'Stratégique', color: 'text-red-700', action: 'Partenariat long terme, double source, audit capabilité' }
      : customImpact >= 50 && customRisk < 50
      ? { label: 'Effet de Levier', color: 'text-sky-700', action: 'Appels d’offres, négociation prix/volume, contrats courts' }
      : customImpact < 50 && customRisk >= 50
      ? { label: 'Goulot (Critique)', color: 'text-amber-700', action: 'Stock de sécurité obligatoire, chercher composant alternatif' }
      : { label: 'Achat Simple', color: 'text-emerald-700', action: 'Automatiser ERP / Kanban, réduire coût administratif' };

  const w = 440;
  const h = 250;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const sx = (r: number) => padL + (r / 100) * pw;
  const sy = (im: number) => padT + (1 - im / 100) * ph;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[360px] h-auto select-none">
          {/* 4 Quadrants */}
          <rect x={padL} y={padT} width={pw / 2} height={ph / 2} fill="#EFF6FF" />
          <rect x={padL + pw / 2} y={padT} width={pw / 2} height={ph / 2} fill="#FEF2F2" />
          <rect x={padL} y={padT + ph / 2} width={pw / 2} height={ph / 2} fill="#ECFDF5" />
          <rect x={padL + pw / 2} y={padT + ph / 2} width={pw / 2} height={ph / 2} fill="#FFFBEB" />

          {/* Quadrant Labels */}
          <text x={padL + 10} y={padT + 16} fill="#1D4ED8" fontSize="10" fontWeight="800">
            EFFET DE LEVIER
          </text>
          <text x={padL + pw / 2 + 10} y={padT + 16} fill="#B91C1C" fontSize="10" fontWeight="800">
            STRATÉGIQUES
          </text>
          <text x={padL + 10} y={padT + ph / 2 + 16} fill="#047857" fontSize="10" fontWeight="800">
            ACHATS SIMPLES
          </text>
          <text x={padL + pw / 2 + 10} y={padT + ph / 2 + 16} fill="#B45309" fontSize="10" fontWeight="800">
            GOULOTS / CRITIQUES
          </text>

          {/* Midpoint Axes */}
          <line x1={padL + pw / 2} y1={padT} x2={padL + pw / 2} y2={padT + ph} stroke="#94A3B8" strokeDasharray="4 3" />
          <line x1={padL} y1={padT + ph / 2} x2={padL + pw} y2={padT + ph / 2} stroke="#94A3B8" strokeDasharray="4 3" />
          <rect x={padL} y={padT} width={pw} height={ph} fill="none" stroke="#334155" strokeWidth={1.2} />

          {/* Axis Labels */}
          <text x={padL + pw / 2} y={h - 8} textAnchor="middle" fill="#334155" fontSize="10" fontWeight="700">
            Risque d’approvisionnement / Délai marché →
          </text>
          <text
            x={14}
            y={padT + ph / 2}
            textAnchor="middle"
            fill="#334155"
            fontSize="10"
            fontWeight="700"
            transform={`rotate(-90 14 ${padT + ph / 2})`}
          >
            Impact financier →
          </text>

          {/* Reference points */}
          {items.map((it) => {
            const active = it.id === selectedId;
            const cx = active ? sx(customRisk) : sx(it.risk);
            const cy = active ? sy(customImpact) : sy(it.impact);
            return (
              <g key={it.id} className="cursor-pointer" onClick={() => selectItem(it.id)}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={active ? 7 : 5}
                  fill={active ? '#0B192C' : '#64748B'}
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                />
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  fill={active ? '#0B192C' : '#475569'}
                  fontSize="8.5"
                  fontWeight={active ? '800' : '600'}
                >
                  {it.name.split(' ')[0]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Risque approvisionnement</span>
            <span className="font-mono tabular-nums">{customRisk}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={95}
            value={customRisk}
            onChange={(e) => setCustomRisk(Number(e.target.value))}
            className="w-full accent-sky-700 cursor-pointer"
          />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Impact financier</span>
            <span className="font-mono tabular-nums">{customImpact}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={95}
            value={customImpact}
            onChange={(e) => setCustomImpact(Number(e.target.value))}
            className="w-full accent-sky-700 cursor-pointer"
          />
        </div>
        <div className="sm:col-span-2 pt-1 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span className={`font-extrabold ${quadrant.color}`}>Quadrant : {quadrant.label}</span>
          <span className="text-slate-700">{quadrant.action}</span>
        </div>
      </div>
    </div>
  );
}

function AnovaInteractiveVisual() {
  const [shiftUm, setShiftUm] = useState<number>(16); // Décalage CNC 2 en µm
  const [noiseUm, setNoiseUm] = useState<number>(7); // Bruit intra-machine σ (µm)

  // Compute exact 1-way ANOVA F-statistic for 3 groups (n=8 each)
  const stats = useMemo(() => {
    const n = 8;
    const k = 3;
    const baseOffsets = [-0.6, -0.2, 0.4, 0.1, -0.4, 0.5, 0.3, -0.1];
    const groups = [
      { label: 'CNC 1 (Méry)', meanTarget: 0 },
      { label: 'CNC 2 (Sous-trait. B)', meanTarget: shiftUm },
      { label: 'CNC 3 (Portugal)', meanTarget: 2 },
    ].map((g) => {
      const vals = baseOffsets.map((z) => g.meanTarget + z * noiseUm * 1.4);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      return { ...g, vals, mean, min, max };
    });

    const grandMean = groups.reduce((acc, g) => acc + g.mean, 0) / k;
    const scInter = groups.reduce((acc, g) => acc + n * (g.mean - grandMean) ** 2, 0);
    const scIntra = groups.reduce(
      (acc, g) => acc + g.vals.reduce((s, v) => s + (v - g.mean) ** 2, 0),
      0
    );
    const cmInter = scInter / (k - 1);
    const cmIntra = Math.max(0.5, scIntra / (k * (n - 1)));
    const fRatio = cmInter / cmIntra;
    // F_crit (df1=2, df2=21, alpha=0.05) ≈ 3.47
    const significant = fRatio >= 3.47;
    const pApprox = fRatio > 10 ? '< 0,001' : fRatio > 5.8 ? '< 0,01' : fRatio >= 3.47 ? '< 0,05' : '> 0,05';

    return { groups, fRatio, significant, pApprox, cmInter, cmIntra };
  }, [shiftUm, noiseUm]);

  const w = 440;
  const h = 215;
  const padL = 48;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const sy = (um: number) => padT + (1 - (um + 25) / 60) * ph;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[360px] h-auto select-none">
          {[-20, -10, 0, 10, 20, 30].map((tk) => (
            <g key={`anv-y-${tk}`}>
              <line x1={padL} y1={sy(tk)} x2={padL + pw} y2={sy(tk)} stroke={tk === 0 ? '#64748B' : '#E2E8F0'} strokeDasharray={tk === 0 ? '4 3' : undefined} />
              <text x={padL - 6} y={sy(tk) + 3.5} textAnchor="end" fill="#64748B" fontSize="9.5" fontFamily="monospace">
                {tk >= 0 ? `+${tk}` : tk} µm
              </text>
            </g>
          ))}

          {stats.groups.map((g, idx) => {
            const cx = padL + ((idx + 0.5) / 3) * pw;
            const yTop = sy(g.max);
            const yBot = sy(g.min);
            const yMean = sy(g.mean);
            const color = idx === 1 && stats.significant ? '#DC2626' : '#0284C7';
            return (
              <g key={g.label}>
                {/* Spread range (Intra-group dispersion) */}
                <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke={color} strokeWidth={2} />
                <line x1={cx - 12} y1={yTop} x2={cx + 12} y2={yTop} stroke={color} strokeWidth={1.6} />
                <line x1={cx - 12} y1={yBot} x2={cx + 12} y2={yBot} stroke={color} strokeWidth={1.6} />
                {/* Group box */}
                <rect
                  x={cx - 20}
                  y={sy(g.mean + noiseUm * 0.55)}
                  width={40}
                  height={Math.max(8, sy(g.mean - noiseUm * 0.55) - sy(g.mean + noiseUm * 0.55))}
                  fill={color}
                  fillOpacity={0.2}
                  stroke={color}
                  strokeWidth={1.6}
                  rx={3}
                />
                <circle cx={cx} cy={yMean} r={4.5} fill={color} />
                <text x={cx} y={yMean - 10} textAnchor="middle" fill={color} fontSize="9.5" fontFamily="monospace" fontWeight="800">
                  μ={g.mean.toFixed(1)} µm
                </text>
                <text x={cx} y={h - 10} textAnchor="middle" fill="#334155" fontSize="9.5" fontWeight="700">
                  {g.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Décalage moyen CNC 2 (Inter)</span>
            <span className="font-mono tabular-nums">+{shiftUm} µm</span>
          </div>
          <input
            type="range"
            min={0}
            max={28}
            value={shiftUm}
            onChange={(e) => setShiftUm(Number(e.target.value))}
            className="w-full accent-sky-700 cursor-pointer"
          />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between font-bold text-slate-700">
            <span>Dispersion machine σ (Intra)</span>
            <span className="font-mono tabular-nums">{noiseUm} µm</span>
          </div>
          <input
            type="range"
            min={2}
            max={18}
            value={noiseUm}
            onChange={(e) => setNoiseUm(Number(e.target.value))}
            className="w-full accent-sky-700 cursor-pointer"
          />
        </div>
        <div className="sm:col-span-2 pt-1.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
          <span className="font-bold text-slate-900">
            F = {stats.fRatio.toFixed(2)} (F_crit = 3,47) · p {stats.pApprox}
          </span>
          <span className={`font-sans font-extrabold ${stats.significant ? 'text-red-700' : 'text-emerald-700'}`}>
            {stats.significant
              ? 'Écart réel prouvé (machine à corriger)'
              : 'Pas d’écart significatif (bruit normal)'}
          </span>
        </div>
      </div>
    </div>
  );
}

function ApsVisual() {
  const [scores, setScores] = useState<number[]>([85, 75, 90, 70, 80]);
  const axes = ['Faits & Mesures', 'QQOQCCP', 'Périmètre IN/OUT', 'Risques initiaux', 'Gains chiffrés'];
  const cx = 135;
  const cy = 110;
  const maxR = 72;

  const polygonPts = scores
    .map((val, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
      const r = (val / 100) * maxR;
      return `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
    })
    .join(' ');

  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white border border-slate-200 rounded-xl p-3 items-center">
        <div className="sm:col-span-6">
          <svg viewBox="0 0 270 220" className="w-full h-auto select-none">
            {[25, 50, 75, 100].map((lvl) => {
              const pts = axes
                .map((_, i) => {
                  const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
                  const r = (lvl / 100) * maxR;
                  return `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
                })
                .join(' ');
              return <polygon key={lvl} points={pts} fill="none" stroke="#E2E8F0" strokeWidth={1} />;
            })}
            {axes.map((lbl, i) => {
              const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
              const lx = cx + (maxR + 18) * Math.cos(ang);
              const ly = cy + (maxR + 14) * Math.sin(ang);
              return (
                <g key={lbl}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={cx + maxR * Math.cos(ang)}
                    y2={cy + maxR * Math.sin(ang)}
                    stroke="#CBD5E1"
                  />
                  <text x={lx} y={ly + 3} textAnchor="middle" fill="#334155" fontSize="8.5" fontWeight="700">
                    {lbl}
                  </text>
                </g>
              );
            })}
            <polygon points={polygonPts} fill="#0284C7" fillOpacity={0.22} stroke="#0284C7" strokeWidth={2} />
            <text x={cx} y={cy + 4} textAnchor="middle" fill="#0B192C" fontSize="12" fontFamily="monospace" fontWeight="800">
              {avg}%
            </text>
          </svg>
        </div>

        <div className="sm:col-span-6 space-y-2 text-xs">
          {axes.map((ax, i) => (
            <div key={ax} className="space-y-0.5">
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>{ax}</span>
                <span className="font-mono tabular-nums">{scores[i]}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={scores[i]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setScores((prev) => prev.map((p, idx) => (idx === i ? v : p)));
                }}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </div>
          ))}
          <p className="text-[11px] font-bold text-slate-800 pt-1">
            {avg >= 75
              ? 'APS solide : vous pouvez lancer BPM / AMDEC / ANOVA.'
              : 'APS incomplet : clarifiez d’abord les faits terrain (Gemba).'}
          </p>
        </div>
      </div>
    </div>
  );
}

function BpmVisual() {
  const [highlightLane, setHighlightLane] = useState<number>(1);
  const lanes = [
    { name: 'BE / CAO', task: 'Modèle SolidWorks + Nomenclature', time: '4 h', gain: 'Passerelle auto Access' },
    { name: 'Méthodes / ERP', task: 'Gamme Cegid PMI + Contrôles', time: '2 h', gain: 'Zéro ressaisie (-35% délai)' },
    { name: 'Atelier CNC', task: 'Usinage + Auto-contrôle 1ère pièce', time: '6 h', gain: 'Tampon H7 + Fiche suiveuse' },
    { name: 'Qualité / Expéd.', task: 'Test final & Validation OTD', time: '1 h', gain: 'OTD > 96%' },
  ];

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto bg-white border border-slate-200 rounded-xl p-3">
        <svg viewBox="0 0 460 190" className="w-full min-w-[380px] h-auto select-none">
          {lanes.map((ln, idx) => {
            const y = 12 + idx * 43;
            const active = highlightLane === idx;
            const bx = 98 + idx * 78;
            return (
              <g key={ln.name} className="cursor-pointer" onClick={() => setHighlightLane(idx)}>
                <rect
                  x={6}
                  y={y}
                  width={448}
                  height={38}
                  rx={4}
                  fill={active ? '#EFF6FF' : '#F8FAFC'}
                  stroke={active ? '#0284C7' : '#CBD5E1'}
                />
                <text x={14} y={y + 23} fill="#0B192C" fontSize="9.5" fontWeight="800">
                  {ln.name}
                </text>
                <line x1={88} y1={y} x2={88} y2={y + 38} stroke="#CBD5E1" />
                <rect
                  x={bx}
                  y={y + 6}
                  width={108}
                  height={26}
                  rx={4}
                  fill={active ? '#0B192C' : '#FFFFFF'}
                  stroke={active ? '#0B192C' : '#0284C7'}
                  strokeWidth={1.4}
                />
                <text
                  x={bx + 54}
                  y={y + 22}
                  textAnchor="middle"
                  fill={active ? '#FFFFFF' : '#0B192C'}
                  fontSize="8.5"
                  fontWeight="700"
                >
                  {ln.time} · Étape {idx + 1}
                </text>
                {idx < lanes.length - 1 && (
                  <path
                    d={`M ${bx + 54} ${y + 32} L ${bx + 54} ${y + 43} L ${bx + 78} ${y + 43}`}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>{lanes[highlightLane].name} :</strong> {lanes[highlightLane].task}
        </span>
        <span className="font-mono font-bold text-emerald-700">{lanes[highlightLane].gain}</span>
      </div>
    </div>
  );
}

function AmdecVisual() {
  const [g, setG] = useState(8);
  const [o, setO] = useState(4);
  const [d, setD] = useState(4);
  const ipr = g * o * d;

  return (
    <div className="space-y-3 p-4 bg-white border border-slate-200 rounded-xl text-xs">
      <div className="grid grid-cols-3 gap-3">
        {[
          { lbl: 'Gravité (G)', val: g, set: setG },
          { lbl: 'Occurrence (O)', val: o, set: setO },
          { lbl: 'Non-Détection (D)', val: d, set: setD },
        ].map((item) => (
          <div key={item.lbl} className="space-y-1">
            <div className="flex justify-between font-bold text-slate-700">
              <span>{item.lbl}</span>
              <span className="font-mono">{item.val}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={item.val}
              onChange={(e) => item.set(Number(e.target.value))}
              className="w-full accent-sky-700 cursor-pointer"
            />
          </div>
        ))}
      </div>

      <div className="space-y-1.5 pt-2 border-t border-slate-200">
        <div className="flex justify-between items-center font-mono tabular-nums">
          <span className="font-bold text-slate-800">
            IPR = {g} × {o} × {d} = <strong className="text-base">{ipr}</strong> / 1000
          </span>
          <span
            className={`font-sans font-extrabold ${
              ipr >= 100 ? 'text-red-700' : ipr >= 50 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {ipr >= 100 ? 'Critique · Action immédiate' : ipr >= 50 ? 'Modéré · Surveillance' : 'Maîtrisé'}
          </span>
        </div>
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
          <div
            className={`h-full transition-all ${
              ipr >= 100 ? 'bg-red-600' : ipr >= 50 ? 'bg-amber-500' : 'bg-emerald-600'
            }`}
            style={{ width: `${Math.min(100, (ipr / 250) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function MspVisual() {
  const [offsetUm, setOffsetUm] = useState(6);
  const [sigmaUm, setSigmaUm] = useState(5);
  const tolHalf = 25; // +/-25 µm
  const cp = (2 * tolHalf) / (6 * sigmaUm);
  const cpk = Math.min((tolHalf - Math.abs(offsetUm)) / (3 * sigmaUm), (tolHalf + Math.abs(offsetUm)) / (3 * sigmaUm));

  const w = 440;
  const h = 165;
  const sx = (u: number) => 220 + (u / 40) * 180;
  const curve = useMemo(() => {
    const pts: string[] = [];
    for (let u = -38; u <= 38; u += 1.5) {
      const z = (u - offsetUm) / sigmaUm;
      const pdf = Math.exp(-0.5 * z * z);
      const y = 138 - pdf * 105;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${sx(u).toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [offsetUm, sigmaUm]);

  return (
    <div className="space-y-3">
      <div className="bg-white border border-slate-200 rounded-xl p-2">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
          <rect x={sx(-tolHalf)} y={18} width={sx(tolHalf) - sx(-tolHalf)} height={120} fill="#10B981" fillOpacity={0.08} />
          <line x1={sx(-tolHalf)} y1={18} x2={sx(-tolHalf)} y2={138} stroke="#DC2626" strokeDasharray="4 3" strokeWidth={1.6} />
          <line x1={sx(tolHalf)} y1={18} x2={sx(tolHalf)} y2={138} stroke="#DC2626" strokeDasharray="4 3" strokeWidth={1.6} />
          <line x1={sx(0)} y1={18} x2={sx(0)} y2={138} stroke="#94A3B8" strokeDasharray="2 2" />
          <path d={curve} fill="none" stroke="#0284C7" strokeWidth={2.5} />
          <text x={sx(-tolHalf)} y={154} textAnchor="middle" fill="#DC2626" fontSize="9.5" fontFamily="monospace">
            TI (-25µm)
          </text>
          <text x={sx(tolHalf)} y={154} textAnchor="middle" fill="#DC2626" fontSize="9.5" fontFamily="monospace">
            TS (+25µm)
          </text>
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div>
          <div className="flex justify-between font-bold text-slate-700">
            <span>Décentrage μ</span>
            <span className="font-mono">{offsetUm >= 0 ? `+${offsetUm}` : offsetUm} µm</span>
          </div>
          <input type="range" min={-18} max={18} value={offsetUm} onChange={(e) => setOffsetUm(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div>
          <div className="flex justify-between font-bold text-slate-700">
            <span>Dispersion σ</span>
            <span className="font-mono">{sigmaUm} µm</span>
          </div>
          <input type="range" min={3} max={12} value={sigmaUm} onChange={(e) => setSigmaUm(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
        </div>
        <div className="col-span-2 flex justify-between font-mono tabular-nums pt-1 border-t border-slate-200">
          <span>Cp = <strong>{cp.toFixed(2)}</strong> · Cpk = <strong>{cpk.toFixed(2)}</strong></span>
          <span className={`font-sans font-extrabold ${cpk >= 1.33 ? 'text-emerald-700' : 'text-red-700'}`}>
            {cpk >= 1.33 ? 'Capable (Cpk ≥ 1,33)' : 'Non capable (< 1,33)'}
          </span>
        </div>
      </div>
    </div>
  );
}

function VsmVisual() {
  const stages = [
    { name: 'Attente matière', vaH: 0, nvaH: 48 },
    { name: 'Usinage CNC', vaH: 1.5, nvaH: 18 },
    { name: 'Traitement Therm.', vaH: 0.5, nvaH: 72 },
    { name: 'Montage & Contrôle', vaH: 0.4, nvaH: 12 },
  ];
  const totalVa = stages.reduce((s, a) => s + a.vaH, 0);
  const totalNva = stages.reduce((s, a) => s + a.nvaH, 0);
  const eff = ((totalVa / (totalVa + totalNva)) * 100).toFixed(1);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
      <svg viewBox="0 0 440 135" className="w-full h-auto select-none">
        {stages.map((st, idx) => {
          const x = 14 + idx * 106;
          return (
            <g key={st.name}>
              <rect x={x} y={14} width={92} height={38} rx={4} fill="#F8FAFC" stroke="#0B192C" />
              <text x={x + 46} y={36} textAnchor="middle" fill="#0B192C" fontSize="9" fontWeight="700">
                {st.name}
              </text>
              {/* Ladder VA / NVA */}
              <rect x={x} y={76} width={92} height={18} fill="#FEE2E2" stroke="#EF4444" />
              <text x={x + 46} y={89} textAnchor="middle" fill="#991B1B" fontSize="8.5" fontFamily="monospace">
                Attente {st.nvaH}h
              </text>
              <rect x={x} y={96} width={92} height={18} fill="#DCFCE7" stroke="#16A34A" />
              <text x={x + 46} y={109} textAnchor="middle" fill="#166534" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                VA {st.vaH}h
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between text-xs font-mono tabular-nums px-1">
        <span>VA totale : <strong>{totalVa.toFixed(1)} h</strong> · Attentes : <strong>{totalNva} h</strong></span>
        <span className="text-sky-800 font-extrabold">Efficience flux : {eff} %</span>
      </div>
    </div>
  );
}

function ParetoVisual() {
  const causes = [
    { label: 'Frettage / Jeu', count: 44 },
    { label: 'Dérive CNC Ø', count: 32 },
    { label: 'Surchauffe collier', count: 14 },
    { label: 'Câblage THC', count: 6 },
    { label: 'Divers', count: 4 },
  ];
  let cum = 0;
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3">
      <svg viewBox="0 0 440 165" className="w-full h-auto select-none">
        <line x1={42} y1={18} x2={42} y2={130} stroke="#CBD5E1" />
        <line x1={42} y1={130} x2={416} y2={130} stroke="#CBD5E1" />
        <line x1={42} y1={130 - 0.8 * 105} x2={416} y2={130 - 0.8 * 105} stroke="#DC2626" strokeDasharray="4 3" />
        <text x={414} y={130 - 0.8 * 105 - 4} textAnchor="end" fill="#DC2626" fontSize="9" fontWeight="700">
          Seuil 80%
        </text>
        {causes.map((c, i) => {
          const bx = 56 + i * 72;
          const bh = (c.count / 50) * 105;
          const prevCum = cum;
          cum += c.count;
          const cy = 130 - (cum / 100) * 105;
          const py = 130 - (prevCum / 100) * 105;
          return (
            <g key={c.label}>
              <rect x={bx} y={130 - bh} width={44} height={bh} fill={i < 2 ? '#0284C7' : '#94A3B8'} rx={2} />
              <text x={bx + 22} y={126 - bh} textAnchor="middle" fill="#0B192C" fontSize="9" fontFamily="monospace" fontWeight="700">
                {c.count}%
              </text>
              <text x={bx + 22} y={145} textAnchor="middle" fill="#334155" fontSize="8.5" fontWeight="600">
                {c.label}
              </text>
              {i > 0 && (
                <line x1={bx - 72 + 22} y1={py} x2={bx + 22} y2={cy} stroke="#F59E0B" strokeWidth={2} />
              )}
              <circle cx={bx + 22} cy={cy} r={3.5} fill="#F59E0B" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function IshikawaVisual() {
  const branches = [
    { label: 'Matière', x: 95, top: true, cause: 'Lot résine / Acier' },
    { label: 'Machine', x: 205, top: true, cause: 'Jeu broche / CNC' },
    { label: 'Méthode', x: 315, top: true, cause: 'Cote contrôle abs.' },
    { label: 'Milieu', x: 145, top: false, cause: 'T° moule / Pont th.' },
    { label: 'Main-d’œuvre', x: 265, top: false, cause: 'Montage / Serrage' },
  ];
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3">
      <svg viewBox="0 0 440 165" className="w-full h-auto select-none">
        <line x1={25} y1={82} x2={355} y2={82} stroke="#0B192C" strokeWidth={2.4} />
        <polygon points="355,66 425,82 355,98" fill="#FEE2E2" stroke="#DC2626" strokeWidth={1.5} />
        <text x={386} y={85} textAnchor="middle" fill="#991B1B" fontSize="9.5" fontWeight="800">
          DÉFAUT
        </text>
        {branches.map((b) => (
          <g key={b.label}>
            <line
              x1={b.x}
              y1={b.top ? 22 : 142}
              x2={b.x + 28}
              y2={82}
              stroke="#0284C7"
              strokeWidth={1.8}
            />
            <text x={b.x} y={b.top ? 15 : 156} textAnchor="middle" fill="#0B192C" fontSize="9.5" fontWeight="800">
              {b.label}
            </text>
            <text x={b.x + 8} y={b.top ? 46 : 124} textAnchor="middle" fill="#475569" fontSize="8">
              {b.cause}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function SmedVisual() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
      <div className="space-y-1">
        <div className="flex justify-between font-bold text-slate-700">
          <span>Avant SMED (Arrêt machine = 45 min)</span>
          <span className="font-mono text-red-700">45 min internes</span>
        </div>
        <div className="h-5 w-full rounded bg-red-100 border border-red-300 flex items-center px-2 text-[10px] font-mono text-red-900">
          Recherche outils (12m) + Bridage vis (18m) + Réglage essais (15m)
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between font-bold text-slate-700">
          <span>Après SMED + 5S (Arrêt machine = 14 min)</span>
          <span className="font-mono text-emerald-700">−69 % temps d’arrêt</span>
        </div>
        <div className="h-5 w-full flex gap-1">
          <div className="w-[31%] rounded bg-emerald-600 text-white flex items-center justify-center text-[10px] font-mono font-bold">
            14m Interne
          </div>
          <div className="w-[69%] rounded bg-sky-100 border border-sky-300 text-sky-900 flex items-center justify-center text-[10px] font-mono">
            31m Préparation externe en temps masqué (5S + zéro-point)
          </div>
        </div>
      </div>
    </div>
  );
}

export function MethodologyVisual({ visualKey }: MethodologyVisualProps) {
  switch (visualKey) {
    case 'kraljic':
      return <KraljicInteractiveVisual />;
    case 'anova':
      return <AnovaInteractiveVisual />;
    case 'aps':
      return <ApsVisual />;
    case 'bpm':
      return <BpmVisual />;
    case 'amdec':
      return <AmdecVisual />;
    case 'msp':
      return <MspVisual />;
    case 'vsm':
      return <VsmVisual />;
    case 'pareto':
      return <ParetoVisual />;
    case 'ishikawa':
      return <IshikawaVisual />;
    case 'smed':
      return <SmedVisual />;
  }
}
