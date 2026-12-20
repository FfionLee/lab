import React, { useEffect, useState } from 'react';
import { AlertTriangle, Power, Zap } from 'lucide-react';
import { LabLayout } from '../LabLayout';
import { GuidedStep } from '../../types/lab';

interface Props {
  completedSteps: Record<string, boolean>;
  onCompleteStep: (stepId: string, done?: boolean) => void;
}

const BULB_RESISTANCE = 10; // Ohms per light bulb
const SAFE_MAX_CURRENT = 1.25; // Amps before safety breaker trips

export function PhysicsCircuitSim({ completedSteps, onCompleteStep }: Props) {
  const [voltage, setVoltage] = useState<number>(6.0); // 1.5V to 12.0V
  const [resistorOhms, setResistorOhms] = useState<number>(20); // 0..100 Ohms
  const [switchClosed, setSwitchClosed] = useState<boolean>(true);
  const [twoBulbs, setTwoBulbs] = useState<boolean>(false);
  const [flowOffset, setFlowOffset] = useState<number>(0);

  const totalResistance = resistorOhms + (twoBulbs ? BULB_RESISTANCE * 2 : BULB_RESISTANCE);
  const rawCurrent = switchClosed ? voltage / totalResistance : 0;
  const isOverloaded = switchClosed && rawCurrent > SAFE_MAX_CURRENT;
  const current = isOverloaded ? 0 : rawCurrent;
  const power = voltage * current;

  // Bulb brightness 0..1 (scales visually up to ~5W per bulb)
  const powerPerBulb = twoBulbs ? power / 2 : power;
  const brightness = Math.max(0, Math.min(1, powerPerBulb / 4.2));

  // Animate moving charge dots proportional to real electric current
  useEffect(() => {
    if (current <= 0.001) return;
    let animId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setFlowOffset((prev) => (prev + dt * current * 190) % 1000);
      animId = window.requestAnimationFrame(tick);
    };
    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, [current]);

  // Guided challenge detection
  useEffect(() => {
    if (switchClosed && !isOverloaded && voltage >= 9) {
      onCompleteStep('phys-cir-1', true);
    }
    if (switchClosed && resistorOhms >= 60) {
      onCompleteStep('phys-cir-2', true);
    }
    if (!switchClosed || twoBulbs) {
      if (!switchClosed) {
        onCompleteStep('phys-cir-3', true);
      }
    }
  }, [voltage, resistorOhms, switchClosed, twoBulbs, isOverloaded, onCompleteStep]);

  const handleReset = () => {
    setVoltage(6.0);
    setResistorOhms(20);
    setSwitchClosed(true);
    setTwoBulbs(false);
  };

  // Compute charge dot positions along the rectangular circuit loop (perimeter = 960px)
  // Loop corners: (90, 75) -> (550, 75) -> (550, 265) -> (90, 265) -> (90, 75)
  // Top: 460, Right: 190, Bottom: 460, Left: 190 => Total = 1300
  const PERIMETER = 1300;
  const chargeDots = Array.from({ length: 18 }).map((_, i) => {
    const d = ((i * (PERIMETER / 18) + flowOffset) % PERIMETER + PERIMETER) % PERIMETER;
    if (d < 460) return { x: 90 + d, y: 75 };
    if (d < 650) return { x: 550, y: 75 + (d - 460) };
    if (d < 1110) return { x: 550 - (d - 650), y: 265 };
    return { x: 90, y: 265 - (d - 1110) };
  });

  const renderBulb = (cx: number, cy: number, label: string) => {
    const glowRadius = 24 + brightness * 36;
    const glowOpacity = brightness * 0.65;
    const filamentColor =
      brightness > 0.05
        ? `rgb(255, ${Math.round(180 + brightness * 70)}, ${Math.round(40 + brightness * 140)})`
        : '#64748B';

    return (
      <g transform={`translate(${cx}, ${cy})`}>
        {brightness > 0.02 && (
          <circle
            cx="0"
            cy="-10"
            r={glowRadius}
            fill="url(#bulbGlow)"
            opacity={glowOpacity}
          />
        )}
        {/* Glass globe */}
        <circle
          cx="0"
          cy="-12"
          r="24"
          fill={brightness > 0.02 ? `rgba(254, 240, 138, ${0.22 + brightness * 0.65})` : '#FFFFFF'}
          stroke="#334155"
          strokeWidth="2"
        />
        {/* Filament */}
        <path
          d="M -8 6 L -6 -10 Q 0 -22 6 -10 L 8 6"
          fill="none"
          stroke={filamentColor}
          strokeWidth={brightness > 0.05 ? 3 : 2}
          strokeLinecap="round"
        />
        {/* Screw base */}
        <rect x="-10" y="6" width="20" height="12" rx="3" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
        <line x1="-9" y1="11" x2="9" y2="11" stroke="#475569" strokeWidth="1.2" />
        <text x="0" y="34" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="600">
          {label} ({BULB_RESISTANCE}Ω)
        </text>
      </g>
    );
  };

  const steps: GuidedStep[] = [
    {
      id: 'phys-cir-1',
      instruction: 'Increase Battery Voltage to 9V or higher and observe the bulb',
      hint: 'More voltage pushes charges faster through the wire, increasing current and brightness.',
      completed: Boolean(completedSteps['phys-cir-1']),
    },
    {
      id: 'phys-cir-2',
      instruction: 'Raise Resistance to 60Ω or higher to slow the current',
      hint: 'Higher resistance restricts the flow of electricity, making the bulb noticeably dimmer.',
      completed: Boolean(completedSteps['phys-cir-2']),
    },
    {
      id: 'phys-cir-3',
      instruction: 'Open the circuit switch to break the closed loop',
      hint: 'Click the switch directly on the wire (or toggle it in Controls)—current drops immediately to 0.00 A.',
      completed: Boolean(completedSteps['phys-cir-3']),
    },
  ];

  return (
    <LabLayout
      areaLabel="Physics"
      topicLabel="Electricity & Circuits"
      title="Electric Circuits & Ohm’s Law"
      explanation="Electricity only flows when charges have a complete closed loop from a power source back to the battery. Voltage (V) pushes the electric current (I), while Resistance (R) slows it down."
      keyIdea="Ohm’s Law states I = V ÷ R. Doubling the voltage doubles the current, while doubling the resistance cuts the current in half."
      onReset={handleReset}
      steps={steps}
      onToggleStep={(id) => onCompleteStep(id, !completedSteps[id])}
      accentColor="cobalt"
      stage={
        <div className="p-5 sm:p-6 space-y-5">
          {/* Overload Safe Notice (if triggered) */}
          {isOverloaded && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-950"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Safety Breaker Tripped (Too Much Current)</p>
                  <p className="text-xs text-amber-900 mt-0.5">
                    Current would exceed {SAFE_MAX_CURRENT} A because resistance is very low. Increase resistance or lower voltage to safely restore power.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResistorOhms(20)}
                className="rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900 cursor-pointer whitespace-nowrap"
              >
                Restore Safe Resistance
              </button>
            </div>
          )}

          {/* Interactive SVG Circuit Board */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <svg
              viewBox="0 0 640 330"
              className="w-full h-auto"
              role="img"
              aria-label={`Interactive electric circuit with ${voltage} volt battery, ${totalResistance} ohms total resistance, switch ${switchClosed ? 'closed' : 'open'}, and current of ${current.toFixed(2)} amps.`}
            >
              <defs>
                <radialGradient id="bulbGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FDE047" stopOpacity="1" />
                  <stop offset="55%" stopColor="#FACC15" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Main Copper Wire Loop */}
              <path
                d="M 90 75 L 550 75 L 550 265 L 90 265 Z"
                fill="none"
                stroke={switchClosed && !isOverloaded ? '#0F172A' : '#94A3B8'}
                strokeWidth="4.5"
                strokeLinejoin="round"
              />

              {/* Animated Electric Current Particles */}
              {switchClosed &&
                !isOverloaded &&
                chargeDots.map((dot, idx) => (
                  <circle
                    key={idx}
                    cx={dot.x}
                    cy={dot.y}
                    r="4.5"
                    fill="#0284C7"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                ))}

              {/* Battery on Left Vertical Wire */}
              <g transform="translate(90, 170)">
                <rect x="-26" y="-44" width="52" height="88" rx="8" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
                <rect x="-26" y="-44" width="52" height="22" rx="6" fill="#D97706" />
                <text x="0" y="-29" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
                  +
                </text>
                <text x="0" y="6" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  {voltage.toFixed(1)}V
                </text>
                <text x="0" y="34" textAnchor="middle" fill="#CBD5E1" fontSize="14" fontWeight="700">
                  −
                </text>
                <text x="-40" y="4" textAnchor="end" fill="#475569" fontSize="11" fontWeight="600">
                  Battery
                </text>
              </g>

              {/* Light Bulb(s) on Top Wire */}
              {twoBulbs ? (
                <>
                  {renderBulb(245, 75, 'Bulb 1')}
                  {renderBulb(395, 75, 'Bulb 2')}
                </>
              ) : (
                renderBulb(320, 75, 'Light Bulb')
              )}

              {/* Live Ammeter on Right Vertical Wire */}
              <g transform="translate(550, 170)">
                <circle cx="0" cy="0" r="30" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
                <text x="0" y="-7" textAnchor="middle" fill="#0369A1" fontSize="10" fontWeight="700">
                  AMMETER
                </text>
                <text x="0" y="10" textAnchor="middle" fill="#0F172A" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  {current.toFixed(2)}A
                </text>
              </g>

              {/* Variable Resistor on Bottom-Right */}
              <g transform="translate(390, 265)">
                <rect x="-46" y="-15" width="92" height="30" rx="6" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
                {/* Color bands */}
                <rect x="-26" y="-14" width="6" height="28" fill="#B45309" />
                <rect x="-12" y="-14" width="6" height="28" fill="#0F172A" />
                <rect x="2" y="-14" width="6" height="28" fill="#DC2626" />
                <text x="0" y="34" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                  Resistor: {resistorOhms} Ω
                </text>
              </g>

              {/* Interactive Clickable Knife Switch on Bottom-Left */}
              <g
                transform="translate(215, 265)"
                onClick={() => setSwitchClosed((s) => !s)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Toggle circuit switch. Currently ${switchClosed ? 'closed' : 'open'}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSwitchClosed((s) => !s);
                  }
                }}
              >
                {/* Gap mask over main wire */}
                <rect x="-32" y="-10" width="64" height="20" fill="#F8FAFC" />
                {/* Switch blade */}
                <line
                  x1="-26"
                  y1="0"
                  x2={switchClosed ? 26 : 18}
                  y2={switchClosed ? 0 : -26}
                  stroke={switchClosed ? '#047857' : '#DC2626'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                {/* Contact terminals */}
                <circle cx="-26" cy="0" r="6" fill="#0F172A" />
                <circle cx="26" cy="0" r="6" fill="#0F172A" />
                <text x="0" y="34" textAnchor="middle" fill={switchClosed ? '#047857' : '#DC2626'} fontSize="11" fontWeight="700">
                  Switch: {switchClosed ? 'Closed (ON)' : 'Open (OFF)'}
                </text>
              </g>
            </svg>
          </div>

          {/* Live Ohm's Law Equation + Live Meters */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
            <div className="sm:col-span-2 rounded-lg bg-slate-900 text-white px-4 py-3 flex flex-col justify-center">
              <span className="text-[11px] font-medium text-slate-300">
                Ohm’s Law in Action (Current = Voltage ÷ Total Resistance)
              </span>
              <p className="font-mono text-base font-bold mt-1 tabular-nums">
                {switchClosed && !isOverloaded
                  ? `${current.toFixed(2)} A = ${voltage.toFixed(1)} V ÷ ${totalResistance} Ω`
                  : `0.00 A (${isOverloaded ? 'Breaker Tripped' : 'Switch Open'})`}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-3">
              <span className="block text-xs text-slate-500">Total Resistance</span>
              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                {totalResistance} Ω
              </span>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-3">
              <span className="block text-xs text-slate-500">Electrical Power</span>
              <span className="font-mono text-lg font-bold text-sky-800 tabular-nums">
                {power.toFixed(2)} W
              </span>
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="cir-voltage" className="font-medium text-slate-800">
                Battery Voltage (V)
              </label>
              <span className="font-mono text-xs font-semibold text-amber-800 tabular-nums">
                {voltage.toFixed(1)} V
              </span>
            </div>
            <input
              id="cir-voltage"
              type="range"
              min={1.5}
              max={12}
              step={0.5}
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>1.5 V (AA Cell)</span>
              <span>6 V</span>
              <span>12 V</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="cir-resistance" className="font-medium text-slate-800">
                Added Resistor (R)
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {resistorOhms} Ω
              </span>
            </div>
            <input
              id="cir-resistance"
              type="range"
              min={0}
              max={100}
              step={5}
              value={resistorOhms}
              onChange={(e) => setResistorOhms(Number(e.target.value))}
              className="lab-slider"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>0 Ω (Low)</span>
              <span>50 Ω</span>
              <span>100 Ω (High)</span>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSwitchClosed((s) => !s)}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer min-h-[44px] ${
                switchClosed
                  ? 'bg-teal-700 text-white hover:bg-teal-800'
                  : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
              }`}
            >
              <Power className="h-4 w-4" aria-hidden="true" />
              Switch is {switchClosed ? 'Closed (ON)' : 'Open (OFF)'}
            </button>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-800">Circuit Setup</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTwoBulbs(false)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[42px] ${
                    !twoBulbs
                      ? 'border-sky-700 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  1 Light Bulb
                </button>
                <button
                  type="button"
                  onClick={() => setTwoBulbs(true)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[42px] ${
                    twoBulbs
                      ? 'border-sky-700 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  2 Bulbs in Series
                </button>
              </div>
            </div>
          </div>
        </>
      }
    />
  );
}
