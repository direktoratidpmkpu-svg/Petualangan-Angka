import type { FriendlyItemEmoji, FriendlyItemName } from '../types/app';

const ONES_WORDS = [
  'Nol',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
] as const;

export interface CountableObjectMeta {
  name: FriendlyItemName | 'bintang' | 'bunga' | 'ikan' | 'donat';
  emoji: FriendlyItemEmoji | '⭐' | '🌸' | '🐟' | '🍩';
}

export const COUNTABLE_OBJECTS: readonly CountableObjectMeta[] = [
  { name: 'apel', emoji: '🍎' },
  { name: 'jeruk', emoji: '🍊' },
  { name: 'stroberi', emoji: '🍓' },
  { name: 'pisang', emoji: '🍌' },
  { name: 'balon', emoji: '🎈' },
  { name: 'kue', emoji: '🧁' },
  { name: 'bintang', emoji: '⭐' },
  { name: 'bunga', emoji: '🌸' },
  { name: 'ikan', emoji: '🐟' },
  { name: 'donat', emoji: '🍩' },
] as const;

function numberToLowerWords(n: number): string {
  const value = Math.floor(Math.abs(n));
  if (value < 10) return ONES_WORDS[value].toLowerCase();
  if (value === 10) return 'sepuluh';
  if (value === 11) return 'sebelas';
  if (value < 20) return `${ONES_WORDS[value - 10].toLowerCase()} belas`;
  if (value < 100) {
    const tens = Math.floor(value / 10);
    const ones = value % 10;
    return ones === 0
      ? `${ONES_WORDS[tens].toLowerCase()} puluh`
      : `${ONES_WORDS[tens].toLowerCase()} puluh ${ONES_WORDS[ones].toLowerCase()}`;
  }
  if (value === 100) return 'seratus';
  if (value < 200) return `seratus ${numberToLowerWords(value - 100)}`;
  if (value < 1000) {
    const hundreds = Math.floor(value / 100);
    const rem = value % 100;
    return rem === 0
      ? `${ONES_WORDS[hundreds].toLowerCase()} ratus`
      : `${ONES_WORDS[hundreds].toLowerCase()} ratus ${numberToLowerWords(rem)}`;
  }
  if (value === 1000) return 'seribu';
  return String(value);
}

/**
 * Converts a non-negative integer (0..1000) into capitalized Indonesian words.
 * Example: 11 -> "Sebelas", 14 -> "Empat belas", 27 -> "Dua puluh tujuh", 100 -> "Seratus".
 */
export function numberToIndonesianWords(n: number): string {
  const lower = numberToLowerWords(n);
  if (!lower) return 'Nol';
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface MatchingPairItem {
  id: string;
  count: number;
  emoji: string;
  itemName: string;
  wordLabel: string;
}

export interface MatchingRoundData {
  pictureCards: MatchingPairItem[];
  numberBoxes: number[];
}

/**
 * Generates 5 unique visual-count cards (1..10) and shuffled matching number boxes.
 */
export function generateMatchingRound(pairCount = 5): MatchingRoundData {
  const safeCount = Math.max(3, Math.min(6, Math.floor(pairCount)));
  const pool = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, safeCount);
  const objects = shuffleArray(COUNTABLE_OBJECTS).slice(0, safeCount);

  const pictureCards: MatchingPairItem[] = pool.map((count, idx) => {
    const obj = objects[idx];
    return {
      id: `match-${count}-${idx}-${Date.now()}`,
      count,
      emoji: obj.emoji,
      itemName: obj.name,
      wordLabel: numberToIndonesianWords(count),
    };
  });

  // Ensure the right column order isn't trivially identical to the left column
  let numberBoxes = shuffleArray(pool);
  if (
    numberBoxes.length > 1 &&
    numberBoxes.every((num, idx) => num === pictureCards[idx].count)
  ) {
    numberBoxes = [...numberBoxes.slice(1), numberBoxes[0]];
  }

  return {
    pictureCards,
    numberBoxes,
  };
}

export type NilaiTempatQuestionKind =
  | 'baca-bilangan'
  | 'cari-puluhan'
  | 'cari-satuan'
  | 'gabung-nilai-tempat'
  | 'cari-ratusan';

export interface NilaiTempatQuestion {
  id: string;
  kind: NilaiTempatQuestionKind;
  topicLabel: 'Membaca Bilangan' | 'Nilai Tempat';
  number: number;
  hundreds: number;
  tens: number;
  ones: number;
  prompt: string;
  speechText: string;
  /** Answer displayed on buttons (either Indonesian words or numeric string) */
  answerLabel: string;
  choices: [string, string, string];
  hintText: string;
  feedbackText: string;
}

function buildNumericChoices(answer: number, minVal: number, maxVal: number): [string, string, string] {
  const set = new Set<number>([answer]);
  const offsets = shuffleArray([-10, -2, -1, 1, 2, 10, -3, 3, -5, 5]);
  for (const delta of offsets) {
    if (set.size >= 3) break;
    const candidate = answer + delta;
    if (candidate >= minVal && candidate <= maxVal && candidate !== answer) {
      set.add(candidate);
    }
  }
  while (set.size < 3) {
    const candidate = randomInt(minVal, Math.max(minVal + 5, maxVal));
    set.add(candidate);
  }
  const shuffled = shuffleArray(Array.from(set)).map(String);
  return [shuffled[0], shuffled[1], shuffled[2]];
}

function buildWordChoices(answerNumber: number, cap: number): [string, string, string] {
  const answerWord = numberToIndonesianWords(answerNumber);
  const candidates = new Set<number>([answerNumber]);

  const tens = Math.floor(answerNumber / 10);
  const ones = answerNumber % 10;

  // Include classic pedagogical distractors (swapped digits like 14 vs 41 or nearby teen/ten)
  const smartPool: number[] = [];
  if (answerNumber >= 12 && answerNumber <= 99 && ones !== tens && ones > 0) {
    const swapped = ones * 10 + tens;
    if (swapped <= Math.max(cap, 99)) smartPool.push(swapped);
  }
  if (answerNumber >= 11 && answerNumber <= 19) {
    smartPool.push(answerNumber + 10, Math.max(1, answerNumber - 10));
  }
  smartPool.push(answerNumber + 1, Math.max(1, answerNumber - 1), answerNumber + 2, answerNumber + 10);

  for (const cand of shuffleArray(smartPool)) {
    if (candidates.size >= 3) break;
    if (cand >= 1 && cand <= Math.max(cap, 20) && cand !== answerNumber) {
      candidates.add(cand);
    }
  }

  while (candidates.size < 3) {
    const fallback = randomInt(1, Math.max(cap, 20));
    candidates.add(fallback);
  }

  const words = shuffleArray(Array.from(candidates)).map((n) => numberToIndonesianWords(n));
  if (!words.includes(answerWord)) {
    words[0] = answerWord;
  }
  return [words[0], words[1], words[2]];
}

/**
 * Generates a balanced session of "Membaca Bilangan" & "Nilai Tempat"
 * tailored for SD Kelas 1 (default 1..20 or 1..50: Puluhan & Satuan),
 * expanding smoothly to Ratusan when maxNumber >= 100.
 */
export function generateNilaiTempatSession(
  questionCount: number,
  maxNumber: number
): NilaiTempatQuestion[] {
  const safeCount = Math.max(3, Math.min(10, Math.floor(questionCount)));
  const effectiveMax = maxNumber >= 100 ? 100 : maxNumber >= 50 ? 50 : 20;
  const includeRatusan = maxNumber >= 100;

  const kindsPool: NilaiTempatQuestionKind[] = includeRatusan
    ? ['baca-bilangan', 'cari-puluhan', 'cari-satuan', 'gabung-nilai-tempat', 'cari-ratusan']
    : ['baca-bilangan', 'cari-puluhan', 'cari-satuan', 'gabung-nilai-tempat'];

  const usedNumbers = new Set<number>();
  const questions: NilaiTempatQuestion[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const kind = kindsPool[i % kindsPool.length];
    let num = 12;

    if (kind === 'cari-ratusan') {
      // Allow clean 3-digit numbers 100..250 when 100+ mode is selected
      for (let attempt = 0; attempt < 25; attempt += 1) {
        const candidate = randomInt(100, 199);
        if (!usedNumbers.has(candidate)) {
          num = candidate;
          break;
        }
      }
    } else if (kind === 'baca-bilangan') {
      const minVal = effectiveMax <= 20 ? 1 : 11;
      const maxVal = effectiveMax;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const candidate = randomInt(minVal, maxVal);
        if (!usedNumbers.has(candidate)) {
          num = candidate;
          break;
        }
      }
    } else {
      // Puluhan & Satuan: pick 2-digit numbers >= 11 (or 10..effectiveMax)
      const minVal = 11;
      const maxVal = Math.min(99, Math.max(20, effectiveMax));
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const candidate = randomInt(minVal, maxVal);
        if (!usedNumbers.has(candidate) && candidate % 10 !== 0) {
          num = candidate;
          break;
        }
      }
    }

    usedNumbers.add(num);
    const hundreds = Math.floor(num / 100);
    const tens = Math.floor((num % 100) / 10);
    const ones = num % 10;
    const id = `nt-${i}-${num}-${Date.now()}`;

    if (kind === 'baca-bilangan') {
      const answerLabel = numberToIndonesianWords(num);
      questions.push({
        id,
        kind,
        topicLabel: 'Membaca Bilangan',
        number: num,
        hundreds,
        tens,
        ones,
        prompt: `Bagaimana cara membaca bilangan ${num}?`,
        speechText: `Bagaimana cara membaca bilangan ${num}?`,
        answerLabel,
        choices: buildWordChoices(num, effectiveMax),
        hintText:
          num >= 10
            ? `Lihat ikatannya: ada ${tens} puluhan (${tens * 10}) dan ${ones} satuan.`
            : `Hitung satu per satu sampai ${num} ya!`,
        feedbackText: `Tepat sekali! ${num} dibaca "${answerLabel}".`,
      });
    } else if (kind === 'cari-puluhan') {
      const answerLabel = String(tens);
      questions.push({
        id,
        kind,
        topicLabel: 'Nilai Tempat',
        number: num,
        hundreds,
        tens,
        ones,
        prompt: `Pada bilangan ${num}, angka berapa yang menempati nilai PULUHAN?`,
        speechText: `Pada bilangan ${num}, angka berapa yang menempati nilai puluhan?`,
        answerLabel,
        choices: buildNumericChoices(tens, 0, 9),
        hintText: `Puluhan adalah banyaknya ikatan sepuluh. Lihat angka di sebelah kiri!`,
        feedbackText: `Benar! Pada ${num}, puluhannya adalah ${tens} (nilainya ${tens * 10}).`,
      });
    } else if (kind === 'cari-satuan') {
      const answerLabel = String(ones);
      questions.push({
        id,
        kind,
        topicLabel: 'Nilai Tempat',
        number: num,
        hundreds,
        tens,
        ones,
        prompt: `Pada bilangan ${num}, angka berapa yang menempati nilai SATUAN?`,
        speechText: `Pada bilangan ${num}, angka berapa yang menempati nilai satuan?`,
        answerLabel,
        choices: buildNumericChoices(ones, 0, 9),
        hintText: `Satuan adalah benda lepasan di sebelah kanan. Hitung satuannya ya!`,
        feedbackText: `Hebat! Pada ${num}, satuannya adalah ${ones}.`,
      });
    } else if (kind === 'gabung-nilai-tempat') {
      const answerLabel = String(num);
      questions.push({
        id,
        kind,
        topicLabel: 'Nilai Tempat',
        number: num,
        hundreds,
        tens,
        ones,
        prompt: `${tens} puluhan + ${ones} satuan = bilangan berapa?`,
        speechText: `${tens} puluhan ditambah ${ones} satuan menjadi bilangan berapa?`,
        answerLabel,
        choices: buildNumericChoices(num, 10, Math.max(20, effectiveMax)),
        hintText: `${tens} puluhan sama dengan ${tens * 10}, lalu tambahkan ${ones} satuan.`,
        feedbackText: `Tepat! ${tens} puluhan (${tens * 10}) + ${ones} satuan = ${num}.`,
      });
    } else {
      const answerLabel = String(hundreds);
      questions.push({
        id,
        kind,
        topicLabel: 'Nilai Tempat',
        number: num,
        hundreds,
        tens,
        ones,
        prompt: `Pada bilangan ${num}, angka berapa yang menempati nilai RATUSAN?`,
        speechText: `Pada bilangan ${num}, angka berapa yang menempati nilai ratusan?`,
        answerLabel,
        choices: buildNumericChoices(hundreds, 0, 9),
        hintText: `Ratusan adalah angka paling kiri pada bilangan tiga angka.`,
        feedbackText: `Pintar! Pada ${num}, ratusannya adalah ${hundreds} (nilainya ${hundreds * 100}).`,
      });
    }
  }

  return questions;
}

export type PenjagaDifficulty = 'santai' | 'seru' | 'hebat';

export interface PenjagaQuestion {
  id: string;
  category: 'Penjumlahan' | 'Pengurangan' | 'Nilai Tempat';
  operationLog: 'tambah' | 'kurang';
  left: number;
  right: number;
  equationDisplay: string;
  promptText: string;
  speechText: string;
  answer: number;
  choices: [number, number, number];
  hintText: string;
  bossReactionOnHit: string;
}

function buildBossNumberChoices(answer: number, maxCap: number): [number, number, number] {
  const set = new Set<number>([answer]);
  const deltas = shuffleArray([-3, -2, -1, 1, 2, 3, 4, -4, 5, 10]);
  for (const d of deltas) {
    if (set.size >= 3) break;
    const cand = answer + d;
    if (cand >= 0 && cand <= maxCap + 10 && cand !== answer) {
      set.add(cand);
    }
  }
  while (set.size < 3) {
    set.add(randomInt(0, Math.max(10, maxCap)));
  }
  const arr = shuffleArray(Array.from(set));
  return [arr[0], arr[1], arr[2]];
}

const BOSS_HIT_LINES = [
  'Wah, hitunganmu tepat sekali! Perisai angkaku berkurang!',
  'Hebat! Kamu jago sekali membaca dan menghitung angka!',
  'Aduh, seranganku tertahan oleh jawaban benarmu!',
  'Keren banget! Sedikit lagi kamu menaklukkan tantangan ini!',
  'Luar biasa teliti! Penjaga Angka makin kagum padamu!',
  'Tepat sasaran! Semangat terus ya, petualang cilik!',
] as const;

/**
 * Generates 6 calm, child-friendly boss-battle questions for Misi Penjaga Angka.
 * Zero timer — prioritizes SD Kelas 1 core skills (Tambah, Kurang, Nilai Tempat Puluhan/Satuan).
 */
export function generatePenjagaAngkaSession(
  difficulty: PenjagaDifficulty,
  userMaxNumber: number
): PenjagaQuestion[] {
  const cap =
    difficulty === 'santai'
      ? Math.min(12, Math.max(10, userMaxNumber))
      : difficulty === 'seru'
        ? Math.min(20, Math.max(15, userMaxNumber))
        : Math.min(50, Math.max(20, userMaxNumber));

  const template: Array<'tambah' | 'kurang' | 'nilai-tempat'> = [
    'tambah',
    'kurang',
    'nilai-tempat',
    'tambah',
    'kurang',
    'nilai-tempat',
  ];

  const usedKeys = new Set<string>();
  const questions: PenjagaQuestion[] = [];

  template.forEach((kind, idx) => {
    const hitLine = BOSS_HIT_LINES[idx % BOSS_HIT_LINES.length];

    if (kind === 'tambah') {
      let left = 3;
      let right = 4;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const l = randomInt(2, Math.max(4, cap - 2));
        const r = randomInt(1, Math.max(2, cap - l));
        const key = `+:${l}:${r}`;
        if (!usedKeys.has(key)) {
          left = l;
          right = r;
          usedKeys.add(key);
          break;
        }
      }
      const answer = left + right;
      questions.push({
        id: `boss-${idx}-add-${Date.now()}`,
        category: 'Penjumlahan',
        operationLog: 'tambah',
        left,
        right,
        equationDisplay: `${left} + ${right} = ?`,
        promptText: 'Hitung jumlahnya untuk melemahkan perisai Penjaga Angka!',
        speechText: `${left} ditambah ${right} sama dengan berapa?`,
        answer,
        choices: buildBossNumberChoices(answer, cap),
        hintText: `Mulai dari angka ${Math.max(left, right)}, lalu hitung maju ${Math.min(left, right)} langkah.`,
        bossReactionOnHit: hitLine,
      });
    } else if (kind === 'kurang') {
      let left = 9;
      let right = 4;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const l = randomInt(4, cap);
        const r = randomInt(1, l - 1);
        const key = `-:${l}:${r}`;
        if (!usedKeys.has(key)) {
          left = l;
          right = r;
          usedKeys.add(key);
          break;
        }
      }
      const answer = left - right;
      questions.push({
        id: `boss-${idx}-sub-${Date.now()}`,
        category: 'Pengurangan',
        operationLog: 'kurang',
        left,
        right,
        equationDisplay: `${left} − ${right} = ?`,
        promptText: 'Hitung sisanya dengan tenang untuk mematahkan mantra angka!',
        speechText: `${left} dikurangi ${right} sama dengan berapa?`,
        answer,
        choices: buildBossNumberChoices(answer, cap),
        hintText: `Mulai dari ${left}, lalu hitung mundur ${right} langkah ya.`,
        bossReactionOnHit: hitLine,
      });
    } else {
      // Nilai Tempat Puluhan + Satuan
      const maxTens = difficulty === 'santai' ? 1 : difficulty === 'seru' ? 2 : 4;
      let tens = 1;
      let ones = 4;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const t = randomInt(1, maxTens);
        const o = randomInt(1, 9);
        const key = `nt:${t}:${o}`;
        if (!usedKeys.has(key)) {
          tens = t;
          ones = o;
          usedKeys.add(key);
          break;
        }
      }
      const answer = tens * 10 + ones;
      questions.push({
        id: `boss-${idx}-nt-${Date.now()}`,
        category: 'Nilai Tempat',
        operationLog: 'tambah',
        left: tens,
        right: ones,
        equationDisplay: `${tens} puluhan + ${ones} satuan = ?`,
        promptText: 'Gabungkan puluhan dan satuannya untuk membuka kunci Penjaga Angka!',
        speechText: `${tens} puluhan ditambah ${ones} satuan menjadi bilangan berapa?`,
        answer,
        choices: buildBossNumberChoices(answer, Math.max(20, maxTens * 10 + 9)),
        hintText: `${tens} puluhan berarti ${tens * 10}, lalu tambahkan ${ones} satuan.`,
        bossReactionOnHit: hitLine,
      });
    }
  });

  return questions;
}
