import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, CheckCircle2, AlertTriangle } from 'lucide-react';
import { LabLayout } from '../LabLayout';
import { GuidedStep } from '../../types/lab';

interface Props {
  completedSteps: Record<string, boolean>;
  onCompleteStep: (stepId: string, done?: boolean) => void;
}

interface ElementInfo {
  z: number;
  symbol: string;
  name: string;
  stableNeutrons: number[];
  everydayUse: string;
}

const ELEMENTS: Record<number, ElementInfo> = {
  1: {
    z: 1,
    symbol: 'H',
    name: 'Hydrogen',
    stableNeutrons: [0, 1],
    everydayUse: 'Powers the Sun and combines with oxygen to make water.',
  },
  2: {
    z: 2,
    symbol: 'He',
    name: 'Helium',
    stableNeutrons: [1, 2],
    everydayUse: 'A very light, non-flammable gas used to float balloons.',
  },
  3: {
    z: 3,
    symbol: 'Li',
    name: 'Lithium',
    stableNeutrons: [3, 4],
    everydayUse: 'A lightweight metal found in rechargeable phone and laptop batteries.',
  },
  4: {
    z: 4,
    symbol: 'Be',
    name: 'Beryllium',
    stableNeutrons: [5],
    everydayUse: 'A strong, light metal used in spacecraft mirrors and sensors.',
  },
  5: {
    z: 5,
    symbol: 'B',
    name: 'Boron',
    stableNeutrons: [5, 6],
    everydayUse: 'Helps make heat-resistant laboratory glassware.',
  },
  6: {
    z: 6,
    symbol: 'C',
    name: 'Carbon',
    stableNeutrons: [6, 7],
    everydayUse: 'Forms the backbone of DNA, plants, diamonds, and pencil graphite.',
  },
  7: {
    z: 7,
    symbol: 'N',
    name: 'Nitrogen',
    stableNeutrons: [7, 8],
    everydayUse: 'Makes up about 78% of the air you breathe every day.',
  },
  8: {
    z: 8,
    symbol: 'O',
    name: 'Oxygen',
    stableNeutrons: [8, 9, 10],
    everydayUse: 'Essential for breathing and makes up 21% of Earth’s atmosphere.',
  },
  9: {
    z: 9,
    symbol: 'F',
    name: 'Fluorine',
    stableNeutrons: [10],
    everydayUse: 'Used in tiny amounts in fluoride toothpaste to strengthen tooth enamel.',
  },
  10: {
    z: 10,
    symbol: 'Ne',
    name: 'Neon',
    stableNeutrons: [10, 11, 12],
    everydayUse: 'A noble gas with a full outer shell that glows bright orange-red in glass tubes.',
  },
};

export function ChemistryAtomSim({ completedSteps, onCompleteStep }: Props) {
  const [protons, setProtons] = useState<number>(6);
  const [neutrons, setNeutrons] = useState<number>(6);
  const [electrons, setElectrons] = useState<number>(6);
  const [orbitAngle, setOrbitAngle] = useState<number>(0);

  // Smooth orbital motion
  useEffect(() => {
    let animId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setOrbitAngle((a) => (a + dt * 0.75) % (Math.PI * 2));
      animId = window.requestAnimationFrame(tick);
    };
    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  const element = ELEMENTS[protons] ?? ELEMENTS[1];
  const massNumber = protons + neutrons;
  const netCharge = protons - electrons;
  const isStable = element.stableNeutrons.includes(neutrons);

  // Guided challenge detection
  useEffect(() => {
    if (protons === 8 && neutrons === 8 && electrons === 8) {
      onCompleteStep('chem-atom-1', true);
    }
    if (netCharge !== 0) {
      onCompleteStep('chem-atom-2', true);
    }
    if (!isStable) {
      onCompleteStep('chem-atom-3', true);
    }
  }, [protons, neutrons, electrons, netCharge, isStable, onCompleteStep]);

  // Arrange nucleus nucleons cleanly via golden-angle phyllotaxis
  const nucleons = useMemo(() => {
    const list: { type: 'p' | 'n'; x: number; y: number }[] = [];
    const total = protons + neutrons;
    const types: ('p' | 'n')[] = [];
    const maxCount = Math.max(protons, neutrons);
    for (let i = 0; i < maxCount; i++) {
      if (i < protons) types.push('p');
      if (i < neutrons) types.push('n');
    }
    const goldenAngle = 2.39996;
    for (let i = 0; i < total; i++) {
      const r = i === 0 ? 0 : Math.sqrt(i) * 8.4;
      const theta = i * goldenAngle;
      list.push({
        type: types[i],
        x: Math.cos(theta) * r,
        y: Math.sin(theta) * r,
      });
    }
    return list;
  }, [protons, neutrons]);

  const innerShellCount = Math.min(2, electrons);
  const outerShellCount = Math.max(0, electrons - 2);

  const chargeLabel =
    netCharge === 0
      ? 'Neutral Atom (0)'
      : netCharge > 0
      ? `Positive Ion (+${netCharge})`
      : `Negative Ion (${netCharge})`;

  const handleReset = () => {
    setProtons(6);
    setNeutrons(6);
    setElectrons(6);
  };

  const applyPreset = (p: number, n: number, e: number) => {
    setProtons(p);
    setNeutrons(n);
    setElectrons(e);
  };

  const steps: GuidedStep[] = [
    {
      id: 'chem-atom-1',
      instruction: 'Build a neutral Oxygen-16 atom (8 protons, 8 neutrons, 8 electrons)',
      hint: 'Increase Protons to 8, Neutrons to 8, and Electrons to 8—notice the element name updates automatically.',
      completed: Boolean(completedSteps['chem-atom-1']),
    },
    {
      id: 'chem-atom-2',
      instruction: 'Create an electric ion by adding or removing an electron',
      hint: 'When protons and electrons are no longer equal, the atom gains a net positive or negative charge.',
      completed: Boolean(completedSteps['chem-atom-2']),
    },
    {
      id: 'chem-atom-3',
      instruction: 'Test nucleus stability by adding extra neutrons',
      hint: 'Slide Neutrons far up or down until the nucleus becomes an unstable isotope.',
      completed: Boolean(completedSteps['chem-atom-3']),
    },
  ];

  const jitterX = !isStable ? Math.sin(orbitAngle * 24) * 2.2 : 0;
  const jitterY = !isStable ? Math.cos(orbitAngle * 29) * 2.2 : 0;

  return (
    <LabLayout
      areaLabel="Chemistry"
      topicLabel="Atomic Structure"
      title="Build an Atom"
      explanation="Every substance in the universe is built from tiny atoms made of three parts: positively charged protons and neutral neutrons in the center nucleus, surrounded by negatively charged electrons orbiting in shells."
      keyIdea="Protons decide WHICH element an atom is (6 protons is always Carbon). Neutrons affect weight and stability, while electrons control the atom's electric charge."
      onReset={handleReset}
      steps={steps}
      onToggleStep={(id) => onCompleteStep(id, !completedSteps[id])}
      accentColor="amber"
      stage={
        <div className="p-5 sm:p-6 space-y-5">
          {/* Quick Preset Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <span className="text-sm font-medium text-slate-600">Try a quick model:</span>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Hydrogen', p: 1, n: 0, e: 1 },
                { label: 'Carbon-12', p: 6, n: 6, e: 6 },
                { label: 'Oxygen-16', p: 8, n: 8, e: 8 },
                { label: 'Neon', p: 10, n: 10, e: 10 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.p, preset.n, preset.e)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer min-h-[36px]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Bohr Atom Canvas + Live Element Card */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-7 flex flex-col items-center justify-center rounded-xl bg-slate-50 border border-slate-200/80 p-4">
              <svg
                viewBox="-170 -170 340 340"
                className="w-full max-w-[330px] h-auto"
                role="img"
                aria-label={`${element.name} atom model with ${protons} protons, ${neutrons} neutrons, and ${electrons} electrons.`}
              >
                {/* Outer L-Shell */}
                <circle
                  cx="0"
                  cy="0"
                  r="138"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="1.75"
                  strokeDasharray="6 5"
                />
                {/* Inner K-Shell */}
                <circle
                  cx="0"
                  cy="0"
                  r="86"
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="1.75"
                  strokeDasharray="6 5"
                />

                {/* Shell Labels */}
                <text x="0" y="-92" textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="600">
                  Inner Shell (max 2)
                </text>
                <text x="0" y="-144" textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="600">
                  Outer Shell (max 8)
                </text>

                {/* Nucleus Group */}
                <g transform={`translate(${jitterX.toFixed(1)}, ${jitterY.toFixed(1)})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="42"
                    fill={isStable ? 'rgba(241, 245, 249, 0.7)' : 'rgba(254, 243, 199, 0.75)'}
                    stroke={isStable ? '#E2E8F0' : '#F59E0B'}
                    strokeWidth="1.5"
                  />
                  {nucleons.map((nuc, idx) => (
                    <g key={idx} transform={`translate(${nuc.x.toFixed(1)}, ${nuc.y.toFixed(1)})`}>
                      <circle
                        r="8.5"
                        fill={nuc.type === 'p' ? '#DC2626' : '#64748B'}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {nuc.type === 'p' ? '+' : '0'}
                      </text>
                    </g>
                  ))}
                </g>

                {/* Inner Shell Electrons */}
                {Array.from({ length: innerShellCount }).map((_, idx) => {
                  const angle = orbitAngle + (idx * Math.PI * 2) / Math.max(1, innerShellCount);
                  const x = Math.cos(angle) * 86;
                  const y = Math.sin(angle) * 86;
                  return (
                    <g key={`in-${idx}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
                      <circle r="9.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        −
                      </text>
                    </g>
                  );
                })}

                {/* Outer Shell Electrons */}
                {Array.from({ length: outerShellCount }).map((_, idx) => {
                  const angle =
                    -orbitAngle * 0.65 + (idx * Math.PI * 2) / Math.max(1, outerShellCount);
                  const x = Math.cos(angle) * 138;
                  const y = Math.sin(angle) * 138;
                  return (
                    <g key={`out-${idx}`} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
                      <circle r="9.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        −
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Particle Legend */}
              <div className="flex flex-wrap justify-center gap-4 text-xs text-slate-600 pt-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-red-600" aria-hidden="true" />
                  Proton (+)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-slate-500" aria-hidden="true" />
                  Neutron (0)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-sky-600" aria-hidden="true" />
                  Electron (−)
                </span>
              </div>
            </div>

            {/* Periodic Table Element Readout Card */}
            <div className="md:col-span-5 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono text-slate-500">Atomic Number</span>
                    <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {element.z}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-slate-500">Mass Number</span>
                    <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {massNumber}
                    </p>
                  </div>
                </div>

                <div className="py-2 text-center border-y border-slate-100">
                  <div className="font-display text-5xl font-bold text-slate-900 tracking-tight">
                    {element.symbol}
                    {netCharge !== 0 && (
                      <sup className="text-xl font-mono text-amber-700 ml-1">
                        {netCharge > 0 ? `${netCharge}+` : `${Math.abs(netCharge)}−`}
                      </sup>
                    )}
                  </div>
                  <p className="text-lg font-semibold text-slate-800 mt-1">
                    {element.name}-{massNumber}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{element.everydayUse}</p>
              </div>

              {/* Dual-Coded Status Readouts */}
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                  <span className="text-slate-600 font-medium">Electric Charge</span>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {chargeLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5">
                  <span className="text-slate-600 font-medium">Nucleus</span>
                  {isStable ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-xs text-teal-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Stable
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-xs text-amber-700">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      Unstable Isotope
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      }
      controls={
        <>
          {/* Protons Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="atom-protons" className="font-semibold text-slate-800">
                Protons (+)
              </label>
              <span className="font-mono text-xs font-bold text-red-700 tabular-nums">
                {protons} ({element.name})
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setProtons((v) => Math.max(1, v - 1))}
                disabled={protons <= 1}
                aria-label="Decrease protons"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="atom-protons"
                type="range"
                min={1}
                max={10}
                value={protons}
                onChange={(e) => setProtons(Number(e.target.value))}
                className="lab-slider"
              />
              <button
                type="button"
                onClick={() => setProtons((v) => Math.min(10, v + 1))}
                disabled={protons >= 10}
                aria-label="Increase protons"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Neutrons Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="atom-neutrons" className="font-semibold text-slate-800">
                Neutrons (0)
              </label>
              <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                {neutrons}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setNeutrons((v) => Math.max(0, v - 1))}
                disabled={neutrons <= 0}
                aria-label="Decrease neutrons"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="atom-neutrons"
                type="range"
                min={0}
                max={14}
                value={neutrons}
                onChange={(e) => setNeutrons(Number(e.target.value))}
                className="lab-slider"
              />
              <button
                type="button"
                onClick={() => setNeutrons((v) => Math.min(14, v + 1))}
                disabled={neutrons >= 14}
                aria-label="Increase neutrons"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Electrons Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="atom-electrons" className="font-semibold text-slate-800">
                Electrons (−)
              </label>
              <span className="font-mono text-xs font-bold text-sky-700 tabular-nums">
                {electrons}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setElectrons((v) => Math.max(0, v - 1))}
                disabled={electrons <= 0}
                aria-label="Decrease electrons"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="atom-electrons"
                type="range"
                min={0}
                max={10}
                value={electrons}
                onChange={(e) => setElectrons(Number(e.target.value))}
                className="lab-slider"
              />
              <button
                type="button"
                onClick={() => setElectrons((v) => Math.min(10, v + 1))}
                disabled={electrons >= 10}
                aria-label="Increase electrons"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      }
    />
  );
}
