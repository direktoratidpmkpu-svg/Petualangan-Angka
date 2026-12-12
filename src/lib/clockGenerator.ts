export type TimeOfDayPeriod = 'pagi' | 'siang' | 'sore' | 'malam';

export type ClockQuizLevel = 'jam-tepat' | 'setengah-jam' | 'seperempat-jam';

export interface ClockRoutineItem {
  id: string;
  hour: number; // 1..12
  minute: number; // 0..59
  period: TimeOfDayPeriod;
  emoji: string;
  title: string;
  story: string;
}

export interface ClockChoice {
  id: string;
  hour: number;
  minute: number;
  digitalLabel: string;
  phraseLabel: string;
}

export interface ClockQuizQuestion {
  id: string;
  level: ClockQuizLevel;
  hour: number;
  minute: number;
  period: TimeOfDayPeriod;
  promptLabel: string;
  storyText: string;
  spokenText: string;
  choices: [ClockChoice, ClockChoice, ClockChoice];
  correctChoiceId: string;
  hintText: string;
  feedbackText: string;
}

export interface ClockSetChallenge {
  id: string;
  level: ClockQuizLevel;
  targetHour: number;
  targetMinute: number;
  startHour: number;
  startMinute: number;
  period: TimeOfDayPeriod;
  emoji: string;
  promptTitle: string;
  storyText: string;
  spokenText: string;
  feedbackText: string;
}

export const PERIOD_META: Record<
  TimeOfDayPeriod,
  {
    label: string;
    emoji: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  pagi: {
    label: 'Pagi',
    emoji: '🌅',
    badgeBg: 'bg-[#FFF3E6]',
    badgeText: 'text-[#EA580C]',
    badgeBorder: 'border-[#FDBA74]',
  },
  siang: {
    label: 'Siang',
    emoji: '☀️',
    badgeBg: 'bg-[#FEF6DC]',
    badgeText: 'text-[#8A5E14]',
    badgeBorder: 'border-[#E6CE82]',
  },
  sore: {
    label: 'Sore',
    emoji: '🌇',
    badgeBg: 'bg-[#FFF3E6]',
    badgeText: 'text-[#9A6316]',
    badgeBorder: 'border-[#EDD8AD]',
  },
  malam: {
    label: 'Malam',
    emoji: '🌙',
    badgeBg: 'bg-[#EFF6FF]',
    badgeText: 'text-[#1E3A8A]',
    badgeBorder: 'border-[#C9D8F6]',
  },
};

export const CLOCK_QUIZ_LEVEL_OPTIONS: readonly {
  id: ClockQuizLevel;
  label: string;
  shortDesc: string;
  badge: string;
}[] = [
  {
    id: 'jam-tepat',
    label: 'Jam Tepat',
    shortDesc: 'Jarum panjang di angka 12 (:00)',
    badge: 'Kelas 1',
  },
  {
    id: 'setengah-jam',
    label: 'Setengah Jam',
    shortDesc: 'Tepat (:00) dan setengah (:30)',
    badge: 'Kelas 1–2',
  },
  {
    id: 'seperempat-jam',
    label: 'Seperempat Jam',
    shortDesc: 'Tepat (:00), :15, :30, dan :45',
    badge: 'Kelas 2',
  },
] as const;

export const LALA_DAILY_ROUTINES: readonly ClockRoutineItem[] = [
  {
    id: 'bangun',
    hour: 6,
    minute: 0,
    period: 'pagi',
    emoji: '🌅',
    title: 'Bangun Tidur',
    story: 'Pukul 6 tepat pagi, Lala bangun tidur dan merapikan selimut dengan ceria!',
  },
  {
    id: 'sarapan',
    hour: 7,
    minute: 0,
    period: 'pagi',
    emoji: '🥣',
    title: 'Sarapan Sehat',
    story: 'Pukul 7 tepat pagi, Lala sarapan sebelum berangkat belajar ke sekolah.',
  },
  {
    id: 'belajar',
    hour: 9,
    minute: 30,
    period: 'pagi',
    emoji: '📚',
    title: 'Belajar di Kelas',
    story: 'Pukul 9 lewat 30 menit (setengah 10) pagi, Lala berhitung bersama teman-teman.',
  },
  {
    id: 'makan-siang',
    hour: 12,
    minute: 0,
    period: 'siang',
    emoji: '🍱',
    title: 'Makan Siang',
    story: 'Pukul 12 tepat siang, jarum pendek dan panjang sama-sama menunjuk angka 12!',
  },
  {
    id: 'tidur-siang',
    hour: 2,
    minute: 30,
    period: 'siang',
    emoji: '😴',
    title: 'Istirahat Siang',
    story: 'Pukul 2 lewat 30 menit (setengah 3) siang, Lala beristirahat agar badan tetap segar.',
  },
  {
    id: 'bermain',
    hour: 4,
    minute: 15,
    period: 'sore',
    emoji: '🪁',
    title: 'Main di Taman',
    story: 'Pukul 4 lewat 15 menit sore, Lala bermain layang-layang bersama sahabatnya.',
  },
  {
    id: 'makan-malam',
    hour: 6,
    minute: 30,
    period: 'malam',
    emoji: '🍽️',
    title: 'Makan Malam',
    story: 'Pukul 6 lewat 30 menit (setengah 7) malam, Lala makan malam hangat bersama keluarga.',
  },
  {
    id: 'tidur-malam',
    hour: 9,
    minute: 0,
    period: 'malam',
    emoji: '🌙',
    title: 'Tidur Malam',
    story: 'Pukul 9 tepat malam, Lala gosok gigi lalu tidur nyenyak sampai pagi!',
  },
] as const;

export function normalizeHour12(hour: number): number {
  const mod = ((Math.floor(hour) - 1) % 12 + 12) % 12;
  return mod + 1;
}

export function normalizeMinute60(minute: number): number {
  return ((Math.floor(minute) % 60) + 60) % 60;
}

export function formatDigitalClock(hour: number, minute: number): string {
  const h = String(normalizeHour12(hour)).padStart(2, '0');
  const m = String(normalizeMinute60(minute)).padStart(2, '0');
  return `${h}.${m}`;
}

/**
 * Formats Indonesian 24-hour digital notation matching a 12-hour analog clock & time-of-day period
 * (e.g., 2.30 siang -> "14.30", 9.00 malam -> "21.00", 12.00 siang -> "12.00").
 */
export function format24HourDigitalClock(
  hour: number,
  minute: number,
  period: TimeOfDayPeriod
): string {
  const h12 = normalizeHour12(hour);
  const m = normalizeMinute60(minute);
  let h24 = h12;
  if (period === 'pagi') {
    h24 = h12 === 12 ? 0 : h12;
  } else if (period === 'siang') {
    h24 = h12 <= 3 ? h12 + 12 : h12;
  } else if (period === 'sore' || period === 'malam') {
    h24 = h12 < 12 ? h12 + 12 : 0;
  }
  return `${String(h24).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}

export function formatIndonesianClockPhrase(hour: number, minute: number): string {
  const h = normalizeHour12(hour);
  const m = normalizeMinute60(minute);
  const nextHour = normalizeHour12(h + 1);

  if (m === 0) {
    return `Pukul ${h} tepat`;
  }
  if (m === 30) {
    return `Setengah ${nextHour}`;
  }
  if (m === 15) {
    return `Pukul ${h} lewat seperempat`;
  }
  if (m === 45) {
    return `Pukul ${nextHour} kurang seperempat`;
  }
  return `Pukul ${h} lewat ${m} menit`;
}

export function formatIndonesianClockDetail(hour: number, minute: number): string {
  const h = normalizeHour12(hour);
  const m = normalizeMinute60(minute);
  const nextHour = normalizeHour12(h + 1);

  if (m === 0) {
    return `Pukul ${h} tepat`;
  }
  if (m === 30) {
    return `Pukul ${h} lewat 30 menit (setengah ${nextHour})`;
  }
  if (m === 15) {
    return `Pukul ${h} lewat 15 menit`;
  }
  if (m === 45) {
    return `Pukul ${h} lewat 45 menit (pukul ${nextHour} kurang seperempat)`;
  }
  return `Pukul ${h} lewat ${m} menit`;
}

export function getClockHandGuide(hour: number, minute: number): {
  shortHandText: string;
  longHandText: string;
} {
  const h = normalizeHour12(hour);
  const m = normalizeMinute60(minute);
  const nextHour = normalizeHour12(h + 1);
  const minuteDialNumber = m === 0 ? 12 : Math.round(m / 5) || 12;

  const shortHandText =
    m === 0
      ? `Jarum pendek menunjuk tepat ke angka ${h}`
      : `Jarum pendek berada di antara angka ${h} dan ${nextHour}`;

  const longHandText =
    m === 0
      ? 'Jarum panjang menunjuk angka 12 (00 menit / tepat)'
      : m === 30
        ? 'Jarum panjang menunjuk angka 6 (30 menit / setengah)'
        : m === 15
          ? 'Jarum panjang menunjuk angka 3 (15 menit / seperempat)'
          : m === 45
            ? 'Jarum panjang menunjuk angka 9 (45 menit)'
            : `Jarum panjang menunjuk angka ${minuteDialNumber} (${m} menit)`;

  return { shortHandText, longHandText };
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getAllowedMinutesForLevel(level: ClockQuizLevel): readonly number[] {
  if (level === 'jam-tepat') return [0];
  if (level === 'setengah-jam') return [0, 30];
  return [0, 15, 30, 45];
}

function pickPeriodForHour(hour: number, preferEvening = false): TimeOfDayPeriod {
  const h = normalizeHour12(hour);
  if (preferEvening && h >= 6 && h <= 10) return 'malam';
  if (h >= 6 && h <= 10) return 'pagi';
  if (h === 11 || h === 12 || h === 1 || h === 2) return 'siang';
  if (h >= 3 && h <= 5) return 'sore';
  return 'malam';
}

function makeChoice(hour: number, minute: number): ClockChoice {
  const h = normalizeHour12(hour);
  const m = normalizeMinute60(minute);
  return {
    id: `${h}:${m}`,
    hour: h,
    minute: m,
    digitalLabel: formatDigitalClock(h, m),
    phraseLabel: formatIndonesianClockPhrase(h, m),
  };
}

const READ_STORIES: readonly { emoji: string; template: string }[] = [
  { emoji: '⏰', template: 'Lihat jam dinding Lala! Pukul berapa yang ditunjukkan?' },
  { emoji: '🎒', template: 'Lala melihat jam sebelum berkegiatan. Jam berapakah ini?' },
  { emoji: '🌟', template: 'Perhatikan jarum pendek dan jarum panjangnya! Pukul berapa ini?' },
  { emoji: '🏡', template: 'Di rumah Lala, jam berbunyi ting-tong! Pukul berapakah sekarang?' },
];

/**
 * Generates a session of unique, unambiguous clock-reading quiz questions tailored to grade level.
 */
export function generateClockQuizSession(
  level: ClockQuizLevel,
  count = 6
): ClockQuizQuestion[] {
  const allowedMinutes = getAllowedMinutesForLevel(level);
  const allPairs: { hour: number; minute: number }[] = [];
  for (let h = 1; h <= 12; h += 1) {
    for (const m of allowedMinutes) {
      allPairs.push({ hour: h, minute: m });
    }
  }

  // Ensure balanced mix of minutes when level has multiple minute options
  let selected: { hour: number; minute: number }[] = [];
  if (allowedMinutes.length > 1) {
    const nonZero = shuffleArray(allPairs.filter((p) => p.minute !== 0));
    const zero = shuffleArray(allPairs.filter((p) => p.minute === 0));
    const nonZeroQuota = Math.min(nonZero.length, Math.max(3, Math.ceil(count * 0.65)));
    const zeroQuota = Math.max(0, count - nonZeroQuota);
    selected = shuffleArray([
      ...nonZero.slice(0, nonZeroQuota),
      ...zero.slice(0, zeroQuota),
    ]).slice(0, count);
  } else {
    selected = shuffleArray(allPairs).slice(0, count);
  }

  return selected.map((item, idx) => {
    const correctChoice = makeChoice(item.hour, item.minute);
    const distractors = new Map<string, ClockChoice>();

    // Child-friendly pedagogical distractors (adjacent hour or swapped minute within allowed set)
    const candidatePairs: { hour: number; minute: number }[] = [
      { hour: normalizeHour12(item.hour + 1), minute: item.minute },
      { hour: normalizeHour12(item.hour - 1), minute: item.minute },
      { hour: normalizeHour12(item.hour + 2), minute: item.minute },
    ];
    for (const m of allowedMinutes) {
      if (m !== item.minute) {
        candidatePairs.push({ hour: item.hour, minute: m });
        candidatePairs.push({ hour: normalizeHour12(item.hour + 1), minute: m });
      }
    }

    for (const cand of shuffleArray(candidatePairs)) {
      const choice = makeChoice(cand.hour, cand.minute);
      if (choice.id !== correctChoice.id && !distractors.has(choice.id)) {
        distractors.set(choice.id, choice);
      }
      if (distractors.size >= 2) break;
    }

    const choices = shuffleArray([
      correctChoice,
      ...Array.from(distractors.values()).slice(0, 2),
    ]) as [ClockChoice, ClockChoice, ClockChoice];

    const guide = getClockHandGuide(item.hour, item.minute);
    const story = READ_STORIES[idx % READ_STORIES.length];
    const period = pickPeriodForHour(item.hour, idx % 3 === 2);
    const detailPhrase = formatIndonesianClockDetail(item.hour, item.minute);

    return {
      id: `clock-q-${level}-${idx}-${item.hour}-${item.minute}`,
      level,
      hour: item.hour,
      minute: item.minute,
      period,
      promptLabel: `Soal ${idx + 1} · Baca Jam`,
      storyText: `${story.emoji} ${story.template}`,
      spokenText: `Lihat jam Lala. Pukul berapa yang ditunjukkan?`,
      choices,
      correctChoiceId: correctChoice.id,
      hintText: `${guide.shortHandText}, dan ${guide.longHandText.toLowerCase()}.`,
      feedbackText: `Hebat! Jam menunjukkan ${formatDigitalClock(item.hour, item.minute)} (${detailPhrase}).`,
    };
  });
}

interface RealisticClockActivity {
  emoji: string;
  action: string;
  period: TimeOfDayPeriod;
}

/**
 * Picks a realistic Indonesian daily activity & period that genuinely fits the target hour
 * so Lala never asks to eat breakfast in the afternoon or sleep at noon.
 */
function pickRealisticActivityForHour(hour: number, index: number): RealisticClockActivity {
  const h = normalizeHour12(hour);

  if (h === 6) {
    return index % 2 === 0
      ? { emoji: '🌅', action: 'bangun tidur dan merapikan selimut', period: 'pagi' }
      : { emoji: '🍽️', action: 'makan malam bersama keluarga', period: 'malam' };
  }
  if (h === 7) {
    return index % 2 === 0
      ? { emoji: '🥣', action: 'sarapan sehat sebelum belajar', period: 'pagi' }
      : { emoji: '📖', action: 'mengulang pelajaran bersama keluarga', period: 'malam' };
  }
  if (h === 8) {
    return index % 2 === 0
      ? { emoji: '📚', action: 'mulai belajar di kelas', period: 'pagi' }
      : { emoji: '🧸', action: 'merapikan mainan sebelum tidur', period: 'malam' };
  }
  if (h === 9) {
    return index % 2 === 0
      ? { emoji: '✏️', action: 'berlatih berhitung di sekolah', period: 'pagi' }
      : { emoji: '🌙', action: 'gosok gigi dan bersiap tidur malam', period: 'malam' };
  }
  if (h === 10) {
    return { emoji: '🍎', action: 'istirahat pagi dan makan buah', period: 'pagi' };
  }
  if (h === 11 || h === 12) {
    return { emoji: '🍱', action: 'makan siang bersama keluarga', period: 'siang' };
  }
  if (h === 1 || h === 2) {
    return { emoji: '😴', action: 'beristirahat siang agar badan segar', period: 'siang' };
  }
  if (h === 3) {
    return { emoji: '🎨', action: 'menggambar dan mewarnai di rumah', period: 'sore' };
  }
  if (h === 4) {
    return { emoji: '🪁', action: 'bermain layang-layang di taman', period: 'sore' };
  }
  // h === 5
  return { emoji: '🌻', action: 'menyiram bunga di halaman sore hari', period: 'sore' };
}

/**
 * Generates interactive "Atur Jarum Jam" challenges where the child moves the clock hands.
 */
export function generateClockSetSession(
  level: ClockQuizLevel,
  count = 5
): ClockSetChallenge[] {
  const allowedMinutes = getAllowedMinutesForLevel(level);
  const allPairs: { hour: number; minute: number }[] = [];
  for (let h = 1; h <= 12; h += 1) {
    for (const m of allowedMinutes) {
      allPairs.push({ hour: h, minute: m });
    }
  }

  const chosen =
    allowedMinutes.length > 1
      ? shuffleArray([
          ...shuffleArray(allPairs.filter((p) => p.minute !== 0)).slice(
            0,
            Math.max(2, Math.ceil(count * 0.6))
          ),
          ...shuffleArray(allPairs.filter((p) => p.minute === 0)).slice(
            0,
            Math.max(1, count - Math.ceil(count * 0.6))
          ),
        ]).slice(0, count)
      : shuffleArray(allPairs).slice(0, count);

  return chosen.map((target, idx) => {
    // Pick a distinctly different starting time so the child always gets to move the hands
    const startHour = normalizeHour12(target.hour + pickRandom([3, 4, 5, 7]));
    const startMinute =
      level === 'jam-tepat'
        ? 0
        : target.minute === 0
          ? 30
          : 0;
    const act = pickRealisticActivityForHour(target.hour, idx);
    const period = act.period;
    const periodWord = PERIOD_META[period].label.toLowerCase();
    const digital = formatDigitalClock(target.hour, target.minute);
    const detail = formatIndonesianClockDetail(target.hour, target.minute);

    return {
      id: `clock-set-${level}-${idx}-${target.hour}-${target.minute}`,
      level,
      targetHour: target.hour,
      targetMinute: target.minute,
      startHour,
      startMinute,
      period,
      emoji: act.emoji,
      promptTitle: `Atur ke ${digital} ${periodWord} (${formatIndonesianClockPhrase(target.hour, target.minute)})`,
      storyText: `${act.emoji} Lala ingin ${act.action} pada pukul ${digital} ${periodWord} (${formatIndonesianClockPhrase(target.hour, target.minute)}). Ayo putar jarum jamnya!`,
      spokenText: `Ayo atur jarum jam ke ${detail} ${periodWord} untuk ${act.action}.`,
      feedbackText: `Tepat sekali! Jarum jam sudah menunjukkan ${digital} ${periodWord} (${detail})!`,
    };
  });
}

/**
 * Gives a gentle, specific Indonesian hint when a child checks their set clock before it matches.
 */
export function buildSetClockFeedbackHint(params: {
  currentHour: number;
  currentMinute: number;
  targetHour: number;
  targetMinute: number;
}): string {
  const curH = normalizeHour12(params.currentHour);
  const curM = normalizeMinute60(params.currentMinute);
  const tarH = normalizeHour12(params.targetHour);
  const tarM = normalizeMinute60(params.targetMinute);

  const hourOk = curH === tarH;
  const minuteOk = curM === tarM;

  const targetMinuteDial = tarM === 0 ? 12 : Math.round(tarM / 5) || 12;

  if (hourOk && !minuteOk) {
    return `Jarum pendek sudah pas di angka ${tarH}! Sekarang atur jarum panjang ke angka ${targetMinuteDial} (${String(tarM).padStart(2, '0')} menit).`;
  }
  if (!hourOk && minuteOk) {
    return `Jarum panjang sudah pas di ${String(tarM).padStart(2, '0')} menit! Sekarang geser jarum pendek ke angka ${tarH}.`;
  }
  return `Yuk cek lagi pelan-pelan: arahkan jarum pendek ke angka ${tarH}, dan jarum panjang ke angka ${targetMinuteDial} (${String(tarM).padStart(2, '0')} menit).`;
}
