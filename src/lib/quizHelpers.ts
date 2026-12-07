import type {
  FriendlyItemEmoji,
  FriendlyItemName,
  KaliBagiOperator,
  MathOperator,
} from '../types/app';

export interface FriendlyItem {
  name: FriendlyItemName;
  emoji: FriendlyItemEmoji;
  addVerb: string;
  subVerb: string;
  /** Natural Indonesian container phrasing for multiplication/division stories */
  kaliTemplates: readonly ((groups: number, perGroup: number, item: string) => string)[];
  bagiTemplates: readonly ((total: number, groups: number, item: string) => string)[];
}

export const FRIENDLY_ITEMS: readonly FriendlyItem[] = [
  {
    name: 'apel',
    emoji: '🍎',
    addVerb: 'mendapat',
    subVerb: 'memberikan',
    kaliTemplates: [
      (g, p, item) =>
        `Di kebun Lala ada ${g} keranjang. Tiap keranjang berisi ${p} ${item}. Berapa ${item} seluruhnya?`,
      (g, p, item) =>
        `Lala menyiapkan ${g} piring kecil. Setiap piring berisi ${p} ${item}. Berapa ${item} Lala semuanya?`,
    ],
    bagiTemplates: [
      (t, g, item) =>
        `Ada ${t} ${item} segar. Lala menaruhnya sama banyak ke dalam ${g} keranjang. Berapa ${item} di tiap keranjang?`,
      (t, g, item) =>
        `Lala punya ${t} ${item}. Ia membaginya sama rata ke ${g} teman. Berapa ${item} untuk tiap teman?`,
    ],
  },
  {
    name: 'jeruk',
    emoji: '🍊',
    addVerb: 'memetik',
    subVerb: 'membagikan',
    kaliTemplates: [
      (g, p, item) =>
        `Lala membawa ${g} kantong belanja. Setiap kantong berisi ${p} ${item}. Berapa ${item} semuanya?`,
      (g, p, item) =>
        `Di meja ada ${g} keranjang. Tiap keranjang berisi ${p} ${item}. Berapa ${item} seluruhnya?`,
    ],
    bagiTemplates: [
      (t, g, item) =>
        `Lala punya ${t} ${item}. Ia membaginya sama rata ke ${g} teman. Berapa ${item} untuk tiap teman?`,
      (t, g, item) =>
        `Lala membawa ${t} ${item} untuk piknik. Ia membaginya sama rata ke ${g} piring. Berapa ${item} di setiap piring?`,
    ],
  },
  {
    name: 'stroberi',
    emoji: '🍓',
    addVerb: 'mengumpulkan',
    subVerb: 'membagikan',
    kaliTemplates: [
      (g, p, item) =>
        `Lala mengisi ${g} mangkuk kecil. Setiap mangkuk berisi ${p} ${item}. Berapa ${item} Lala semuanya?`,
      (g, p, item) =>
        `Ada ${g} kotak bekal. Tiap kotak berisi ${p} ${item}. Berapa ${item} seluruhnya?`,
    ],
    bagiTemplates: [
      (t, g, item) =>
        `Ada ${t} ${item} manis. Lala menaruhnya sama banyak ke dalam ${g} mangkuk. Berapa ${item} di tiap mangkuk?`,
      (t, g, item) =>
        `Lala punya ${t} ${item}. Ia membaginya sama rata ke ${g} teman. Berapa ${item} untuk tiap teman?`,
    ],
  },
  {
    name: 'pisang',
    emoji: '🍌',
    addVerb: 'mendapat',
    subVerb: 'memberikan',
    kaliTemplates: [
      (g, p, item) =>
        `Lala menyiapkan ${g} keranjang piknik. Setiap keranjang berisi ${p} ${item}. Berapa ${item} semuanya?`,
      (g, p, item) =>
        `Ada ${g} sisir kecil. Tiap kelompok berisi ${p} ${item}. Berapa ${item} seluruhnya?`,
    ],
    bagiTemplates: [
      (t, g, item) =>
        `Lala punya ${t} ${item}. Ia membaginya sama rata ke ${g} teman. Berapa ${item} untuk tiap teman?`,
      (t, g, item) =>
        `Lala membawa ${t} ${item}. Ia menaruhnya sama rata ke ${g} keranjang. Berapa ${item} di setiap keranjang?`,
    ],
  },
  {
    name: 'balon',
    emoji: '🎈',
    addVerb: 'mendapat',
    subVerb: 'memberikan',
    kaliTemplates: [
      (g, p, item) =>
        `Lala merangkai ${g} ikat hiasan. Setiap ikat berisi ${p} ${item}. Berapa ${item} Lala semuanya?`,
      (g, p, item) =>
        `Di pesta kecil ada ${g} sudut ruangan. Tiap sudut dipasang ${p} ${item}. Berapa ${item} seluruhnya?`,
    ],
    bagiTemplates: [
      (t, g, item) =>
        `Lala punya ${t} ${item} warna-warni. Ia membaginya sama rata ke ${g} teman. Berapa ${item} untuk tiap teman?`,
      (t, g, item) =>
        `Ada ${t} ${item}. Lala mengikatnya sama banyak menjadi ${g} kelompok. Berapa ${item} di tiap kelompok?`,
    ],
  },
  {
    name: 'kue',
    emoji: '🧁',
    addVerb: 'dibuatkan',
    subVerb: 'membagikan',
    kaliTemplates: [
      (g, p, item) =>
        `Lala menyiapkan ${g} piring kecil. Setiap piring berisi ${p} ${item}. Berapa ${item} Lala semuanya?`,
      (g, p, item) =>
        `Ada ${g} kotak cantik. Tiap kotak berisi ${p} ${item}. Berapa ${item} seluruhnya?`,
    ],
    bagiTemplates: [
      (t, g, item) =>
        `Lala membawa ${t} ${item} untuk piknik. Ia membaginya sama rata ke ${g} piring. Berapa ${item} di setiap piring?`,
      (t, g, item) =>
        `Lala punya ${t} ${item}. Ia membaginya sama rata ke ${g} teman. Berapa ${item} untuk tiap teman?`,
    ],
  },
] as const;

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a rotated sequence of the 6 kid-friendly items so adjacent questions
 * always showcase different objects.
 */
export function buildItemCycle(length: number): FriendlyItem[] {
  const result: FriendlyItem[] = [];
  let bag = shuffleArray(FRIENDLY_ITEMS);
  while (result.length < length) {
    if (bag.length === 0) {
      bag = shuffleArray(FRIENDLY_ITEMS);
      // Avoid repeating the same item across cycle boundary
      if (result.length > 0 && bag[0].name === result[result.length - 1].name) {
        const swapIdx = bag.length - 1;
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    }
    const next = bag.shift();
    if (next) result.push(next);
  }
  return result;
}

export function pickFriendlyItemExcluding(excludeName?: FriendlyItemName): FriendlyItem {
  const pool = excludeName
    ? FRIENDLY_ITEMS.filter((item) => item.name !== excludeName)
    : FRIENDLY_ITEMS;
  return pool[Math.floor(Math.random() * pool.length)] ?? FRIENDLY_ITEMS[0];
}

export function findFriendlyItemByNameOrStory(
  itemName?: string,
  storyText?: string,
  fallbackIndex = 0
): FriendlyItem {
  if (itemName) {
    const exact = FRIENDLY_ITEMS.find((item) => item.name === itemName);
    if (exact) return exact;
  }
  if (storyText) {
    const lower = storyText.toLowerCase();
    const matched = FRIENDLY_ITEMS.find((item) => lower.includes(item.name));
    if (matched) return matched;
  }
  return FRIENDLY_ITEMS[Math.abs(fallbackIndex) % FRIENDLY_ITEMS.length];
}

/**
 * Picks a balanced index (0, 1, or 2) for the correct answer:
 * - Guarantees the correct answer NEVER lands in the same slot 3 times in a row.
 * - Balances counts across left (0), middle (1), and right (2) throughout a session.
 */
export function pickBalancedAnswerSlot(recentPositions: readonly number[]): 0 | 1 | 2 {
  const allSlots: Array<0 | 1 | 2> = [0, 1, 2];
  const counts = [0, 0, 0];
  for (const pos of recentPositions) {
    if (pos === 0 || pos === 1 || pos === 2) {
      counts[pos] += 1;
    }
  }

  let forbidden: number | null = null;
  if (recentPositions.length >= 2) {
    const last = recentPositions[recentPositions.length - 1];
    const prev = recentPositions[recentPositions.length - 2];
    if (last === prev && (last === 0 || last === 1 || last === 2)) {
      forbidden = last;
    }
  }

  const allowed = allSlots.filter((slot) => slot !== forbidden);
  const minCount = Math.min(...allowed.map((slot) => counts[slot]));
  const leastUsed = allowed.filter((slot) => counts[slot] === minCount);

  // Small bias towards least-used slots while keeping natural variety
  const candidates =
    leastUsed.length > 0 && Math.random() < 0.8 ? leastUsed : allowed;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
}

/**
 * Places `answer` and two unique distractors `[d1, d2]` into 3 balanced positions.
 */
export function arrangeChoicesBalanced(
  answer: number,
  d1: number,
  d2: number,
  recentPositions: number[]
): [number, number, number] {
  const slot = pickBalancedAnswerSlot(recentPositions);
  recentPositions.push(slot);

  const wrongOrdered = Math.random() < 0.5 ? [d1, d2] : [d2, d1];
  const result: [number, number, number] = [0, 0, 0];
  let wrongIdx = 0;
  for (let i = 0; i < 3; i += 1) {
    if (i === slot) {
      result[i] = answer;
    } else {
      result[i] = wrongOrdered[wrongIdx];
      wrongIdx += 1;
    }
  }
  return result;
}

export interface SmartDistractorParams {
  answer: number;
  minValue: number;
  maxNumber: number;
  /** Plausible conceptual/operation error values (e.g., added instead of multiplied, or off-by-one-group) */
  plausibleErrors?: number[];
  recentPositions?: number[];
}

/**
 * Generates 2 smart, plausible, nearby distractors and arranges all 3 choices
 * in balanced positions:
 * - Prioritizes ±1 and ±2 offsets and plausible operation mistakes
 * - Never negative (>= minValue)
 * - Never duplicate
 * - Stays close to maxNumber (never exceeding maxNumber + 2 unless answer itself is higher)
 */
export function buildSmartChoices({
  answer,
  minValue,
  maxNumber,
  plausibleErrors = [],
  recentPositions = [],
}: SmartDistractorParams): [number, number, number] {
  const safeMin = Math.max(0, minValue);
  const strictUpper = Math.max(maxNumber, answer, safeMin + 2);
  const softUpper = Math.max(maxNumber + 2, answer + 2, safeMin + 2);

  const isValid = (val: number, upper: number) =>
    Number.isInteger(val) && val >= safeMin && val <= upper && val !== answer;

  const chosen = new Set<number>();

  // Tier 1: Very close ±1 and ±2 candidates (keep ±1 first-class)
  const nearOne = shuffleArray([answer - 1, answer + 1]).filter((v) =>
    isValid(v, strictUpper)
  );
  const nearTwo = shuffleArray([answer - 2, answer + 2]).filter((v) =>
    isValid(v, strictUpper)
  );

  // Filter plausible conceptual errors so they remain reasonable and not absurdly far away
  const maxConceptualDistance = Math.max(5, Math.round(strictUpper * 0.4));
  const conceptual = shuffleArray(plausibleErrors).filter(
    (v) =>
      isValid(v, strictUpper) &&
      Math.abs(v - answer) <= maxConceptualDistance
  );

  // Always pick at least one tight ±1 / ±2 distractor
  const firstPool = nearOne.length > 0 ? nearOne : nearTwo;
  if (firstPool.length > 0) {
    chosen.add(firstPool[0]);
  }

  // Second distractor: 55% chance to pick a plausible conceptual error (if available),
  // otherwise pick from remaining ±1 / ±2 for tight checking
  const preferConceptual = conceptual.length > 0 && Math.random() < 0.55;
  const secondaryOrder = preferConceptual
    ? [...conceptual, ...nearOne, ...nearTwo]
    : [...nearOne, ...nearTwo, ...conceptual];

  for (const val of secondaryOrder) {
    if (chosen.size >= 2) break;
    if (isValid(val, strictUpper)) {
      chosen.add(val);
    }
  }

  // Soft upper-bound relaxation (+1 / +2 above maxNumber if answer sits right at cap)
  if (chosen.size < 2) {
    for (const offset of shuffleArray([-1, 1, -2, 2, -3, 3])) {
      if (chosen.size >= 2) break;
      const val = answer + offset;
      if (isValid(val, softUpper)) {
        chosen.add(val);
      }
    }
  }

  // Final deterministic safety fallback (never duplicates, never negative)
  let fallback = safeMin;
  while (chosen.size < 2) {
    if (fallback !== answer) {
      chosen.add(fallback);
    }
    fallback += 1;
  }

  const [d1, d2] = Array.from(chosen);
  return arrangeChoicesBalanced(answer, d1, d2, recentPositions);
}

/**
 * Canonical deduplication key for Tambah & Kurang (outside intentional Pasangan inverse pairs):
 * - Addition is commutative (3 + 4 and 4 + 3 represent the same pair)
 * - Subtraction is ordered (7 - 3 is distinct from 7 - 4)
 */
export function getTambahKurangSignature(
  operator: MathOperator,
  left: number,
  right: number
): string {
  if (operator === '+') {
    return `+:${Math.min(left, right)}:${Math.max(left, right)}`;
  }
  return `-:${left}:${right}`;
}

/**
 * Canonical deduplication key for Kali & Bagi (outside intentional Pasangan inverse pairs):
 * - Multiplication canonical key treats a × b and b × a as the same pair
 * - Division is ordered by total ÷ groups
 */
export function getKaliBagiSignature(
  operator: KaliBagiOperator,
  groups: number,
  perGroup: number,
  total: number
): string {
  if (operator === '×') {
    return `×:${Math.min(groups, perGroup)}:${Math.max(groups, perGroup)}`;
  }
  return `÷:${total}:${groups}`;
}
