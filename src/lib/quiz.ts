import "server-only";

type GradableQuestion = {
  id: string;
  points: number;
  options: { id: string; isCorrect: boolean }[];
};

export type Answers = Record<string, string[]>;

/** All-or-nothing per question: the picked set must equal the correct set. */
export function isCorrect(q: GradableQuestion, picked: string[] = []) {
  const correct = q.options.filter((o) => o.isCorrect).map((o) => o.id).sort();
  const chosen = [...new Set(picked)].sort();
  return correct.length === chosen.length && correct.every((id, i) => id === chosen[i]);
}

export function grade(questions: GradableQuestion[], answers: Answers, passPercent: number) {
  let score = 0;
  let maxScore = 0;
  for (const q of questions) {
    maxScore += q.points;
    if (isCorrect(q, answers[q.id])) score += q.points;
  }
  const percent = maxScore === 0 ? 0 : Math.round((score / maxScore) * 100);
  return { score, maxScore, percent, passed: percent >= passPercent };
}

export function shuffle<T>(items: T[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Small grace period so a submit sent right at the deadline still counts. */
export const DEADLINE_GRACE_MS = 15_000;

export function parseAnswers(raw: unknown): Answers {
  if (!raw || typeof raw !== "object") return {};
  const out: Answers = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === "string").slice(0, 20);
  }
  return out;
}
