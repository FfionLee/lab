import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Sparkles, Shuffle } from 'lucide-react';
import { LabLayout } from '../LabLayout';
import { GuidedStep } from '../../types/lab';

type Base = 'A' | 'T' | 'C' | 'G';
type Genotype = 'PP' | 'Pp' | 'pp';

interface Props {
  completedSteps: Record<string, boolean>;
  onCompleteStep: (stepId: string, done?: boolean) => void;
}

const COMPLEMENT: Record<Base, Base> = {
  A: 'T',
  T: 'A',
  C: 'G',
  G: 'C',
};

const BASE_INFO: Record<
  Base,
  { name: string; colorBg: string; colorBorder: string; colorText: string; bonds: number }
> = {
  A: {
    name: 'Adenine',
    colorBg: '#CCFBF1',
    colorBorder: '#0F766E',
    colorText: '#115E59',
    bonds: 2,
  },
  T: {
    name: 'Thymine',
    colorBg: '#FEF3C7',
    colorBorder: '#B45309',
    colorText: '#92400E',
    bonds: 2,
  },
  C: {
    name: 'Cytosine',
    colorBg: '#DBEAFE',
    colorBorder: '#1D4ED8',
    colorText: '#1E40AF',
    bonds: 3,
  },
  G: {
    name: 'Guanine',
    colorBg: '#FCE7F3',
    colorBorder: '#BE185D',
    colorText: '#9D174D',
    bonds: 3,
  },
};

const BASES: Base[] = ['A', 'T', 'C', 'G'];
const DEFAULT_LEFT_STRAND: Base[] = ['A', 'C', 'G', 'T', 'A', 'G'];
const DEFAULT_RIGHT_STRAND: Base[] = ['T', 'G', 'C', 'A', 'T', 'C'];

function getAlleles(g: Genotype): [string, string] {
  return [g[0], g[1]];
}

function combineAlleles(a: string, b: string): Genotype {
  if (a === 'P' && b === 'P') return 'PP';
  if (a === 'p' && b === 'p') return 'pp';
  return 'Pp';
}

function FlowerIcon({ isPurple, size = 34 }: { isPurple: boolean; size?: number }) {
  const petalFill = isPurple ? '#7C3AED' : '#FFFFFF';
  const petalStroke = isPurple ? '#5B21B6' : '#94A3B8';
  const centerFill = isPurple ? '#FDE047' : '#F59E0B';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="10" r="6.5" fill={petalFill} stroke={petalStroke} strokeWidth="1.5" />
      <circle cx="29.5" cy="17" r="6.5" fill={petalFill} stroke={petalStroke} strokeWidth="1.5" />
      <circle cx="26" cy="28" r="6.5" fill={petalFill} stroke={petalStroke} strokeWidth="1.5" />
      <circle cx="14" cy="28" r="6.5" fill={petalFill} stroke={petalStroke} strokeWidth="1.5" />
      <circle cx="10.5" cy="17" r="6.5" fill={petalFill} stroke={petalStroke} strokeWidth="1.5" />
      <circle cx="20" cy="20" r="5" fill={centerFill} stroke="#B45309" strokeWidth="1" />
    </svg>
  );
}

export function BiologyDnaSim({ completedSteps, onCompleteStep }: Props) {
  const [mode, setMode] = useState<'dna' | 'inheritance'>('dna');
  const [leftStrand, setLeftStrand] = useState<Base[]>(DEFAULT_LEFT_STRAND);
  const [rightStrand, setRightStrand] = useState<Base[]>(DEFAULT_RIGHT_STRAND);
  const [helixTwist, setHelixTwist] = useState<number>(35);
  const [autoPair, setAutoPair] = useState<boolean>(false);

  // Inheritance state
  const [parent1, setParent1] = useState<Genotype>('Pp');
  const [parent2, setParent2] = useState<Genotype>('Pp');
  const [offspring, setOffspring] = useState<Genotype[]>([
    'PP', 'Pp', 'Pp', 'pp', 'Pp', 'PP', 'pp', 'Pp', 'PP', 'Pp', 'pp', 'Pp',
  ]);

  const pairStatuses = useMemo(
    () => leftStrand.map((base, idx) => COMPLEMENT[base] === rightStrand[idx]),
    [leftStrand, rightStrand]
  );

  const validPairsCount = pairStatuses.filter(Boolean).length;
  const allMatched = validPairsCount === leftStrand.length;

  // Punnett square calculations
  const punnettGrid = useMemo(() => {
    const a1 = getAlleles(parent1);
    const a2 = getAlleles(parent2);
    return [
      [combineAlleles(a1[0], a2[0]), combineAlleles(a1[0], a2[1])],
      [combineAlleles(a1[1], a2[0]), combineAlleles(a1[1], a2[1])],
    ];
  }, [parent1, parent2]);

  const expectedPurplePercent = useMemo(() => {
    const flat = punnettGrid.flat();
    const purpleCount = flat.filter((g) => g.includes('P')).length;
    return Math.round((purpleCount / 4) * 100);
  }, [punnettGrid]);

  const actualPurpleCount = offspring.filter((g) => g.includes('P')).length;

  const handleCycleLeft = (idx: number) => {
    const nextBase = BASES[(BASES.indexOf(leftStrand[idx]) + 1) % BASES.length];
    const nextLeft = [...leftStrand];
    nextLeft[idx] = nextBase;
    setLeftStrand(nextLeft);

    if (autoPair) {
      const nextRight = [...rightStrand];
      nextRight[idx] = COMPLEMENT[nextBase];
      setRightStrand(nextRight);
    } else {
      // Student created a mismatch or edited strand
      if (COMPLEMENT[nextBase] !== rightStrand[idx]) {
        onCompleteStep('bio-dna-1', true);
      }
    }
  };

  const handleCycleRight = (idx: number) => {
    const nextBase = BASES[(BASES.indexOf(rightStrand[idx]) + 1) % BASES.length];
    const nextRight = [...rightStrand];
    nextRight[idx] = nextBase;
    setRightStrand(nextRight);

    const nowAllMatched = leftStrand.every((b, i) => COMPLEMENT[b] === nextRight[i]);
    if (nowAllMatched) {
      onCompleteStep('bio-dna-2', true);
    }
  };

  const handleIntroduceMismatch = () => {
    const nextRight = [...rightStrand];
    nextRight[2] = leftStrand[2]; // guaranteed mismatch since no base pairs with itself
    setRightStrand(nextRight);
    setAutoPair(false);
    onCompleteStep('bio-dna-1', true);
  };

  const handleFixAllPairs = () => {
    setRightStrand(leftStrand.map((b) => COMPLEMENT[b]));
    onCompleteStep('bio-dna-2', true);
  };

  const handleParentChange = (which: 1 | 2, value: Genotype) => {
    const nextP1 = which === 1 ? value : parent1;
    const nextP2 = which === 2 ? value : parent2;
    if (which === 1) setParent1(value);
    else setParent2(value);

    // Immediately regenerate a fresh sample garden reflecting the new cross
    const a1 = getAlleles(nextP1);
    const a2 = getAlleles(nextP2);
    const sample: Genotype[] = Array.from({ length: 12 }, () => {
      const pick1 = a1[Math.floor(Math.random() * 2)];
      const pick2 = a2[Math.floor(Math.random() * 2)];
      return combineAlleles(pick1, pick2);
    });
    setOffspring(sample);
  };

  const handleGrowOffspring = () => {
    const a1 = getAlleles(parent1);
    const a2 = getAlleles(parent2);
    const sample: Genotype[] = Array.from({ length: 12 }, () => {
      const pick1 = a1[Math.floor(Math.random() * 2)];
      const pick2 = a2[Math.floor(Math.random() * 2)];
      return combineAlleles(pick1, pick2);
    });
    setOffspring(sample);
    if (parent1 === 'Pp' && parent2 === 'Pp') {
      onCompleteStep('bio-dna-3', true);
    }
  };

  const handleReset = () => {
    setMode('dna');
    setLeftStrand(DEFAULT_LEFT_STRAND);
    setRightStrand(DEFAULT_RIGHT_STRAND);
    setHelixTwist(35);
    setAutoPair(false);
    setParent1('Pp');
    setParent2('Pp');
    setOffspring(['PP', 'Pp', 'Pp', 'pp', 'Pp', 'PP', 'pp', 'Pp', 'PP', 'Pp', 'pp', 'Pp']);
  };

  const steps: GuidedStep[] = [
    {
      id: 'bio-dna-1',
      instruction: 'Change a DNA base on Strand A to test a mismatch',
      hint: 'Click any letter on the left DNA strand (or click "Create Mismatch") to see how DNA reacts when bases do not match.',
      completed: Boolean(completedSteps['bio-dna-1']),
    },
    {
      id: 'bio-dna-2',
      instruction: 'Repair Strand B using A–T and C–G pairing rules',
      hint: 'Click the mismatched letter on Strand B until all 6 base pairs connect cleanly.',
      completed: Boolean(completedSteps['bio-dna-2']),
    },
    {
      id: 'bio-dna-3',
      instruction: 'Switch to Trait Inheritance and grow Pp × Pp offspring',
      hint: 'Notice how two purple-flowered Pp parents can still produce white (pp) offspring about 25% of the time.',
      completed: Boolean(completedSteps['bio-dna-3']),
    },
  ];

  return (
    <LabLayout
      areaLabel="Biology"
      topicLabel="DNA Structure & Inheritance"
      title="DNA Base Pairing & Trait Inheritance"
      explanation="DNA stores instructions for living things using four chemical letters (A, T, C, and G) that pair together like puzzle pieces. These genes are passed from parents to offspring in predictable patterns."
      keyIdea={
        mode === 'dna'
          ? 'Adenine (A) always pairs with Thymine (T) using 2 bonds, and Cytosine (C) always pairs with Guanine (G) using 3 bonds. This rule lets cells copy DNA accurately.'
          : 'A dominant allele (P) hides a recessive allele (p) whenever both are present (Pp). A white flower only appears when an offspring inherits two recessive alleles (pp).'
      }
      onReset={handleReset}
      steps={steps}
      onToggleStep={(id) => onCompleteStep(id, !completedSteps[id])}
      accentColor="teal"
      stage={
        <div className="p-5 sm:p-6 space-y-6">
          {/* Interactive Mode Switcher inside Stage */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="inline-flex rounded-lg bg-slate-100 p-1" role="tablist" aria-label="DNA and Inheritance activities">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'dna'}
                onClick={() => setMode('dna')}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'dna'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                1. DNA Structure
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'inheritance'}
                onClick={() => setMode('inheritance')}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'inheritance'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                2. Trait Inheritance
              </button>
            </div>

            {mode === 'dna' ? (
              <div className="flex items-center gap-2 text-sm font-medium">
                {allMatched ? (
                  <span className="inline-flex items-center gap-1.5 text-teal-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    All 6 base pairs valid
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    {6 - validPairsCount} mismatch{6 - validPairsCount > 1 ? 'es' : ''} found
                  </span>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-600 font-mono tabular-nums">
                Expected Purple: <strong className="text-slate-900">{expectedPurplePercent}%</strong>
              </p>
            )}
          </div>

          {mode === 'dna' ? (
            <div className="space-y-5">
              <p className="text-sm text-slate-600">
                Click any colored base letter on <strong>Strand A</strong> or <strong>Strand B</strong> to change it. Match{' '}
                <strong className="text-teal-800">A with T</strong> and{' '}
                <strong className="text-blue-800">C with G</strong> to hold the ladder together.
              </p>

              {/* Interactive DNA Ladder / Helix Visual */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 sm:p-6 overflow-x-auto">
                <div className="min-w-[440px] max-w-[600px] mx-auto space-y-3">
                  <div className="grid grid-cols-3 text-xs font-semibold text-slate-500 px-2">
                    <span>Strand A (Template)</span>
                    <span className="text-center">Hydrogen Bonds</span>
                    <span className="text-right">Strand B (Complement)</span>
                  </div>

                  {leftStrand.map((leftBase, idx) => {
                    const rightBase = rightStrand[idx];
                    const matched = pairStatuses[idx];
                    const leftMeta = BASE_INFO[leftBase];
                    const rightMeta = BASE_INFO[rightBase];
                    const twistOffset = Math.sin((idx / 5) * Math.PI * 1.4) * (helixTwist * 0.45);
                    const bondCount = leftMeta.bonds;

                    return (
                      <div
                        key={idx}
                        className="relative flex items-center justify-between gap-2 py-1.5 transition-transform duration-200"
                        style={{ transform: `translateX(${twistOffset}px)` }}
                      >
                        {/* Sugar-phosphate backbone node Left */}
                        <div className="flex items-center gap-2.5 flex-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full bg-slate-700 shrink-0"
                            title="Sugar-phosphate backbone"
                          />
                          <button
                            type="button"
                            onClick={() => handleCycleLeft(idx)}
                            className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border-2 font-mono font-bold text-sm flex items-center justify-between transition-transform active:scale-[0.98] cursor-pointer"
                            style={{
                              backgroundColor: leftMeta.colorBg,
                              borderColor: leftMeta.colorBorder,
                              color: leftMeta.colorText,
                            }}
                            aria-label={`Strand A position ${idx + 1}: ${leftMeta.name} (${leftBase}). Click to change.`}
                          >
                            <span>{leftBase}</span>
                            <span className="font-sans text-xs font-medium opacity-85">
                              {leftMeta.name}
                            </span>
                          </button>
                        </div>

                        {/* Hydrogen bond connector */}
                        <div className="w-24 shrink-0 flex flex-col items-center justify-center">
                          {matched ? (
                            <>
                              <div className="w-full flex flex-col gap-1 px-1">
                                {Array.from({ length: bondCount }).map((_, bIdx) => (
                                  <div
                                    key={bIdx}
                                    className="h-0.5 w-full border-t-2 border-dashed border-teal-600"
                                  />
                                ))}
                              </div>
                              <span className="text-[11px] font-mono text-teal-700 mt-1">
                                {bondCount} bonds
                              </span>
                            </>
                          ) : (
                            <div className="flex flex-col items-center text-amber-700">
                              <span className="text-xs font-semibold">Mismatch</span>
                              <span className="text-[11px] font-mono">
                                Needs {COMPLEMENT[leftBase]}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Right Base + Backbone */}
                        <div className="flex items-center gap-2.5 flex-1">
                          <button
                            type="button"
                            onClick={() => handleCycleRight(idx)}
                            className={`flex-1 min-h-[44px] px-3 py-2 rounded-lg border-2 font-mono font-bold text-sm flex items-center justify-between transition-transform active:scale-[0.98] cursor-pointer ${
                              !matched ? 'ring-2 ring-amber-500 ring-offset-1' : ''
                            }`}
                            style={{
                              backgroundColor: rightMeta.colorBg,
                              borderColor: rightMeta.colorBorder,
                              color: rightMeta.colorText,
                            }}
                            aria-label={`Strand B position ${idx + 1}: ${rightMeta.name} (${rightBase}). Click to change.`}
                          >
                            <span className="font-sans text-xs font-medium opacity-85">
                              {rightMeta.name}
                            </span>
                            <span>{rightBase}</span>
                          </button>
                          <span
                            className="h-3.5 w-3.5 rounded-full bg-slate-700 shrink-0"
                            title="Sugar-phosphate backbone"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Base-pair color legend */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 pt-1">
                <span>
                  <strong className="font-mono text-teal-800">A</strong> Adenine pairs with{' '}
                  <strong className="font-mono text-amber-800">T</strong> Thymine
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>
                  <strong className="font-mono text-blue-800">C</strong> Cytosine pairs with{' '}
                  <strong className="font-mono text-pink-800">G</strong> Guanine
                </span>
              </div>
            </div>
          ) : (
            /* Trait Inheritance Mode: Punnett Square + Simulated Offspring Garden */
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Punnett Square */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Punnett Square Prediction
                  </h4>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="grid grid-cols-3 gap-2 text-center items-center">
                      <div className="text-xs font-medium text-slate-500">
                        P1 \ P2
                      </div>
                      <div className="font-mono font-bold text-sm text-slate-800 py-1">
                        {parent2[0]}
                      </div>
                      <div className="font-mono font-bold text-sm text-slate-800 py-1">
                        {parent2[1]}
                      </div>

                      {[0, 1].map((row) => (
                        <React.Fragment key={row}>
                          <div className="font-mono font-bold text-sm text-slate-800">
                            {parent1[row]}
                          </div>
                          {[0, 1].map((col) => {
                            const g = punnettGrid[row][col];
                            const isPurple = g.includes('P');
                            return (
                              <div
                                key={col}
                                className="rounded-lg bg-white border border-slate-200 p-2.5 flex flex-col items-center gap-1"
                              >
                                <FlowerIcon isPurple={isPurple} size={30} />
                                <span className="font-mono text-sm font-bold text-slate-900">
                                  {g}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {isPurple ? 'Purple' : 'White'}
                                </span>
                              </div>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Simulated Offspring Garden */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-900">
                      Simulated Garden (12 Offspring)
                    </h4>
                    <span className="text-xs font-mono text-slate-600 tabular-nums">
                      {actualPurpleCount} Purple · {12 - actualPurpleCount} White
                    </span>
                  </div>
                  <div className="rounded-xl bg-emerald-50/50 border border-slate-200 p-4">
                    <div className="grid grid-cols-4 gap-3">
                      {offspring.map((g, idx) => {
                        const isPurple = g.includes('P');
                        return (
                          <div
                            key={idx}
                            className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200/80 py-2 px-1"
                          >
                            <FlowerIcon isPurple={isPurple} size={28} />
                            <span className="mt-1 font-mono text-xs font-semibold text-slate-700">
                              {g}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleGrowOffspring}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer min-h-[44px]"
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                    Grow 12 New Offspring
                  </button>
                </div>
              </div>

              {/* Outcome Breakdown Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4 text-sm">
                <div>
                  <span className="block text-xs text-slate-500">Purple Flowers (PP or Pp)</span>
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {expectedPurplePercent}% expected
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">White Flowers (pp)</span>
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {100 - expectedPurplePercent}% expected
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-xs text-slate-500">Observed in Garden</span>
                  <span className="font-mono text-lg font-bold text-teal-800 tabular-nums">
                    {Math.round((actualPurpleCount / 12) * 100)}% purple
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      }
      controls={
        mode === 'dna' ? (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="dna-twist" className="font-medium text-slate-800">
                  Helix Curve View
                </label>
                <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  {helixTwist}°
                </span>
              </div>
              <input
                id="dna-twist"
                type="range"
                min={0}
                max={60}
                value={helixTwist}
                onChange={(e) => setHelixTwist(Number(e.target.value))}
                className="lab-slider"
              />
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Flat Ladder</span>
                <span>Twisted Helix</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <span className="block text-sm font-medium text-slate-800">
                  Auto-Pair Strand B
                </span>
                <span className="block text-xs text-slate-500">
                  Automatically match complementary bases
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoPair}
                onClick={() => setAutoPair((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  autoPair ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    autoPair ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleIntroduceMismatch}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[42px]"
              >
                Create Mismatch
              </button>
              <button
                type="button"
                onClick={handleFixAllPairs}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer min-h-[42px]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Repair Strand
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-slate-800">
                Parent 1 Genotype
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['PP', 'Pp', 'pp'] as Genotype[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleParentChange(1, g)}
                    className={`rounded-lg border px-3 py-2.5 text-center transition-colors cursor-pointer min-h-[44px] ${
                      parent1 === g
                        ? 'border-teal-700 bg-teal-50 text-teal-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-mono text-sm">{g}</span>
                    <span className="block text-[11px] font-normal text-slate-500">
                      {g === 'pp' ? 'White' : 'Purple'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-slate-800">
                Parent 2 Genotype
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['PP', 'Pp', 'pp'] as Genotype[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleParentChange(2, g)}
                    className={`rounded-lg border px-3 py-2.5 text-center transition-colors cursor-pointer min-h-[44px] ${
                      parent2 === g
                        ? 'border-teal-700 bg-teal-50 text-teal-900 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-mono text-sm">{g}</span>
                    <span className="block text-[11px] font-normal text-slate-500">
                      {g === 'pp' ? 'White' : 'Purple'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
              <strong>P</strong> = dominant purple flower allele.{' '}
              <strong>p</strong> = recessive white flower allele. Each parent passes one allele randomly to every offspring.
            </p>
          </>
        )
      }
    />
  );
}
