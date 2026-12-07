import {
  TEBAK_GAMBAR_ITEMS,
  type TebakGambarFilter,
  type TebakGambarQuestion,
} from '../constants/tebakGambar';
import type { OperationCategory } from '../types/app';

const MIN_VISUAL_COUNT = 1;
const MAX_VISUAL_COUNT = 12;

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

function pickDistractorCounts(answer: number): [number, number, number] {
  const candidates: number[] = [];
  const offsets = shuffle([-2, -1, 1, 2, -3, 3]);

  for (const delta of offsets) {
    const val = answer + delta;
    if (
      val >= MIN_VISUAL_COUNT &&
      val <= MAX_VISUAL_COUNT &&
      val !== answer &&
      !candidates.includes(val)
    ) {
      candidates.push(val);
    }
    if (candidates.length === 2) break;
  }

  // Fallback sweep if answer is near boundary
  for (let val = MIN_VISUAL_COUNT; val <= MAX_VISUAL_COUNT && candidates.length < 2; val += 1) {
    if (val !== answer && !candidates.includes(val)) {
      candidates.push(val);
    }
  }

  const combined = shuffle([answer, candidates[0], candidates[1]]);
  return [combined[0], combined[1], combined[2]];
}

function pickOperationForFilter(filter: TebakGambarFilter, index: number): OperationCategory {
  if (filter === 'tambah') return 'tambah';
  if (filter === 'kurang') return 'kurang';
  if (filter === 'kali-bagi') {
    return index % 2 === 0 ? 'kali' : 'bagi';
  }
  // Campur: friendly mix favoring + and − first, then × and ÷
  const cycle: OperationCategory[] = ['tambah', 'kurang', 'tambah', 'kali', 'bagi', 'kurang'];
  return cycle[index % cycle.length];
}

function generateOperandsForOperation(
  operation: OperationCategory,
  maxNumberSetting: number
): {
  left: number;
  right: number;
  answer: number;
  operatorSymbol: '+' | '−' | '×' | '÷';
  speechOperator: '+' | '-' | '×' | '÷';
} {
  const visualCeiling = Math.min(MAX_VISUAL_COUNT, Math.max(8, maxNumberSetting));

  if (operation === 'tambah') {
    const answer = randInt(2, visualCeiling);
    const left = randInt(1, answer - 1);
    const right = answer - left;
    return { left, right, answer, operatorSymbol: '+', speechOperator: '+' };
  }

  if (operation === 'kurang') {
    const answer = randInt(1, Math.max(6, visualCeiling - 2));
    const maxSub = Math.min(8, Math.max(2, maxNumberSetting - answer));
    const right = randInt(1, Math.max(2, Math.min(6, maxSub)));
    const left = answer + right;
    return { left, right, answer, operatorSymbol: '−', speechOperator: '-' };
  }

  if (operation === 'kali') {
    const allPairs: Array<[number, number]> = [
      [2, 2],
      [2, 3],
      [3, 2],
      [2, 4],
      [4, 2],
      [2, 5],
      [5, 2],
      [3, 3],
      [3, 4],
      [4, 3],
      [2, 6],
      [6, 2],
      [1, 5],
      [1, 6],
    ];
    const validPairs = allPairs.filter(([a, b]) => a * b <= visualCeiling);

    const pool: Array<[number, number]> =
      validPairs.length > 0 ? validPairs : [[2, 2], [2, 3], [3, 2], [2, 4]];
    const [left, right] = pool[randInt(0, pool.length - 1)];
    return {
      left,
      right,
      answer: left * right,
      operatorSymbol: '×',
      speechOperator: '×',
    };
  }

  // Bagi: clean integer results between 2 and 6 (super visual and countable!)
  const allDivs: Array<[number, number, number]> = [
    [4, 2, 2],
    [6, 2, 3],
    [6, 3, 2],
    [8, 2, 4],
    [8, 4, 2],
    [9, 3, 3],
    [10, 2, 5],
    [10, 5, 2],
    [12, 2, 6],
    [12, 3, 4],
    [12, 4, 3],
    [12, 6, 2],
    [15, 3, 5],
    [16, 4, 4],
    [18, 3, 6],
  ];
  const validDivs = allDivs.filter(
    ([dividend, , quotient]) =>
      dividend <= Math.max(12, maxNumberSetting) && quotient <= visualCeiling
  );

  const pool: Array<[number, number, number]> =
    validDivs.length > 0 ? validDivs : [[6, 2, 3], [8, 2, 4], [10, 2, 5]];
  const [left, right, answer] = pool[randInt(0, pool.length - 1)];
  return {
    left,
    right,
    answer,
    operatorSymbol: '÷',
    speechOperator: '÷',
  };
}

/**
 * Splits a visual emoji count (1..12) into neat balanced rows so kids can count
 * and subitize effortlessly without crowded single lines.
 */
export function splitCountIntoVisualRows(count: number): number[] {
  const safe = Math.max(1, Math.min(12, Math.floor(count)));
  if (safe <= 5) return [safe];
  if (safe === 6) return [3, 3];
  if (safe === 7) return [4, 3];
  if (safe === 8) return [4, 4];
  if (safe === 9) return [5, 4];
  if (safe === 10) return [5, 5];
  if (safe === 11) return [4, 4, 3];
  return [4, 4, 4];
}

export function generateTebakGambarSession(
  filter: TebakGambarFilter,
  totalQuestions: number,
  maxNumberSetting = 12
): TebakGambarQuestion[] {
  const safeCount = Math.max(3, Math.min(12, Math.floor(totalQuestions)));
  const shuffledItems = shuffle(TEBAK_GAMBAR_ITEMS);
  const usedSignatures = new Set<string>();
  const questions: TebakGambarQuestion[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const operation = pickOperationForFilter(filter, i);
    const item = shuffledItems[i % shuffledItems.length];

    let chosen = generateOperandsForOperation(operation, maxNumberSetting);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const sig = `${operation}:${chosen.left}:${chosen.right}`;
      if (!usedSignatures.has(sig)) {
        usedSignatures.add(sig);
        break;
      }
      chosen = generateOperandsForOperation(operation, maxNumberSetting);
    }

    questions.push({
      id: `tg-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      operation,
      operatorSymbol: chosen.operatorSymbol,
      speechOperator: chosen.speechOperator,
      left: chosen.left,
      right: chosen.right,
      answer: chosen.answer,
      item,
      choiceCounts: pickDistractorCounts(chosen.answer),
    });
  }

  return questions;
}
