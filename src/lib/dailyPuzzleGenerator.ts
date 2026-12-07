import type { DailyPuzzleProgress, OperationCategory } from '../types/app';

export interface DailyMathPuzzle {
  dateKey: string;
  dateLabel: string;
  categoryLabel: string;
  riddlePrompt: string;
  visualEquation: string;
  spokenText: string;
  choices: [number, number, number];
  answer: number;
  hintText: string;
  solutionNote: string;
  operation: OperationCategory;
  seedValue: number;
}

const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const STORY_ITEMS: readonly { name: string; emoji: string }[] = [
  { name: 'apel', emoji: '🍎' },
  { name: 'jeruk', emoji: '🍊' },
  { name: 'stroberi', emoji: '🍓' },
  { name: 'pisang', emoji: '🍌' },
  { name: 'kue', emoji: '🧁' },
  { name: 'bintang kertas', emoji: '⭐' },
];

export function createDefaultDailyPuzzleProgress(): DailyPuzzleProgress {
  return {
    lastSolvedDate: null,
    totalSolved: 0,
    streakDays: 0,
    lastReward: null,
  };
}

/** Local calendar date key YYYY-MM-DD so the puzzle rotates at local midnight */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(date: Date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(prev);
}

export function formatIndonesianDateLabel(date: Date = new Date()): string {
  const dayName = INDONESIAN_DAYS[date.getDay()] ?? '';
  const dayNum = date.getDate();
  const monthName = INDONESIAN_MONTHS[date.getMonth()] ?? '';
  const year = date.getFullYear();
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

/** Deterministic integer hash from YYYY-MM-DD */
function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/** Deterministic PRNG (Mulberry32) so choices & numbers are reproducible per day */
function createSeededRandom(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeededChoices(
  answer: number,
  rand: () => number,
  offsets: readonly number[] = [-3, -2, -1, 1, 2, 3, 4]
): [number, number, number] {
  const distractors: number[] = [];
  const shuffledOffsets = [...offsets].sort(() => rand() - 0.5);

  for (const delta of shuffledOffsets) {
    const candidate = answer + delta;
    if (candidate >= 0 && candidate !== answer && !distractors.includes(candidate)) {
      distractors.push(candidate);
      if (distractors.length === 2) break;
    }
  }

  let fallback = answer + 1;
  while (distractors.length < 2) {
    if (fallback !== answer && !distractors.includes(fallback)) {
      distractors.push(fallback);
    }
    fallback += 1;
  }

  const list = [answer, distractors[0], distractors[1]];
  // Deterministic Fisher-Yates shuffle
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return [list[0], list[1], list[2]];
}

/**
 * Generates today's unique deterministic math riddle.
 * Changes automatically every calendar day with 5 rotating child-friendly puzzle types.
 */
export function getDailyMathPuzzle(date: Date = new Date()): DailyMathPuzzle {
  const dateKey = getLocalDateKey(date);
  const dateLabel = formatIndonesianDateLabel(date);
  const seed = hashDateKey(`petualangan-angka-daily:${dateKey}`);
  const rand = createSeededRandom(seed);

  const archetype = seed % 5;
  const item = STORY_ITEMS[Math.floor(rand() * STORY_ITEMS.length)] ?? STORY_ITEMS[0];

  // 0: Pola Angka Rahasia (Number pattern sequence)
  if (archetype === 0) {
    const stepChoices = [2, 3, 4, 5];
    const step = stepChoices[Math.floor(rand() * stepChoices.length)] ?? 2;
    const isAscending = rand() > 0.28;
    const start = isAscending
      ? 2 + Math.floor(rand() * 6)
      : step * 5 + Math.floor(rand() * 5);

    const n1 = start;
    const n2 = isAscending ? start + step : start - step;
    const n3 = isAscending ? start + step * 2 : start - step * 2;
    const n4 = isAscending ? start + step * 3 : start - step * 3;
    const answer = isAscending ? start + step * 4 : start - step * 4;

    return {
      dateKey,
      dateLabel,
      categoryLabel: 'Pola Angka Rahasia',
      riddlePrompt: `Lala menemukan jejak angka di taman! Amati lompatannya, angka apa yang tepat setelah ${n4}?`,
      visualEquation: `${n1}  ·  ${n2}  ·  ${n3}  ·  ${n4}  ·  ?`,
      spokenText: `Teka-teki harian! Lala menemukan pola angka: ${n1}, ${n2}, ${n3}, ${n4}. Angka rahasia berikutnya berapa ya?`,
      choices: buildSeededChoices(answer, rand, [-step, -2, -1, 1, 2, step]),
      answer,
      hintText: isAscending
        ? `Lihat selisihnya: tiap langkah bertambah ${step} (${n1} tambah ${step} jadi ${n2}). Jadi coba hitung ${n4} + ${step}!`
        : `Lihat selisihnya: tiap langkah berkurang ${step} (${n1} kurang ${step} jadi ${n2}). Jadi coba hitung ${n4} − ${step}!`,
      solutionNote: isAscending
        ? `Tepat! Polanya selalu bertambah ${step}, jadi ${n4} + ${step} = ${answer}.`
        : `Tepat! Polanya selalu berkurang ${step}, jadi ${n4} − ${step} = ${answer}.`,
      operation: isAscending ? 'tambah' : 'kurang',
      seedValue: seed,
    };
  }

  // 1: Teka-teki Nilai Emoji (Emoji algebra for kids)
  if (archetype === 1) {
    const unitVal = 3 + Math.floor(rand() * 6); // 3..8
    const doubleSum = unitVal * 2;
    const extra = 2 + Math.floor(rand() * 6); // 2..7
    const answer = unitVal + extra;

    return {
      dateKey,
      dateLabel,
      categoryLabel: 'Teka-teki Nilai Emoji',
      riddlePrompt: `Dua ${item.name} yang sama jika dijumlahkan hasilnya ${doubleSum}. Lalu berapa hasil satu ${item.name} ditambah ${extra}?`,
      visualEquation: `${item.emoji} + ${item.emoji} = ${doubleSum}   →   ${item.emoji} + ${extra} = ?`,
      spokenText: `Teka-teki nilai gambar! Dua ${item.name} ditambah sama dengan ${doubleSum}. Jadi satu ${item.name} ditambah ${extra} sama dengan berapa?`,
      choices: buildSeededChoices(answer, rand, [-3, -2, -1, 1, 2, 3]),
      answer,
      hintText: `Cari dulu nilai satu ${item.name}: angka berapa yang kalau ditambah dirinya sendiri jadi ${doubleSum}? Lalu tambahkan ${extra}!`,
      solutionNote: `Pintar sekali! Satu ${item.emoji} nilainya ${unitVal} (karena ${unitVal} + ${unitVal} = ${doubleSum}), jadi ${unitVal} + ${extra} = ${answer}.`,
      operation: 'tambah',
      seedValue: seed,
    };
  }

  // 2: Kotak Misteri Lala (Missing-number riddle)
  if (archetype === 2) {
    const useAddition = rand() >= 0.4;
    if (useAddition) {
      const secret = 4 + Math.floor(rand() * 10); // 4..13
      const added = 3 + Math.floor(rand() * 8); // 3..10
      const total = secret + added;
      return {
        dateKey,
        dateLabel,
        categoryLabel: 'Kotak Misteri Lala',
        riddlePrompt: `Aku sebuah angka rahasia di dalam kotak! Jika aku ditambah ${added}, hasilku menjadi ${total}. Angka berapakah aku?`,
        visualEquation: `□  +  ${added}  =  ${total}`,
        spokenText: `Kotak misteri Lala! Aku sebuah angka rahasia. Jika aku ditambah ${added}, hasilnya ${total}. Angka berapakah aku?`,
        choices: buildSeededChoices(secret, rand, [-3, -2, -1, 1, 2, 3]),
        answer: secret,
        hintText: `Untuk mencari angka di dalam kotak, hitung mundur atau cari selisihnya: ${total} dikurangi ${added}!`,
        solutionNote: `Hebat! Karena ${secret} + ${added} = ${total}, maka angka rahasia di dalam kotak adalah ${secret}.`,
        operation: 'kurang',
        seedValue: seed,
      };
    }

    const secret = 9 + Math.floor(rand() * 9); // 9..17
    const taken = 3 + Math.floor(rand() * 6); // 3..8
    const remain = secret - taken;
    return {
      dateKey,
      dateLabel,
      categoryLabel: 'Kotak Misteri Lala',
      riddlePrompt: `Aku angka rahasia di dalam kotak! Setelah aku dikurangi ${taken}, sisaku tinggal ${remain}. Angka berapakah aku mula-mula?`,
      visualEquation: `□  −  ${taken}  =  ${remain}`,
      spokenText: `Kotak misteri Lala! Setelah dikurangi ${taken}, sisaku tinggal ${remain}. Berapa angkaku mula-mula?`,
      choices: buildSeededChoices(secret, rand, [-3, -2, -1, 1, 2, 3]),
      answer: secret,
      hintText: `Supaya tahu angka awalnya, gabungkan kembali sisa (${remain}) dengan yang diambil (${taken}): ${remain} + ${taken}!`,
      solutionNote: `Tepat sekali! ${remain} + ${taken} = ${secret}, jadi angka awalnya adalah ${secret}.`,
      operation: 'tambah',
      seedValue: seed,
    };
  }

  // 3: Keranjang & Berbagi Sama Rata (Multiplication or Division story)
  if (archetype === 3) {
    const groups = 2 + Math.floor(rand() * 4); // 2..5
    const perGroup = 2 + Math.floor(rand() * 5); // 2..6
    const total = groups * perGroup;
    const isMultiply = rand() >= 0.45;

    if (isMultiply) {
      return {
        dateKey,
        dateLabel,
        categoryLabel: 'Teka-teki Kelompok',
        riddlePrompt: `Lala menyiapkan ${groups} piring, dan di setiap piring ada ${perGroup} ${item.name} ${item.emoji}. Berapa semua ${item.name} Lala?`,
        visualEquation: `${groups} piring  ×  ${perGroup} ${item.emoji}  =  ?`,
        spokenText: `Teka-teki harian! Lala punya ${groups} piring, setiap piring berisi ${perGroup} ${item.name}. Berapa semua ${item.name} Lala?`,
        choices: buildSeededChoices(total, rand, [-perGroup, -2, -1, 1, 2, perGroup]),
        answer: total,
        hintText: `Hitung dengan tambah berulang: jumlahkan angka ${perGroup} sebanyak ${groups} kali (${Array.from({ length: groups }, () => perGroup).join(' + ')})!`,
        solutionNote: `Betul! ${groups} × ${perGroup} = ${total} ${item.name} ${item.emoji}.`,
        operation: 'kali',
        seedValue: seed,
      };
    }

    return {
      dateKey,
      dateLabel,
      categoryLabel: 'Teka-teki Berbagi Rata',
      riddlePrompt: `Lala membawa ${total} ${item.name} ${item.emoji} dan ingin membagikannya sama rata ke ${groups} teman. Setiap teman dapat berapa?`,
      visualEquation: `${total} ${item.emoji}  ÷  ${groups} teman  =  ?`,
      spokenText: `Teka-teki berbagi rata! Lala punya ${total} ${item.name} dibagi sama rata ke ${groups} teman. Setiap teman dapat berapa?`,
      choices: buildSeededChoices(perGroup, rand, [-2, -1, 1, 2, 3]),
      answer: perGroup,
      hintText: `Ingat kebalikan perkalian: ${groups} dikali berapa supaya hasilnya ${total}?`,
      solutionNote: `Keren! ${total} ÷ ${groups} = ${perGroup}, karena ${groups} × ${perGroup} = ${total}.`,
      operation: 'bagi',
      seedValue: seed,
    };
  }

  // 4: Cerita Dua Langkah Ringan (Two-step garden story)
  const startCount = 5 + Math.floor(rand() * 6); // 5..10
  const gained = 3 + Math.floor(rand() * 5); // 3..7
  const shared = 2 + Math.floor(rand() * 4); // 2..5
  const answer = startCount + gained - shared;

  return {
    dateKey,
    dateLabel,
    categoryLabel: 'Cerita Kebun Lala',
    riddlePrompt: `Lala punya ${startCount} ${item.name} ${item.emoji}, lalu mendapat ${gained} lagi. Setelah itu ${shared} diberikan ke temannya. Berapa sisa ${item.name} Lala sekarang?`,
    visualEquation: `${startCount}  +  ${gained}  −  ${shared}  =  ?`,
    spokenText: `Cerita harian Lala! Lala punya ${startCount} ${item.name}, lalu dapat ${gained} lagi, dan ${shared} diberikan ke temannya. Berapa sisanya sekarang?`,
    choices: buildSeededChoices(answer, rand, [-3, -2, -1, 1, 2, 3]),
    answer,
    hintText: `Kerjakan 2 langkah pelan-pelan: dulu hitung ${startCount} + ${gained} = ${startCount + gained}, lalu kurangi ${shared}!`,
    solutionNote: `Hebat! ${startCount} + ${gained} = ${startCount + gained}, lalu ${startCount + gained} − ${shared} = ${answer} ${item.name} ${item.emoji}.`,
    operation: 'kurang',
    seedValue: seed,
  };
}

/**
 * Determines whether solving today's puzzle rewards a rare avatar accessory (plus +2 bonus stars)
 * or a generous +5 bonus star chest.
 * - Whenever unowned rare accessories remain, awards a rare accessory on the 1st solve and every 2nd solve (1st, 3rd, 5th)
 *   so kids get an immediate rare surprise on their very first daily puzzle!
 */
export function shouldAwardRareAccessoryToday(
  nextSolvedCount: number,
  hasUnownedRareAccessory: boolean
): boolean {
  if (!hasUnownedRareAccessory) return false;
  return nextSolvedCount === 1 || nextSolvedCount % 2 === 1;
}
