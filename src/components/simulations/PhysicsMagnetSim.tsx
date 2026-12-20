import React, { useEffect, useRef, useState } from 'react';
import { Compass, RefreshCw } from 'lucide-react';
import { LabLayout } from '../LabLayout';
import { GuidedStep } from '../../types/lab';

interface MagnetState {
  x: number;
  y: number;
  angleDeg: number;
  flipped: boolean;
}

interface Props {
  completedSteps: Record<string, boolean>;
  onCompleteStep: (stepId: string, done?: boolean) => void;
}

const CANVAS_W = 640;
const CANVAS_H = 360;
const HALF_LEN = 46; // half length of bar magnet

function computeFieldAt(
  px: number,
  py: number,
  magnets: { x: number; y: number; angleRad: number; strength: number }[]
): { bx: number; by: number; mag: number } {
  let bx = 0;
  let by = 0;

  for (const m of magnets) {
    const dxPole = Math.cos(m.angleRad) * (HALF_LEN * 0.78);
    const dyPole = Math.sin(m.angleRad) * (HALF_LEN * 0.78);

    // North pole (+q) emits field lines, South pole (-q) absorbs field lines
    const nx = m.x + dxPole;
    const ny = m.y + dyPole;
    const sx = m.x - dxPole;
    const sy = m.y - dyPole;

    const rnx = px - nx;
    const rny = py - ny;
    const rn2 = rnx * rnx + rny * rny + 360;
    const rn3 = Math.pow(rn2, 1.5);

    const rsx = px - sx;
    const rsy = py - sy;
    const rs2 = rsx * rsx + rsy * rsy + 360;
    const rs3 = Math.pow(rs2, 1.5);

    const k = m.strength * 5500;
    bx += k * (rnx / rn3 - rsx / rs3);
    by += k * (rny / rn3 - rsy / rs3);
  }

  return { bx, by, mag: Math.hypot(bx, by) };
}

export function PhysicsMagnetSim({ completedSteps, onCompleteStep }: Props) {
  const [strength, setStrength] = useState<number>(80); // 25..100
  const [rotation, setRotation] = useState<number>(0); // 0..360
  const [showFieldLines, setShowFieldLines] = useState<boolean>(true);
  const [showCompassGrid, setShowCompassGrid] = useState<boolean>(true);
  const [secondMagnetMode, setSecondMagnetMode] = useState<'off' | 'attract' | 'repel'>('off');

  const [mag1, setMag1] = useState<MagnetState>({ x: 260, y: 180, angleDeg: 0, flipped: false });
  const [mag2, setMag2] = useState<MagnetState>({ x: 455, y: 180, angleDeg: 0, flipped: false });
  const [probe, setProbe] = useState<{ x: number; y: number }>({ x: 320, y: 78 });
  const [probeReading, setProbeReading] = useState<{ mT: number; angleDeg: number }>({
    mT: 12.4,
    angleDeg: 180,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<'mag1' | 'mag2' | 'probe' | null>(null);

  // Sync rotation slider to Magnet 1
  const activeMagnets = React.useMemo(() => {
    const list = [
      {
        x: mag1.x,
        y: mag1.y,
        angleRad: ((rotation + (mag1.flipped ? 180 : 0)) * Math.PI) / 180,
        strength: strength / 100,
      },
    ];
    if (secondMagnetMode !== 'off') {
      // Attract: same orientation N facing S (so N of mag1 is on right, S of mag2 on left -> 0 deg)
      // Repel: opposite orientation (180 deg so N faces N!)
      const angle2 = secondMagnetMode === 'attract' ? 0 : 180;
      list.push({
        x: mag2.x,
        y: mag2.y,
        angleRad: (angle2 * Math.PI) / 180,
        strength: strength / 100,
      });
    }
    return list;
  }, [mag1, mag2, rotation, strength, secondMagnetMode]);

  // Update compass probe numeric readout
  useEffect(() => {
    const f = computeFieldAt(probe.x, probe.y, activeMagnets);
    const mT = Math.min(99.9, +(f.mag * 38).toFixed(1));
    const deg = ((Math.round((Math.atan2(f.by, f.bx) * 180) / Math.PI) % 360) + 360) % 360;
    setProbeReading({ mT, angleDeg: deg });
  }, [probe, activeMagnets]);

  // Guided challenge checks
  useEffect(() => {
    if (Math.hypot(probe.x - 320, probe.y - 78) > 45) {
      onCompleteStep('phys-mag-1', true);
    }
    if (secondMagnetMode === 'attract') {
      onCompleteStep('phys-mag-2', true);
    }
    if (secondMagnetMode === 'repel') {
      onCompleteStep('phys-mag-3', true);
    }
  }, [probe, secondMagnetMode, onCompleteStep]);

  // Render magnetic field lines, compass grid, bar magnets, force indicators & draggable compass
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle lab grid dots
    ctx.fillStyle = '#E2E8F0';
    for (let x = 20; x < CANVAS_W; x += 28) {
      for (let y = 20; y < CANVAS_H; y += 28) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // 1. Compass needle grid
    if (showCompassGrid) {
      const cols = 13;
      const rows = 7;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = 36 + (c * (CANVAS_W - 72)) / (cols - 1);
          const y = 34 + (r * (CANVAS_H - 68)) / (rows - 1);
          const f = computeFieldAt(x, y, activeMagnets);
          const angle = Math.atan2(f.by, f.bx);
          const opacity = Math.max(0.25, Math.min(0.95, f.mag * 3.5));

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.globalAlpha = opacity;

          // Red North-pointing half
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(0, -2.6);
          ctx.lineTo(0, 2.6);
          ctx.closePath();
          ctx.fillStyle = '#DC2626';
          ctx.fill();

          // Slate South half
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(0, -2.6);
          ctx.lineTo(0, 2.6);
          ctx.closePath();
          ctx.fillStyle = '#64748B';
          ctx.fill();

          ctx.restore();
        }
      }
    }

    // 2. Smooth traced magnetic field lines
    if (showFieldLines) {
      ctx.save();
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.36)';
      ctx.lineWidth = 1.6;

      for (const m of activeMagnets) {
        const dxPole = Math.cos(m.angleRad) * (HALF_LEN * 0.78);
        const dyPole = Math.sin(m.angleRad) * (HALF_LEN * 0.78);
        const nx = m.x + dxPole;
        const ny = m.y + dyPole;

        const seedCount = 10;
        for (let s = 0; s < seedCount; s++) {
          const startAngle = m.angleRad + ((s - (seedCount - 1) / 2) / seedCount) * Math.PI * 1.55;
          let cx = nx + Math.cos(startAngle) * 14;
          let cy = ny + Math.sin(startAngle) * 14;

          ctx.beginPath();
          ctx.moveTo(cx, cy);

          for (let step = 0; step < 95; step++) {
            const f = computeFieldAt(cx, cy, activeMagnets);
            if (f.mag < 0.0005) break;
            cx += (f.bx / f.mag) * 6;
            cy += (f.by / f.mag) * 6;
            ctx.lineTo(cx, cy);

            // Stop if near any South pole or out of bounds
            let hitSouth = false;
            for (const om of activeMagnets) {
              const sx = om.x - Math.cos(om.angleRad) * (HALF_LEN * 0.78);
              const sy = om.y - Math.sin(om.angleRad) * (HALF_LEN * 0.78);
              if (Math.hypot(cx - sx, cy - sy) < 12) {
                hitSouth = true;
                break;
              }
            }
            if (hitSouth || cx < -20 || cx > CANVAS_W + 20 || cy < -20 || cy > CANVAS_H + 20) {
              break;
            }
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. Draw attraction / repulsion force arrows when 2nd magnet is on
    if (secondMagnetMode !== 'off' && activeMagnets.length === 2) {
      const m1 = activeMagnets[0];
      const m2 = activeMagnets[1];
      const midX = (m1.x + m2.x) / 2;
      const midY = (m1.y + m2.y) / 2;
      const isAttract = secondMagnetMode === 'attract';

      ctx.save();
      ctx.strokeStyle = isAttract ? '#047857' : '#DC2626';
      ctx.fillStyle = isAttract ? '#047857' : '#DC2626';
      ctx.lineWidth = 2.5;
      ctx.font = '700 12px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isAttract ? '→ Attracting ←' : '← Repelling →', midX, midY - 34);
      ctx.restore();
    }

    // 4. Draw Bar Magnets
    for (let idx = 0; idx < activeMagnets.length; idx++) {
      const m = activeMagnets[idx];
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angleRad);

      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.roundRect(-HALF_LEN + 2, -16 + 3, HALF_LEN * 2, 32, 6);
      ctx.fill();

      // South Half (Left, Cobalt Blue)
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.roundRect(-HALF_LEN, -16, HALF_LEN, 32, [6, 0, 0, 6]);
      ctx.fill();

      // North Half (Right, Crimson Red)
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(0, -16, HALF_LEN, 32, [0, 6, 6, 0]);
      ctx.fill();

      // Crisp border
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-HALF_LEN, -16, HALF_LEN * 2, 32, 6);
      ctx.stroke();

      // Labels S and N
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px IBM Plex Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', -HALF_LEN / 2, 1);
      ctx.fillText('N', HALF_LEN / 2, 1);

      ctx.restore();
    }

    // 5. Draw Draggable Pocket Compass Probe
    const pf = computeFieldAt(probe.x, probe.y, activeMagnets);
    const pAngle = Math.atan2(pf.by, pf.bx);

    ctx.save();
    ctx.translate(probe.x, probe.y);

    // Outer casing
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();

    // Inner dial ticks
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Needle
    ctx.rotate(pAngle);
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fillStyle = '#DC2626';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.restore();
  }, [activeMagnets, probe, showFieldLines, showCompassGrid, secondMagnetMode]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (Math.hypot(pt.x - probe.x, pt.y - probe.y) <= 28) {
      draggingRef.current = 'probe';
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (secondMagnetMode !== 'off' && Math.hypot(pt.x - mag2.x, pt.y - mag2.y) <= 52) {
      draggingRef.current = 'mag2';
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (Math.hypot(pt.x - mag1.x, pt.y - mag1.y) <= 52) {
      draggingRef.current = 'mag1';
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const pt = getCanvasPoint(e);
    const cx = Math.max(46, Math.min(CANVAS_W - 46, pt.x));
    const cy = Math.max(36, Math.min(CANVAS_H - 36, pt.y));

    if (draggingRef.current === 'probe') {
      setProbe({ x: cx, y: cy });
    } else if (draggingRef.current === 'mag1') {
      setMag1((m) => ({ ...m, x: cx, y: cy }));
    } else if (draggingRef.current === 'mag2') {
      setMag2((m) => ({ ...m, x: cx, y: cy }));
    }
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const handleReset = () => {
    setStrength(80);
    setRotation(0);
    setShowFieldLines(true);
    setShowCompassGrid(true);
    setSecondMagnetMode('off');
    setMag1({ x: 260, y: 180, angleDeg: 0, flipped: false });
    setMag2({ x: 455, y: 180, angleDeg: 0, flipped: false });
    setProbe({ x: 320, y: 78 });
  };

  const steps: GuidedStep[] = [
    {
      id: 'phys-mag-1',
      instruction: 'Drag the white pocket compass around both poles of the magnet',
      hint: 'Watch the red needle point away from the North (N) pole and curve back into the South (S) pole.',
      completed: Boolean(completedSteps['phys-mag-1']),
    },
    {
      id: 'phys-mag-2',
      instruction: 'Turn on the Second Magnet in Attract (N–S) mode',
      hint: 'Opposite poles pull together—notice how the field lines connect straight across between N and S.',
      completed: Boolean(completedSteps['phys-mag-2']),
    },
    {
      id: 'phys-mag-3',
      instruction: 'Switch the Second Magnet to Repel (N–N) mode',
      hint: 'Like poles push apart—observe how the magnetic field lines bend away from each other in the middle.',
      completed: Boolean(completedSteps['phys-mag-3']),
    },
  ];

  return (
    <LabLayout
      areaLabel="Physics"
      topicLabel="Magnets & Magnetic Fields"
      title="Exploring Magnetic Fields & Forces"
      explanation="Magnets are surrounded by an invisible magnetic field that flows out of the North (N) pole and loops back into the South (S) pole. Use the compass and field lines to see how magnets push and pull across empty space."
      keyIdea="Opposite poles (North and South) attract each other with connecting field lines, while like poles (North and North) repel and push field lines apart. Magnetic fields are strongest closest to the poles."
      onReset={handleReset}
      steps={steps}
      onToggleStep={(id) => onCompleteStep(id, !completedSteps[id])}
      accentColor="cobalt"
      stage={
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              <strong>Drag</strong> the bar magnet(s) or the round <strong>pocket compass</strong> anywhere on the bench.
            </p>
            <div className="inline-flex items-center gap-3 text-xs font-mono text-slate-700 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-800">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Field at Compass: {probeReading.mT} mT
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>Needle: {probeReading.angleDeg}°</span>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 touch-none select-none">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-auto block cursor-grab active:cursor-grabbing"
              aria-label="Interactive magnetic field canvas with draggable bar magnets and compass probe"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-red-600" aria-hidden="true" />
                North Pole (N)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-blue-700" aria-hidden="true" />
                South Pole (S)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full border-2 border-slate-900 bg-white" aria-hidden="true" />
                Draggable Compass
              </span>
            </div>
            {secondMagnetMode !== 'off' && (
              <span
                className={`font-semibold ${
                  secondMagnetMode === 'attract' ? 'text-teal-700' : 'text-red-700'
                }`}
              >
                {secondMagnetMode === 'attract'
                  ? 'Opposite poles facing: Attraction'
                  : 'Like poles facing: Repulsion'}
              </span>
            )}
          </div>
        </div>
      }
      controls={
        <>
          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-800">Second Bar Magnet</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'attract', label: 'Attract (N–S)' },
                  { id: 'repel', label: 'Repel (N–N)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSecondMagnetMode(opt.id);
                    if (opt.id !== 'off') {
                      setRotation(0);
                      setMag1({ x: 205, y: 180, angleDeg: 0, flipped: false });
                      setMag2({ x: 435, y: 180, angleDeg: 0, flipped: false });
                    }
                  }}
                  className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[42px] ${
                    secondMagnetMode === opt.id
                      ? 'border-sky-700 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="mag-strength" className="font-medium text-slate-800">
                Magnet Strength
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {strength}%
              </span>
            </div>
            <input
              id="mag-strength"
              type="range"
              min={25}
              max={100}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
              className="lab-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="mag-rotate" className="font-medium text-slate-800">
                Rotate Main Magnet
              </label>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {rotation}°
              </span>
            </div>
            <input
              id="mag-rotate"
              type="range"
              min={0}
              max={360}
              value={rotation}
              onChange={(e) => setRotation(Number(e.target.value))}
              className="lab-slider"
            />
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 180) % 360)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer pt-1"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Flip Poles (180°)
            </button>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-800">Show Field Lines</span>
              <button
                type="button"
                role="switch"
                aria-checked={showFieldLines}
                onClick={() => setShowFieldLines((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  showFieldLines ? 'bg-sky-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    showFieldLines ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-800">Show Compass Grid</span>
              <button
                type="button"
                role="switch"
                aria-checked={showCompassGrid}
                onClick={() => setShowCompassGrid((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  showCompassGrid ? 'bg-sky-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    showCompassGrid ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </>
      }
    />
  );
}
