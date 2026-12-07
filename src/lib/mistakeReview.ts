import type {
  AvatarProgress,
  GameMode,
  KaliBagiOperator,
  LearningLogEntry,
  LearningLogMode,
  MathOperator,
  OperationCategory,
  ReviewQueueItem,
} from '../types/app';
import type { DirectMathSpeechRequest } from '../utils/audioManager';

export interface MistakeReviewQuestion {
  id: string;
  signature: string;
  reviewId?: string;
  sourceMode: GameMode;
  logMode: LearningLogMode;
  operation: OperationCategory;
  operator: MathOperator | KaliBagiOperator;
  displayOperator: '+' | '−' | '×' | '÷';
  left: number;
  right: number;
  result: number;
  unknownSlot: 'left' | 'right' | 'result';
  answer: number;
  choices: [number, number, number];
  displayEquation: string;
  spokenText: string;
  directMath?: DirectMathSpeechRequest;
}

const OP_WORDS: Record<OperationCategory, string> = {
  tambah: 'ditambah',
  kurang: 'dikurangi',
  kali: 'dikali',
  bagi: 'dibagi',
};

function operatorToCategory(op: MathOperator | KaliBagiOperator): OperationCategory {
  if (op === '+') return 'tambah';
  if (op === '-') return 'kurang';
  if (op === '×') return 'kali';
  return 'bagi';
}

function categoryToOperator(
  operation: OperationCategory
): { operator: MathOperator | KaliBagiOperator; displayOperator: '+' | '−' | '×' | '÷'; sourceMode: GameMode } {
  if (operation === 'tambah') {
    return { operator: '+', displayOperator: '+', sourceMode: 'tambah-kurang' };
  }
  if (operation === 'kurang') {
    return { operator: '-', displayOperator: '−', sourceMode: 'tambah-kurang' };
  }
  if (operation === 'kali') {
    return { operator: '×', displayOperator: '×', sourceMode: 'kali-bagi' };
  }
  return { operator: '÷', displayOperator: '÷', sourceMode: 'kali-bagi' };
}

function buildDisplayEquation(
  left: number,
  displayOperator: '+' | '−' | '×' | '÷',
  right: number,
  result: number,
  unknownSlot: 'left' | 'right' | 'result'
): string {
  if (unknownSlot === 'left') {
    return `□ ${displayOperator} ${right} = ${result}`;
  }
  if (unknownSlot === 'right') {
    return `${left} ${displayOperator} □ = ${result}`;
  }
  return `${left} ${displayOperator} ${right} = ?`;
}

function buildSpokenText(
  operation: OperationCategory,
  left: number,
  right: number,
  result: number,
  unknownSlot: 'left' | 'right' | 'result'
): string {
  const opWord = OP_WORDS[operation];
  if (unknownSlot === 'left') {
    return `Angka berapa ${opWord} ${right} sama dengan ${result}?`;
  }
  if (unknownSlot === 'right') {
    return `${left} ${opWord} angka berapa sama dengan ${result}?`;
  }
  return `Berapakah ${left} ${opWord} ${right}?`;
}

function buildChoices(answer: number, seedHash: number): [number, number, number] {
  const candidates = new Set<number>([answer]);
  const offsets = [1, -1, 2, -2, 3, -3, 4, 5, -4, 6];
  for (let i = 0; i < offsets.length && candidates.size < 3; i += 1) {
    const offset = offsets[(i + seedHash) % offsets.length];
    const nextVal = answer + offset;
    if (nextVal >= 0 && nextVal !== answer) {
      candidates.add(nextVal);
    }
  }
  let fallback = answer + 1;
  while (candidates.size < 3) {
    candidates.add(fallback);
    fallback += 1;
  }
  const arr = Array.from(candidates).slice(0, 3);
  // Deterministic gentle shuffle based on seedHash
  const rotated: [number, number, number] = [
    arr[seedHash % 3],
    arr[(seedHash + 1) % 3],
    arr[(seedHash + 2) % 3],
  ];
  return rotated;
}

function hashSignature(sig: string): number {
  let hash = 7;
  for (let i = 0; i < sig.length; i += 1) {
    hash = (hash * 31 + sig.charCodeAt(i)) % 997;
  }
  return Math.abs(hash);
}

function buildFromReviewItem(item: ReviewQueueItem): MistakeReviewQuestion {
  const operation = operatorToCategory(item.operator);
  const { operator, displayOperator, sourceMode } = categoryToOperator(operation);
  const unknownSlot = item.unknownSlot ?? 'result';
  const answer =
    unknownSlot === 'left' ? item.left : unknownSlot === 'right' ? item.right : item.result;
  const signature = `${operation}|${item.left}|${item.right}|${item.result}|${unknownSlot}`;

  const spokenText = buildSpokenText(operation, item.left, item.right, item.result, unknownSlot);
  return {
    id: `review-${item.id}`,
    signature,
    reviewId: item.id,
    sourceMode: item.mode ?? sourceMode,
    logMode: item.mode ?? sourceMode,
    operation,
    operator,
    displayOperator,
    left: item.left,
    right: item.right,
    result: item.result,
    unknownSlot,
    answer,
    choices: buildChoices(answer, hashSignature(signature)),
    displayEquation: buildDisplayEquation(item.left, displayOperator, item.right, item.result, unknownSlot),
    spokenText,
    directMath:
      unknownSlot === 'result'
        ? {
            operator,
            left: item.left,
            right: item.right,
            fallbackText: spokenText,
          }
        : undefined,
  };
}

function parseWrongLogEntry(entry: LearningLogEntry): MistakeReviewQuestion | null {
  if (entry.isCorrect) return null;

  // Normalize operators and missing placeholders (□ or ?)
  const normalized = entry.equation
    .replace(/\u2212/g, '-') // unicode minus
    .replace(/[xX]/g, '×')
    .replace(/\//g, '÷')
    .trim();

  // Pattern: "<left> <op> <right> = <rhs>" where one side may be "?" or "□"
  const match = normalized.match(/^(\d+|\?|□)\s*([+\-×÷])\s*(\d+|\?|□)\s*=\s*(\d+|\?|□)$/);
  if (!match) return null;

  const [, rawLeft, rawOp, rawRight, rawResult] = match;
  const { operator, displayOperator, sourceMode } = categoryToOperator(entry.operation);

  let unknownSlot: 'left' | 'right' | 'result' = 'result';
  let left = 0;
  let right = 0;
  let result = 0;

  if (rawLeft === '?' || rawLeft === '□') {
    unknownSlot = 'left';
    left = entry.correctAnswer;
    right = Number.parseInt(rawRight, 10);
    result = Number.parseInt(rawResult, 10);
  } else if (rawRight === '?' || rawRight === '□') {
    unknownSlot = 'right';
    left = Number.parseInt(rawLeft, 10);
    right = entry.correctAnswer;
    result = Number.parseInt(rawResult, 10);
  } else {
    unknownSlot = 'result';
    left = Number.parseInt(rawLeft, 10);
    right = Number.parseInt(rawRight, 10);
    result = entry.correctAnswer;
  }

  if (Number.isNaN(left) || Number.isNaN(right) || Number.isNaN(result)) {
    return null;
  }

  // Keep rawOp check clean to avoid lint warning
  if (!rawOp) return null;

  const signature = `${entry.operation}|${left}|${right}|${result}|${unknownSlot}`;
  const spokenText = buildSpokenText(entry.operation, left, right, result, unknownSlot);
  return {
    id: `log-review-${entry.id}`,
    signature,
    sourceMode,
    logMode: entry.mode,
    operation: entry.operation,
    operator,
    displayOperator,
    left,
    right,
    result,
    unknownSlot,
    answer: entry.correctAnswer,
    choices: buildChoices(entry.correctAnswer, hashSignature(signature)),
    displayEquation: buildDisplayEquation(left, displayOperator, right, result, unknownSlot),
    spokenText,
    directMath:
      unknownSlot === 'result'
        ? {
            operator,
            left,
            right,
            fallbackText: spokenText,
          }
        : undefined,
  };
}

/**
 * Collects unique difficult math questions from both the spaced-review queue
 * and recent wrong entries in the Learning Log (excluding ones already mastered later in the log).
 */
export function collectMistakeReviewQuestions(profile: AvatarProgress): MistakeReviewQuestion[] {
  const seen = new Set<string>();
  const questions: MistakeReviewQuestion[] = [];

  // 1. Always prioritize unresolved spaced-review queue items
  for (const item of profile.reviewQueue ?? []) {
    const q = buildFromReviewItem(item);
    if (!seen.has(q.signature)) {
      seen.add(q.signature);
      questions.push(q);
    }
  }

  // 2. Track equations that were already answered correctly MORE recently in the log
  const resolvedLogEquations = new Set<string>();
  for (const entry of profile.learningLog ?? []) {
    const cleanEq = entry.equation.replace(/\s+/g, ' ').trim();
    if (entry.isCorrect) {
      resolvedLogEquations.add(`${entry.operation}|${cleanEq}`);
      continue;
    }
    if (resolvedLogEquations.has(`${entry.operation}|${cleanEq}`)) {
      continue;
    }
    const parsed = parseWrongLogEntry(entry);
    if (parsed && !seen.has(parsed.signature)) {
      seen.add(parsed.signature);
      questions.push(parsed);
    }
  }

  return questions.slice(0, 8);
}
