import React, { useEffect, useMemo, useState } from 'react';
import { Award, Download, Printer, X } from 'lucide-react';
import {
  getUnlockedIslandCount,
  TOTAL_ADVENTURE_ISLANDS,
} from '../constants/adventureMap';
import { getLalaLevelInfo } from '../constants/lalaXp';
import { useProgress } from '../context/ProgressContext';
import { AvatarPortrait } from './AvatarPortrait';

interface LearningCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatIndonesianDate(date: Date): string {
  const months = [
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
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function getCertificateTitle(
  unlockedIslands: number,
  totalStars: number,
  level: number
): string {
  if (unlockedIslands >= TOTAL_ADVENTURE_ISLANDS) {
    return 'Penjelajah Puncak Galaksi Angka';
  }
  if (unlockedIslands >= 4) {
    return 'Nahkoda Hebat Peta Petualangan Lala';
  }
  if (totalStars >= 25 || level >= 4) {
    return 'Bintang Berhitung Ceria & Pantang Menyerah';
  }
  if (totalStars >= 5) {
    return 'Sahabat Cerdas Berhitung Bersama Lala';
  }
  return 'Petualang Angka Muda yang Semangat';
}

function getCertificatePredikat(
  totalStars: number,
  completedSessions: number,
  level: number
): { label: string; shortStamp: string } {
  if (totalStars >= 40 || completedSessions >= 8 || level >= 5) {
    return { label: 'Sangat Baik · Bintang Utama', shortStamp: 'SANGAT BAIK' };
  }
  if (totalStars >= 15 || completedSessions >= 3 || level >= 3) {
    return { label: 'Mahir Berhitung Ceria', shortStamp: 'MAHIR' };
  }
  return { label: 'Berkembang Penuh Semangat', shortStamp: 'HEBAT' };
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function LearningCertificateModal({
  isOpen,
  onClose,
}: LearningCertificateModalProps) {
  const { activeAvatarId, activeAvatarMeta, activeProfile } = useProgress();

  const storageKey = `petualangan-angka:cert-name:${activeAvatarId}`;
  const schoolStorageKey = `petualangan-angka:cert-school:${activeAvatarId}`;
  const [childName, setChildName] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved && saved.trim() ? saved : activeAvatarMeta.name;
    } catch {
      return activeAvatarMeta.name;
    }
  });
  const [schoolName, setSchoolName] = useState<string>(() => {
    try {
      return window.localStorage.getItem(schoolStorageKey) ?? '';
    } catch {
      return '';
    }
  });
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      setChildName(saved && saved.trim() ? saved : activeAvatarMeta.name);
      setSchoolName(window.localStorage.getItem(schoolStorageKey) ?? '');
    } catch {
      setChildName(activeAvatarMeta.name);
      setSchoolName('');
    }
  }, [activeAvatarMeta.name, schoolStorageKey, storageKey]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const levelInfo = useMemo(
    () => getLalaLevelInfo(activeProfile.lalaXp ?? 0),
    [activeProfile.lalaXp]
  );
  const unlockedIslands = useMemo(
    () => getUnlockedIslandCount(activeProfile.completedSessionsCount),
    [activeProfile.completedSessionsCount]
  );
  const formattedDate = useMemo(() => formatIndonesianDate(new Date()), []);
  const displayName = childName.trim() || activeAvatarMeta.name;
  const displaySchool = schoolName.trim();
  const awardSubtitle = getCertificateTitle(
    unlockedIslands,
    activeProfile.totalStars,
    levelInfo.level
  );
  const predikat = getCertificatePredikat(
    activeProfile.totalStars,
    activeProfile.completedSessionsCount,
    levelInfo.level
  );

  if (!isOpen) return null;

  const handleNameChange = (value: string) => {
    setChildName(value);
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // ignore storage write failures
    }
  };

  const handleSchoolChange = (value: string) => {
    setSchoolName(value);
    try {
      window.localStorage.setItem(schoolStorageKey, value);
    } catch {
      // ignore storage write failures
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-certificate');
    const cleanup = () => {
      document.body.classList.remove('printing-certificate');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    // Safety fallback if browser does not fire afterprint
    window.setTimeout(cleanup, 1500);
  };

  const handleDownloadPng = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1130;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Warm ivory parchment gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, 1130);
      bgGrad.addColorStop(0, '#FFFDF7');
      bgGrad.addColorStop(1, '#FEF7E4');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1600, 1130);

      // Subtle sky radial accent at top center
      const topGlow = ctx.createRadialGradient(800, 120, 40, 800, 120, 680);
      topGlow.addColorStop(0, 'rgba(59, 102, 245, 0.10)');
      topGlow.addColorStop(1, 'rgba(59, 102, 245, 0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, 1600, 1130);

      // 2. Outer and inner decorative golden-blue borders
      drawRoundedRect(ctx, 44, 44, 1512, 1042, 36);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#D9A441';
      ctx.stroke();

      drawRoundedRect(ctx, 68, 68, 1464, 994, 26);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#93C5FD';
      ctx.stroke();

      // Corner stars
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 112, 112);
      ctx.fillText('★', 1488, 112);
      ctx.fillText('★', 112, 1018);
      ctx.fillText('★', 1488, 1018);

      // 3. Header Ribbon
      drawRoundedRect(ctx, 470, 108, 660, 56, 28);
      ctx.fillStyle = '#EFF6FF';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#93C5FD';
      ctx.stroke();

      ctx.fillStyle = '#2563EB';
      ctx.font = '800 24px Nunito, sans-serif';
      ctx.fillText('PETUALANGAN ANGKA · BELAJAR BERSAMA LALA', 800, 137);

      // Main Title
      ctx.fillStyle = '#1E2B48';
      ctx.font = '900 58px Nunito, sans-serif';
      ctx.fillText('PIAGAM PENGHARGAAN', 800, 224);

      ctx.fillStyle = '#9A6316';
      ctx.font = '700 26px Nunito, sans-serif';
      ctx.fillText('Diberikan dengan penuh kebanggaan kepada:', 800, 280);

      // 4. Child Name Box & Optional School/Class
      ctx.fillStyle = '#2563EB';
      ctx.font = '900 70px Nunito, sans-serif';
      ctx.fillText(displayName, 800, 356);

      if (displaySchool) {
        ctx.fillStyle = '#475569';
        ctx.font = '800 24px Nunito, sans-serif';
        ctx.fillText(displaySchool, 800, 398);
      }

      // Decorative underline under name
      ctx.beginPath();
      ctx.moveTo(460, displaySchool ? 422 : 404);
      ctx.lineTo(1140, displaySchool ? 422 : 404);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#E6CE82';
      ctx.stroke();

      // Predikat Badge Pill
      drawRoundedRect(ctx, 560, 438, 480, 42, 21);
      ctx.fillStyle = '#EFFAF3';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#BBE7CE';
      ctx.stroke();
      ctx.fillStyle = '#15803D';
      ctx.font = '900 21px Nunito, sans-serif';
      ctx.fillText(`PREDIKAT: ${predikat.label.toUpperCase()}`, 800, 460);

      // Subtitle & Praise
      ctx.fillStyle = '#1E2B48';
      ctx.font = '800 28px Nunito, sans-serif';
      ctx.fillText(awardSubtitle, 800, 514);

      // 5. Avatar Badge + Lala Mascot Showcase
      // Left circle: Child Avatar Emoji
      ctx.save();
      ctx.beginPath();
      ctx.arc(680, 616, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF7ED';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FDBA74';
      ctx.stroke();
      ctx.font = '72px sans-serif';
      ctx.fillText(activeAvatarMeta.emoji, 680, 622);
      ctx.restore();

      // Right circle: Lala Mascot
      ctx.save();
      ctx.beginPath();
      ctx.arc(920, 616, 68, 0, Math.PI * 2);
      ctx.fillStyle = '#EFF6FF';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#93C5FD';
      ctx.stroke();
      const lalaImg = await loadImageSafe('/images/lala.png?v=2');
      if (lalaImg) {
        ctx.drawImage(lalaImg, 864, 560, 112, 112);
      } else {
        ctx.font = '68px sans-serif';
        ctx.fillText('🦉', 920, 622);
      }
      ctx.restore();

      // Heart / Star connector between them
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('✦', 800, 618);

      // 6. 4 Achievement Stat Cards
      const stats = [
        {
          label: 'TOTAL BINTANG',
          value: `★ ${activeProfile.totalStars}`,
          bg: '#FEF6DC',
          border: '#E6CE82',
          text: '#8A5E14',
        },
        {
          label: 'PULAU TERBUKA',
          value: `${unlockedIslands} / ${TOTAL_ADVENTURE_ISLANDS}`,
          bg: '#EFFAF3',
          border: '#BBE7CE',
          text: '#15803D',
        },
        {
          label: 'SESI SELESAI',
          value: `${activeProfile.completedSessionsCount} Sesi`,
          bg: '#EFF6FF',
          border: '#C9D8F6',
          text: '#2563EB',
        },
        {
          label: 'LEVEL LALA',
          value: `Lv.${levelInfo.level}`,
          bg: '#F8FBFF',
          border: '#C9D8F6',
          text: '#1E2B48',
        },
      ];

      const cardW = 300;
      const cardH = 128;
      const gap = 28;
      const startX = (1600 - (cardW * 4 + gap * 3)) / 2;
      const cardY = 724;

      stats.forEach((item, index) => {
        const x = startX + index * (cardW + gap);
        drawRoundedRect(ctx, x, cardY, cardW, cardH, 22);
        ctx.fillStyle = item.bg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = item.border;
        ctx.stroke();

        ctx.fillStyle = item.text;
        ctx.font = '900 40px Nunito, sans-serif';
        ctx.fillText(item.value, x + cardW / 2, cardY + 52);

        ctx.fillStyle = '#5B6B84';
        ctx.font = '800 18px Nunito, sans-serif';
        ctx.fillText(item.label, x + cardW / 2, cardY + 96);
      });

      // 7. Footer Signature, Official Seal Stamp & Date
      ctx.fillStyle = '#5B6B84';
      ctx.font = '700 22px Nunito, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Tanggal: ${formattedDate}`, 160, 956);

      // Official Circular Seal Stamp (Center)
      ctx.save();
      ctx.translate(800, 956);
      ctx.rotate(-0.08);
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF6DC';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#D9A441';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#B88218';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#8A5E14';
      ctx.font = '900 14px Nunito, sans-serif';
      ctx.fillText('LENCANA RESMI', 0, -22);
      ctx.fillStyle = '#15803D';
      ctx.font = '900 18px Nunito, sans-serif';
      ctx.fillText('★ LULUS ★', 0, 2);
      ctx.fillStyle = '#8A5E14';
      ctx.font = '800 12px Nunito, sans-serif';
      ctx.fillText(predikat.shortStamp, 0, 24);
      ctx.restore();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1E2B48';
      ctx.font = '800 24px Nunito, sans-serif';
      ctx.fillText('Lala · Sahabat Berhitung', 1440, 944);
      ctx.fillStyle = '#5B6B84';
      ctx.font = '700 19px Nunito, sans-serif';
      ctx.fillText(`Level ${levelInfo.level} · ${levelInfo.title}`, 1440, 976);

      const safeSlug = displayName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'petualang';

      const link = document.createElement('a');
      link.download = `piagam-petualangan-angka-${safeSlug}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/60 p-3 backdrop-blur-xs sm:p-5 print:static print:block print:bg-white print:p-0"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative my-auto w-full max-w-[740px] rounded-3xl border border-[#C9D8F6] bg-white p-4 shadow-2xl sm:p-6 print:max-w-none print:rounded-none print:border-none print:p-0 print:shadow-none">
        {/* Modal Header & Controls (hidden on print) */}
        <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FEF6DC] text-[#9A6316]">
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="certificate-modal-title"
                className="font-display text-lg font-black text-[#1E2B48]"
              >
                Piagam Belajar
              </h2>
              <p className="text-xs font-semibold text-[#5B6B84]">
                Simpan sebagai gambar PNG atau cetak untuk kenang-kenangan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup piagam belajar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE6FA] bg-[#F7FAFF] text-[#5B6B84] transition-colors hover:text-[#1E2B48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Name & School Customizer + Actions (hidden on print) */}
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#DCE6FA] bg-[#F7FAFF] p-3.5 print:hidden">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="certificate-child-name"
                className="block text-[11px] font-extrabold text-[#5B6B84]"
              >
                Nama anak pada piagam:
              </label>
              <input
                id="certificate-child-name"
                type="text"
                maxLength={36}
                value={childName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder={activeAvatarMeta.name}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-[#C9D8F6] bg-white px-3 py-1.5 text-sm font-extrabold text-[#1E2B48] focus:border-[#3B66F5] focus:outline-none focus:ring-2 focus:ring-[#3B66F5]/30"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="certificate-school-name"
                className="block text-[11px] font-extrabold text-[#5B6B84]"
              >
                Sekolah / Kelas (opsional):
              </label>
              <input
                id="certificate-school-name"
                type="text"
                maxLength={44}
                value={schoolName}
                onChange={(e) => handleSchoolChange(e.target.value)}
                placeholder="Contoh: SD Negeri 01 · Kelas 1A"
                className="mt-1 min-h-[40px] w-full rounded-xl border border-[#C9D8F6] bg-white px-3 py-1.5 text-sm font-extrabold text-[#1E2B48] focus:border-[#3B66F5] focus:outline-none focus:ring-2 focus:ring-[#3B66F5]/30"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isDownloading}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#3B66F5] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#2B54DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B66F5] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isDownloading ? 'Menyiapkan...' : 'Simpan PNG'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#E6CE82] bg-[#FEF6DC] px-4 py-2 text-xs font-extrabold text-[#8A5E14] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6316] cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Cetak Piagam</span>
            </button>
          </div>
        </div>

        {/* Printable Keepsake Certificate Card (always warm light diploma paper!) */}
        <div
          id="printable-learning-certificate"
          className="certificate-paper mt-4 rounded-3xl border-[5px] border-[#D9A441] p-2.5 sm:p-3.5"
        >
          <div className="certificate-inner relative rounded-2xl border-2 border-[#93C5FD] px-4 py-6 text-center sm:px-8 sm:py-7">
            {/* Corner Stars */}
            <span aria-hidden="true" className="absolute top-3 left-3.5 text-lg text-[#D9A441]">
              ★
            </span>
            <span aria-hidden="true" className="absolute top-3 right-3.5 text-lg text-[#D9A441]">
              ★
            </span>
            <span aria-hidden="true" className="absolute bottom-3 left-3.5 text-lg text-[#D9A441]">
              ★
            </span>
            <span aria-hidden="true" className="absolute right-3.5 bottom-3 text-lg text-[#D9A441]">
              ★
            </span>

            {/* Top Ribbon */}
            <p className="certificate-ribbon mx-auto inline-block rounded-full border border-[#93C5FD] px-4 py-1 text-[10px] font-black tracking-wider uppercase sm:text-xs">
              Petualangan Angka · Belajar Bersama Lala
            </p>

            {/* Certificate Main Title */}
            <h3 className="certificate-ink mt-3 font-display text-2xl font-black tracking-tight sm:text-3xl">
              PIAGAM PENGHARGAAN
            </h3>
            <p className="certificate-gold mt-1 text-xs font-bold sm:text-sm">
              Diberikan dengan penuh kebanggaan kepada:
            </p>

            {/* Recipient Name & Optional School/Class */}
            <div className="mx-auto mt-2.5 max-w-[90%] border-b-2 border-[#E6CE82] pb-2">
              <p className="certificate-accent truncate font-display text-3xl font-black sm:text-4xl">
                {displayName}
              </p>
              {displaySchool && (
                <p className="certificate-muted mt-0.5 truncate text-xs font-extrabold sm:text-sm">
                  {displaySchool}
                </p>
              )}
            </div>

            {/* Predikat Capaian Pill */}
            <div className="mt-3 flex justify-center">
              <span className="certificate-stat-mint inline-flex items-center gap-1.5 rounded-full border border-[#BBE7CE] px-3.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#15803D]">
                <span>★ Predikat: {predikat.label}</span>
              </span>
            </div>

            {/* Award Subtitle */}
            <p className="certificate-ink mt-2.5 text-sm font-black sm:text-base">
              {awardSubtitle}
            </p>
            <p className="certificate-muted mx-auto mt-1 max-w-[480px] text-xs font-semibold leading-relaxed">
              Atas semangat belajar berhitung yang luar biasa, tekun berlatih, dan selalu ceria
              menjelajahi angka bersama Lala.
            </p>

            {/* Child Customized Avatar + Lala Duo */}
            <div className="mt-4 flex items-center justify-center gap-5">
              <div className="flex flex-col items-center">
                <AvatarPortrait
                  avatarId={activeAvatarId}
                  equipped={activeProfile.avatarWardrobe?.equipped}
                  size="lg"
                />
                <span className="certificate-muted mt-1 text-[10px] font-extrabold">
                  {activeAvatarMeta.name}
                </span>
              </div>

              <span aria-hidden="true" className="text-xl text-[#D9A441]">
                ✦
              </span>

              <div className="flex flex-col items-center">
                <div className="certificate-lala-ring flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#93C5FD]">
                  <img
                    src="/images/lala.png?v=2"
                    alt="Lala Sahabat Berhitung"
                    className="h-16 w-16 object-contain"
                  />
                </div>
                <span className="certificate-muted mt-1 text-[10px] font-extrabold">Lala</span>
              </div>
            </div>

            {/* 4 Milestone Highlights */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="certificate-stat-gold rounded-2xl border border-[#E6CE82] px-2.5 py-2.5">
                <p className="certificate-gold font-display text-lg font-black tabular-nums sm:text-xl">
                  ★ {activeProfile.totalStars}
                </p>
                <p className="certificate-muted mt-0.5 text-[10px] font-extrabold uppercase">
                  Total Bintang
                </p>
              </div>

              <div className="certificate-stat-mint rounded-2xl border border-[#BBE7CE] px-2.5 py-2.5">
                <p className="certificate-mint font-display text-lg font-black tabular-nums sm:text-xl">
                  {unlockedIslands}/{TOTAL_ADVENTURE_ISLANDS}
                </p>
                <p className="certificate-muted mt-0.5 text-[10px] font-extrabold uppercase">
                  Pulau Terbuka
                </p>
              </div>

              <div className="certificate-stat-blue rounded-2xl border border-[#C9D8F6] px-2.5 py-2.5">
                <p className="certificate-accent font-display text-lg font-black tabular-nums sm:text-xl">
                  {activeProfile.completedSessionsCount}
                </p>
                <p className="certificate-muted mt-0.5 text-[10px] font-extrabold uppercase">
                  Sesi Selesai
                </p>
              </div>

              <div className="certificate-stat-blue rounded-2xl border border-[#C9D8F6] px-2.5 py-2.5">
                <p className="certificate-ink font-display text-lg font-black tabular-nums sm:text-xl">
                  Lv.{levelInfo.level}
                </p>
                <p className="certificate-muted mt-0.5 truncate text-[10px] font-extrabold uppercase">
                  {levelInfo.title}
                </p>
              </div>
            </div>

            {/* Signature, Stempel Lencana & Date */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDD8AD] pt-3.5 text-left text-[11px] font-bold">
              <span className="certificate-muted">Tanggal: {formattedDate}</span>

              <div
                aria-label={`Stempel lencana resmi: Lulus dengan predikat ${predikat.label}`}
                className="flex h-16 w-16 -rotate-6 flex-col items-center justify-center rounded-full border-2 border-[#D9A441] bg-[#FEF6DC] text-center shadow-2xs"
              >
                <span className="text-[7px] font-black tracking-wider text-[#8A5E14]">
                  LENCANA RESMI
                </span>
                <span className="text-[10px] font-black text-[#15803D]">★ LULUS ★</span>
                <span className="text-[7px] font-extrabold text-[#8A5E14]">
                  {predikat.shortStamp}
                </span>
              </div>

              <span className="certificate-ink font-extrabold">
                Lala · Sahabat Berhitung Petualangan Angka
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
