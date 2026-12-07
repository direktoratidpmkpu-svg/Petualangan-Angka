import { KILAT_TOTAL_QUESTIONS } from '../constants/kilat';
import type { KilatQuestion, OperationCategory } from '../types/app';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildChoices(answer: number): [number, number, number] {
  const distractors: number[] = [];
  const deltas = shuffle([-3, -2, -1, 1, 2, 3, -4, 4, 5, -5]);

  for (const delta of deltas) {
    const candidate = answer + delta;
    if (candidate >= 0 && candidate !== answer && !distractors.includes(candidate)) {
      distractors.push(candidate);
    }
    if (distractors.length === 2) break;
  }

  let fallback = 1;
  while (distractors.length < 2) {
    const candidate = answer + fallback;
    if (!distractors.includes(candidate)) {
      distractors.push(candidate);
    }
    fallback += 1;
  }

  const combined = shuffle([answer, distractors[0], distractors[1]]);
  return [combined[0], combined[1], combined[2]];
}

function createOperationOperands(
  operation: OperationCategory,
  maxNumberSetting: number
): Omit<KilatQuestion, 'id' | 'choices'> {
  const safeMax = Math.max(10, Math.min(50, Math.floor(maxNumberSetting)));

  if (operation === 'tambah') {
    const ceiling = Math.min(safeMax, 30);
    const left = randInt(2, Math.max(5, Math.floor(ceiling * 0.65)));
    const maxRight = Math.max(2, ceiling - left);
    const right = randInt(1, Math.min(12, maxRight));
    return {
      operation: 'tambah',
      operatorSymbol: '+',
      speechOperator: '+',
      left,
      right,
      answer: left + right,
    };
  }

  if (operation === 'kurang') {
    const ceiling = Math.min(safeMax, 30);
    const left = randInt(5, Math.max(10, ceiling));
    const right = randInt(1, Math.max(2, left - 1));
    return {
      operation: 'kurang',
      operatorSymbol: '−',
      speechOperator: '-',
      left,
      right,
      answer: left - right,
    };
  }

  if (operation === 'kali') {
    const maxFactor = safeMax >= 30 ? 9 : safeMax >= 20 ? 7 : 5;
    const left = randInt(2, Math.min(maxFactor, 6));
    const right = randInt(2, Math.min(maxFactor, 8));
    return {
      operation: 'kali',
      operatorSymbol: '×',
      speechOperator: '×',
      left,
      right,
      answer: left * right,
    };
  }

  // Bagi: clean exact integer division
  const maxDivisor = safeMax >= 30 ? 8 : 6;
  const maxQuotient = safeMax >= 30 ? 9 : 6;
  const right = randInt(2, maxDivisor);
  const answer = randInt(2, maxQuotient);
  const left = right * answer;
  return {
    operation: 'bagi',
    operatorSymbol: '÷',
    speechOperator: '÷',
    left,
    right,
    answer,
  };
}

/**
 * Generates 10 random questions guaranteed to include ALL 4 math categories
 * (tambah, kurang, kali, bagi) in a freshly shuffled order.
 */
export function generateKilatDeck(maxNumberSetting = 20): KilatQuestion[] {
  // Base 2 of each category (8) + 2 random extra categories = 10 questions
  const extras = shuffle<OperationCategory>(['tambah', 'kurang', 'kali', 'bagi']).slice(0, 2);
  const operationPlan = shuffle<OperationCategory>([
    'tambah',
    'tambah',
    'kurang',
    'kurang',
    'kali',
    'kali',
    'bagi',
    'bagi',
    ...extras,
  ]).slice(0, KILAT_TOTAL_QUESTIONS);

  const usedKeys = new Set<string>();
  const deck: KilatQuestion[] = [];

  for (let i = 0; i < operationPlan.length; i += 1) {
    const op = operationPlan[i];
    let candidate = createOperationOperands(op, maxNumberSetting);

    for (let attempt = 0; attempt < 12; attempt += 1) {
      const sig = `${candidate.operation}:${candidate.left}:${candidate.right}`;
      if (!usedKeys.has(sig)) {
        usedKeys.add(sig);
        break;
      }
      candidate = createOperationOperands(op, maxNumberSetting);
    }

    deck.push({
      ...candidate,
      id: `kilat-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      choices: buildChoices(candidate.answer),
    });
  }

  return deck;
}
