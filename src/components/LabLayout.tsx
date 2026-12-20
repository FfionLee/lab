import React from 'react';
import { Check, Lightbulb, RotateCcw } from 'lucide-react';
import { GuidedStep } from '../types/lab';

interface LabLayoutProps {
  areaLabel: string;
  topicLabel: string;
  title: string;
  explanation: string;
  keyIdea: string;
  onReset: () => void;
  steps: GuidedStep[];
  onToggleStep?: (stepId: string) => void;
  stage: React.ReactNode;
  controls: React.ReactNode;
  accentColor: 'teal' | 'amber' | 'cobalt';
}

const ACCENT_STYLES = {
  teal: {
    areaText: 'text-emerald-700',
    headerBg: 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border-emerald-200/80',
    topBar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    checkBg: 'bg-emerald-600 border-emerald-600 text-white',
    progressFill: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    calloutBg: 'bg-gradient-to-br from-emerald-50 to-teal-50/70 border-emerald-200',
    calloutTitle: 'text-emerald-900',
    calloutIcon: 'text-emerald-600',
    resetHover: 'hover:border-emerald-400 hover:bg-emerald-50/60 hover:text-emerald-900',
    sliderHex: '#059669',
  },
  amber: {
    areaText: 'text-amber-700',
    headerBg: 'bg-gradient-to-r from-amber-50 via-orange-50/60 to-white border-amber-200/80',
    topBar: 'bg-gradient-to-r from-amber-500 to-orange-500',
    checkBg: 'bg-amber-600 border-amber-600 text-white',
    progressFill: 'bg-gradient-to-r from-amber-500 to-orange-500',
    calloutBg: 'bg-gradient-to-br from-amber-50 to-orange-50/70 border-amber-200',
    calloutTitle: 'text-amber-950',
    calloutIcon: 'text-amber-600',
    resetHover: 'hover:border-amber-400 hover:bg-amber-50/60 hover:text-amber-950',
    sliderHex: '#d97706',
  },
  cobalt: {
    areaText: 'text-sky-700',
    headerBg: 'bg-gradient-to-r from-sky-50 via-indigo-50/60 to-white border-sky-200/80',
    topBar: 'bg-gradient-to-r from-sky-500 to-indigo-600',
    checkBg: 'bg-sky-600 border-sky-600 text-white',
    progressFill: 'bg-gradient-to-r from-sky-500 to-indigo-500',
    calloutBg: 'bg-gradient-to-br from-sky-50 to-indigo-50/70 border-sky-200',
    calloutTitle: 'text-sky-950',
    calloutIcon: 'text-sky-600',
    resetHover: 'hover:border-sky-400 hover:bg-sky-50/60 hover:text-sky-950',
    sliderHex: '#0284c7',
  },
};

export function LabLayout({
  areaLabel,
  topicLabel,
  title,
  explanation,
  keyIdea,
  onReset,
  steps,
  onToggleStep,
  stage,
  controls,
  accentColor,
}: LabLayoutProps) {
  const accent = ACCENT_STYLES[accentColor];
  const completedCount = steps.filter((s) => s.completed).length;

  return (
    <section
      className="space-y-6"
      style={{ ['--slider-accent' as string]: accent.sliderHex }}
    >
      {/* Experiment Header + Brief Explanation */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between ${accent.headerBg}`}
      >
        <div className="max-w-3xl space-y-2">
          <p className="text-sm font-semibold text-slate-500">
            <span className={accent.areaText}>{areaLabel}</span>
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            <span>{topicLabel}</span>
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="text-base leading-relaxed text-slate-700">{explanation}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className={`inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] shadow-xs ${accent.resetHover}`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Experiment
          </button>
        </div>
      </div>

      {/* Two-Zone Sandbox: 65% Interactive Stage + 35% Controls & Guided Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Stage */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className={`h-1.5 w-full ${accent.topBar}`} aria-hidden="true" />
          {stage}
        </div>

        {/* Controls & Concept Deck */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Adjustable Variables Panel */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
            <div className={`h-1.5 w-full ${accent.topBar}`} aria-hidden="true" />
            <div className="p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Controls & Variables</h3>
                <span className={`text-xs font-semibold ${accent.areaText}`}>
                  Adjust to observe
                </span>
              </div>
              <div className="space-y-5">{controls}</div>
            </div>
          </div>

          {/* Guided Activity Checklist */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">Guided Activity</h3>
              <span className={`text-xs font-mono font-semibold tabular-nums ${accent.areaText}`}>
                {completedCount} / {steps.length} done
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${accent.progressFill}`}
                style={{ width: `${steps.length ? (completedCount / steps.length) * 100 : 0}%` }}
              />
            </div>
            <ol className="divide-y divide-slate-100">
              {steps.map((step, index) => (
                <li key={step.id} className="py-3 first:pt-1 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleStep?.(step.id)}
                    className="w-full text-left flex items-start gap-3 group cursor-pointer"
                    aria-pressed={step.completed}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        step.completed
                          ? accent.checkBg
                          : 'border-slate-300 bg-white text-transparent group-hover:border-slate-400'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                    <span className="space-y-0.5">
                      <span
                        className={`block text-sm font-medium leading-snug ${
                          step.completed ? 'text-slate-500 line-through' : 'text-slate-800'
                        }`}
                      >
                        {index + 1}. {step.instruction}
                      </span>
                      <span className="block text-xs text-slate-500 leading-relaxed">
                        {step.hint}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* Plain-English Key Takeaway */}
          <div className={`rounded-2xl border p-4 space-y-1.5 ${accent.calloutBg}`}>
            <h3
              className={`inline-flex items-center gap-1.5 text-sm font-bold ${accent.calloutTitle}`}
            >
              <Lightbulb className={`h-4 w-4 ${accent.calloutIcon}`} aria-hidden="true" />
              What to notice
            </h3>
            <p className="text-sm leading-relaxed text-slate-700">{keyIdea}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
