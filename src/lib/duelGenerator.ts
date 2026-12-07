import { DUEL_TOTAL_QUESTIONS, getDuelDifficultyConfig } from '../constants/duel';
import type { DuelDifficulty, DuelOperation, DuelQuestion } from '../types/app';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildSmartChoices(answer: number, operation: DuelOperation): [number, number, number] {
  const candidates = new Set<number>([answer]);
  const offsets =
    operation === 'kali'
      ? [-3, -2, -1, 1, 2, 3, 4, -4, 5, -5]
      : [-2, -1, 1, 2, 3, -3, 4, -4];

  for (const offset of shuffle(offsets)) {
    if (candidates.size >= 3) break;
    const candidate = answer + offset;
    if (candidate >= 0 && candidate !== answer) {
      candidates.add(candidate);
    }
  }

  let fallback = 1;
  while (candidates.size < 3) {
    if (!candidates.has(answer + fallback)) {
      candidates.add(answer + fallback);
    }
    fallback += 1;
  }

  const ordered = shuffle(Array.from(candidates));
  return [ordered[0], ordered[1], ordered[2]];
}

function generateSingleDuelQuestion(
  operation: DuelOperation,
  difficulty: DuelDifficulty,
  index: number
): DuelQuestion {
  let left = 2;
  let right = 2;
  let answer = 4;
  let operatorSymbol: DuelQuestion['operatorSymbol'] = '+';

  if (operation === 'tambah') {
    operatorSymbol = '+';
    const maxResult = difficulty === 'santai' ? 10 : difficulty === 'seru' ? 20 : 50;
    const minResult = difficulty === 'santai' ? 3 : difficulty === 'seru' ? 7 : 15;
    answer = randInt(minResult, maxResult);
    left = randInt(1, Math.max(1, answer - 1));
    right = answer - left;
  } else if (operation === 'kurang') {
    operatorSymbol = '−';
    const maxLeft = difficulty === 'santai' ? 10 : difficulty === 'seru' ? 20 : 50;
    const minLeft = difficulty === 'santai' ? 3 : difficulty === 'seru' ? 8 : 16;
    left = randInt(minLeft, maxLeft);
    right = randInt(1, Math.max(1, left - 1));
    answer = left - right;
  } else if (operation === 'kali') {
    operatorSymbol = '×';
    const maxFactorA = difficulty === 'santai' ? 5 : difficulty === 'seru' ? 8 : 10;
    const maxFactorB = difficulty === 'santai' ? 5 : difficulty === 'seru' ? 7 : 10;
    const minFactor = difficulty === 'santai' ? 1 : 2;
    left = randInt(minFactor, maxFactorA);
    right = randInt(minFactor, maxFactorB);
    answer = left * right;
  } else {
    operatorSymbol = '÷';
    const maxDivisor = difficulty === 'santai' ? 5 : difficulty === 'seru' ? 7 : 9;
    const maxQuotient = difficulty === 'santai' ? 5 : difficulty === 'seru' ? 8 : 10;
    const minVal = difficulty === 'santai' ? 1 : 2;
    right = randInt(minVal, maxDivisor);
    answer = randInt(minVal, maxQuotient);
    left = right * answer;
  }

  return {
    id: `duel-${operation}-${difficulty}-${index}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    operation,
    operatorSymbol,
    left,
    right,
    answer,
    choices: buildSmartChoices(answer, operation),
  };
}

/**
 * Generates 10 unique randomized math questions for a Duel Lala match.
 */
export function generateDuelSession(
  operation: DuelOperation,
  difficulty: DuelDifficulty,
  count: number = DUEL_TOTAL_QUESTIONS
): DuelQuestion[] {
  const questions: DuelQuestion[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < count; i += 1) {
    let chosen: DuelQuestion | null = null;
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const candidate = generateSingleDuelQuestion(operation, difficulty, i);
      const key = `${candidate.left}${candidate.operatorSymbol}${candidate.right}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        chosen = candidate;
        break;
      }
    }
    questions.push(chosen ?? generateSingleDuelQuestion(operation, difficulty, i));
  }

  return questions;
}

/**
 * Computes Lala AI's randomized thinking time and whether she answers accurately on this round.
 */
export function rollLalaAiTurn(difficulty: DuelDifficulty): {
  delayMs: number;
  willAnswerCorrectly: boolean;
} {
  const cfg = getDuelDifficultyConfig(difficulty);
  const delayMs = randInt(cfg.minDelayMs, cfg.maxDelayMs);
  const willAnswerCorrectly = Math.random() < cfg.lalaAccuracy;
  return { delayMs, willAnswerCorrectly };
}
