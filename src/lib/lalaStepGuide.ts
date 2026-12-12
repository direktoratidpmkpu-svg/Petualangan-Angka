export type LalaGuideVisual =
  | {
      type: 'number-hops';
      start: number;
      direction: 'up' | 'down';
      /** Intermediate values shown on stepping stones; last element is '?' to avoid spoiling */
      stones: Array<number | '?'>;
      hopsCount: number;
    }
  | {
      type: 'object-groups';
      emoji: string;
      leftCount: number;
      rightCount: number;
      mode: 'combine' | 'take-away';
      highlightRight?: boolean;
    }
  | {
      type: 'equal-groups';
      emoji: string;
      groups: number;
      perGroup: number;
      /** Partial sums shown under each basket; last is '?' */
      runningTotals: Array<number | '?'>;
      showRunningTotals: boolean;
    }
  | {
      type: 'fair-share';
      emoji: string;
      total: number;
      baskets: number;
      perBasket: number;
      stage: 'all' | 'distributed' | 'focus-one';
    }
  | {
      type: 'place-value';
      hundreds: number;
      tens: number;
      ones: number;
      highlight: 'all' | 'hundreds' | 'tens' | 'ones';
    };

export interface LalaGuideStep {
  title: string;
  instruction: string;
  spokenText: string;
  visual: LalaGuideVisual;
}

export type LalaGuideProblem =
  | {
      kind: 'tambah';
      left: number;
      right: number;
      result: number;
      unknownSlot?: 'left' | 'right' | 'result';
      emoji?: string;
      itemName?: string;
    }
  | {
      kind: 'kurang';
      left: number;
      right: number;
      result: number;
      unknownSlot?: 'left' | 'right' | 'result';
      emoji?: string;
      itemName?: string;
    }
  | {
      kind: 'kali';
      groups: number;
      perGroup: number;
      total: number;
      emoji?: string;
      itemName?: string;
    }
  | {
      kind: 'bagi';
      total: number;
      baskets: number;
      perBasket: number;
      emoji?: string;
      itemName?: string;
    }
  | {
      kind: 'nilai-tempat';
      number: number;
      hundreds: number;
      tens: number;
      ones: number;
      focus: 'baca' | 'puluhan' | 'satuan' | 'gabung' | 'ratusan';
    };

function buildUpStones(start: number, hops: number): Array<number | '?'> {
  const safeHops = Math.max(1, Math.min(8, hops));
  const stones: Array<number | '?'> = [start];
  for (let i = 1; i <= safeHops; i += 1) {
    if (i === safeHops && hops <= 8) {
      stones.push('?');
    } else {
      stones.push(start + i);
    }
  }
  if (hops > 8) {
    stones.push('?');
  }
  return stones;
}

function buildDownStones(start: number, hops: number): Array<number | '?'> {
  const safeHops = Math.max(1, Math.min(8, hops));
  const stones: Array<number | '?'> = [start];
  for (let i = 1; i <= safeHops; i += 1) {
    if (i === safeHops && hops <= 8) {
      stones.push('?');
    } else {
      stones.push(Math.max(0, start - i));
    }
  }
  if (hops > 8) {
    stones.push('?');
  }
  return stones;
}

/**
 * Builds 3 calm, child-friendly Indonesian visual guidance steps for any math problem
 * without spoiling the final answer prematurely.
 */
export function buildLalaGuideSteps(problem: LalaGuideProblem): LalaGuideStep[] {
  if (problem.kind === 'tambah') {
    const emoji = problem.emoji ?? '🍎';
    const itemName = problem.itemName ?? 'benda';
    const slot = problem.unknownSlot ?? 'result';

    // Missing addend: ? + right = result OR left + ? = result
    if (slot === 'left' || slot === 'right') {
      const known = slot === 'left' ? problem.right : problem.left;
      const missing = slot === 'left' ? problem.left : problem.right;
      const stones = buildUpStones(known, missing);

      return [
        {
          title: 'Langkah 1 · Mulai dari angka yang ada',
          instruction: `Kita sudah punya ${known}, dan ingin mencapai ${problem.result}.`,
          spokenText: `Kita sudah punya ${known}, dan ingin mencapai ${problem.result}.`,
          visual: {
            type: 'number-hops',
            start: known,
            direction: 'up',
            stones: [known],
            hopsCount: 0,
          },
        },
        {
          title: 'Langkah 2 · Hitung maju sampai target',
          instruction: `Mulai dari ${known}, hitung maju satu per satu sampai tiba di ${problem.result}.`,
          spokenText: `Mulai dari ${known}, hitung maju satu per satu sampai tiba di ${problem.result}.`,
          visual: {
            type: 'number-hops',
            start: known,
            direction: 'up',
            stones,
            hopsCount: missing,
          },
        },
        {
          title: 'Langkah 3 · Hitung banyaknya lompatan',
          instruction: `Ada berapa langkah lompatan dari ${known} menuju ${problem.result}? Itulah angka yang hilang!`,
          spokenText: `Hitung ada berapa lompatan dari ${known} menuju ${problem.result}. Itulah jawabannya!`,
          visual: {
            type: 'number-hops',
            start: known,
            direction: 'up',
            stones,
            hopsCount: missing,
          },
        },
      ];
    }

    const big = Math.max(problem.left, problem.right);
    const small = Math.min(problem.left, problem.right);
    const canDrawObjects = problem.left <= 12 && problem.right <= 12;

    if (canDrawObjects) {
      return [
        {
          title: 'Langkah 1 · Lihat kelompok pertama',
          instruction: `Mula-mula ada ${problem.left} ${itemName}. Simpan angka ${big} di pikiranmu!`,
          spokenText: `Mula-mula ada ${problem.left} ${itemName}. Simpan angka ${big} di pikiranmu ya!`,
          visual: {
            type: 'object-groups',
            emoji,
            leftCount: problem.left,
            rightCount: problem.right,
            mode: 'combine',
            highlightRight: false,
          },
        },
        {
          title: 'Langkah 2 · Gabungkan kelompok kedua',
          instruction: `Tambahkan ${problem.right} ${itemName} lagi. Dari ${big}, hitung maju ${small} langkah.`,
          spokenText: `Tambahkan ${problem.right} ${itemName} lagi. Dari ${big}, hitung maju ${small} langkah pelan-pelan.`,
          visual: {
            type: 'number-hops',
            start: big,
            direction: 'up',
            stones: buildUpStones(big, small),
            hopsCount: small,
          },
        },
        {
          title: 'Langkah 3 · Hitung semua benda',
          instruction: `Gabungkan ${problem.left} dan ${problem.right} ${itemName}, lalu pilih angka yang paling cocok!`,
          spokenText: `Sekarang gabungkan semua ${itemName} dan pilih jawaban yang paling cocok!`,
          visual: {
            type: 'object-groups',
            emoji,
            leftCount: problem.left,
            rightCount: problem.right,
            mode: 'combine',
            highlightRight: true,
          },
        },
      ];
    }

    return [
      {
        title: 'Langkah 1 · Pilih angka terbesar',
        instruction: `Mulai dari angka yang lebih besar, yaitu ${big}, agar lebih cepat berhitung.`,
        spokenText: `Mulai dari angka yang lebih besar, yaitu ${big}.`,
        visual: {
          type: 'number-hops',
          start: big,
          direction: 'up',
          stones: [big],
          hopsCount: 0,
        },
      },
      {
        title: 'Langkah 2 · Lompat maju pelan-pelan',
        instruction: `Dari ${big}, tambahkan ${small} secara bertahap (boleh pakai puluhan & satuan!).`,
        spokenText: `Dari ${big}, hitung maju sebanyak ${small} langkah ya.`,
        visual: {
          type: 'number-hops',
          start: big,
          direction: 'up',
          stones: buildUpStones(big, small),
          hopsCount: small,
        },
      },
      {
        title: 'Langkah 3 · Cek bilangan tujuan',
        instruction: `Di angka berapa kamu berhenti setelah menambah ${small}? Ketuk pilihan itu!`,
        spokenText: `Di angka berapa kamu berhenti setelah menambah ${small}? Ayo pilih jawabannya!`,
        visual: {
          type: 'place-value',
          hundreds: Math.floor(big / 100),
          tens: Math.floor((big % 100) / 10),
          ones: big % 10,
          highlight: 'all',
        },
      },
    ];
  }

  if (problem.kind === 'kurang') {
    const emoji = problem.emoji ?? '🍊';
    const itemName = problem.itemName ?? 'benda';
    const slot = problem.unknownSlot ?? 'result';

    if (slot === 'left') {
      // ? - right = result -> combine result + right
      const stones = buildUpStones(problem.result, problem.right);
      return [
        {
          title: 'Langkah 1 · Pikirkan kebalikannya',
          instruction: `Kalau sisanya ${problem.result} setelah diambil ${problem.right}, kita gabungkan lagi keduanya.`,
          spokenText: `Sisanya ${problem.result} setelah diambil ${problem.right}. Yuk gabungkan kembali keduanya!`,
          visual: {
            type: 'number-hops',
            start: problem.result,
            direction: 'up',
            stones: [problem.result],
            hopsCount: 0,
          },
        },
        {
          title: 'Langkah 2 · Hitung maju dari sisa',
          instruction: `Mulai dari ${problem.result}, hitung maju ${problem.right} langkah.`,
          spokenText: `Mulai dari ${problem.result}, hitung maju ${problem.right} langkah.`,
          visual: {
            type: 'number-hops',
            start: problem.result,
            direction: 'up',
            stones,
            hopsCount: problem.right,
          },
        },
        {
          title: 'Langkah 3 · Temukan jumlah awal',
          instruction: `Angka tempat kamu berhenti adalah jumlah mula-mula sebelum dikurangi!`,
          spokenText: `Angka tempat kamu berhenti adalah jumlah mula-mula sebelum dikurangi!`,
          visual: {
            type: 'number-hops',
            start: problem.result,
            direction: 'up',
            stones,
            hopsCount: problem.right,
          },
        },
      ];
    }

    if (slot === 'right') {
      // left - ? = result
      const stones = buildDownStones(problem.left, problem.right);
      return [
        {
          title: 'Langkah 1 · Mulai dari jumlah awal',
          instruction: `Mula-mula ada ${problem.left}, lalu berkurang hingga tersisa ${problem.result}.`,
          spokenText: `Mula-mula ada ${problem.left}, lalu berkurang hingga tersisa ${problem.result}.`,
          visual: {
            type: 'number-hops',
            start: problem.left,
            direction: 'down',
            stones: [problem.left],
            hopsCount: 0,
          },
        },
        {
          title: 'Langkah 2 · Hitung mundur sampai sisa',
          instruction: `Hitung mundur dari ${problem.left} sampai mencapai angka ${problem.result}.`,
          spokenText: `Hitung mundur dari ${problem.left} sampai mencapai angka ${problem.result}.`,
          visual: {
            type: 'number-hops',
            start: problem.left,
            direction: 'down',
            stones,
            hopsCount: problem.right,
          },
        },
        {
          title: 'Langkah 3 · Berapa langkah mundurnya?',
          instruction: `Banyaknya langkah mundur dari ${problem.left} ke ${problem.result} adalah jawabannya!`,
          spokenText: `Banyaknya langkah mundur dari ${problem.left} ke ${problem.result} adalah jawabannya!`,
          visual: {
            type: 'number-hops',
            start: problem.left,
            direction: 'down',
            stones,
            hopsCount: problem.right,
          },
        },
      ];
    }

    const canDrawObjects = problem.left <= 18;
    if (canDrawObjects) {
      return [
        {
          title: 'Langkah 1 · Lihat jumlah awalnya',
          instruction: `Mula-mula ada ${problem.left} ${itemName} utuh di depanmu.`,
          spokenText: `Mula-mula ada ${problem.left} ${itemName} utuh.`,
          visual: {
            type: 'object-groups',
            emoji,
            leftCount: problem.left,
            rightCount: problem.right,
            mode: 'take-away',
            highlightRight: false,
          },
        },
        {
          title: 'Langkah 2 · Coret yang diambil',
          instruction: `Coret atau sisihkan ${problem.right} ${itemName}, lalu hitung mundur ${problem.right} langkah dari ${problem.left}.`,
          spokenText: `Sisihkan ${problem.right} ${itemName}, atau hitung mundur ${problem.right} langkah dari ${problem.left}.`,
          visual: {
            type: 'object-groups',
            emoji,
            leftCount: problem.left,
            rightCount: problem.right,
            mode: 'take-away',
            highlightRight: true,
          },
        },
        {
          title: 'Langkah 3 · Hitung yang tersisa',
          instruction: `Hitung ${itemName} yang masih terang dan tidak dicoret. Berapa sisanya?`,
          spokenText: `Sekarang hitung ${itemName} yang masih tersisa!`,
          visual: {
            type: 'number-hops',
            start: problem.left,
            direction: 'down',
            stones: buildDownStones(problem.left, problem.right),
            hopsCount: problem.right,
          },
        },
      ];
    }

    return [
      {
        title: 'Langkah 1 · Mulai dari angka awal',
        instruction: `Kita mulai dari angka ${problem.left}.`,
        spokenText: `Kita mulai dari angka ${problem.left}.`,
        visual: {
          type: 'number-hops',
          start: problem.left,
          direction: 'down',
          stones: [problem.left],
          hopsCount: 0,
        },
      },
      {
        title: 'Langkah 2 · Hitung mundur pelan-pelan',
        instruction: `Mundur sebanyak ${problem.right} langkah dari ${problem.left}.`,
        spokenText: `Hitung mundur sebanyak ${problem.right} langkah dari ${problem.left}.`,
        visual: {
          type: 'number-hops',
          start: problem.left,
          direction: 'down',
          stones: buildDownStones(problem.left, problem.right),
          hopsCount: problem.right,
        },
      },
      {
        title: 'Langkah 3 · Temukan angka pemberhentian',
        instruction: `Angka tempat kamu berhenti adalah sisa pengurangannya. Ayo pilih!`,
        spokenText: `Angka tempat kamu berhenti adalah sisa pengurangannya. Ayo pilih jawabannya!`,
        visual: {
          type: 'number-hops',
          start: problem.left,
          direction: 'down',
          stones: buildDownStones(problem.left, problem.right),
          hopsCount: problem.right,
        },
      },
    ];
  }

  if (problem.kind === 'kali') {
    const emoji = problem.emoji ?? '🍓';
    const itemName = problem.itemName ?? 'benda';
    const safeGroups = Math.max(1, Math.min(8, problem.groups));
    const runningTotals: Array<number | '?'> = Array.from({ length: safeGroups }, (_, idx) =>
      idx === safeGroups - 1 ? '?' : (idx + 1) * problem.perGroup
    );

    return [
      {
        title: 'Langkah 1 · Buat kelompok sama banyak',
        instruction: `${problem.groups} × ${problem.perGroup} artinya ada ${problem.groups} kelompok, masing-masing berisi ${problem.perGroup} ${itemName}.`,
        spokenText: `${problem.groups} dikali ${problem.perGroup} artinya ada ${problem.groups} kelompok, masing-masing berisi ${problem.perGroup} ${itemName}.`,
        visual: {
          type: 'equal-groups',
          emoji,
          groups: safeGroups,
          perGroup: problem.perGroup,
          runningTotals,
          showRunningTotals: false,
        },
      },
      {
        title: 'Langkah 2 · Jumlahkan berulang',
        instruction: `Tambah angka ${problem.perGroup} berulang sebanyak ${problem.groups} kali sambil melihat urutan jumlahnya.`,
        spokenText: `Ayo jumlahkan angka ${problem.perGroup} secara berulang sebanyak ${problem.groups} kali.`,
        visual: {
          type: 'equal-groups',
          emoji,
          groups: safeGroups,
          perGroup: problem.perGroup,
          runningTotals,
          showRunningTotals: true,
        },
      },
      {
        title: 'Langkah 3 · Hitung jumlah kelompok terakhir',
        instruction: `Tambahkan ${problem.perGroup} ke jumlah sebelumnya untuk mengisi tanda "?"!`,
        spokenText: `Tambahkan ${problem.perGroup} ke jumlah sebelumnya untuk menemukan hasil akhirnya!`,
        visual: {
          type: 'equal-groups',
          emoji,
          groups: safeGroups,
          perGroup: problem.perGroup,
          runningTotals,
          showRunningTotals: true,
        },
      },
    ];
  }

  if (problem.kind === 'bagi') {
    const emoji = problem.emoji ?? '🧁';
    const itemName = problem.itemName ?? 'benda';
    const safeBaskets = Math.max(1, Math.min(8, problem.baskets));

    return [
      {
        title: 'Langkah 1 · Lihat semua benda',
        instruction: `Kita punya ${problem.total} ${itemName} yang akan dibagikan sama rata ke ${problem.baskets} wadah.`,
        spokenText: `Kita punya ${problem.total} ${itemName} yang akan dibagikan sama rata ke ${problem.baskets} wadah.`,
        visual: {
          type: 'fair-share',
          emoji,
          total: problem.total,
          baskets: safeBaskets,
          perBasket: problem.perBasket,
          stage: 'all',
        },
      },
      {
        title: 'Langkah 2 · Bagikan satu per satu',
        instruction: `Masukkan ${itemName} satu per satu secara bergiliran ke setiap wadah sampai habis.`,
        spokenText: `Bagikan ${itemName} satu per satu secara merata ke setiap wadah sampai habis.`,
        visual: {
          type: 'fair-share',
          emoji,
          total: problem.total,
          baskets: safeBaskets,
          perBasket: problem.perBasket,
          stage: 'distributed',
        },
      },
      {
        title: 'Langkah 3 · Hitung isi 1 wadah',
        instruction: `Lihat satu wadah yang disorot! Hitung ada berapa ${itemName} di dalamnya.`,
        spokenText: `Sekarang hitung ada berapa ${itemName} di dalam satu wadah yang disorot!`,
        visual: {
          type: 'fair-share',
          emoji,
          total: problem.total,
          baskets: safeBaskets,
          perBasket: problem.perBasket,
          stage: 'focus-one',
        },
      },
    ];
  }

  // Nilai Tempat & Membaca Bilangan
  const focusLabel =
    problem.focus === 'ratusan'
      ? 'ratusan (blok 100 di sebelah kiri)'
      : problem.focus === 'puluhan'
        ? 'puluhan (ikatan 10 berwarna biru)'
        : problem.focus === 'satuan'
          ? 'satuan (kotak lepasan berwarna oranye)'
          : 'gabungan puluhan dan satuannya';

  const highlightTarget: 'all' | 'hundreds' | 'tens' | 'ones' =
    problem.focus === 'ratusan'
      ? 'hundreds'
      : problem.focus === 'puluhan'
        ? 'tens'
        : problem.focus === 'satuan'
          ? 'ones'
          : 'all';

  return [
    {
      title: 'Langkah 1 · Pisahkan balok bilangannya',
      instruction: `Lihat susunan baloknya: ada ${problem.tens} ikatan puluhan dan ${problem.ones} satuan${problem.hundreds > 0 ? ` serta ${problem.hundreds} ratusan` : ''}.`,
      spokenText: `Lihat susunan baloknya: ada ${problem.tens} puluhan dan ${problem.ones} satuan.`,
      visual: {
        type: 'place-value',
        hundreds: problem.hundreds,
        tens: problem.tens,
        ones: problem.ones,
        highlight: 'all',
      },
    },
    {
      title: 'Langkah 2 · Fokus ke bagian yang ditanya',
      instruction: `Perhatikan ${focusLabel}. Setiap 1 puluhan nilainya 10, dan setiap 1 satuan nilainya 1.`,
      spokenText: `Perhatikan ${focusLabel}. Setiap satu puluhan nilainya sepuluh, dan setiap satu satuan nilainya satu.`,
      visual: {
        type: 'place-value',
        hundreds: problem.hundreds,
        tens: problem.tens,
        ones: problem.ones,
        highlight: highlightTarget,
      },
    },
    {
      title: 'Langkah 3 · Pilih jawaban yang sesuai',
      instruction:
        problem.focus === 'baca'
          ? `Sebutkan puluhannya dulu (${problem.tens * 10}), lalu sambung dengan satuannya (${problem.ones})!`
          : problem.focus === 'gabung'
            ? `Tulis angka puluhan di kiri (${problem.tens}) dan angka satuan di kanan (${problem.ones})!`
            : `Hitung berapa banyak balok pada bagian yang disorot, lalu ketuk jawabannya!`,
      spokenText: `Yuk cek bagian yang disorot lalu pilih jawaban yang paling cocok!`,
      visual: {
        type: 'place-value',
        hundreds: problem.hundreds,
        tens: problem.tens,
        ones: problem.ones,
        highlight: highlightTarget,
      },
    },
  ];
}
