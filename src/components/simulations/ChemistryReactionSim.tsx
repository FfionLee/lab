import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Pause, Play, Sparkles } from 'lucide-react';
import { LabLayout } from '../LabLayout';
import { GuidedStep } from '../../types/lab';

type ReactionKey = 'water' | 'vinegar' | 'rust';

interface ReactionSpec {
  id: ReactionKey;
  name: string;
  equation: string;
  description: string;
  reactantALabel: string;
  reactantBLabel: string;
  productLabel: string;
  colorA: string;
  colorB: string;
  colorProduct: string;
  activationTemp: number; // temperature threshold where reactions start readily without catalyst
  risesAsGas?: boolean;
  atomSummary: (batches: number) => string;
}

const REACTIONS: Record<ReactionKey, ReactionSpec> = {
  water: {
    id: 'water',
    name: 'Making Water',
    equation: '2 H₂ + O₂ → 2 H₂O',
    description:
      'Hydrogen gas and oxygen gas collide with enough energy to form liquid water droplets and release warmth.',
    reactantALabel: 'Hydrogen (H₂)',
    reactantBLabel: 'Oxygen (O₂)',
    productLabel: 'Water (H₂O)',
    colorA: '#0284C7',
    colorB: '#DC2626',
    colorProduct: '#0D9488',
    activationTemp: 55,
    atomSummary: (b) => `${b * 4} H atoms + ${b * 2} O atoms (conserved!)`,
  },
  vinegar: {
    id: 'vinegar',
    name: 'Baking Soda & Vinegar',
    equation: 'Baking Soda + Vinegar → CO₂ Gas + Water + Salt',
    description:
      'An acid-base reaction that fizzes rapidly even at room temperature, releasing carbon dioxide (CO₂) gas bubbles.',
    reactantALabel: 'Baking Soda',
    reactantBLabel: 'Vinegar Acid',
    productLabel: 'CO₂ Bubble',
    colorA: '#475569',
    colorB: '#D97706',
    colorProduct: '#0EA5E9',
    activationTemp: 20,
    risesAsGas: true,
    atomSummary: (b) => `${b * 2} reactant pairs → ${b * 2} CO₂ + salt/water units`,
  },
  rust: {
    id: 'rust',
    name: 'Rusting Iron',
    equation: '4 Fe + 3 O₂ → 2 Fe₂O₃',
    description:
      'Oxygen slowly reacts with shiny silver iron atoms to form reddish-brown iron oxide (rust).',
    reactantALabel: 'Iron (Fe)',
    reactantBLabel: 'Oxygen (O₂)',
    productLabel: 'Iron Oxide (Rust)',
    colorA: '#64748B',
    colorB: '#DC2626',
    colorProduct: '#B45309',
    activationTemp: 45,
    atomSummary: (b) => `${b * 4} Fe atoms + ${b * 6} O atoms (conserved!)`,
  },
};

interface Particle {
  id: number;
  kind: 'A' | 'B' | 'P';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  flash: number;
}

interface Props {
  completedSteps: Record<string, boolean>;
  onCompleteStep: (stepId: string, done?: boolean) => void;
}

const CANVAS_W = 620;
const CANVAS_H = 300;

function createParticles(batches: number): Particle[] {
  const list: Particle[] = [];
  let id = 1;
  // Create equal pairs of Reactant A and Reactant B
  for (let i = 0; i < batches * 2; i++) {
    list.push({
      id: id++,
      kind: 'A',
      x: 45 + Math.random() * (CANVAS_W - 90),
      y: 45 + Math.random() * (CANVAS_H - 90),
      vx: (Math.random() - 0.5) * 2.2,
      vy: (Math.random() - 0.5) * 2.2,
      radius: 10,
      flash: 0,
    });
    list.push({
      id: id++,
      kind: 'B',
      x: 45 + Math.random() * (CANVAS_W - 90),
      y: 45 + Math.random() * (CANVAS_H - 90),
      vx: (Math.random() - 0.5) * 2.2,
      vy: (Math.random() - 0.5) * 2.2,
      radius: 11,
      flash: 0,
    });
  }
  return list;
}

export function ChemistryReactionSim({ completedSteps, onCompleteStep }: Props) {
  const [reactionKey, setReactionKey] = useState<ReactionKey>('water');
  const [temperature, setTemperature] = useState<number>(30); // 15..100 C
  const [batches, setBatches] = useState<number>(6); // 4..10 pairs
  const [catalyst, setCatalyst] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [productCount, setProductCount] = useState<number>(0);

  const particlesRef = useRef<Particle[]>(createParticles(6));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const spec = REACTIONS[reactionKey];
  const totalPossibleProducts = batches * 2;

  const tempRef = useRef(temperature);
  tempRef.current = temperature;
  const catalystRef = useRef(catalyst);
  catalystRef.current = catalyst;
  const runningRef = useRef(isRunning);
  runningRef.current = isRunning;
  const specRef = useRef(spec);
  specRef.current = spec;

  const resetFlask = useCallback(
    (nextBatches = batches) => {
      particlesRef.current = createParticles(nextBatches);
      setProductCount(0);
      setIsRunning(true);
    },
    [batches]
  );

  const handleSelectReaction = (key: ReactionKey) => {
    setReactionKey(key);
    particlesRef.current = createParticles(batches);
    setProductCount(0);
    setIsRunning(true);
    if (key !== 'water') {
      onCompleteStep('chem-rxn-3', true);
    }
  };

  const handleReset = () => {
    setReactionKey('water');
    setTemperature(30);
    setBatches(6);
    setCatalyst(false);
    setProductCount(0);
    particlesRef.current = createParticles(6);
    setIsRunning(true);
  };

  // Check guided milestones
  useEffect(() => {
    if (temperature >= 65 && productCount >= 4) {
      onCompleteStep('chem-rxn-1', true);
    }
    if (catalyst && productCount >= 2) {
      onCompleteStep('chem-rxn-2', true);
    }
  }, [temperature, catalyst, productCount, onCompleteStep]);

  // Physics & collision loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const render = () => {
      const currentSpec = specRef.current;
      const temp = tempRef.current;
      const hasCatalyst = catalystRef.current;
      const speedScale = 0.45 + (temp / 100) * 1.9;
      const effectiveThreshold = hasCatalyst
        ? Math.max(15, currentSpec.activationTemp - 28)
        : currentSpec.activationTemp;

      // Clear beaker background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle beaker measurement ticks on left side
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      for (let y = 60; y < CANVAS_H; y += 50) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(28, y);
        ctx.stroke();
      }

      // If catalyst is active, show subtle golden catalyst surface strip at the bottom
      if (hasCatalyst) {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
        ctx.fillRect(0, CANVAS_H - 18, CANVAS_W, 18);
        ctx.fillStyle = '#92400E';
        ctx.font = '600 11px Plus Jakarta Sans, sans-serif';
        ctx.fillText('Catalyst Active — Lower Activation Energy', 16, CANVAS_H - 5);
      }

      const list = particlesRef.current;

      if (runningRef.current) {
        // Move particles
        for (const p of list) {
          if (p.flash > 0) p.flash = Math.max(0, p.flash - 0.04);

          if (p.kind === 'P' && currentSpec.risesAsGas) {
            p.x += p.vx * 0.6;
            p.y -= 0.9 + Math.random() * 0.4;
            if (p.y < 24) {
              p.y = 24;
              p.vx *= 0.95;
            }
          } else {
            p.x += p.vx * speedScale;
            p.y += p.vy * speedScale;
          }

          if (p.x < p.radius + 10) {
            p.x = p.radius + 10;
            p.vx = Math.abs(p.vx);
          } else if (p.x > CANVAS_W - p.radius - 10) {
            p.x = CANVAS_W - p.radius - 10;
            p.vx = -Math.abs(p.vx);
          }

          const bottomLimit = hasCatalyst ? CANVAS_H - 22 - p.radius : CANVAS_H - 10 - p.radius;
          if (p.y < p.radius + 10) {
            p.y = p.radius + 10;
            p.vy = Math.abs(p.vy);
          } else if (p.y > bottomLimit) {
            p.y = bottomLimit;
            p.vy = -Math.abs(p.vy);
          }
        }

        // Check collisions between Reactant A and Reactant B
        let newProducts = 0;
        const consumedIds = new Set<number>();

        for (let i = 0; i < list.length; i++) {
          const a = list[i];
          if (a.kind !== 'A' || consumedIds.has(a.id)) continue;

          for (let j = 0; j < list.length; j++) {
            const b = list[j];
            if (b.kind !== 'B' || consumedIds.has(b.id)) continue;

            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.hypot(dx, dy);

            if (dist < a.radius + b.radius + 4) {
              // Probability of successful reaction depends on temperature vs activation threshold
              const energyRatio = (temp - effectiveThreshold + 18) / 45;
              const chance = Math.max(0.02, Math.min(0.85, energyRatio * 0.45));

              if (temp >= effectiveThreshold - 8 && Math.random() < chance) {
                consumedIds.add(a.id);
                consumedIds.add(b.id);
                // Convert `a` into a Product molecule in place, remove `b`
                a.kind = 'P';
                a.radius = 13;
                a.flash = 1;
                a.vx = (a.vx + b.vx) * 0.45;
                a.vy = currentSpec.risesAsGas ? -1.4 : (a.vy + b.vy) * 0.45;
                newProducts++;
                break;
              } else {
                // Elastic bounce (collision did not have enough energy to react)
                const tmpVx = a.vx;
                const tmpVy = a.vy;
                a.vx = b.vx;
                a.vy = b.vy;
                b.vx = tmpVx;
                b.vy = tmpVy;
              }
            }
          }
        }

        if (newProducts > 0) {
          particlesRef.current = list.filter((p) => !(p.kind === 'B' && consumedIds.has(p.id)));
          const totalP = particlesRef.current.filter((p) => p.kind === 'P').length;
          setProductCount(totalP);
        }
      }

      // Draw all particles
      for (const p of particlesRef.current) {
        ctx.save();
        ctx.translate(p.x, p.y);

        if (p.flash > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, p.radius + 10 * p.flash, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(245, 158, 11, ${p.flash})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        if (p.kind === 'A') {
          ctx.fillStyle = currentSpec.colorA;
          ctx.beginPath();
          ctx.arc(-4, 0, p.radius * 0.72, 0, Math.PI * 2);
          ctx.arc(4, 0, p.radius * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (p.kind === 'B') {
          ctx.fillStyle = currentSpec.colorB;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          // Product molecule (bonded composite shape)
          ctx.fillStyle = currentSpec.colorProduct;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = currentSpec.colorA;
          ctx.beginPath();
          ctx.arc(-8, -6, 4.5, 0, Math.PI * 2);
          ctx.arc(8, -6, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, []);

  const progressPct = Math.round((productCount / Math.max(1, totalPossibleProducts)) * 100);
  const reactantsLeft = totalPossibleProducts - productCount;

  const steps: GuidedStep[] = [
    {
      id: 'chem-rxn-1',
      instruction: 'Raise temperature above 65°C to speed up Making Water',
      hint: 'Higher temperature gives molecules more energy so more collisions turn into water.',
      completed: Boolean(completedSteps['chem-rxn-1']),
    },
    {
      id: 'chem-rxn-2',
      instruction: 'Turn on the Catalyst and refill the flask to test a lower temperature',
      hint: 'A catalyst lowers the energy needed for molecules to react, without being used up itself.',
      completed: Boolean(completedSteps['chem-rxn-2']),
    },
    {
      id: 'chem-rxn-3',
      instruction: 'Try a second reaction (Baking Soda & Vinegar or Rusting Iron)',
      hint: 'Notice how Baking Soda & Vinegar fizzes quickly even at cool room temperatures.',
      completed: Boolean(completedSteps['chem-rxn-3']),
    },
  ];

  return (
    <LabLayout
      areaLabel="Chemistry"
      topicLabel="Chemical Reactions"
      title="Molecular Collisions & Reactions"
      explanation="In a chemical reaction, reactant molecules collide hard enough to break old bonds and rearrange into completely new products. No atoms are created or destroyed—they simply reorganize."
      keyIdea="Raising the temperature makes molecules move faster and collide harder, while a catalyst provides an easier pathway so reactions succeed at lower temperatures."
      onReset={handleReset}
      steps={steps}
      onToggleStep={(id) => onCompleteStep(id, !completedSteps[id])}
      accentColor="amber"
      stage={
        <div className="p-5 sm:p-6 space-y-5">
          {/* Reaction Selector Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1 gap-1" role="tablist" aria-label="Choose a chemical reaction">
              {(Object.keys(REACTIONS) as ReactionKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={reactionKey === key}
                  onClick={() => handleSelectReaction(key)}
                  className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    reactionKey === key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {REACTIONS[key].name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[38px]"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Resume
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => resetFlask(batches)}
                className="rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer min-h-[38px] whitespace-nowrap"
              >
                Refill Flask
              </button>
            </div>
          </div>

          {/* Chemical Equation Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200/80 px-4 py-3">
            <div>
              <p className="font-mono text-sm sm:text-base font-bold text-slate-900">
                {spec.equation}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">{spec.description}</p>
            </div>
            <div className="text-right font-mono text-xs text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {temperature}°C
              </span>
            </div>
          </div>

          {/* Interactive Reaction Beaker Canvas */}
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-auto block"
              aria-label={`Chemical reaction beaker for ${spec.name}. ${progressPct}% complete at ${temperature} degrees Celsius.`}
            />
          </div>

          {/* Legend + Progress + Conservation of Mass */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: spec.colorA }}
                    aria-hidden="true"
                  />
                  {spec.reactantALabel}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: spec.colorB }}
                    aria-hidden="true"
                  />
                  {spec.reactantBLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: spec.colorProduct }}
                    aria-hidden="true"
                  />
                  {spec.productLabel}
                </span>
              </div>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {progressPct}% reacted
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                <span className="block text-slate-500">Reactant Pairs Left</span>
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {reactantsLeft}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                <span className="block text-slate-500">New Products Formed</span>
                <span className="font-mono text-sm font-bold text-amber-800 tabular-nums">
                  {productCount}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                <span className="block text-slate-500">Conservation of Mass</span>
                <span className="font-mono text-xs font-semibold text-teal-800">
                  {spec.atomSummary(batches)}
                </span>
              </div>
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="rxn-temp" className="font-medium text-slate-800">
                Temperature
              </label>
              <span className="font-mono text-xs font-semibold text-amber-800 tabular-nums">
                {temperature}°C
              </span>
            </div>
            <input
              id="rxn-temp"
              type="range"
              min={15}
              max={100}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Cool (15°C)</span>
              <span>Warm (55°C)</span>
              <span>Hot (100°C)</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="rxn-amount" className="font-medium text-slate-800">
                Reactant Concentration
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {batches * 2} pairs
              </span>
            </div>
            <input
              id="rxn-amount"
              type="range"
              min={4}
              max={10}
              value={batches}
              onChange={(e) => {
                const next = Number(e.target.value);
                setBatches(next);
                resetFlask(next);
              }}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Low (8)</span>
              <span>Medium (14)</span>
              <span>High (20)</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
                <Sparkles className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Add Catalyst
              </span>
              <span className="block text-xs text-slate-500">
                Lowers energy needed for collisions to react
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={catalyst}
              onClick={() => setCatalyst((c) => !c)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                catalyst ? 'bg-amber-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  catalyst ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </>
      }
    />
  );
}
