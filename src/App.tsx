import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { EXPERIMENTS, ExperimentId, LabProgress, LabSection } from './types/lab';
import { OverviewPage } from './components/OverviewPage';
import { BiologyDnaSim } from './components/simulations/BiologyDnaSim';
import { BiologyEvolutionSim } from './components/simulations/BiologyEvolutionSim';
import { ChemistryAtomSim } from './components/simulations/ChemistryAtomSim';
import { ChemistryReactionSim } from './components/simulations/ChemistryReactionSim';
import { PhysicsMagnetSim } from './components/simulations/PhysicsMagnetSim';
import { PhysicsCircuitSim } from './components/simulations/PhysicsCircuitSim';
import { QuizAndReflection } from './components/QuizAndReflection';

const STORAGE_KEY = 'discovery_science_lab_progress_v1';

const DEFAULT_PROGRESS: LabProgress = {
  exploredExperiments: [],
  completedSteps: {},
  quizScore: null,
  quizTotal: 6,
  reflectionText: '',
  reflectionSavedAt: null,
};

function loadProgress(): LabProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LabProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      exploredExperiments: Array.isArray(parsed.exploredExperiments)
        ? parsed.exploredExperiments
        : [],
      completedSteps:
        parsed.completedSteps && typeof parsed.completedSteps === 'object'
          ? parsed.completedSteps
          : {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [section, setSection] = useState<LabSection>('overview');
  const [activeExperiments, setActiveExperiments] = useState<{
    biology: ExperimentId;
    chemistry: ExperimentId;
    physics: ExperimentId;
  }>({
    biology: 'bio-dna',
    chemistry: 'chem-atom',
    physics: 'phys-magnets',
  });

  const [progress, setProgress] = useState<LabProgress>(loadProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [progress]);

  const markExplored = useCallback((expId: ExperimentId) => {
    setProgress((prev) => {
      if (prev.exploredExperiments.includes(expId)) return prev;
      return {
        ...prev,
        exploredExperiments: [...prev.exploredExperiments, expId],
      };
    });
  }, []);

  const handleCompleteStep = useCallback((stepId: string, done = true) => {
    setProgress((prev) => {
      if (Boolean(prev.completedSteps[stepId]) === done) return prev;
      return {
        ...prev,
        completedSteps: {
          ...prev.completedSteps,
          [stepId]: done,
        },
      };
    });
  }, []);

  const handleNavigate = (nextSection: LabSection) => {
    setSection(nextSection);
    if (nextSection === 'biology' || nextSection === 'chemistry' || nextSection === 'physics') {
      markExplored(activeExperiments[nextSection]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenExperiment = (
    area: 'biology' | 'chemistry' | 'physics',
    expId: ExperimentId
  ) => {
    setActiveExperiments((prev) => ({ ...prev, [area]: expId }));
    setSection(area);
    markExplored(expId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubExperiment = (
    area: 'biology' | 'chemistry' | 'physics',
    expId: ExperimentId
  ) => {
    setActiveExperiments((prev) => ({ ...prev, [area]: expId }));
    markExplored(expId);
  };

  const handleSaveReflection = (text: string) => {
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setProgress((prev) => ({
      ...prev,
      reflectionText: text,
      reflectionSavedAt: timestamp,
    }));
  };

  const handleQuizScoreUpdate = (score: number, total: number) => {
    setProgress((prev) => ({
      ...prev,
      quizScore: score,
      quizTotal: total,
    }));
  };

  const isLabArea =
    section === 'biology' || section === 'chemistry' || section === 'physics';
  const areaExperiments = isLabArea
    ? EXPERIMENTS.filter((e) => e.area === section)
    : [];
  const currentExperimentId = isLabArea ? activeExperiments[section] : null;
  const currentExpIndex = isLabArea
    ? areaExperiments.findIndex((e) => e.id === currentExperimentId)
    : -1;

  const areaConfig = {
    biology: {
      title: 'Biology Lab',
      pageBg: 'bg-emerald-50/40',
      activeCard:
        'border-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-900/10',
      inactiveHover: 'hover:border-emerald-400 hover:bg-emerald-50/50',
      activeAccent: 'text-emerald-100',
      switchAccent: 'text-emerald-700 group-hover:text-emerald-900',
      nextBtn: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700',
    },
    chemistry: {
      title: 'Chemistry Lab',
      pageBg: 'bg-amber-50/40',
      activeCard:
        'border-amber-600 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-900/10',
      inactiveHover: 'hover:border-amber-400 hover:bg-amber-50/50',
      activeAccent: 'text-amber-100',
      switchAccent: 'text-amber-700 group-hover:text-amber-900',
      nextBtn: 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700',
    },
    physics: {
      title: 'Physics Lab',
      pageBg: 'bg-sky-50/45',
      activeCard:
        'border-sky-600 bg-gradient-to-br from-sky-600 to-indigo-600 text-white shadow-md shadow-sky-900/10',
      inactiveHover: 'hover:border-sky-400 hover:bg-sky-50/50',
      activeAccent: 'text-sky-100',
      switchAccent: 'text-sky-700 group-hover:text-sky-900',
      nextBtn: 'bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700',
    },
  } as const;

  const pageBackgroundClass = isLabArea ? areaConfig[section].pageBg : 'bg-indigo-50/25';

  const nextStepButton = (() => {
    if (!isLabArea) return null;

    // If on Experiment 1, guide the student to Experiment 2 in the same lab first!
    if (currentExpIndex === 0 && areaExperiments[1]) {
      const secondExp = areaExperiments[1];
      return {
        label: `Next: Experiment 2 — ${secondExp.shortTitle}`,
        btnClass: areaConfig[section].nextBtn,
        action: () => {
          handleSelectSubExperiment(section, secondExp.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
      };
    }

    if (section === 'biology') {
      return {
        label: 'Continue to Chemistry Lab',
        btnClass: areaConfig.chemistry.nextBtn,
        action: () => handleNavigate('chemistry'),
      };
    }
    if (section === 'chemistry') {
      return {
        label: 'Continue to Physics Lab',
        btnClass: areaConfig.physics.nextBtn,
        action: () => handleNavigate('physics'),
      };
    }
    if (section === 'physics') {
      return {
        label: 'Finish with Quiz & Reflection',
        btnClass: 'bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700',
        action: () => handleNavigate('quiz'),
      };
    }
    return null;
  })();

  return (
    <div className={`min-h-screen flex flex-col text-slate-900 transition-colors duration-300 ${pageBackgroundClass}`}>
      {/* Strict 3-Zone Top Bar Contract: Brand | 4 Single-Line Nav Links | 1 Primary CTA */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/90">
        {/* Crisp 3px Science Spectrum Accent Stripe */}
        <div
          className="h-1 w-full bg-gradient-to-r from-emerald-500 via-amber-500 to-indigo-600"
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Discovery <span className="text-sky-600">Lab</span>
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary lab navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'overview', label: 'Overview', activeStyle: 'border-indigo-600 text-indigo-700' },
                { id: 'biology', label: 'Biology', activeStyle: 'border-emerald-600 text-emerald-700' },
                { id: 'chemistry', label: 'Chemistry', activeStyle: 'border-amber-600 text-amber-700' },
                { id: 'physics', label: 'Physics', activeStyle: 'border-sky-600 text-sky-700' },
              ] as const
            ).map((navItem) => {
              const active = section === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => handleNavigate(navItem.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? `${navItem.activeStyle} font-bold`
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('quiz')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] shadow-xs ${
                section === 'quiz'
                  ? 'bg-indigo-700 text-white ring-2 ring-indigo-300'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              Take the Quiz
            </button>
          </div>
        </div>

        {/* Compact Mobile / Small-Tablet Navigation Row (non-sticky overflow friendly, keeps header <=15% height) */}
        <nav
          aria-label="Mobile lab navigation"
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-around gap-2 text-xs font-medium bg-white"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'biology', label: 'Biology' },
              { id: 'chemistry', label: 'Chemistry' },
              { id: 'physics', label: 'Physics' },
            ] as const
          ).map((navItem) => {
            const active = section === navItem.id;
            return (
              <button
                key={navItem.id}
                type="button"
                onClick={() => handleNavigate(navItem.id)}
                className={`px-2.5 py-1.5 rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600'
                }`}
              >
                {navItem.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Clear 2-Experiment Chooser inside Lab Areas */}
        {isLabArea && (
          <section
            aria-label={`${areaConfig[section].title} experiments`}
            className="space-y-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                {areaConfig[section].title}
                <span aria-hidden="true" className="mx-2 text-slate-300 font-normal">
                  ·
                </span>
                <span className="font-normal text-slate-600">
                  Choose between 2 interactive experiments
                </span>
              </p>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {progress.exploredExperiments.length} of 6 total labs explored
              </span>
            </div>

            <div
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
              role="tablist"
              aria-label={`Switch between the 2 ${section} experiments`}
            >
              {areaExperiments.map((exp, idx) => {
                const isSelected = currentExperimentId === exp.id;
                const explored = progress.exploredExperiments.includes(exp.id);
                const theme = areaConfig[section];

                return (
                  <button
                    key={exp.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSubExperiment(section, exp.id)}
                    className={`group text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? theme.activeCard
                        : `bg-white border-slate-200 ${theme.inactiveHover}`
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs font-medium">
                        <span
                          className={
                            isSelected ? `${theme.activeAccent} font-semibold` : 'text-slate-500'
                          }
                        >
                          Experiment {idx + 1} of 2
                          {isSelected && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 opacity-70">
                                ·
                              </span>
                              <span>Currently Open</span>
                            </>
                          )}
                          {!isSelected && explored && (
                            <>
                              <span aria-hidden="true" className="mx-1.5">
                                ·
                              </span>
                              <span className="text-emerald-700 font-semibold">Explored</span>
                            </>
                          )}
                        </span>

                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Active
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold transition-transform group-hover:translate-x-0.5 ${theme.switchAccent}`}
                          >
                            Switch here
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>

                      <h3
                        className={`text-base sm:text-lg font-bold ${
                          isSelected ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {exp.title}
                      </h3>
                      <p
                        className={`text-sm leading-snug ${
                          isSelected ? 'text-white/90' : 'text-slate-600'
                        }`}
                      >
                        {exp.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Active View Content */}
        {section === 'overview' && (
          <OverviewPage
            exploredExperiments={progress.exploredExperiments}
            quizScore={progress.quizScore}
            quizTotal={progress.quizTotal}
            hasReflection={Boolean(progress.reflectionText.trim())}
            onOpenExperiment={handleOpenExperiment}
            onNavigate={handleNavigate}
          />
        )}

        {section === 'biology' && currentExperimentId === 'bio-dna' && (
          <BiologyDnaSim
            completedSteps={progress.completedSteps}
            onCompleteStep={handleCompleteStep}
          />
        )}

        {section === 'biology' && currentExperimentId === 'bio-evolution' && (
          <BiologyEvolutionSim
            completedSteps={progress.completedSteps}
            onCompleteStep={handleCompleteStep}
          />
        )}

        {section === 'chemistry' && currentExperimentId === 'chem-atom' && (
          <ChemistryAtomSim
            completedSteps={progress.completedSteps}
            onCompleteStep={handleCompleteStep}
          />
        )}

        {section === 'chemistry' && currentExperimentId === 'chem-reactions' && (
          <ChemistryReactionSim
            completedSteps={progress.completedSteps}
            onCompleteStep={handleCompleteStep}
          />
        )}

        {section === 'physics' && currentExperimentId === 'phys-magnets' && (
          <PhysicsMagnetSim
            completedSteps={progress.completedSteps}
            onCompleteStep={handleCompleteStep}
          />
        )}

        {section === 'physics' && currentExperimentId === 'phys-circuits' && (
          <PhysicsCircuitSim
            completedSteps={progress.completedSteps}
            onCompleteStep={handleCompleteStep}
          />
        )}

        {section === 'quiz' && (
          <QuizAndReflection
            exploredExperiments={progress.exploredExperiments}
            savedReflection={progress.reflectionText}
            reflectionSavedAt={progress.reflectionSavedAt}
            onSaveReflection={handleSaveReflection}
            onQuizScoreUpdate={handleQuizScoreUpdate}
            onNavigateToArea={(area) => handleNavigate(area)}
          />
        )}

        {/* Smooth Progression Footer inside Lab Areas */}
        {isLabArea && nextStepButton && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
            <div className="flex flex-wrap items-center gap-4">
              {currentExpIndex === 1 && areaExperiments[0] && (
                <button
                  type="button"
                  onClick={() => {
                    handleSelectSubExperiment(section, areaExperiments[0].id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Experiment 1: {areaExperiments[0].shortTitle}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Back to Lab Overview
              </button>
            </div>
            <button
              type="button"
              onClick={nextStepButton.action}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all cursor-pointer min-h-[44px] whitespace-nowrap shadow-xs ${nextStepButton.btnClass}`}
            >
              {nextStepButton.label}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </main>

      {/* Quiet, Uncluttered Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>Discovery Science Lab — Safe interactive simulations for students.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('biology')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Biology
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('chemistry')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Chemistry
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('physics')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Physics
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('quiz')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Quiz & Reflection
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
