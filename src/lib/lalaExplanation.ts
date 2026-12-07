import type { OperationCategory } from '../types/app';

export interface LalaWrongAnswerContext {
  operation: OperationCategory;
  /** Left operand in equation: left [op] right = result */
  left: number;
  /** Right operand in equation: left [op] right = result */
  right: number;
  /** Right-hand side of equation (defaults to correctAnswer for standard equations) */
  result?: number;
  /** Which slot is missing in the equation; defaults to 'result' */
  unknownSlot?: 'left' | 'right' | 'result';
  /** Exact correct answer filling the unknown slot */
  correctAnswer: number;
  /** Wrong answer the child just chose */
  chosenAnswer: number;
  /** Number of wrong attempts so far on this question (1 = first mistake, 2+ = second mistake) */
  attemptCount: number;
  /** Optional friendly object name (e.g. 'apel', 'jeruk') */
  itemName?: string;
  /** Optional friendly object emoji (e.g. '🍎') */
  itemEmoji?: string;
  /** When true (e.g., round already ended in Duel Lala), Lala also states the exact final result */
  revealAnswer?: boolean;
  /** True for Tebak Gambar where choices are picture cards with counted items */
  isVisualPictureChoice?: boolean;
}

export interface LalaMathExplanation {
  /** Short quiet concept heading (e.g., "Penjumlahan · Hitung Maju") */
  conceptLabel: string;
  /** Warm, zero-shame opening line */
  encouragement: string;
  /** Bite-sized conceptual explanation tailored to the exact numbers */
  explanation: string;
  /** Optional compact visual step strip (e.g. ["5", "→ 6", "→ 7", "→ ?"]) */
  visualSteps?: string[];
  /** Gentle directional tip comparing chosenAnswer vs correctAnswer */
  quickTip: string;
  /** Complete natural Indonesian narration text for Web Speech synthesis */
  spokenNarration: string;
}

function buildCountingSequence(
  start: number,
  steps: number,
  direction: 1 | -1,
  revealLast: boolean
): string[] {
  const tokens: string[] = [String(start)];
  for (let i = 1; i <= steps; i += 1) {
    const val = start + direction * i;
    if (i === steps && !revealLast) {
      tokens.push('→ ?');
    } else {
      tokens.push(`→ ${val}`);
    }
  }
  return tokens;
}

function buildDirectionalTip(ctx: LalaWrongAnswerContext): string {
  const { chosenAnswer, correctAnswer, itemName, isVisualPictureChoice, revealAnswer } = ctx;

  if (revealAnswer) {
    if (isVisualPictureChoice && itemName) {
      return `Jawaban tepatnya adalah ${correctAnswer} ${itemName}. Yuk ingat caranya untuk soal berikutnya!`;
    }
    return `Jawaban tepatnya adalah ${correctAnswer}. Yuk ingat trik ini untuk soal berikutnya!`;
  }

  if (chosenAnswer > correctAnswer) {
    if (isVisualPictureChoice && itemName) {
      return `Kartu itu punya ${chosenAnswer} ${itemName}, masih sedikit kebanyakan. Coba cari kartu yang lebih sedikit ya!`;
    }
    return `Angka ${chosenAnswer} masih sedikit terlalu besar. Coba pilih angka yang lebih kecil ya!`;
  }

  if (chosenAnswer < correctAnswer) {
    if (isVisualPictureChoice && itemName) {
      return `Kartu itu baru punya ${chosenAnswer} ${itemName}, masih kurang sedikit. Coba cari kartu yang lebih banyak ya!`;
    }
    return `Angka ${chosenAnswer} masih sedikit terlalu kecil. Coba pilih angka yang lebih besar ya!`;
  }

  return 'Yuk periksa sekali lagi pelan-pelan bersama Lala!';
}

function buildAdditionExplanation(
  ctx: LalaWrongAnswerContext,
  showFullSteps: boolean
): Pick<LalaMathExplanation, 'conceptLabel' | 'explanation' | 'visualSteps'> {
  const { left, right, correctAnswer, itemName, itemEmoji } = ctx;
  const itemSuffix = itemName ? ` ${itemName}` : '';
  const emojiTag = itemEmoji ? `${itemEmoji} ` : '';

  if (left === 0 || right === 0) {
    const nonZero = left === 0 ? right : left;
    return {
      conceptLabel: 'Penjumlahan · Sifat Angka Nol',
      explanation: `Ingat ya, menambah 0 artinya tidak ada tambahan baru—jadi ${nonZero}${itemSuffix} tetap ${showFullSteps ? correctAnswer : 'sama seperti semula'}!`,
      visualSteps: [
        `${left}`,
        `+ ${right}`,
        `= ${showFullSteps ? correctAnswer : '?'}`,
      ],
    };
  }

  const bigger = Math.max(left, right);
  const smaller = Math.min(left, right);

  // Strategy 1: Count on from the bigger number when smaller <= 5
  if (smaller <= 5) {
    const steps = buildCountingSequence(bigger, smaller, 1, showFullSteps);
    return {
      conceptLabel: 'Penjumlahan · Hitung Maju',
      explanation: `${emojiTag}Mulai dari angka yang lebih besar yaitu ${bigger}${itemSuffix}, lalu hitung maju ${smaller} langkah satu per satu!`,
      visualSteps: steps,
    };
  }

  // Strategy 2: Making tens for single-digit sums crossing 10 (e.g. 8 + 7)
  if (bigger < 10 && left + right > 10) {
    const toTen = 10 - bigger;
    const remainder = smaller - toTen;
    return {
      conceptLabel: 'Penjumlahan · Genapkan ke 10',
      explanation: `Supaya mudah, genapkan ${bigger} jadi 10 dulu (ambil ${toTen} dari ${smaller}), lalu tambahkan sisa ${remainder}-nya!`,
      visualSteps: [
        `${bigger} + ${toTen} = 10`,
        `10 + ${remainder} = ${showFullSteps ? correctAnswer : '?'}`,
      ],
    };
  }

  // Strategy 3: Split tens and ones for larger sums (e.g. 12 + 6)
  if (bigger >= 10) {
    const tens = Math.floor(bigger / 10) * 10;
    const ones = bigger % 10;
    if (ones > 0 && ones + smaller < 10) {
      return {
        conceptLabel: 'Penjumlahan · Pisahkan Puluhan',
        explanation: `Simpan ${tens}-nya dulu, lalu jumlahkan satuannya (${ones} + ${smaller}), baru gabungkan lagi dengan ${tens}!`,
        visualSteps: [
          `${ones} + ${smaller} = ${ones + smaller}`,
          `${tens} + ${ones + smaller} = ${showFullSteps ? correctAnswer : '?'}`,
        ],
      };
    }
  }

  // Friendly fallback grouping explanation
  return {
    conceptLabel: 'Penjumlahan · Menggabungkan',
    explanation: `${emojiTag}Penjumlahan artinya digabung bersama: punya ${left}${itemSuffix}, lalu datang ${right}${itemSuffix} lagi. Hitung semua jumlahnya pelan-pelan!`,
    visualSteps: [`${left} + ${right} = ${showFullSteps ? correctAnswer : '?'}`],
  };
}

function buildSubtractionExplanation(
  ctx: LalaWrongAnswerContext,
  showFullSteps: boolean
): Pick<LalaMathExplanation, 'conceptLabel' | 'explanation' | 'visualSteps'> {
  const { left, right, correctAnswer, itemName, itemEmoji } = ctx;
  const itemSuffix = itemName ? ` ${itemName}` : '';
  const emojiTag = itemEmoji ? `${itemEmoji} ` : '';

  if (right === 0) {
    return {
      conceptLabel: 'Pengurangan · Dikurangi Nol',
      explanation: `Jika dikurangi 0, tidak ada${itemSuffix} yang diambil—jadi jumlahnya tetap ${showFullSteps ? correctAnswer : left}!`,
      visualSteps: [`${left} − 0 = ${showFullSteps ? correctAnswer : '?'}`],
    };
  }

  if (left === right) {
    return {
      conceptLabel: 'Pengurangan · Diambil Semua',
      explanation: `Kalau ada ${left}${itemSuffix} lalu diambil semua ${right}-nya, berarti sudah habis dan tersisa ${showFullSteps ? '0' : 'berapa ya?'}!`,
      visualSteps: [`${left} − ${right} = ${showFullSteps ? '0' : '?'}`],
    };
  }

  // Strategy 1: Count backward when subtracting a small number (<= 5)
  if (right <= 5) {
    const steps = buildCountingSequence(left, right, -1, showFullSteps);
    return {
      conceptLabel: 'Pengurangan · Hitung Mundur',
      explanation: `${emojiTag}Mulai dari ${left}${itemSuffix}, lalu hitung mundur ${right} langkah karena ${right} diambil!`,
      visualSteps: steps,
    };
  }

  // Strategy 2: Count up from right to left when the gap (answer) is small (<= 5)
  if (correctAnswer > 0 && correctAnswer <= 5) {
    const steps = buildCountingSequence(right, correctAnswer, 1, showFullSteps);
    return {
      conceptLabel: 'Pengurangan · Cari Selisih',
      explanation: `Trik cepat: dari ${right} menuju ${left}, butuh melompat maju berapa langkah? Jumlah langkah itulah sisanya!`,
      visualSteps: steps,
    };
  }

  // Strategy 3: Bridge through 10 (e.g. 14 - 6)
  if (left > 10 && left < 20 && right > left - 10) {
    const toTen = left - 10;
    const extraTake = right - toTen;
    return {
      conceptLabel: 'Pengurangan · Lewat Angka 10',
      explanation: `Turunkan ${left} ke 10 dulu (kurangi ${toTen}), lalu kurangi sisa ${extraTake} dari 10!`,
      visualSteps: [
        `${left} − ${toTen} = 10`,
        `10 − ${extraTake} = ${showFullSteps ? correctAnswer : '?'}`,
      ],
    };
  }

  return {
    conceptLabel: 'Pengurangan · Mencari Sisa',
    explanation: `${emojiTag}Bayangkan ada ${left}${itemSuffix}, lalu diambil ${right}. Hitung pelan-pelan berapa yang masih tersisa!`,
    visualSteps: [`${left} − ${right} = ${showFullSteps ? correctAnswer : '?'}`],
  };
}

function buildMissingSlotExplanation(
  ctx: LalaWrongAnswerContext,
  showFullSteps: boolean
): Pick<LalaMathExplanation, 'conceptLabel' | 'explanation' | 'visualSteps'> {
  const { operation, left, right, correctAnswer } = ctx;
  const result = ctx.result ?? correctAnswer;
  const unknownSlot = ctx.unknownSlot ?? 'result';

  if (operation === 'tambah') {
    if (unknownSlot === 'left') {
      // ? + right = result
      return {
        conceptLabel: 'Angka Hilang · Pasangan Tambah',
        explanation: `Cari angka yang kalau ditambah ${right} hasilnya ${result}. Coba hitung maju dari ${right} sampai ${result}!`,
        visualSteps: [
          `${result} − ${right} = ${showFullSteps ? correctAnswer : '?'}`,
        ],
      };
    }
    // left + ? = result
    return {
      conceptLabel: 'Angka Hilang · Pasangan Tambah',
      explanation: `Dari ${left} supaya sampai di ${result}, butuh tambah berapa langkah lagi? Coba hitung maju dari ${left} ke ${result}!`,
      visualSteps:
        result - left <= 5 && result - left > 0
          ? buildCountingSequence(left, result - left, 1, true)
          : [`${left} + ${showFullSteps ? correctAnswer : '?'} = ${result}`],
    };
  }

  // Subtraction missing slot
  if (unknownSlot === 'left') {
    // ? - right = result
    return {
      conceptLabel: 'Angka Hilang · Gabungkan Kembali',
      explanation: `Karena sudah diambil ${right} dan masih tersisa ${result}, gabungkan lagi ${result} + ${right} untuk tahu jumlah awalnya!`,
      visualSteps: [`${result} + ${right} = ${showFullSteps ? correctAnswer : '?'}`],
    };
  }

  // left - ? = result
  return {
    conceptLabel: 'Angka Hilang · Berapa yang Diambil',
    explanation: `Awalnya ada ${left}, lalu tinggal ${result}. Hitung mundur dari ${left} sampai ${result} untuk tahu berapa yang diambil!`,
    visualSteps: [`${left} − ${result} = ${showFullSteps ? correctAnswer : '?'}`],
  };
}

function buildMultiplicationExplanation(
  ctx: LalaWrongAnswerContext,
  showFullSteps: boolean
): Pick<LalaMathExplanation, 'conceptLabel' | 'explanation' | 'visualSteps'> {
  const { left, right, correctAnswer, itemName, itemEmoji } = ctx;
  const itemSuffix = itemName ? ` ${itemName}` : '';
  const emojiTag = itemEmoji ? `${itemEmoji} ` : '';

  if (left === 0 || right === 0) {
    return {
      conceptLabel: 'Perkalian · Sifat Angka Nol',
      explanation: `Angka berapa pun dikali 0 artinya tidak ada kelompok sama sekali, jadi hasilnya selalu ${showFullSteps ? '0' : 'nol'}!`,
      visualSteps: [`${left} × ${right} = ${showFullSteps ? '0' : '?'}`],
    };
  }

  if (left === 1 || right === 1) {
    const other = left === 1 ? right : left;
    return {
      conceptLabel: 'Perkalian · Sifat Angka Satu',
      explanation: `Dikali 1 artinya cuma ada 1 kelompok berisi ${other}${itemSuffix}, jadi jumlahnya tetap ${showFullSteps ? correctAnswer : other}!`,
      visualSteps: [`1 kelompok isi ${other} = ${showFullSteps ? correctAnswer : '?'}`],
    };
  }

  // Show repeated addition clearly when left <= 6
  if (left <= 6) {
    const repeatedSum = Array.from({ length: left }, () => String(right)).join(' + ');
    return {
      conceptLabel: 'Perkalian · Tambah Berulang',
      explanation: `${emojiTag}Perkalian ${left} × ${right} artinya ada ${left} kelompok yang masing-masing berisi ${right}${itemSuffix}. Yuk jumlahkan ${right} sebanyak ${left} kali!`,
      visualSteps: [`${repeatedSum} = ${showFullSteps ? correctAnswer : '?'}`],
    };
  }

  // Or flip if right <= 6 (commutative trick!)
  if (right <= 6) {
    const repeatedSum = Array.from({ length: right }, () => String(left)).join(' + ');
    return {
      conceptLabel: 'Perkalian · Boleh Dibalik',
      explanation: `Trik keren: ${left} × ${right} hasilnya sama dengan ${right} × ${left}! Jadi cukup jumlahkan ${left} sebanyak ${right} kali.`,
      visualSteps: [`${repeatedSum} = ${showFullSteps ? correctAnswer : '?'}`],
    };
  }

  return {
    conceptLabel: 'Perkalian · Kelompok Sama Besar',
    explanation: `${emojiTag}Bayangkan ada ${left} kelompok dan setiap kelompok punya ${right}${itemSuffix}. Hitung lompat kelipatan ${right} sebanyak ${left} kali!`,
    visualSteps: [`${left} × ${right} = ${showFullSteps ? correctAnswer : '?'}`],
  };
}

function buildDivisionExplanation(
  ctx: LalaWrongAnswerContext,
  showFullSteps: boolean
): Pick<LalaMathExplanation, 'conceptLabel' | 'explanation' | 'visualSteps'> {
  const { left, right, correctAnswer, itemName, itemEmoji } = ctx;
  const itemSuffix = itemName ? ` ${itemName}` : '';
  const emojiTag = itemEmoji ? `${itemEmoji} ` : '';

  if (right === 1) {
    return {
      conceptLabel: 'Pembagian · Dibagi Satu',
      explanation: `Semua ${left}${itemSuffix} masuk ke 1 kelompok saja, jadi isinya tetap ${showFullSteps ? correctAnswer : left}!`,
      visualSteps: [`${left} ÷ 1 = ${showFullSteps ? correctAnswer : '?'}`],
    };
  }

  if (left === right) {
    return {
      conceptLabel: 'Pembagian · Angka yang Sama',
      explanation: `Ada ${left}${itemSuffix} dibagikan sama rata ke ${right} kelompok, jadi setiap kelompok pasti dapat ${showFullSteps ? '1' : 'satu'}!`,
      visualSteps: [`${left} ÷ ${right} = ${showFullSteps ? '1' : '?'}`],
    };
  }

  return {
    conceptLabel: 'Pembagian · Berbagi Sama Rata',
    explanation: `${emojiTag}Bagikan ${left}${itemSuffix} sama rata ke ${right} kelompok. Ingat pasangan kalinya: ${right} × berapa supaya hasilnya ${left}?`,
    visualSteps: [
      `${right} × ${showFullSteps ? correctAnswer : '?'} = ${left}`,
    ],
  };
}

/**
 * Generates a warm, pedagogically accurate, child-friendly explanation from Lala
 * tailored to the exact math question and the child's wrong choice.
 */
export function buildLalaMathExplanation(
  ctx: LalaWrongAnswerContext
): LalaMathExplanation {
  const showFullSteps = Boolean(ctx.revealAnswer) || ctx.attemptCount >= 2;
  const unknownSlot = ctx.unknownSlot ?? 'result';

  let core: Pick<LalaMathExplanation, 'conceptLabel' | 'explanation' | 'visualSteps'>;

  if (unknownSlot !== 'result' && (ctx.operation === 'tambah' || ctx.operation === 'kurang')) {
    core = buildMissingSlotExplanation(ctx, showFullSteps);
  } else if (ctx.operation === 'tambah') {
    core = buildAdditionExplanation(ctx, showFullSteps);
  } else if (ctx.operation === 'kurang') {
    core = buildSubtractionExplanation(ctx, showFullSteps);
  } else if (ctx.operation === 'kali') {
    core = buildMultiplicationExplanation(ctx, showFullSteps);
  } else {
    core = buildDivisionExplanation(ctx, showFullSteps);
  }

  const encouragement = ctx.revealAnswer
    ? 'Tidak apa-apa, yuk lihat caranya bareng Lala!'
    : ctx.attemptCount >= 2
      ? 'Hampir ketemu! Lala bantu jelaskan langkahnya ya.'
      : 'Belum pas, tidak apa-apa! Ini tips singkat dari Lala:';

  const quickTip = buildDirectionalTip(ctx);

  // Build natural Indonesian narration without raw emoji/arrow punctuation glitches
  const cleanExplanation = core.explanation.replace(
    /[\p{Extended_Pictographic}\uFE0F]/gu,
    ''
  ).trim();
  const spokenNarration = `${encouragement} ${cleanExplanation} ${quickTip}`;

  return {
    conceptLabel: core.conceptLabel,
    encouragement,
    explanation: core.explanation,
    visualSteps: core.visualSteps,
    quickTip,
    spokenNarration,
  };
}
