import {
  buildItemCycle,
  buildSmartChoices,
  getTambahKurangSignature,
  pickFriendlyItemExcluding,
  shuffleArray,
  type FriendlyItem,
} from './quizHelpers';
import type {
  FriendlyItemName,
  MathOperator,
  MathQuestion,
  ReviewQueueItem,
  TambahKurangSubMode,
} from '../types/app';

function randInt(min: number, max: number): number {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  if (high <= low) return low;
  return Math.floor(Math.random() * (high - low + 1)) + low;
}

function formatFeedback(left: number, op: MathOperator, right: number, result: number): string {
  const opWord = op === '+' ? 'tambah' : 'kurang';
  return `Betul! ${left} ${opWord} ${right} = ${result}. Satu bintang untukmu!`;
}

function getPlausibleTambahKurangErrors(
  operator: MathOperator,
  left: number,
  right: number,
  result: number,
  unknownSlot: 'left' | 'right' | 'result'
): number[] {
  if (unknownSlot === 'result') {
    if (operator === '+') {
      // Common mistakes: subtracted instead of added, or off-by-one/two
      return [Math.abs(left - right), result + 1, result - 1, result + 2, result - 2];
    }
    // Subtraction common mistakes: added instead of subtracted, confused right with answer
    return [left + right, right, result + 1, result - 1, result + 2, result - 2];
  }

  if (operator === '+') {
    if (unknownSlot === 'left') {
      // ? + right = result -> child may add result + right or pick right
      return [result + right, right, left + 1, left - 1, left + 2];
    }
    // left + ? = result -> child may add left + result or pick left
    return [result + left, left, right + 1, right - 1, right + 2];
  }

  // ? - right = result -> child may subtract result - right instead of adding
  return [Math.abs(result - right), result, left + 1, left - 1, left + 2];
}

function makeDirectQuestion(
  id: string,
  operator: MathOperator,
  maxNumber: number,
  item: FriendlyItem,
  recentPositions: number[],
  pairLabel?: string,
  preset?: { left: number; right: number; result: number; reviewSourceId?: string }
): MathQuestion {
  const cap = Math.max(5, maxNumber);
  let left: number;
  let right: number;
  let result: number;

  if (preset) {
    ({ left, right, result } = preset);
  } else if (operator === '+') {
    result = randInt(2, cap);
    left = randInt(1, result - 1);
    right = result - left;
  } else {
    left = randInt(2, cap);
    right = randInt(1, left);
    result = left - right;
  }

  const plausibleErrors = getPlausibleTambahKurangErrors(
    operator,
    left,
    right,
    result,
    'result'
  );

  return {
    id,
    kind: 'direct',
    operator,
    left,
    right,
    result,
    unknownSlot: 'result',
    answer: result,
    choices: buildSmartChoices({
      answer: result,
      minValue: 0,
      maxNumber: cap,
      plausibleErrors,
      recentPositions,
    }),
    promptLabel: operator === '+' ? 'Berapa semuanya?' : 'Berapa yang tersisa?',
    feedbackText: formatFeedback(left, operator, right, result),
    pairLabel,
    itemEmoji: item.emoji,
    itemName: item.name,
    reviewSourceId: preset?.reviewSourceId,
  };
}

function makeStoryQuestion(
  id: string,
  operator: MathOperator,
  maxNumber: number,
  item: FriendlyItem,
  recentPositions: number[],
  preset?: { left: number; right: number; result: number; reviewSourceId?: string }
): MathQuestion {
  const cap = Math.max(5, maxNumber);

  if (operator === '+') {
    const result = preset ? preset.result : randInt(2, cap);
    const left = preset ? preset.left : randInt(1, result - 1);
    const right = preset ? preset.right : result - left;
    const plausibleErrors = getPlausibleTambahKurangErrors('+', left, right, result, 'result');
    return {
      id,
      kind: 'story',
      operator: '+',
      left,
      right,
      result,
      unknownSlot: 'result',
      answer: result,
      choices: buildSmartChoices({
        answer: result,
        minValue: 0,
        maxNumber: cap,
        plausibleErrors,
        recentPositions,
      }),
      promptLabel: 'Cerita Lala',
      storyText: `Lala punya ${left} ${item.name}. Ia ${item.addVerb} ${right} ${item.name} lagi. Berapa ${item.name} Lala sekarang?`,
      feedbackText: formatFeedback(left, '+', right, result),
      itemEmoji: item.emoji,
      itemName: item.name,
      reviewSourceId: preset?.reviewSourceId,
    };
  }

  const left = preset ? preset.left : randInt(2, cap);
  const right = preset ? preset.right : randInt(1, Math.max(1, left - 1));
  const result = preset ? preset.result : left - right;
  const plausibleErrors = getPlausibleTambahKurangErrors('-', left, right, result, 'result');
  return {
    id,
    kind: 'story',
    operator: '-',
    left,
    right,
    result,
    unknownSlot: 'result',
    answer: result,
    choices: buildSmartChoices({
      answer: result,
      minValue: 0,
      maxNumber: cap,
      plausibleErrors,
      recentPositions,
    }),
    promptLabel: 'Cerita Lala',
    storyText: `Lala membawa ${left} ${item.name}. Lalu Lala ${item.subVerb} ${right} ${item.name} kepada temannya. Berapa ${item.name} Lala yang tersisa?`,
    feedbackText: formatFeedback(left, '-', right, result),
    itemEmoji: item.emoji,
    itemName: item.name,
    reviewSourceId: preset?.reviewSourceId,
  };
}

function makeMissingNumberQuestion(
  id: string,
  operator: MathOperator,
  maxNumber: number,
  item: FriendlyItem,
  recentPositions: number[],
  preset?: {
    left: number;
    right: number;
    result: number;
    unknownSlot?: 'left' | 'right' | 'result';
    reviewSourceId?: string;
  }
): MathQuestion {
  const cap = Math.max(5, maxNumber);

  if (operator === '+') {
    const result = preset ? preset.result : randInt(3, cap);
    const left = preset ? preset.left : randInt(1, result - 1);
    const right = preset ? preset.right : result - left;
    const hideLeft =
      preset?.unknownSlot === 'left'
        ? true
        : preset?.unknownSlot === 'right'
          ? false
          : Math.random() < 0.55;

    if (hideLeft) {
      const plausibleErrors = getPlausibleTambahKurangErrors('+', left, right, result, 'left');
      return {
        id,
        kind: 'missing',
        operator: '+',
        left,
        right,
        result,
        unknownSlot: 'left',
        answer: left,
        choices: buildSmartChoices({
          answer: left,
          minValue: 0,
          maxNumber: cap,
          plausibleErrors,
          recentPositions,
        }),
        promptLabel: 'Angka berapa yang hilang?',
        storyText: `Lala punya beberapa ${item.name}. Setelah ditambah ${right} ${item.name} lagi, jumlahnya menjadi ${result}.`,
        hintText: `Petunjuk lembut: Coba hitung, angka berapa yang kalau ditambah ${right} hasilnya ${result}?`,
        feedbackText: formatFeedback(left, '+', right, result),
        itemEmoji: item.emoji,
        itemName: item.name,
        reviewSourceId: preset?.reviewSourceId,
      };
    }

    const plausibleErrors = getPlausibleTambahKurangErrors('+', left, right, result, 'right');
    return {
      id,
      kind: 'missing',
      operator: '+',
      left,
      right,
      result,
      unknownSlot: 'right',
      answer: right,
      choices: buildSmartChoices({
        answer: right,
        minValue: 0,
        maxNumber: cap,
        plausibleErrors,
        recentPositions,
      }),
      promptLabel: 'Angka berapa yang hilang?',
      storyText: `Lala sudah punya ${left} ${item.name}. Lala perlu berapa ${item.name} lagi supaya semuanya menjadi ${result}?`,
      hintText: `Petunjuk lembut: Hitung pelan-pelan dari ${left} maju sampai ${result}.`,
      feedbackText: formatFeedback(left, '+', right, result),
      itemEmoji: item.emoji,
      itemName: item.name,
      reviewSourceId: preset?.reviewSourceId,
    };
  }

  // Subtraction missing number (e.g. ? - 1 = 0 or ? - 2 = 3)
  const left = preset ? preset.left : randInt(2, cap);
  const right = preset ? preset.right : randInt(1, left);
  const result = preset ? preset.result : left - right;
  const plausibleErrors = getPlausibleTambahKurangErrors('-', left, right, result, 'left');

  return {
    id,
    kind: 'missing',
    operator: '-',
    left,
    right,
    result,
    unknownSlot: 'left',
    answer: left,
    choices: buildSmartChoices({
      answer: left,
      minValue: 0,
      maxNumber: cap,
      plausibleErrors,
      recentPositions,
    }),
    promptLabel: 'Angka berapa yang hilang?',
    storyText: `Awalnya ada beberapa ${item.name} di keranjang Lala. Setelah diambil ${right} ${item.name}, sekarang tersisa ${result}.`,
    hintText: `Petunjuk lembut: Gabungkan kembali ${result} yang tersisa dengan ${right} yang diambil.`,
    feedbackText: formatFeedback(left, '-', right, result),
    itemEmoji: item.emoji,
    itemName: item.name,
    reviewSourceId: preset?.reviewSourceId,
  };
}

/**
 * Enumerates a guaranteed unseen (left, right, result) tuple for the given operator and cap.
 */
function pickGuaranteedUniqueOperands(
  operator: MathOperator,
  kind: 'direct' | 'story' | 'missing',
  cap: number,
  seenSignatures: Set<string>
): { left: number; right: number; result: number } {
  const candidates: Array<{ left: number; right: number; result: number; sig: string }> = [];

  if (operator === '+') {
    const minSum = kind === 'missing' ? 3 : 2;
    for (let sum = minSum; sum <= cap; sum += 1) {
      for (let left = 1; left < sum; left += 1) {
        const right = sum - left;
        const sig = getTambahKurangSignature('+', left, right);
        if (!seenSignatures.has(sig)) {
          candidates.push({ left, right, result: sum, sig });
        }
      }
    }
  } else {
    for (let left = 2; left <= cap; left += 1) {
      const maxRight = kind === 'story' ? Math.max(1, left - 1) : left;
      for (let right = 1; right <= maxRight; right += 1) {
        const sig = getTambahKurangSignature('-', left, right);
        if (!seenSignatures.has(sig)) {
          candidates.push({ left, right, result: left - right, sig });
        }
      }
    }
  }

  if (candidates.length > 0) {
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    seenSignatures.add(picked.sig);
    return { left: picked.left, right: picked.right, result: picked.result };
  }

  // Fallback if entire numeric space exhausted
  if (operator === '+') {
    const result = randInt(2, cap);
    const left = randInt(1, result - 1);
    return { left, right: result - left, result };
  }
  const left = randInt(2, cap);
  const right = randInt(1, left);
  return { left, right, result: left - right };
}

function buildReviewQuestion(
  review: ReviewQueueItem,
  id: string,
  kind: 'direct' | 'story' | 'missing',
  maxNumber: number,
  item: FriendlyItem,
  recentPositions: number[]
): MathQuestion {
  const op = review.operator as MathOperator;
  const effectiveCap = Math.max(maxNumber, review.left, review.right, review.result);

  // Subtle natural variation for addition: optionally commute left & right while keeping exact reviewSourceId
  let left = review.left;
  let right = review.right;
  const result = review.result;
  if (op === '+' && left !== right && Math.random() < 0.45) {
    [left, right] = [right, left];
  }

  const slot = review.unknownSlot ?? 'result';
  if (slot !== 'result' || kind === 'missing') {
    if (op === '+' && result >= 3) {
      return makeMissingNumberQuestion(id, '+', effectiveCap, item, recentPositions, {
        left,
        right,
        result,
        unknownSlot: slot !== 'result' ? slot : undefined,
        reviewSourceId: review.id,
      });
    }
    if (op === '-' && left >= 2 && right >= 1) {
      return makeMissingNumberQuestion(id, '-', effectiveCap, item, recentPositions, {
        left,
        right,
        result,
        unknownSlot: 'left',
        reviewSourceId: review.id,
      });
    }
  }

  if (kind === 'story' && (op === '+' || left > right)) {
    return makeStoryQuestion(id, op, effectiveCap, item, recentPositions, {
      left,
      right,
      result,
      reviewSourceId: review.id,
    });
  }

  return makeDirectQuestion(id, op, effectiveCap, item, recentPositions, undefined, {
    left,
    right,
    result,
    reviewSourceId: review.id,
  });
}

export function generateTambahKurangPairForStep(
  pairIdx: number,
  stepMaxNumber: number,
  usedKeys: Set<string> = new Set(),
  recentPositions: number[] = [],
  itemPair?: [FriendlyItem, FriendlyItem],
  reviewSeed?: ReviewQueueItem
): [MathQuestion, MathQuestion] {
  const cap = Math.max(5, stepMaxNumber);
  const stamp = Date.now();
  let a = 2;
  let b = 1;
  let sum = 3;
  let reviewSourceId: string | undefined;

  if (reviewSeed) {
    if (reviewSeed.operator === '+' && reviewSeed.result <= cap && reviewSeed.left >= 1 && reviewSeed.right >= 1) {
      const key = `${Math.min(reviewSeed.left, reviewSeed.right)}-${Math.max(reviewSeed.left, reviewSeed.right)}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        a = reviewSeed.left;
        b = reviewSeed.right;
        sum = reviewSeed.result;
        reviewSourceId = reviewSeed.id;
      }
    } else if (
      reviewSeed.operator === '-' &&
      reviewSeed.left <= cap &&
      reviewSeed.right >= 1 &&
      reviewSeed.result >= 1
    ) {
      const key = `${Math.min(reviewSeed.result, reviewSeed.right)}-${Math.max(reviewSeed.result, reviewSeed.right)}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        a = reviewSeed.result;
        b = reviewSeed.right;
        sum = reviewSeed.left;
        reviewSourceId = reviewSeed.id;
      }
    }
  }

  if (!reviewSourceId) {
    let found = false;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const candidateSum = randInt(3, cap);
      const candidateA = randInt(1, candidateSum - 1);
      const candidateB = candidateSum - candidateA;
      const key = `${Math.min(candidateA, candidateB)}-${Math.max(candidateA, candidateB)}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        a = candidateA;
        b = candidateB;
        sum = candidateSum;
        found = true;
        break;
      }
    }

    if (!found) {
      // Deterministic scan to guarantee distinct pair
      outer: for (let candidateSum = 3; candidateSum <= cap; candidateSum += 1) {
        for (let candidateA = 1; candidateA < candidateSum; candidateA += 1) {
          const candidateB = candidateSum - candidateA;
          const key = `${Math.min(candidateA, candidateB)}-${Math.max(candidateA, candidateB)}`;
          if (!usedKeys.has(key)) {
            usedKeys.add(key);
            a = candidateA;
            b = candidateB;
            sum = candidateSum;
            break outer;
          }
        }
      }
    }
  }

  const [item1, item2] = itemPair ?? (buildItemCycle(2) as [FriendlyItem, FriendlyItem]);

  const qAdd = makeDirectQuestion(
    `q-${stamp}-p${pairIdx}-add`,
    '+',
    cap,
    item1,
    recentPositions,
    `Pasangan ${pairIdx} · Tambah`,
    {
      left: a,
      right: b,
      result: sum,
      reviewSourceId: reviewSeed?.operator === '+' ? reviewSourceId : undefined,
    }
  );
  qAdd.hintText = `Ingat angkanya ya: ${a}, ${b}, dan hasilnya nanti akan dipakai di soal berikutnya!`;

  const qSub = makeDirectQuestion(
    `q-${stamp}-p${pairIdx}-sub`,
    '-',
    cap,
    item2,
    recentPositions,
    `Pasangan ${pairIdx} · Kebalikannya`,
    {
      left: sum,
      right: b,
      result: a,
      reviewSourceId: reviewSeed?.operator === '-' ? reviewSourceId : undefined,
    }
  );
  qSub.hintText = `Petunjuk lembut: Tadi ${a} + ${b} = ${sum}. Jadi kalau ${sum} dikurangi ${b}, sisanya berapa?`;

  return [qAdd, qSub];
}

function generateFactFamilyQuestions(
  maxNumber: number,
  reviewQueue: readonly ReviewQueueItem[] = [],
  fullMaxNumber: number = maxNumber
): MathQuestion[] {
  const usedKeys = new Set<string>();
  const recentPositions: number[] = [];
  const items = buildItemCycle(4);

  const eligibleReviews = reviewQueue.filter(
    (item) =>
      item.mode === 'tambah-kurang' &&
      (item.operator === '+' || item.operator === '-') &&
      Math.max(item.left, item.right, item.result) <= fullMaxNumber &&
      item.left >= 1 &&
      item.right >= 1 &&
      item.result >= 1
  );

  // Naturally fold up to 1 review fact into Pair 2 if available
  const reviewForPair2 = eligibleReviews.length > 0 ? eligibleReviews[0] : undefined;

  const [p1Add, p1Sub] = generateTambahKurangPairForStep(
    1,
    maxNumber,
    usedKeys,
    recentPositions,
    [items[0], items[1]]
  );
  const [p2Add, p2Sub] = generateTambahKurangPairForStep(
    2,
    reviewForPair2 ? Math.max(maxNumber, reviewForPair2.left, reviewForPair2.result) : maxNumber,
    usedKeys,
    recentPositions,
    [items[2], items[3]],
    reviewForPair2
  );
  return [p1Add, p1Sub, p2Add, p2Sub];
}

export function generateTambahKurangQuestionForStep(
  subMode: TambahKurangSubMode,
  kind: 'direct' | 'story' | 'missing',
  index: number,
  stepMaxNumber: number,
  seenSignatures: Set<string> = new Set(),
  recentPositions: number[] = [],
  preferredItem?: FriendlyItem,
  excludeItemName?: FriendlyItemName
): MathQuestion {
  const cap = Math.max(5, stepMaxNumber);
  const stamp = Date.now();
  const operator: MathOperator =
    subMode === 'tambah'
      ? '+'
      : subMode === 'kurang'
        ? '-'
        : index % 2 === 0
          ? '+'
          : '-';

  const item = preferredItem ?? pickFriendlyItemExcluding(excludeItemName);

  // Pick guaranteed unique operands first so identical number+op pairs never repeat
  const operands = pickGuaranteedUniqueOperands(operator, kind, cap, seenSignatures);
  const id = `q-${stamp}-${index}-${Math.random().toString(36).slice(2, 5)}`;

  if (kind === 'story') {
    return makeStoryQuestion(id, operator, cap, item, recentPositions, operands);
  }
  if (kind === 'missing') {
    return makeMissingNumberQuestion(id, operator, cap, item, recentPositions, operands);
  }
  return makeDirectQuestion(id, operator, cap, item, recentPositions, undefined, operands);
}

export function generateTambahKurangSession(
  subMode: TambahKurangSubMode,
  questionsPerSession: number,
  maxNumber: number,
  reviewQueue: readonly ReviewQueueItem[] = [],
  fullMaxNumber: number = maxNumber
): MathQuestion[] {
  if (subMode === 'pasangan') {
    return generateFactFamilyQuestions(maxNumber, reviewQueue, fullMaxNumber);
  }

  const count = Math.max(1, questionsPerSession);
  const seenSignatures = new Set<string>();
  const recentPositions: number[] = [];
  const itemCycle = buildItemCycle(count);
  const questions: MathQuestion[] = [];

  // Plan balanced variety of direct, story (Cerita Lala), and missing-number questions
  const kindsPlan: Array<'direct' | 'story' | 'missing'> = [];
  for (let i = 0; i < count; i += 1) {
    if (i === 1) {
      kindsPlan.push('story');
    } else if (i === count - 1 && count >= 3) {
      kindsPlan.push('missing');
    } else if (i === 3 && count >= 5) {
      kindsPlan.push('story');
    } else {
      kindsPlan.push('direct');
    }
  }

  // Filter eligible spaced-review items for this subMode & configured maxNumber
  const eligibleReviews = shuffleArray(
    reviewQueue.filter((item) => {
      if (item.mode !== 'tambah-kurang') return false;
      if (subMode === 'tambah' && item.operator !== '+') return false;
      if (subMode === 'kurang' && item.operator !== '-') return false;
      const highest = Math.max(item.left, item.right, item.result);
      return highest <= fullMaxNumber && item.left >= 1 && item.right >= 1;
    })
  );

  // Naturally weave 1–2 review questions into middle slots (never slot 0 so session starts gently)
  const maxReviewSlots = count <= 2 ? 0 : count <= 3 ? 1 : 2;
  const candidateSlots = count >= 5 ? [1, 3] : count === 4 ? [1, 2] : [1];
  const reviewBySlot = new Map<number, ReviewQueueItem>();
  let assignedCount = 0;
  for (const reviewItem of eligibleReviews) {
    if (assignedCount >= maxReviewSlots) break;
    const slotIdx = candidateSlots[assignedCount];
    if (slotIdx === undefined || slotIdx >= count) break;
    const sig = getTambahKurangSignature(
      reviewItem.operator as MathOperator,
      reviewItem.left,
      reviewItem.right
    );
    if (seenSignatures.has(sig)) continue;
    seenSignatures.add(sig);
    reviewBySlot.set(slotIdx, reviewItem);
    assignedCount += 1;
  }

  const stamp = Date.now();
  for (let i = 0; i < count; i += 1) {
    const scheduledReview = reviewBySlot.get(i);
    if (scheduledReview) {
      questions.push(
        buildReviewQuestion(
          scheduledReview,
          `q-${stamp}-${i}-rev`,
          kindsPlan[i],
          maxNumber,
          itemCycle[i],
          recentPositions
        )
      );
    } else {
      questions.push(
        generateTambahKurangQuestionForStep(
          subMode,
          kindsPlan[i],
          i,
          maxNumber,
          seenSignatures,
          recentPositions,
          itemCycle[i]
        )
      );
    }
  }

  return questions;
}
