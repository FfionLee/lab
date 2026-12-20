import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle, ArrowRight, BookmarkCheck } from 'lucide-react';
import { ExperimentId } from '../types/lab';

interface Props {
  exploredExperiments: ExperimentId[];
  savedReflection: string;
  reflectionSavedAt: string | null;
  onSaveReflection: (text: string) => void;
  onQuizScoreUpdate: (score: number, total: number) => void;
  onNavigateToArea: (area: 'biology' | 'chemistry' | 'physics') => void;
}

type QuestionResult = 'unanswered' | 'correct' | 'incorrect';

const STARTER_PROMPTS = [
  'When I adjusted the ',
  'I was surprised to see that ',
  'One big pattern I noticed today was ',
];

const DNA_TARGET = ['T', 'G', 'C', 'A'];
const DNA_GIVEN = ['A', 'C', 'G', 'T'];
const DNA_OPTIONS = ['A', 'T', 'C', 'G'];

export function QuizAndReflection({
  exploredExperiments,
  savedReflection,
  reflectionSavedAt,
  onSaveReflection,
  onQuizScoreUpdate,
  onNavigateToArea,
}: Props) {
  // Q1: Biology DNA Matching
  const [q1Picks, setQ1Picks] = useState<string[]>(['', '', '', '']);
  const [q1Status, setQ1Status] = useState<QuestionResult>('unanswered');

  // Q2: Biology Multiple Choice
  const [q2Pick, setQ2Pick] = useState<string>('');
  const [q2Status, setQ2Status] = useState<QuestionResult>('unanswered');

  // Q3: Chemistry True/False
  const [q3Pick, setQ3Pick] = useState<string>('');
  const [q3Status, setQ3Status] = useState<QuestionResult>('unanswered');

  // Q4: Chemistry Multiple Choice
  const [q4Pick, setQ4Pick] = useState<string>('');
  const [q4Status, setQ4Status] = useState<QuestionResult>('unanswered');

  // Q5: Physics True/False
  const [q5Pick, setQ5Pick] = useState<string>('');
  const [q5Status, setQ5Status] = useState<QuestionResult>('unanswered');

  // Q6: Physics Fill-in-the-blank (2 dropdown/choice slots)
  const [q6Blank1, setQ6Blank1] = useState<string>('');
  const [q6Blank2, setQ6Blank2] = useState<string>('');
  const [q6Status, setQ6Status] = useState<QuestionResult>('unanswered');

  // Reflection
  const [reflectionDraft, setReflectionDraft] = useState<string>(savedReflection);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  const statuses: QuestionResult[] = [q1Status, q2Status, q3Status, q4Status, q5Status, q6Status];
  const answeredCount = statuses.filter((s) => s !== 'unanswered').length;
  const correctCount = statuses.filter((s) => s === 'correct').length;
  const incorrectCount = statuses.filter((s) => s === 'incorrect').length;

  const notifyScore = (nextStatuses: QuestionResult[]) => {
    const score = nextStatuses.filter((s) => s === 'correct').length;
    onQuizScoreUpdate(score, 6);
  };

  const checkQ1 = () => {
    const isRight = q1Picks.every((val, i) => val === DNA_TARGET[i]);
    const next: QuestionResult = isRight ? 'correct' : 'incorrect';
    setQ1Status(next);
    notifyScore([next, q2Status, q3Status, q4Status, q5Status, q6Status]);
  };

  const checkQ2 = () => {
    const next: QuestionResult = q2Pick === 'dark-survive' ? 'correct' : 'incorrect';
    setQ2Status(next);
    notifyScore([q1Status, next, q3Status, q4Status, q5Status, q6Status]);
  };

  const checkQ3 = () => {
    const next: QuestionResult = q3Pick === 'true' ? 'correct' : 'incorrect';
    setQ3Status(next);
    notifyScore([q1Status, q2Status, next, q4Status, q5Status, q6Status]);
  };

  const checkQ4 = () => {
    const next: QuestionResult = q4Pick === 'faster' ? 'correct' : 'incorrect';
    setQ4Status(next);
    notifyScore([q1Status, q2Status, q3Status, next, q5Status, q6Status]);
  };

  const checkQ5 = () => {
    const next: QuestionResult = q5Pick === 'false' ? 'correct' : 'incorrect';
    setQ5Status(next);
    notifyScore([q1Status, q2Status, q3Status, q4Status, next, q6Status]);
  };

  const checkQ6 = () => {
    const next: QuestionResult =
      q6Blank1 === 'decreases' && q6Blank2 === 'dimmer' ? 'correct' : 'incorrect';
    setQ6Status(next);
    notifyScore([q1Status, q2Status, q3Status, q4Status, q5Status, next]);
  };

  const retryIncorrect = () => {
    if (q1Status === 'incorrect') {
      setQ1Picks(['', '', '', '']);
      setQ1Status('unanswered');
    }
    if (q2Status === 'incorrect') {
      setQ2Pick('');
      setQ2Status('unanswered');
    }
    if (q3Status === 'incorrect') {
      setQ3Pick('');
      setQ3Status('unanswered');
    }
    if (q4Status === 'incorrect') {
      setQ4Pick('');
      setQ4Status('unanswered');
    }
    if (q5Status === 'incorrect') {
      setQ5Pick('');
      setQ5Status('unanswered');
    }
    if (q6Status === 'incorrect') {
      setQ6Blank1('');
      setQ6Blank2('');
      setQ6Status('unanswered');
    }
  };

  const resetAllQuiz = () => {
    setQ1Picks(['', '', '', '']);
    setQ1Status('unanswered');
    setQ2Pick('');
    setQ2Status('unanswered');
    setQ3Pick('');
    setQ3Status('unanswered');
    setQ4Pick('');
    setQ4Status('unanswered');
    setQ5Pick('');
    setQ5Status('unanswered');
    setQ6Blank1('');
    setQ6Blank2('');
    setQ6Status('unanswered');
    onQuizScoreUpdate(0, 6);
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveReflection(reflectionDraft.trim());
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 3000);
  };

  const appendStarter = (starter: string) => {
    setReflectionDraft((prev) => (prev.trim() ? `${prev.trim()} ${starter}` : starter));
  };

  const masteryMessage = useMemo(() => {
    if (answeredCount === 0) return 'Answer each question below to check your understanding.';
    if (correctCount === 6) return 'Great work! You answered all 6 science lab questions correctly.';
    if (incorrectCount > 0) {
      return `You have ${correctCount} of 6 correct so far. Use "Retry Incorrect Questions" anytime to try missed ones again.`;
    }
    return `You have answered ${answeredCount} of 6 questions (${correctCount} correct).`;
  }, [answeredCount, correctCount, incorrectCount]);

  return (
    <div className="space-y-10 max-w-4xl mx-auto">
      {/* Colorful Header & Score Summary */}
      <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-sky-50/70 to-emerald-50/60 p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-bold text-indigo-700">
            Check Your Understanding · Biology, Chemistry & Physics
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Lab Quiz & Reflection
          </h1>
          <p className="text-base text-slate-700 leading-relaxed">{masteryMessage}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {incorrectCount > 0 && (
            <button
              type="button"
              onClick={retryIncorrect}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shadow-xs"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retry Incorrect ({incorrectCount})
            </button>
          )}
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={resetAllQuiz}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-900 hover:bg-indigo-50 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              Reset Quiz
            </button>
          )}
        </div>
      </div>

      {/* Colorful Progress Strip */}
      <div className="grid grid-cols-3 gap-4 text-sm bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <div>
          <span className="block text-xs font-medium text-slate-500">Experiments Explored</span>
          <span className="font-mono text-2xl font-bold text-indigo-700 tabular-nums">
            {exploredExperiments.length} / 6
          </span>
        </div>
        <div>
          <span className="block text-xs font-medium text-slate-500">Questions Checked</span>
          <span className="font-mono text-2xl font-bold text-sky-700 tabular-nums">
            {answeredCount} / 6
          </span>
        </div>
        <div>
          <span className="block text-xs font-medium text-slate-500">Correct Answers</span>
          <span className="font-mono text-2xl font-bold text-emerald-600 tabular-nums">
            {correctCount} / 6
          </span>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-6">
        {/* QUESTION 1: Interactive DNA Base Matching */}
        <article className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              <span className="text-teal-700 font-semibold">Question 1 · Biology</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>Interactive Matching</span>
            </p>
            <StatusLabel status={q1Status} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Match each DNA letter on Strand A with its correct partner on Strand B.
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {DNA_GIVEN.map((letter, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2.5 text-center"
              >
                <span className="block text-xs text-slate-500">Strand A</span>
                <span className="block font-mono text-xl font-bold text-slate-900">{letter}</span>
                <span className="block text-xs text-slate-500">Pairs with:</span>
                <div className="grid grid-cols-4 gap-1">
                  {DNA_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={q1Status === 'correct'}
                      onClick={() => {
                        const next = [...q1Picks];
                        next[idx] = opt;
                        setQ1Picks(next);
                        if (q1Status === 'incorrect') setQ1Status('unanswered');
                      }}
                      className={`h-9 rounded font-mono text-xs font-bold border transition-colors cursor-pointer disabled:cursor-default ${
                        q1Picks[idx] === opt
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <QuestionFooter
            status={q1Status}
            canSubmit={q1Picks.every(Boolean)}
            onSubmit={checkQ1}
            onRetry={() => {
              setQ1Picks(['', '', '', '']);
              setQ1Status('unanswered');
            }}
            correctExplanation="Correct! In DNA, Adenine (A) always pairs with Thymine (T), and Cytosine (C) always pairs with Guanine (G), so A–C–G–T matches with T–G–C–A."
            incorrectExplanation="Not quite yet. Remember the base-pairing rule from the DNA Lab: A always pairs with T, and C always pairs with G. Give it another try!"
            reviewLabel="Review DNA Lab"
            onReview={() => onNavigateToArea('biology')}
          />
        </article>

        {/* QUESTION 2: Multiple Choice (Biology Evolution) */}
        <article className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              <span className="text-teal-700 font-semibold">Question 2 · Biology</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>Multiple Choice</span>
            </p>
            <StatusLabel status={q2Status} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            In a forest where tree bark becomes much darker over time, why does the moth population gradually become darker?
          </h2>

          <div className="space-y-2.5">
            {[
              {
                id: 'individual-change',
                text: 'Each light moth changes its own wing color during its lifetime to match the dark bark.',
              },
              {
                id: 'dark-survive',
                text: 'Darker moths are harder for predators to spot, so more of them survive and pass their dark-wing genes to offspring.',
              },
              {
                id: 'predators-stop',
                text: 'Predators stop eating moths altogether when trees get darker.',
              },
            ].map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  q2Pick === opt.id
                    ? 'border-teal-700 bg-teal-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="q2"
                  value={opt.id}
                  checked={q2Pick === opt.id}
                  disabled={q2Status === 'correct'}
                  onChange={() => {
                    setQ2Pick(opt.id);
                    if (q2Status === 'incorrect') setQ2Status('unanswered');
                  }}
                  className="mt-1 h-4 w-4 accent-teal-700"
                />
                <span className="text-sm text-slate-800 leading-relaxed">{opt.text}</span>
              </label>
            ))}
          </div>

          <QuestionFooter
            status={q2Status}
            canSubmit={Boolean(q2Pick)}
            onSubmit={checkQ2}
            onRetry={() => {
              setQ2Pick('');
              setQ2Status('unanswered');
            }}
            correctExplanation="Correct! Natural selection acts on inherited differences already in the population: better-camouflaged dark moths survive predation more often and leave more offspring."
            incorrectExplanation="Not quite. Individual moths cannot change their own wing color—instead, camouflage helps darker moths survive and reproduce more often across generations."
            reviewLabel="Review Evolution Lab"
            onReview={() => onNavigateToArea('biology')}
          />
        </article>

        {/* QUESTION 3: True or False (Chemistry Atom) */}
        <article className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              <span className="text-amber-700 font-semibold">Question 3 · Chemistry</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>True or False</span>
            </p>
            <StatusLabel status={q3Status} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            True or False: Changing the number of protons in an atom’s nucleus changes which chemical element it is.
          </h2>

          <div className="grid grid-cols-2 gap-3 max-w-md">
            {[
              { id: 'true', label: 'True' },
              { id: 'false', label: 'False' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={q3Status === 'correct'}
                onClick={() => {
                  setQ3Pick(opt.id);
                  if (q3Status === 'incorrect') setQ3Status('unanswered');
                }}
                className={`rounded-lg border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer min-h-[46px] ${
                  q3Pick === opt.id
                    ? 'border-amber-700 bg-amber-50 text-amber-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <QuestionFooter
            status={q3Status}
            canSubmit={Boolean(q3Pick)}
            onSubmit={checkQ3}
            onRetry={() => {
              setQ3Pick('');
              setQ3Status('unanswered');
            }}
            correctExplanation="Correct! The number of protons (the atomic number) uniquely defines every element—for example, 6 protons is always Carbon and 8 protons is always Oxygen."
            incorrectExplanation="Actually, this statement is True! Changing electrons creates an ion and changing neutrons creates an isotope, while changing protons creates a brand-new element."
            reviewLabel="Review Atom Builder"
            onReview={() => onNavigateToArea('chemistry')}
          />
        </article>

        {/* QUESTION 4: Multiple Choice (Chemistry Reactions) */}
        <article className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              <span className="text-amber-700 font-semibold">Question 4 · Chemistry</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>Multiple Choice</span>
            </p>
            <StatusLabel status={q4Status} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Why does increasing the temperature usually make a chemical reaction happen faster?
          </h2>

          <div className="space-y-2.5">
            {[
              {
                id: 'creates-atoms',
                text: 'Heat creates brand-new atoms out of nothing inside the beaker.',
              },
              {
                id: 'faster',
                text: 'Molecules move faster and collide more often with enough energy to form new products.',
              },
              {
                id: 'stops-bonds',
                text: 'Higher temperatures freeze the molecules in place so they cannot bounce away.',
              },
            ].map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  q4Pick === opt.id
                    ? 'border-amber-700 bg-amber-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="q4"
                  value={opt.id}
                  checked={q4Pick === opt.id}
                  disabled={q4Status === 'correct'}
                  onChange={() => {
                    setQ4Pick(opt.id);
                    if (q4Status === 'incorrect') setQ4Status('unanswered');
                  }}
                  className="mt-1 h-4 w-4 accent-amber-700"
                />
                <span className="text-sm text-slate-800 leading-relaxed">{opt.text}</span>
              </label>
            ))}
          </div>

          <QuestionFooter
            status={q4Status}
            canSubmit={Boolean(q4Pick)}
            onSubmit={checkQ4}
            onRetry={() => {
              setQ4Pick('');
              setQ4Status('unanswered');
            }}
            correctExplanation="Correct! Warmer particles have more kinetic energy, so they collide faster and harder—making successful bond rearrangements much more frequent."
            incorrectExplanation="Remember what happened in the Chemical Reactions Lab when you raised the temperature slider: no new atoms were created, but molecules moved faster and collided harder!"
            reviewLabel="Review Reactions Lab"
            onReview={() => onNavigateToArea('chemistry')}
          />
        </article>

        {/* QUESTION 5: True or False (Physics Magnets) */}
        <article className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              <span className="text-sky-700 font-semibold">Question 5 · Physics</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>True or False</span>
            </p>
            <StatusLabel status={q5Status} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            True or False: When you bring two North (N) magnetic poles close together, they attract and pull toward each other.
          </h2>

          <div className="grid grid-cols-2 gap-3 max-w-md">
            {[
              { id: 'true', label: 'True' },
              { id: 'false', label: 'False' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={q5Status === 'correct'}
                onClick={() => {
                  setQ5Pick(opt.id);
                  if (q5Status === 'incorrect') setQ5Status('unanswered');
                }}
                className={`rounded-lg border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer min-h-[46px] ${
                  q5Pick === opt.id
                    ? 'border-sky-700 bg-sky-50 text-sky-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <QuestionFooter
            status={q5Status}
            canSubmit={Boolean(q5Pick)}
            onSubmit={checkQ5}
            onRetry={() => {
              setQ5Pick('');
              setQ5Status('unanswered');
            }}
            correctExplanation="Correct! That statement is False. Like poles (N–N or S–S) repel and push away from each other, whereas opposite poles (N–S) attract."
            incorrectExplanation="Not quite—like poles always repel! Only opposite poles (North facing South) pull together and attract."
            reviewLabel="Review Magnets Lab"
            onReview={() => onNavigateToArea('physics')}
          />
        </article>

        {/* QUESTION 6: Fill-in-the-Blank Word Bank (Physics Circuits) */}
        <article className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              <span className="text-sky-700 font-semibold">Question 6 · Physics</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>Complete the Rule</span>
            </p>
            <StatusLabel status={q6Status} />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Choose the right words to complete this Ohm’s Law observation:
          </h2>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-base leading-loose text-slate-800">
            If the battery voltage stays the same and you <strong>increase the resistance</strong>, the electric current{' '}
            <select
              aria-label="First blank: what happens to electric current"
              value={q6Blank1}
              disabled={q6Status === 'correct'}
              onChange={(e) => {
                setQ6Blank1(e.target.value);
                if (q6Status === 'incorrect') setQ6Status('unanswered');
              }}
              className="mx-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-sky-900"
            >
              <option value="">Choose...</option>
              <option value="increases">increases</option>
              <option value="decreases">decreases</option>
              <option value="stays the same">stays the same</option>
            </select>{' '}
            and the light bulb glows{' '}
            <select
              aria-label="Second blank: what happens to bulb brightness"
              value={q6Blank2}
              disabled={q6Status === 'correct'}
              onChange={(e) => {
                setQ6Blank2(e.target.value);
                if (q6Status === 'incorrect') setQ6Status('unanswered');
              }}
              className="mx-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-sky-900"
            >
              <option value="">Choose...</option>
              <option value="brighter">brighter</option>
              <option value="dimmer">dimmer</option>
              <option value="unchanged">unchanged</option>
            </select>
            .
          </div>

          <QuestionFooter
            status={q6Status}
            canSubmit={Boolean(q6Blank1 && q6Blank2)}
            onSubmit={checkQ6}
            onRetry={() => {
              setQ6Blank1('');
              setQ6Blank2('');
              setQ6Status('unanswered');
            }}
            correctExplanation="Correct! Since Current = Voltage ÷ Resistance, adding more resistance reduces the flow of electric charge, which delivers less power and makes the bulb dimmer."
            incorrectExplanation="Look closely at I = V ÷ R: resistance pushes back against electric flow. When resistance goes up (with voltage steady), current decreases and the bulb glows dimmer."
            reviewLabel="Review Circuits Lab"
            onReview={() => onNavigateToArea('physics')}
          />
        </article>
      </div>

      {/* Short Reflection Question */}
      <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/35 to-sky-50/40 p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-indigo-700">Final Step · Lab Reflection</p>
          <h2 className="text-2xl font-bold text-slate-900">Reflect on What You Discovered</h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            Which experiment stood out to you the most today? In 2–3 sentences, describe one control you changed and what visual result you noticed.
          </p>
        </div>

        {/* Optional beginner sentence starters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-indigo-800">Need a starter?</span>
          {STARTER_PROMPTS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => appendStarter(starter)}
              className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              “{starter}...”
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveReflection} className="space-y-4">
          <label htmlFor="lab-reflection-input" className="sr-only">
            Your science lab reflection
          </label>
          <textarea
            id="lab-reflection-input"
            rows={4}
            value={reflectionDraft}
            onChange={(e) => setReflectionDraft(e.target.value)}
            placeholder="Example: In the Electric Circuits lab, I raised the resistor from 20Ω to 80Ω and watched the moving charge dots slow down while the light bulb became much dimmer."
            className="w-full rounded-xl border border-indigo-200 bg-white p-4 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 transition-colors"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              {justSaved ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  Reflection saved to your lab notebook
                </span>
              ) : reflectionSavedAt ? (
                <span>Last saved: {reflectionSavedAt}</span>
              ) : (
                <span>Your reflection is saved privately in this browser.</span>
              )}
            </div>

            <button
              type="submit"
              disabled={!reflectionDraft.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-indigo-700 hover:to-sky-700 disabled:opacity-45 transition-all cursor-pointer min-h-[44px] shadow-xs"
            >
              Save Reflection
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function StatusLabel({ status }: { status: QuestionResult }) {
  if (status === 'correct') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        Correct
      </span>
    );
  }
  if (status === 'incorrect') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
        <XCircle className="h-4 w-4" aria-hidden="true" />
        Not quite yet
      </span>
    );
  }
  return <span className="text-xs text-slate-400">Unanswered</span>;
}

interface QuestionFooterProps {
  status: QuestionResult;
  canSubmit: boolean;
  onSubmit: () => void;
  onRetry: () => void;
  correctExplanation: string;
  incorrectExplanation: string;
  reviewLabel: string;
  onReview: () => void;
}

function QuestionFooter({
  status,
  canSubmit,
  onSubmit,
  onRetry,
  correctExplanation,
  incorrectExplanation,
  reviewLabel,
  onReview,
}: QuestionFooterProps) {
  return (
    <div className="space-y-3 pt-2 border-t border-slate-100">
      {status === 'unanswered' && (
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors cursor-pointer min-h-[42px] shadow-xs"
        >
          Check Answer
        </button>
      )}

      {status === 'correct' && (
        <div className="rounded-lg bg-teal-50/80 border border-teal-200 p-4 text-sm text-teal-950 leading-relaxed">
          {correctExplanation}
        </div>
      )}

      {status === 'incorrect' && (
        <div className="rounded-lg bg-red-50/70 border border-red-200 p-4 space-y-3">
          <p className="text-sm text-red-950 leading-relaxed">{incorrectExplanation}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 transition-colors cursor-pointer min-h-[38px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try Again
            </button>
            <button
              type="button"
              onClick={onReview}
              className="text-xs font-semibold text-slate-700 underline underline-offset-2 hover:text-slate-900 cursor-pointer"
            >
              {reviewLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
