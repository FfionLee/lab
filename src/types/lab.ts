export type LabSection = 'overview' | 'biology' | 'chemistry' | 'physics' | 'quiz';

export type ExperimentId =
  | 'bio-dna'
  | 'bio-evolution'
  | 'chem-atom'
  | 'chem-reactions'
  | 'phys-magnets'
  | 'phys-circuits';

export interface GuidedStep {
  id: string;
  instruction: string;
  hint: string;
  completed: boolean;
}

export interface LabProgress {
  exploredExperiments: ExperimentId[];
  completedSteps: Record<string, boolean>;
  quizScore: number | null;
  quizTotal: number;
  reflectionText: string;
  reflectionSavedAt: string | null;
}

export interface ExperimentMeta {
  id: ExperimentId;
  area: 'biology' | 'chemistry' | 'physics';
  areaLabel: string;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const EXPERIMENTS: ExperimentMeta[] = [
  {
    id: 'bio-dna',
    area: 'biology',
    areaLabel: 'Biology',
    title: 'DNA Structure & Inheritance',
    shortTitle: 'DNA & Inheritance',
    subtitle: 'Pair DNA bases and predict how traits pass from parents to offspring.',
  },
  {
    id: 'bio-evolution',
    area: 'biology',
    areaLabel: 'Biology',
    title: 'Evolution & Natural Selection',
    shortTitle: 'Evolution & Populations',
    subtitle: 'See how camouflage and predators change a population over generations.',
  },
  {
    id: 'chem-atom',
    area: 'chemistry',
    areaLabel: 'Chemistry',
    title: 'Atomic Structure Builder',
    shortTitle: 'Build an Atom',
    subtitle: 'Combine protons, neutrons, and electrons to discover elements and ions.',
  },
  {
    id: 'chem-reactions',
    area: 'chemistry',
    areaLabel: 'Chemistry',
    title: 'Chemical Reactions Lab',
    shortTitle: 'Chemical Reactions',
    subtitle: 'Watch molecules collide, rearrange into new substances, and conserve atoms.',
  },
  {
    id: 'phys-magnets',
    area: 'physics',
    areaLabel: 'Physics',
    title: 'Magnets & Magnetic Fields',
    shortTitle: 'Magnets & Fields',
    subtitle: 'Map invisible magnetic fields and test attraction and repulsion forces.',
  },
  {
    id: 'phys-circuits',
    area: 'physics',
    areaLabel: 'Physics',
    title: 'Electric Circuits & Ohm’s Law',
    shortTitle: 'Electric Circuits',
    subtitle: 'Adjust voltage and resistance to see how current flows and lights a bulb.',
  },
];
