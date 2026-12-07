import type {
  OperationCategory,
  TimeChallengeLevel,
  TimeChallengeMode,
  TimeChallengeQuestion,
} from '../types/app';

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

function pickOperationForMode(
  mode: TimeChallengeMode,
  sequenceIndex: number
): OperationCategory {
  if (mode === 'tambah') return 'tambah';
  if (mode === 'tambah-kurang') {
    const pool: OperationCategory[] = ['tambah', 'kurang'];
    return pool[(sequenceIndex + randInt(0, 1)) % pool.length];
  }
  if (mode === 'kali-bagi') {
    const pool: OperationCategory[] = ['kali', 'bagi'];
    return pool[(sequenceIndex + randInt(0, 1)) % pool.length];
  }
  const allOps: OperationCategory[] = ['tambah', 'kurang', 'kali', 'bagi'];
  return allOps[(sequenceIndex + randInt(0, 3)) % allOps.length];
}

function buildCalmChoices(
  answer: number,
  operation: OperationCategory
): [number, number, number] {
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

function buildQuestion(
  operation: OperationCategory,
  level: TimeChallengeLevel,
  sequenceIndex: number
): TimeChallengeQuestion {
  let left = 2;
  let right = 3;
  let answer = 5;
  let operatorSymbol: TimeChallengeQuestion['operatorSymbol'] = '+';

  if (operation === 'tambah') {
    operatorSymbol = '+';
    const maxResult = level === 'santai' ? 10 : level === 'seru' ? 20 : 40;
    const minResult = level === 'santai' ? 3 : level === 'seru' ? 6 : 12;
    answer = randInt(minResult, maxResult);
    left = randInt(1, Math.max(1, answer - 1));
    right = answer - left;
  } else if (operation === 'kurang') {
    operatorSymbol = '−';
    const maxLeft = level === 'santai' ? 10 : level === 'seru' ? 20 : 40;
    const minLeft = level === 'santai' ? 3 : level === 'seru' ? 7 : 14;
    left = randInt(minLeft, maxLeft);
    right = randInt(1, Math.max(1, left - 1));
    answer = left - right;
  } else if (operation === 'kali') {
    operatorSymbol = '×';
    const maxA = level === 'santai' ? 5 : level === 'seru' ? 7 : 10;
    const maxB = level === 'santai' ? 5 : level === 'seru' ? 7 : 9;
    const minFactor = level === 'santai' ? 1 : 2;
    left = randInt(minFactor, maxA);
    right = randInt(minFactor, maxB);
    answer = left * right;
  } else {
    operatorSymbol = '÷';
    const maxDivisor = level === 'santai' ? 5 : level === 'seru' ? 7 : 9;
    const maxQuotient = level === 'santai' ? 5 : level === 'seru' ? 7 : 10;
    const minVal = level === 'santai' ? 1 : 2;
    right = randInt(minVal, maxDivisor);
    answer = randInt(minVal, maxQuotient);
    left = right * answer;
  }

  return {
    id: `tc-${operation}-${level}-${sequenceIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    operation,
    operatorSymbol,
    left,
    right,
    answer,
    choices: buildCalmChoices(answer, operation),
  };
}

/**
 * Generates the next continuous math question for Tantangan Waktu,
 * avoiding repeating the immediately preceding equations so every tap feels fresh.
 */
export function generateNextTimeChallengeQuestion(
  mode: TimeChallengeMode,
  level: TimeChallengeLevel,
  sequenceIndex: number,
  recentKeys: readonly string[] = []
): TimeChallengeQuestion {
  const recentSet = new Set(recentKeys.slice(-6));

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const operation = pickOperationForMode(mode, sequenceIndex + attempt);
    const candidate = buildQuestion(operation, level, sequenceIndex);
    const key = `${candidate.left}${candidate.operatorSymbol}${candidate.right}`;
    if (!recentSet.has(key)) {
      return candidate;
    }
  }

  const fallbackOp = pickOperationForMode(mode, sequenceIndex);
  return buildQuestion(fallbackOp, level, sequenceIndex);
}
