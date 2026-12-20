import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, StepForward } from 'lucide-react';
import { LabLayout } from '../LabLayout';
import { GuidedStep } from '../../types/lab';

interface Moth {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  shade: number; // 0 = very light, 100 = very dark
  wingPhase: number;
  justCaught?: boolean;
}

interface GenerationRecord {
  generation: number;
  light: number;
  medium: number;
  dark: number;
}

interface Props {
  completedSteps: Record<string, boolean>;
  onCompleteStep: (stepId: string, done?: boolean) => void;
}

const POPULATION_SIZE = 30;
const CANVAS_W = 640;
const CANVAS_H = 310;

function createInitialMoths(): Moth[] {
  const moths: Moth[] = [];
  for (let i = 0; i < POPULATION_SIZE; i++) {
    // Even mix of light (0-33), medium (34-66), and dark (67-100)
    const bucket = i % 3;
    const shade =
      bucket === 0
        ? 10 + Math.random() * 20
        : bucket === 1
        ? 40 + Math.random() * 20
        : 70 + Math.random() * 22;
    moths.push({
      id: i,
      x: 40 + Math.random() * (CANVAS_W - 80),
      y: 35 + Math.random() * (CANVAS_H - 70),
      vx: (Math.random() - 0.5) * 1.1,
      vy: (Math.random() - 0.5) * 1.1,
      shade,
      wingPhase: Math.random() * Math.PI * 2,
    });
  }
  return moths;
}

function summarizeMoths(moths: Moth[], generation: number): GenerationRecord {
  let light = 0;
  let medium = 0;
  let dark = 0;
  for (const m of moths) {
    if (m.shade < 34) light++;
    else if (m.shade < 67) medium++;
    else dark++;
  }
  return { generation, light, medium, dark };
}

function shadeToRgb(shade: number): string {
  // 0 -> warm birch cream #F3EFE6 (243,239,230), 100 -> deep soot charcoal #27272A (39,39,42)
  const t = Math.max(0, Math.min(1, shade / 100));
  const r = Math.round(242 - t * 204);
  const g = Math.round(238 - t * 200);
  const b = Math.round(228 - t * 186);
  return `rgb(${r}, ${g}, ${b})`;
}

export function BiologyEvolutionSim({ completedSteps, onCompleteStep }: Props) {
  const [habitatShade, setHabitatShade] = useState<number>(20); // 0 = light bark, 100 = dark bark
  const [predatorLevel, setPredatorLevel] = useState<number>(60); // 20..100
  const [mutationRate, setMutationRate] = useState<number>(12); // 0..30
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [generation, setGeneration] = useState<number>(1);
  const [history, setHistory] = useState<GenerationRecord[]>(() => [
    { generation: 1, light: 10, medium: 10, dark: 10 },
  ]);

  const mothsRef = useRef<Moth[]>(createInitialMoths());
  const flashMarkersRef = useRef<{ x: number; y: number; alpha: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stepCounterRef = useRef<number>(0);
  const generationRef = useRef<number>(1);

  const habitatRef = useRef(habitatShade);
  habitatRef.current = habitatShade;
  const predatorRef = useRef(predatorLevel);
  predatorRef.current = predatorLevel;
  const mutationRef = useRef(mutationRate);
  mutationRef.current = mutationRate;

  const advanceGeneration = useCallback(() => {
    const current = mothsRef.current;
    const env = habitatRef.current;
    const pred = predatorRef.current;
    const mut = mutationRef.current;

    // Score each moth's visibility (contrast against habitat bark)
    const scored = current.map((m) => {
      const contrast = Math.abs(m.shade - env); // 0..100
      const risk = contrast * (pred / 70) + Math.random() * 18;
      return { moth: m, risk };
    });

    // Sort highest risk first — predators eat the most visible percentage
    scored.sort((a, b) => b.risk - a.risk);
    const eatCount = Math.max(4, Math.min(18, Math.round((pred / 100) * 16)));
    const caught = scored.slice(0, eatCount);
    const survivors = scored.slice(eatCount).map((s) => s.moth);

    // Record gentle catch flashes on the canvas
    flashMarkersRef.current = caught.map((c) => ({
      x: c.moth.x,
      y: c.moth.y,
      alpha: 0.9,
    }));

    // Survivors reproduce to refill population to 30 with heritable shade + variation
    const nextGen: Moth[] = [...survivors];
    let nextId = Date.now();
    while (nextGen.length < POPULATION_SIZE) {
      const parent = survivors[Math.floor(Math.random() * survivors.length)];
      const delta = (Math.random() - 0.5) * 2 * (6 + mut * 0.8);
      const childShade = Math.max(4, Math.min(96, parent.shade + delta));
      nextGen.push({
        id: nextId++,
        x: 35 + Math.random() * (CANVAS_W - 70),
        y: 35 + Math.random() * (CANVAS_H - 70),
        vx: (Math.random() - 0.5) * 1.1,
        vy: (Math.random() - 0.5) * 1.1,
        shade: childShade,
        wingPhase: Math.random() * Math.PI * 2,
      });
    }

    mothsRef.current = nextGen;
    const nextNum = generationRef.current + 1;
    generationRef.current = nextNum;
    const summary = summarizeMoths(nextGen, nextNum);
    setGeneration(nextNum);
    setHistory((h) => [...h.slice(-19), summary]);
  }, []);

  // Auto-check guided challenges safely after state commits
  useEffect(() => {
    const latestRec = history[history.length - 1];
    if (!latestRec) return;
    if (latestRec.generation >= 4) {
      onCompleteStep('bio-evo-1', true);
    }
    if (habitatShade >= 70 && latestRec.dark >= 18) {
      onCompleteStep('bio-evo-2', true);
    }
    if (habitatShade <= 30 && latestRec.light >= 18 && completedSteps['bio-evo-2']) {
      onCompleteStep('bio-evo-3', true);
    }
  }, [history, habitatShade, completedSteps, onCompleteStep]);

  // Auto-generation timer when Playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      advanceGeneration();
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying, advanceGeneration]);

  // Smooth Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const render = () => {
      stepCounterRef.current += 1;
      const env = habitatRef.current;

      // Draw tree bark habitat background
      ctx.fillStyle = shadeToRgb(env);
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle bark grain vertical texture lines
      const grainColor = env > 50 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
      ctx.strokeStyle = grainColor;
      ctx.lineWidth = 2;
      for (let x = 22; x < CANVAS_W; x += 38) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 8, CANVAS_H * 0.35, x - 8, CANVAS_H * 0.7, x + 3, CANVAS_H);
        ctx.stroke();
      }

      // Draw predator catch ripples
      flashMarkersRef.current = flashMarkersRef.current
        .map((f) => ({ ...f, alpha: f.alpha - 0.025 }))
        .filter((f) => f.alpha > 0.02);

      for (const f of flashMarkersRef.current) {
        ctx.save();
        ctx.strokeStyle = `rgba(220, 38, 38, ${f.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 12 + (1 - f.alpha) * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw moths
      for (const m of mothsRef.current) {
        m.x += m.vx;
        m.y += m.vy;
        m.wingPhase += 0.11;

        if (m.x < 24 || m.x > CANVAS_W - 24) m.vx *= -1;
        if (m.y < 24 || m.y > CANVAS_H - 24) m.vy *= -1;

        const wingSpread = 0.85 + Math.sin(m.wingPhase) * 0.15;
        const fill = shadeToRgb(m.shade);
        const outline = m.shade > 55 ? 'rgba(255,255,255,0.35)' : 'rgba(15,23,42,0.45)';

        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(Math.atan2(m.vy, m.vx) + Math.PI / 2);

        // Left & right wings
        ctx.fillStyle = fill;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 1.25;

        ctx.beginPath();
        ctx.ellipse(-7 * wingSpread, 1, 7.5 * wingSpread, 5, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(7 * wingSpread, 1, 7.5 * wingSpread, 5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Body
        ctx.fillStyle = m.shade > 50 ? '#18181B' : '#78716C';
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.3, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  const handleReset = () => {
    setIsPlaying(false);
    setHabitatShade(20);
    setPredatorLevel(60);
    setMutationRate(12);
    generationRef.current = 1;
    setGeneration(1);
    mothsRef.current = createInitialMoths();
    flashMarkersRef.current = [];
    setHistory([{ generation: 1, light: 10, medium: 10, dark: 10 }]);
  };

  const latest = history[history.length - 1];

  // Build SVG polylines for Population Shift Chart
  const chartW = 560;
  const chartH = 120;
  const buildPath = (key: 'light' | 'medium' | 'dark') => {
    if (history.length === 1) {
      const y = chartH - (history[0][key] / POPULATION_SIZE) * (chartH - 16) - 8;
      return `0,${y} ${chartW},${y}`;
    }
    return history
      .map((rec, idx) => {
        const x = (idx / Math.max(1, history.length - 1)) * chartW;
        const y = chartH - (rec[key] / POPULATION_SIZE) * (chartH - 16) - 8;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const steps: GuidedStep[] = [
    {
      id: 'bio-evo-1',
      instruction: 'Run at least 4 generations on light birch bark',
      hint: 'Click Play or Next Generation and watch which moths blend in and survive.',
      completed: Boolean(completedSteps['bio-evo-1']),
    },
    {
      id: 'bio-evo-2',
      instruction: 'Darken the habitat (70%+) until dark moths dominate',
      hint: 'Slide Habitat Bark Shade right to simulate soot-darkened trees, then run a few generations.',
      completed: Boolean(completedSteps['bio-evo-2']),
    },
    {
      id: 'bio-evo-3',
      instruction: 'Clean the forest back to light bark (30% or less) and watch recovery',
      hint: 'When the environment changes back, natural selection shifts the population toward light moths again.',
      completed: Boolean(completedSteps['bio-evo-3']),
    },
  ];

  return (
    <LabLayout
      areaLabel="Biology"
      topicLabel="Evolution & Natural Selection"
      title="Natural Selection in a Changing Habitat"
      explanation="Individuals in a population naturally vary in traits like wing color. Predators more easily spot organisms that stand out against their habitat, so camouflaged individuals survive and pass their traits to the next generation."
      keyIdea="Individual moths do not change their color during their lifetime—instead, the overall population shifts over generations because better-camouflaged individuals leave more offspring."
      onReset={handleReset}
      steps={steps}
      onToggleStep={(id) => onCompleteStep(id, !completedSteps[id])}
      accentColor="teal"
      stage={
        <div className="p-5 sm:p-6 space-y-5">
          {/* Top toolbar inside stage */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer min-h-[42px] ${
                  isPlaying
                    ? 'bg-slate-800 hover:bg-slate-900'
                    : 'bg-teal-700 hover:bg-teal-800'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Play Generations
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={advanceGeneration}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[42px]"
              >
                <StepForward className="h-4 w-4" aria-hidden="true" />
                Next Generation
              </button>
            </div>

            <div className="text-sm font-mono text-slate-700 tabular-nums">
              Generation <strong className="text-slate-900 text-base">{generation}</strong>
              <span className="mx-2 text-slate-300">·</span>
              Population <strong className="text-slate-900">{POPULATION_SIZE}</strong>
            </div>
          </div>

          {/* Interactive Woodland Canvas */}
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-auto block"
              aria-label={`Woodland habitat simulation showing ${latest.light} light moths, ${latest.medium} medium moths, and ${latest.dark} dark moths on ${habitatShade}% dark bark.`}
            />
          </div>

          {/* Population Counts + Trend Graph */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <h4 className="font-semibold text-slate-900">Population Over Time</h4>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
                  Light: {latest.light}
                </span>
                <span className="inline-flex items-center gap-1.5 text-teal-800 font-semibold">
                  <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" aria-hidden="true" />
                  Medium: {latest.medium}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-900 font-semibold">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-800" aria-hidden="true" />
                  Dark: {latest.dark}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-28 overflow-visible"
                role="img"
                aria-label="Line chart of light, medium, and dark moth counts across generations"
              >
                {/* Gridlines */}
                <line x1="0" y1="8" x2={chartW} y2="8" stroke="#E2E8F0" strokeDasharray="4 4" />
                <line
                  x1="0"
                  y1={chartH / 2}
                  x2={chartW}
                  y2={chartH / 2}
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <line
                  x1="0"
                  y1={chartH - 8}
                  x2={chartW}
                  y2={chartH - 8}
                  stroke="#CBD5E1"
                />

                <polyline
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  points={buildPath('light')}
                />
                <polyline
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  points={buildPath('medium')}
                />
                <polyline
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  points={buildPath('dark')}
                />
              </svg>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
                <span>Gen {history[0]?.generation ?? 1}</span>
                <span>Current: Gen {generation}</span>
              </div>
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="evo-habitat" className="font-medium text-slate-800">
                Habitat Bark Shade
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {habitatShade}% Dark
              </span>
            </div>
            <input
              id="evo-habitat"
              type="range"
              min={0}
              max={100}
              value={habitatShade}
              onChange={(e) => setHabitatShade(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Light Birch</span>
              <span>Medium Oak</span>
              <span>Sooty Dark</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="evo-predators" className="font-medium text-slate-800">
                Predator Pressure
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {predatorLevel < 40 ? 'Low' : predatorLevel < 75 ? 'Medium' : 'High'} ({predatorLevel}%)
              </span>
            </div>
            <input
              id="evo-predators"
              type="range"
              min={20}
              max={100}
              value={predatorLevel}
              onChange={(e) => setPredatorLevel(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Few Birds</span>
              <span>Many Birds</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="evo-mutation" className="font-medium text-slate-800">
                Trait Variation
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {mutationRate}%
              </span>
            </div>
            <input
              id="evo-mutation"
              type="range"
              min={0}
              max={30}
              value={mutationRate}
              onChange={(e) => setMutationRate(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Identical Copies</span>
              <span>High Variety</span>
            </div>
          </div>
        </>
      }
    />
  );
}
