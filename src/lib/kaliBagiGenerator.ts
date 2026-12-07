import {
  buildItemCycle,
  buildSmartChoices,
  getKaliBagiSignature,
  pickFriendlyItemExcluding,
  shuffleArray,
  type FriendlyItem,
} from './quizHelpers';
import type {
  FriendlyItemName,
  KaliBagiOperator,
  KaliBagiQuestion,
  KaliBagiStyle,
  KaliBagiSubMode,
  ReviewQueueItem,
} from '../types/app';

interface FactorPair {
  groups: number;
  perGroup: number;
  total: number;
}

function buildFactorPool(maxNumber: number): {
  primary: FactorPair[];
  secondary: FactorPair[];
} {
  const cap = Math.max(6, maxNumber);
  const maxGroups = cap <= 12 ? 5 : cap <= 25 ? 6 : 8;
  const maxPerGroup = cap <= 12 ? 5 : cap <= 25 ? 8 : 9;

  const primary: FactorPair[] = [];
  for (let g = 2; g <= maxGroups; g += 1) {
    for (let p = 2; p <= maxPerGroup; p += 1) {
      const total = g * p;
      if (total <= cap) {
        primary.push({ groups: g, perGroup: p, total });
      }
    }
  }

  // Secondary gentle pairs (involving 1) used only when primary unique pool is exhausted
  const secondary: FactorPair[] = [];
  for (let g = 1; g <= maxGroups; g += 1) {
    for (let p = 1; p <= Math.min(cap, Math.max(maxPerGroup, 6)); p += 1) {
      const total = g * p;
      if (
        total >= 2 &&
        total <= cap &&
        (g === 1 || p === 1) &&
        !primary.some((x) => x.groups === g && x.perGroup === p)
      ) {
        secondary.push({ groups: g, perGroup: p, total });
      }
    }
  }

  return { primary, secondary };
}

function makeKaliQuestion(
  id: string,
  pair: FactorPair,
  resolvedStyle: 'hitungan' | 'cerita',
  maxNumber: number,
  item: FriendlyItem,
  templateIdx: number,
  recentPositions: number[],
  pairLabel?: string,
  reviewSourceId?: string
): KaliBagiQuestion {
  const { groups, perGroup, total } = pair;
  const effectiveCap = Math.max(maxNumber, total);

  const storyText =
    resolvedStyle === 'cerita'
      ? item.kaliTemplates[templateIdx % item.kaliTemplates.length](
          groups,
          perGroup,
          item.name
        )
      : `Ada ${groups} kelompok. Tiap kelompok berisi ${perGroup} ${item.name}. Berapa ${item.name} semuanya?`;

  // Smart conceptual distractors: off by one group, or added instead of multiplied
  const plausibleErrors = [
    total + perGroup,
    total - perGroup,
    total + groups,
    total - groups,
    groups + perGroup,
  ];

  return {
    id,
    operator: '×',
    style: resolvedStyle,
    left: groups,
    right: perGroup,
    answer: total,
    groups,
    perGroup,
    total,
    itemEmoji: item.emoji,
    itemName: item.name,
    choices: buildSmartChoices({
      answer: total,
      minValue: 1,
      maxNumber: effectiveCap,
      plausibleErrors,
      recentPositions,
    }),
    promptLabel: resolvedStyle === 'cerita' ? 'Cerita Lala' : 'Kelompok sama besar',
    storyText,
    feedbackText: `Betul! ${groups} kelompok berisi ${perGroup} = ${total} ${item.name}. Satu bintang untukmu!`,
    pairLabel,
    reviewSourceId,
  };
}

function makeBagiQuestion(
  id: string,
  pair: FactorPair,
  resolvedStyle: 'hitungan' | 'cerita',
  maxNumber: number,
  item: FriendlyItem,
  templateIdx: number,
  recentPositions: number[],
  pairLabel?: string,
  reviewSourceId?: string
): KaliBagiQuestion {
  const { groups, perGroup, total } = pair;
  const effectiveCap = Math.max(maxNumber, total);

  const storyText =
    resolvedStyle === 'cerita'
      ? item.bagiTemplates[templateIdx % item.bagiTemplates.length](
          total,
          groups,
          item.name
        )
      : `Bagikan ${total} ${item.name} sama rata ke ${groups} kelompok. Berapa ${item.name} di tiap kelompok?`;

  // Smart conceptual distractors: swapped groups/perGroup, subtracted instead of divided, nearby ±1/±2
  const plausibleErrors = [
    groups !== perGroup ? groups : perGroup + 2,
    total - groups,
    perGroup + 1,
    perGroup - 1,
  ];

  return {
    id,
    operator: '÷',
    style: resolvedStyle,
    left: total,
    right: groups,
    answer: perGroup,
    groups,
    perGroup,
    total,
    itemEmoji: item.emoji,
    itemName: item.name,
    choices: buildSmartChoices({
      answer: perGroup,
      minValue: 1,
      maxNumber: Math.max(perGroup + 3, Math.min(effectiveCap, perGroup + 6)),
      plausibleErrors,
      recentPositions,
    }),
    promptLabel: resolvedStyle === 'cerita' ? 'Cerita Lala' : 'Berbagi sama rata',
    storyText,
    feedbackText: `Betul! ${total} dibagi ${groups} kelompok = ${perGroup} ${item.name} di tiap kelompok. Satu bintang untukmu!`,
    pairLabel,
    reviewSourceId,
  };
}

function resolveStyle(style: KaliBagiStyle, index: number): 'hitungan' | 'cerita' {
  if (style === 'hitungan') return 'hitungan';
  if (style === 'cerita') return 'cerita';
  return index % 2 === 1 ? 'cerita' : 'hitungan';
}

function pickUniquePairForOperator(
  operator: KaliBagiOperator,
  stepMaxNumber: number,
  usedSignatures: Set<string>
): FactorPair {
  const { primary, secondary } = buildFactorPool(stepMaxNumber);
  const shuffledPrimary = shuffleArray(primary);

  // Pass 1: Strict canonical uniqueness on primary pool (e.g., 2×3 and 3×2 treated as same pair)
  const strictPrimary = shuffledPrimary.find((pair) => {
    const sig = getKaliBagiSignature(operator, pair.groups, pair.perGroup, pair.total);
    if (!usedSignatures.has(sig)) {
      usedSignatures.add(sig);
      return true;
    }
    return false;
  });
  if (strictPrimary) return strictPrimary;

  // Pass 2: Secondary gentle pool (1×n / n×1 / n÷1 / n÷n) still strictly canonical
  const shuffledSecondary = shuffleArray(secondary);
  const strictSecondary = shuffledSecondary.find((pair) => {
    const sig = getKaliBagiSignature(operator, pair.groups, pair.perGroup, pair.total);
    if (!usedSignatures.has(sig)) {
      usedSignatures.add(sig);
      return true;
    }
    return false;
  });
  if (strictSecondary) return strictSecondary;

  // Pass 3: If cap is extremely tiny (e.g. 10 questions at max 10), allow ordered distinct pair (3×2 vs 2×3)
  if (operator === '×') {
    const orderedPrimary = shuffledPrimary.find((pair) => {
      const orderedSig = `×-ord:${pair.groups}:${pair.perGroup}`;
      if (!usedSignatures.has(orderedSig)) {
        usedSignatures.add(orderedSig);
        return true;
      }
      return false;
    });
    if (orderedPrimary) return orderedPrimary;
  }

  return shuffledPrimary[0] ?? shuffledSecondary[0] ?? { groups: 2, perGroup: 2, total: 4 };
}

function extractPairFromReview(review: ReviewQueueItem): FactorPair | null {
  if (review.mode !== 'kali-bagi') return null;
  if (review.operator === '×') {
    const groups = review.left;
    const perGroup = review.right;
    const total = review.result;
    if (groups >= 1 && perGroup >= 1 && groups * perGroup === total) {
      return { groups, perGroup, total };
    }
    return null;
  }
  if (review.operator === '÷') {
    const total = review.left;
    const groups = review.right;
    const perGroup = review.result;
    if (groups >= 1 && perGroup >= 1 && groups * perGroup === total) {
      return { groups, perGroup, total };
    }
    return null;
  }
  return null;
}

export function generateKaliBagiPairForStep(
  pairNum: number,
  style: KaliBagiStyle,
  stepMaxNumber: number,
  usedSignatures: Set<string> = new Set(),
  recentPositions: number[] = [],
  itemPair?: [FriendlyItem, FriendlyItem],
  reviewSeed?: ReviewQueueItem
): [KaliBagiQuestion, KaliBagiQuestion] {
  const { primary, secondary } = buildFactorPool(stepMaxNumber);
  const pool = [...shuffleArray(primary), ...shuffleArray(secondary)];
  const stamp = Date.now();

  let chosen: FactorPair | null = null;
  let reviewSourceId: string | undefined;

  if (reviewSeed) {
    const extracted = extractPairFromReview(reviewSeed);
    if (extracted && extracted.total <= stepMaxNumber) {
      const sig = `${Math.min(extracted.groups, extracted.perGroup)}-${Math.max(extracted.groups, extracted.perGroup)}`;
      if (!usedSignatures.has(sig)) {
        usedSignatures.add(sig);
        chosen = extracted;
        reviewSourceId = reviewSeed.id;
      }
    }
  }

  if (!chosen) {
    chosen =
      pool.find((pair) => {
        const sig = `${Math.min(pair.groups, pair.perGroup)}-${Math.max(pair.groups, pair.perGroup)}`;
        if (!usedSignatures.has(sig)) {
          usedSignatures.add(sig);
          return true;
        }
        return false;
      }) ?? pool[0] ?? { groups: 2, perGroup: 2, total: 4 };
  }

  const idx = pairNum - 1;
  const [item1, item2] = itemPair ?? (buildItemCycle(2) as [FriendlyItem, FriendlyItem]);

  const qKali = makeKaliQuestion(
    `kb-${stamp}-p${pairNum}-kali`,
    chosen,
    resolveStyle(style, idx * 2),
    stepMaxNumber,
    item1,
    idx * 2,
    recentPositions,
    `Pasangan ${pairNum} · Kali`,
    reviewSeed?.operator === '×' ? reviewSourceId : undefined
  );
  qKali.hintText = `Ingat ya: ${chosen.groups} kelompok berisi ${chosen.perGroup} akan menjadi pasangan untuk soal bagi berikutnya!`;

  const qBagi = makeBagiQuestion(
    `kb-${stamp}-p${pairNum}-bagi`,
    chosen,
    resolveStyle(style, idx * 2 + 1),
    stepMaxNumber,
    item2,
    idx * 2 + 1,
    recentPositions,
    `Pasangan ${pairNum} · Kebalikannya`,
    reviewSeed?.operator === '÷' ? reviewSourceId : undefined
  );
  qBagi.hintText = `Petunjuk lembut: Tadi ${chosen.groups} × ${chosen.perGroup} = ${chosen.total}. Jika ${chosen.total} dibagikan sama rata ke ${chosen.groups} kelompok, tiap kelompok berisi berapa?`;

  return [qKali, qBagi];
}

export function generateKaliBagiQuestionForStep(
  subMode: KaliBagiSubMode,
  style: KaliBagiStyle,
  index: number,
  stepMaxNumber: number,
  usedSignatures: Set<string> = new Set(),
  recentPositions: number[] = [],
  preferredItem?: FriendlyItem,
  excludeItemName?: FriendlyItemName
): KaliBagiQuestion {
  const stamp = Date.now();
  const operator: KaliBagiOperator =
    subMode === 'kali' ? '×' : subMode === 'bagi' ? '÷' : index % 2 === 0 ? '×' : '÷';
  const resolvedStyle = resolveStyle(style, index);
  const chosen = pickUniquePairForOperator(operator, stepMaxNumber, usedSignatures);
  const item = preferredItem ?? pickFriendlyItemExcluding(excludeItemName);

  const id = `kb-${stamp}-${index}-${Math.random().toString(36).slice(2, 5)}`;
  return operator === '×'
    ? makeKaliQuestion(id, chosen, resolvedStyle, stepMaxNumber, item, index, recentPositions)
    : makeBagiQuestion(id, chosen, resolvedStyle, stepMaxNumber, item, index, recentPositions);
}

export function generateKaliBagiSession(
  subMode: KaliBagiSubMode,
  style: KaliBagiStyle,
  questionsPerSession: number,
  maxNumber: number,
  reviewQueue: readonly ReviewQueueItem[] = [],
  fullMaxNumber: number = maxNumber
): KaliBagiQuestion[] {
  const usedSignatures = new Set<string>();
  const recentPositions: number[] = [];

  if (subMode === 'pasangan') {
    const items = buildItemCycle(4);
    const eligibleReviews = reviewQueue.filter((item) => {
      const pair = extractPairFromReview(item);
      return pair !== null && pair.total <= fullMaxNumber;
    });
    const reviewForPair2 = eligibleReviews.length > 0 ? eligibleReviews[0] : undefined;
    const pair2Cap = reviewForPair2
      ? Math.max(maxNumber, extractPairFromReview(reviewForPair2)?.total ?? maxNumber)
      : maxNumber;

    const [p1Kali, p1Bagi] = generateKaliBagiPairForStep(
      1,
      style,
      maxNumber,
      usedSignatures,
      recentPositions,
      [items[0], items[1]]
    );
    const [p2Kali, p2Bagi] = generateKaliBagiPairForStep(
      2,
      style,
      pair2Cap,
      usedSignatures,
      recentPositions,
      [items[2], items[3]],
      reviewForPair2
    );
    return [p1Kali, p1Bagi, p2Kali, p2Bagi];
  }

  const count = Math.max(1, questionsPerSession);
  const itemCycle = buildItemCycle(count);
  const questions: KaliBagiQuestion[] = [];

  // Filter eligible spaced-review items for this subMode & configured maxNumber
  const eligibleReviews = shuffleArray(
    reviewQueue.filter((item) => {
      if (item.mode !== 'kali-bagi') return false;
      if (subMode === 'kali' && item.operator !== '×') return false;
      if (subMode === 'bagi' && item.operator !== '÷') return false;
      const pair = extractPairFromReview(item);
      return pair !== null && pair.total <= fullMaxNumber;
    })
  );

  // Naturally weave 1–2 review questions into middle slots (never slot 0)
  const maxReviewSlots = count <= 2 ? 0 : count <= 3 ? 1 : 2;
  const candidateSlots = count >= 5 ? [1, 3] : count === 4 ? [1, 2] : [1];
  const reviewBySlot = new Map<number, { review: ReviewQueueItem; pair: FactorPair }>();
  let assignedCount = 0;

  for (const reviewItem of eligibleReviews) {
    if (assignedCount >= maxReviewSlots) break;
    const slotIdx = candidateSlots[assignedCount];
    if (slotIdx === undefined || slotIdx >= count) break;
    const pair = extractPairFromReview(reviewItem);
    if (!pair) continue;

    // For multiplication, naturally commute groups & perGroup occasionally so it feels fresh
    const resolvedPair: FactorPair =
      reviewItem.operator === '×' && pair.groups !== pair.perGroup && Math.random() < 0.4
        ? { groups: pair.perGroup, perGroup: pair.groups, total: pair.total }
        : pair;

    const sig = getKaliBagiSignature(
      reviewItem.operator as KaliBagiOperator,
      resolvedPair.groups,
      resolvedPair.perGroup,
      resolvedPair.total
    );
    if (usedSignatures.has(sig)) continue;
    usedSignatures.add(sig);
    reviewBySlot.set(slotIdx, { review: reviewItem, pair: resolvedPair });
    assignedCount += 1;
  }

  const stamp = Date.now();
  for (let i = 0; i < count; i += 1) {
    const scheduled = reviewBySlot.get(i);
    if (scheduled) {
      const { review, pair } = scheduled;
      const resolvedStyle = resolveStyle(style, i);
      const id = `kb-${stamp}-${i}-rev`;
      questions.push(
        review.operator === '×'
          ? makeKaliQuestion(
              id,
              pair,
              resolvedStyle,
              Math.max(maxNumber, pair.total),
              itemCycle[i],
              i,
              recentPositions,
              undefined,
              review.id
            )
          : makeBagiQuestion(
              id,
              pair,
              resolvedStyle,
              Math.max(maxNumber, pair.total),
              itemCycle[i],
              i,
              recentPositions,
              undefined,
              review.id
            )
      );
    } else {
      questions.push(
        generateKaliBagiQuestionForStep(
          subMode,
          style,
          i,
          maxNumber,
          usedSignatures,
          recentPositions,
          itemCycle[i]
        )
      );
    }
  }

  return questions;
}
