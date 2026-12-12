export type AvatarId = 'kucing' | 'beruang' | 'panda' | 'rubah';

export type GameMode = 'tambah-kurang' | 'kali-bagi';

export type TambahKurangSubMode = 'campur' | 'tambah' | 'kurang' | 'pasangan';

export type KaliBagiSubMode = 'campur' | 'kali' | 'bagi' | 'pasangan';

export type KaliBagiStyle = 'hitungan' | 'cerita' | 'beragam';

export type QuestionKind = 'direct' | 'story' | 'missing';

export type MathOperator = '+' | '-';

export type KaliBagiOperator = '×' | '÷';

export type RoutePath =
  | '/'
  | '/mengenal-angka'
  | '/tambah-kurang'
  | '/kali-bagi'
  | '/penjaga-angka'
  | '/duel-lala'
  | '/tantangan-waktu'
  | '/tebak-gambar'
  | '/mode-kilat'
  | '/papan-prestasi'
  | '/mengenal-waktu';

export type LalaExpression = 'idle' | 'encourage' | 'celebrate';

export type FriendlyItemName = 'apel' | 'jeruk' | 'stroberi' | 'pisang' | 'balon' | 'kue';

export type FriendlyItemEmoji = '🍎' | '🍊' | '🍓' | '🍌' | '🎈' | '🧁';

export interface ReviewQueueItem {
  id: string;
  mode: GameMode;
  operator: MathOperator | KaliBagiOperator;
  left: number;
  right: number;
  result: number;
  unknownSlot?: 'left' | 'right' | 'result';
  addedAt: string;
}

export interface AvatarMeta {
  id: AvatarId;
  name: string;
  emoji: string;
  accentBg: string;
  accentRing: string;
}

export interface StarMapMilestone {
  id: string;
  name: string;
  emoji: string;
  requiredStars: number;
}

export type DifficultyStep = 1 | 2 | 3;

export type OperationCategory = 'tambah' | 'kurang' | 'kali' | 'bagi';

export interface OperationStat {
  firstTryCorrect: number;
  totalAttempts: number;
}

export type OperationStats = Record<OperationCategory, OperationStat>;

export type AmbientSoundMode = 'off' | 'birds' | 'stream';

export type ColorThemeId = 'langit' | 'hutan' | 'laut' | 'angkasa';

export type SoundtrackIntensity = 'santai' | 'seru' | 'tangkas';

export type SoundtrackTempoMode = 'auto' | SoundtrackIntensity;

export type HomeMenuMode = 'simpel' | 'lengkap';

export interface CompanionSettings {
  questionsPerSession: number;
  maxNumber: number;
  soundEnabled: boolean;
  autoReadQuestion: boolean;
  ambientSound: AmbientSoundMode;
  ambientVolume: number;
  soundtrackEnabled: boolean;
  soundtrackVolume: number;
  soundtrackTempoMode: SoundtrackTempoMode;
  colorTheme: ColorThemeId;
  homeMenuMode: HomeMenuMode;
}

export interface MiniMission {
  id: string;
  title: string;
  description: string;
  emoji: string;
  target: number;
  progress: number;
  completed: boolean;
  mode: GameMode | 'semua';
}

export interface MathQuestion {
  id: string;
  kind: QuestionKind;
  operator: MathOperator;
  /** Left operand in equation: left [op] right = result */
  left: number;
  /** Right operand in equation: left [op] right = result */
  right: number;
  /** Result in equation: left [op] right = result */
  result: number;
  /** Which slot is replaced by "?" */
  unknownSlot: 'left' | 'right' | 'result';
  /** The exact correct answer filling the "?" slot */
  answer: number;
  /** 3 unique answer choices */
  choices: [number, number, number];
  /** Short category/prompt label above equation */
  promptLabel: string;
  /** Optional story text (for Cerita Lala or missing-number context) */
  storyText?: string;
  /** Optional gentle hint displayed below equation */
  hintText?: string;
  /** Positive Indonesian feedback message shown on correct answer */
  feedbackText: string;
  /** Optional pair label for fact family mode ("Pasangan 1 · Tambah") */
  pairLabel?: string;
  /** Friendly item emoji used for story & Benda visual aid */
  itemEmoji?: FriendlyItemEmoji;
  /** Friendly item Indonesian name used for story & Benda visual aid */
  itemName?: FriendlyItemName;
  /** Internal spaced-review item ID (never displayed to child) */
  reviewSourceId?: string;
}

export interface KaliBagiQuestion {
  id: string;
  operator: KaliBagiOperator;
  style: 'hitungan' | 'cerita';
  /** Left number displayed in equation (groups for ×, total for ÷) */
  left: number;
  /** Right number displayed in equation (perGroup for ×, groups for ÷) */
  right: number;
  /** Exact integer answer (total for ×, perGroup for ÷) */
  answer: number;
  /** Number of equal groups */
  groups: number;
  /** Items per group */
  perGroup: number;
  /** Total items (groups * perGroup) */
  total: number;
  /** Emoji shown in visual aid */
  itemEmoji: FriendlyItemEmoji;
  /** Item name in Indonesian */
  itemName: FriendlyItemName;
  /** 3 unique answer choices */
  choices: [number, number, number];
  /** Short category/prompt label above equation */
  promptLabel: string;
  /** Descriptive prompt emphasizing equal groups or fair sharing */
  storyText: string;
  /** Optional gentle hint (used in Pasangan mode) */
  hintText?: string;
  /** Positive Indonesian feedback message shown on correct answer */
  feedbackText: string;
  /** Optional pair label for fact family mode */
  pairLabel?: string;
  /** Internal spaced-review item ID (never displayed to child) */
  reviewSourceId?: string;
}

export interface TambahKurangSessionPayload {
  subMode: TambahKurangSubMode;
  questions: MathQuestion[];
  /** 0-based index of the current question */
  currentIndex: number;
  /** Numbers already tried (wrong) on the current question */
  wrongChoices: number[];
  /** Whether the current question has been answered correctly */
  answeredCorrectly: boolean;
  /** Stars earned before this session started (used to detect newly unlocked stickers) */
  starsAtStart: number;
  /** Stars earned inside this session */
  sessionStars: number;
  /** Gradual adaptive difficulty step (1: Mulai mudah, 2: Makin lancar, 3: Tantangan seru) */
  difficultyStep: DifficultyStep;
  /** Consecutive first-try correct answers within current step */
  consecutiveCorrect: number;
  /** True if any wrong answer was tapped during this session */
  hadAnyMistakeInSession?: boolean;
}

export interface KaliBagiSessionPayload {
  subMode: KaliBagiSubMode;
  style: KaliBagiStyle;
  questions: KaliBagiQuestion[];
  /** 0-based index of the current question */
  currentIndex: number;
  /** Numbers already tried (wrong) on the current question */
  wrongChoices: number[];
  /** Whether the current question has been answered correctly */
  answeredCorrectly: boolean;
  /** Stars earned before this session started */
  starsAtStart: number;
  /** Stars earned inside this session */
  sessionStars: number;
  /** Gradual adaptive difficulty step (1: Mulai mudah, 2: Makin lancar, 3: Tantangan seru) */
  difficultyStep: DifficultyStep;
  /** Consecutive first-try correct answers within current step */
  consecutiveCorrect: number;
  /** True if any wrong answer was tapped during this session */
  hadAnyMistakeInSession?: boolean;
}

export interface PendingSession {
  mode: GameMode;
  /** 1-based current question index (e.g., soal 2 dari 5) */
  currentQuestion: number;
  totalQuestions: number;
  correctCount: number;
  updatedAt: string;
  payload?: Record<string, unknown>;
}

export type StickerBookCategory = 'misi-mini' | 'pencapaian-sesi';

export interface StickerBookItem {
  id: string;
  page: 1 | 2;
  category: StickerBookCategory;
  name: string;
  emoji: string;
  requirementLabel: string;
  earnedStory: string;
  accentBg: string;
  accentRing: string;
  sparkleIcons: readonly [string, string, string];
  defaultTiltDeg: number;
}

export interface PlacedStickerEntry {
  stickerId: string;
  placedAt: string;
  tiltDeg: number;
}

export interface StickerBookState {
  unlockedIds: string[];
  placed: Record<string, PlacedStickerEntry>;
}

export type DuelOperation = OperationCategory;

export type DuelDifficulty = 'santai' | 'seru' | 'tangkas';

export interface DuelQuestion {
  id: string;
  operation: DuelOperation;
  operatorSymbol: '+' | '−' | '×' | '÷';
  left: number;
  right: number;
  answer: number;
  choices: [number, number, number];
}

export interface DuelBadgeMeta {
  id: string;
  name: string;
  emoji: string;
  requirementLabel: string;
  description: string;
  accentBg: string;
  accentBorder: string;
}

export interface DuelStats {
  totalDuels: number;
  wins: number;
}

export type TimeChallengeDuration = 30 | 45 | 60;

export type TimeChallengeMode = 'tambah-kurang' | 'kali-bagi' | 'campur' | 'tambah';

export type TimeChallengeLevel = 'santai' | 'seru' | 'tangkas';

export interface TimeChallengeQuestion {
  id: string;
  operation: OperationCategory;
  operatorSymbol: '+' | '−' | '×' | '÷';
  left: number;
  right: number;
  answer: number;
  choices: [number, number, number];
}

export interface TimeChallengeStats {
  totalRuns: number;
  totalSolved: number;
  bestStreak: number;
  bestScoreByDuration: Record<TimeChallengeDuration, number>;
}

export interface LalaLevelInfo {
  level: number;
  title: string;
  emoji: string;
  blurb: string;
  currentXp: number;
  levelMinXp: number;
  nextLevelXp: number;
  xpInLevel: number;
  xpRequiredForNext: number;
  progressPercent: number;
}

export interface SessionXpGainResult {
  xpEarned: number;
  totalXp: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
}

export type LearningLogMode =
  | 'mengenal-angka'
  | 'tambah-kurang'
  | 'kali-bagi'
  | 'penjaga-angka'
  | 'duel-lala'
  | 'tantangan-waktu'
  | 'tebak-gambar'
  | 'mode-kilat';

export interface LearningLogEntry {
  id: string;
  equation: string;
  operation: OperationCategory;
  mode: LearningLogMode;
  selectedAnswer: number | null;
  correctAnswer: number;
  isCorrect: boolean;
  timestamp: string;
}

export interface AchievementStats {
  totalCorrectAnswers: number;
  currentPerfectSessionStreak: number;
  bestPerfectSessionStreak: number;
}

export type AchievementEmblemShape = 'star' | 'shield' | 'medal' | 'diamond' | 'crown' | 'compass';

export interface AchievementBadgeMeta {
  id: string;
  name: string;
  shortTitle: string;
  emoji: string;
  shape: AchievementEmblemShape;
  requirementLabel: string;
  unlockedMessage: string;
  ribbonColor: string;
  emblemFill: string;
  emblemStroke: string;
  target: number;
  unitLabel: string;
}

export type KilatTargetSeconds = 45 | 60 | 90;

export interface KilatQuestion {
  id: string;
  operation: OperationCategory;
  operatorSymbol: '+' | '−' | '×' | '÷';
  speechOperator: '+' | '-' | '×' | '÷';
  left: number;
  right: number;
  answer: number;
  choices: [number, number, number];
}

export interface KilatStats {
  totalRuns: number;
  bestScore: number;
  fastestClearSeconds: number | null;
  targetClears: number;
}

export type AvatarAccessorySlot = 'hat' | 'glasses' | 'outfit';

export type AvatarAccessoryRarity = 'biasa' | 'langka';

export interface AvatarAccessoryMeta {
  id: string;
  slot: AvatarAccessorySlot;
  name: string;
  description: string;
  priceStars: number;
  previewBg: string;
  rarity?: AvatarAccessoryRarity;
}

export interface EquippedAvatarAccessories {
  hat: string | null;
  glasses: string | null;
  outfit: string | null;
}

export interface AvatarWardrobeState {
  ownedIds: string[];
  equipped: EquippedAvatarAccessories;
}

export interface DailyPuzzleRewardRecord {
  dateKey: string;
  bonusStars: number;
  rareAccessoryId: string | null;
}

export interface DailyPuzzleProgress {
  lastSolvedDate: string | null;
  totalSolved: number;
  streakDays: number;
  lastReward: DailyPuzzleRewardRecord | null;
}

export interface DailyActivityStats {
  lastActiveDate: string | null;
  currentStreakDays: number;
  bestStreakDays: number;
  recentActiveDates: string[];
}

export interface OperationTimeRecord {
  id: string;
  /** Total elapsed time in seconds (rounded to 0.1s) */
  elapsedSeconds: number;
  /** Average seconds per question (rounded to 0.1s) for fair ranking */
  avgSecondsPerQuestion: number;
  questionCount: number;
  mode: LearningLogMode;
  recordedAt: string;
}

export type OperationHighScores = Record<OperationCategory, OperationTimeRecord[]>;

export interface OperationTimeRecordResult {
  operation: OperationCategory;
  record: OperationTimeRecord;
  isNewPersonalBest: boolean;
  previousBestAvgSeconds: number | null;
  previousBestElapsedSeconds: number | null;
}

export interface AvatarProgress {
  avatarId: AvatarId;
  totalStars: number;
  spentStars: number;
  completedSessionsCount: number;
  lalaXp: number;
  lastCelebratedLalaLevel: number;
  starMapStickers: Record<string, boolean>;
  stickerBook: StickerBookState;
  avatarWardrobe: AvatarWardrobeState;
  dailyPuzzle: DailyPuzzleProgress;
  dailyActivity: DailyActivityStats;
  duelBadges: string[];
  duelStats: DuelStats;
  timeChallengeStats: TimeChallengeStats;
  kilatStats: KilatStats;
  achievementStats: AchievementStats;
  unlockedAchievementBadges: string[];
  learningLog: LearningLogEntry[];
  activeMiniMission: MiniMission;
  pendingSessions: Record<GameMode, PendingSession | null>;
  companionSettings: CompanionSettings;
  operationStats: OperationStats;
  operationHighScores: OperationHighScores;
  reviewQueue: ReviewQueueItem[];
}

export interface AppStorageState {
  version: number;
  activeAvatarId: AvatarId;
  profiles: Record<AvatarId, AvatarProgress>;
}
