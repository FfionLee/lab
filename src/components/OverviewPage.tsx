import React, { useState } from 'react';
import { ArrowRight, Check, Dna, Atom, Zap } from 'lucide-react';
import { ExperimentId, LabSection } from '../types/lab';

interface Props {
  exploredExperiments: ExperimentId[];
  quizScore: number | null;
  quizTotal: number;
  hasReflection: boolean;
  onOpenExperiment: (area: 'biology' | 'chemistry' | 'physics', experimentId: ExperimentId) => void;
  onNavigate: (section: LabSection) => void;
}

interface AreaCardData {
  area: 'biology' | 'chemistry' | 'physics';
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  topBar: string;
  accentText: string;
  cardHover: string;
  rowHover: string;
  openText: string;
  fallbackBg: string;
  icon: React.ReactNode;
  experiments: {
    id: ExperimentId;
    name: string;
    detail: string;
  }[];
}

const LAB_AREAS: AreaCardData[] = [
  {
    area: 'biology',
    title: 'Biology Lab',
    subtitle: 'Discover how DNA carries instructions and how living populations adapt over time.',
    imageSrc: '/src/assets/images/lab_biology_card_1797788069574.jpg',
    imageAlt: 'Scientific illustration of a green DNA double helix surrounded by leaves and butterflies',
    topBar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    accentText: 'text-emerald-700',
    cardHover: 'hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-900/5',
    rowHover: 'hover:bg-emerald-50/70',
    openText: 'text-emerald-700',
    fallbackBg: 'from-emerald-50 to-teal-100',
    icon: <Dna className="h-10 w-10 text-emerald-700" aria-hidden="true" />,
    experiments: [
      {
        id: 'bio-dna',
        name: 'DNA Structure & Inheritance',
        detail: 'Match DNA base pairs and predict offspring flower traits.',
      },
      {
        id: 'bio-evolution',
        name: 'Evolution & Natural Selection',
        detail: 'Change habitat shade and watch moth populations adapt.',
      },
    ],
  },
  {
    area: 'chemistry',
    title: 'Chemistry Lab',
    subtitle: 'Build atoms from subatomic particles and observe molecules transform in safe reactions.',
    imageSrc: '/src/assets/images/lab_chemistry_card_1797788071253.jpg',
    imageAlt: 'Scientific illustration of atomic orbital rings beside glass beakers with molecular spheres',
    topBar: 'bg-gradient-to-r from-amber-500 to-orange-500',
    accentText: 'text-amber-700',
    cardHover: 'hover:border-amber-300 hover:shadow-lg hover:shadow-amber-900/5',
    rowHover: 'hover:bg-amber-50/70',
    openText: 'text-amber-700',
    fallbackBg: 'from-amber-50 to-orange-100',
    icon: <Atom className="h-10 w-10 text-amber-700" aria-hidden="true" />,
    experiments: [
      {
        id: 'chem-atom',
        name: 'Build an Atom',
        detail: 'Add protons, neutrons, and electrons to create elements and ions.',
      },
      {
        id: 'chem-reactions',
        name: 'Chemical Reactions Lab',
        detail: 'Adjust temperature and catalysts to see molecules rearrange.',
      },
    ],
  },
  {
    area: 'physics',
    title: 'Physics Lab',
    subtitle: 'Visualize invisible magnetic fields and build working electric circuits safely.',
    imageSrc: '/src/assets/images/lab_physics_card_1797788070622.jpg',
    imageAlt: 'Scientific illustration of a red and blue magnet with field lines beside a glowing bulb and copper coil',
    topBar: 'bg-gradient-to-r from-sky-500 to-indigo-600',
    accentText: 'text-sky-700',
    cardHover: 'hover:border-sky-300 hover:shadow-lg hover:shadow-sky-900/5',
    rowHover: 'hover:bg-sky-50/70',
    openText: 'text-sky-700',
    fallbackBg: 'from-sky-50 to-indigo-100',
    icon: <Zap className="h-10 w-10 text-sky-700" aria-hidden="true" />,
    experiments: [
      {
        id: 'phys-magnets',
        name: 'Magnets & Magnetic Fields',
        detail: 'Drag magnets and a pocket compass to map attraction and repulsion.',
      },
      {
        id: 'phys-circuits',
        name: 'Electric Circuits & Ohm’s Law',
        detail: 'Control voltage, resistance, and switches to light bulbs safely.',
      },
    ],
  },
];

function AreaIllustration({ item }: { item: AreaCardData }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`aspect-[4/3] w-full bg-gradient-to-br ${item.fallbackBg} flex flex-col items-center justify-center gap-2 border-b border-slate-100`}
      >
        {item.icon}
        <span className="text-sm font-semibold text-slate-700">{item.title}</span>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-50 border-b border-slate-100">
      <img
        src={item.imageSrc}
        alt={item.imageAlt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function OverviewPage({
  exploredExperiments,
  quizScore,
  quizTotal,
  hasReflection,
  onOpenExperiment,
  onNavigate,
}: Props) {
  return (
    <div className="space-y-12">
      {/* Vibrant, Welcoming Science Discovery Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-emerald-50/90 p-6 sm:p-10 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <p className="text-sm font-semibold text-indigo-700">
              Interactive Student Science Lab
              <span aria-hidden="true" className="mx-2 text-slate-300">
                ·
              </span>
              <span className="font-mono tabular-nums text-slate-700">
                {exploredExperiments.length} of 6 experiments explored
              </span>
              {quizScore !== null && (
                <>
                  <span aria-hidden="true" className="mx-2 text-slate-300">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-emerald-700">
                    Quiz {quizScore}/{quizTotal}
                  </span>
                </>
              )}
            </p>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
              Explore science safely by adjusting controls and watching what happens.
            </h1>

            <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
              Step into Biology, Chemistry, or Physics to test hands-on simulations with guided mini-challenges, instant visual feedback, and a reset button whenever you want to experiment again.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenExperiment('biology', 'bio-dna')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:from-emerald-700 hover:to-teal-700 transition-all cursor-pointer min-h-[46px] whitespace-nowrap"
              >
                Start Exploring Biology
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-5 py-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer min-h-[46px] whitespace-nowrap"
              >
                Open Quiz & Reflection
              </button>
            </div>
          </div>

          {/* Colorful Geometric Science Emblem Graphic on Desktop */}
          <div className="hidden lg:flex lg:col-span-4 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 240 210" className="w-full max-w-[240px] h-auto">
              {/* Soft Studio Color Glows */}
              <circle cx="85" cy="85" r="64" fill="#A7F3D0" opacity="0.45" />
              <circle cx="162" cy="72" r="54" fill="#FDE68A" opacity="0.5" />
              <circle cx="132" cy="140" r="58" fill="#BAE6FD" opacity="0.5" />

              {/* Atom Orbital Rings */}
              <ellipse
                cx="120"
                cy="105"
                rx="82"
                ry="32"
                transform="rotate(-24 120 105)"
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.5"
              />
              <ellipse
                cx="120"
                cy="105"
                rx="82"
                ry="32"
                transform="rotate(32 120 105)"
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
              />
              <ellipse
                cx="120"
                cy="105"
                rx="82"
                ry="32"
                transform="rotate(90 120 105)"
                fill="none"
                stroke="#D97706"
                strokeWidth="2.5"
              />

              {/* Central Multi-Hue Nucleus */}
              <circle cx="114" cy="100" r="11" fill="#059669" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="127" cy="102" r="11" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="120" cy="113" r="11" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />

              {/* Orbiting Colorful Particles */}
              <circle cx="192" cy="73" r="7.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="52" cy="63" r="7.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="120" cy="187" r="7.5" fill="#EA580C" stroke="#FFFFFF" strokeWidth="2.5" />
            </svg>
          </div>
        </div>
      </section>

      {/* Three Lab Areas Grid */}
      <section aria-label="Science lab areas" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Choose a Lab Area</h2>
          <span className="text-xs sm:text-sm font-medium text-slate-600">
            6 guided simulations across 3 subjects
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {LAB_AREAS.map((item) => (
            <article
              key={item.area}
              className={`group flex flex-col bg-white rounded-2xl border border-slate-200/90 overflow-hidden transition-all ${item.cardHover}`}
            >
              {/* Vivid Domain Top Accent Bar */}
              <div className={`h-2 w-full ${item.topBar}`} aria-hidden="true" />

              <button
                type="button"
                onClick={() => onOpenExperiment(item.area, item.experiments[0].id)}
                className="text-left cursor-pointer focus-visible:outline-offset-[-2px]"
              >
                <AreaIllustration item={item} />
              </button>

              <div className="flex flex-col flex-1 p-5 space-y-4">
                <div className="space-y-1.5">
                  <p className={`text-xs font-bold ${item.accentText}`}>
                    {item.experiments.length} Interactive Experiments
                  </p>
                  <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.subtitle}</p>
                </div>

                {/* Direct links to each of the 2 experiments */}
                <div className="mt-auto divide-y divide-slate-100 border-t border-slate-100 pt-2">
                  {item.experiments.map((exp, expIdx) => {
                    const explored = exploredExperiments.includes(exp.id);
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => onOpenExperiment(item.area, exp.id)}
                        className={`w-full py-3 px-2.5 -mx-2.5 rounded-xl flex items-start justify-between gap-3 text-left group/exp transition-colors cursor-pointer ${item.rowHover}`}
                      >
                        <div className="space-y-0.5">
                          <span className={`block text-[11px] font-bold ${item.accentText}`}>
                            Experiment {expIdx + 1}
                            {explored && (
                              <>
                                <span aria-hidden="true" className="mx-1.5 text-slate-300">
                                  ·
                                </span>
                                <span className="text-emerald-700">Explored</span>
                              </>
                            )}
                          </span>
                          <span className="block text-sm font-bold text-slate-900 transition-colors">
                            {exp.name}
                          </span>
                          <span className="block text-xs text-slate-600 leading-snug">
                            {exp.detail}
                          </span>
                        </div>
                        <span
                          className={`mt-4 shrink-0 inline-flex items-center gap-1 text-xs font-bold transition-transform group-hover/exp:translate-x-0.5 ${item.openText}`}
                        >
                          {explored ? (
                            <Check className="h-4 w-4 text-emerald-600" aria-label="Explored" />
                          ) : (
                            <>
                              <span>Open</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Vibrant Deep-Indigo Quiz & Reflection Spotlight Band */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-900 via-sky-900 to-teal-900 p-6 sm:p-9 flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-white shadow-sm">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-amber-300 tracking-wide">
            Finish Your Session · Self-Check & Journal
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Ready to test what you observed?
          </h2>
          <p className="text-sm sm:text-base text-sky-100 leading-relaxed">
            Try a short 6-question quiz with instant explanations and unlimited retries on missed questions, then record a quick reflection on your favorite discovery.
            {hasReflection ? ' Your saved reflection is ready to view or update.' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer shrink-0 min-h-[48px] whitespace-nowrap shadow-sm"
        >
          Open Quiz & Reflection
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
