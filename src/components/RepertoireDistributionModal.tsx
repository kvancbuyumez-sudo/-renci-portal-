import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  Music,
  Search,
  Users,
  Download,
  Send,
  FileText,
  Filter,
  ArrowUpDown,
  BookOpen,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  ChevronRight,
  Layers,
  GraduationCap
} from 'lucide-react';
import { Student, ArchiveItem, Ensemble, ClassAttendanceRecord } from '../types';
import { getActiveSchoolName, getActiveSchoolLogo } from '../utils/storage';
import jsPDF from 'jspdf';

interface RepertoireDistributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  archiveItems: ArchiveItem[];
  ensembles: Ensemble[];
  classAttendanceRecords?: ClassAttendanceRecord[];
  onSelectStudent?: (student: Student) => void;
  onShowNotification?: (msg: string) => void;
}

export interface PiecePlayerRecord {
  student: Student;
  instrumentName: string;
  sourceType: 'instrument' | 'etut' | 'club' | 'class';
  sourceLabel: string;
  detailNotes?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  date?: string;
}

export interface AggregatedPiece {
  id: string;
  title: string;
  composer?: string;
  playerRecords: PiecePlayerRecord[];
  instrumentCounts: Record<string, number>;
  totalPlayers: number;
}

const trToEn = (text: string = ''): string => {
  return text
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C');
};

const normalizePieceTitle = (raw: string): string => {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
    .replace(/\s+/g, ' ');
};

export const RepertoireDistributionModal: React.FC<RepertoireDistributionModalProps> = ({
  isOpen,
  onClose,
  students = [],
  archiveItems = [],
  ensembles = [],
  classAttendanceRecords = [],
  onSelectStudent,
  onShowNotification
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterInstrument, setFilterInstrument] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<'all' | 'instrument' | 'etut' | 'club' | 'class'>('all');
  const [sortBy, setSortBy] = useState<'count-desc' | 'title-asc'>('count-desc');
  const [expandedPieceId, setExpandedPieceId] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  const aggregatedPieces = useMemo(() => {
    const pieceMap = new Map<
      string,
      {
        displayTitle: string;
        composer?: string;
        playerMap: Map<string, PiecePlayerRecord>;
      }
    >();

    // Source A: Enstrüman Çalan Öğrencilerin Çaldığı Eserler
    (students || []).forEach((student) => {
      if (!student) return;
      const inst = student.instrumentInfo;
      const instName = inst?.playsInstrument ? inst.instrumentName || 'Müzik' : 'Genel Müzik';

      (inst?.repertoireSongs || []).forEach((song) => {
        if (!song || !song.title || !song.title.trim()) return;
        const norm = normalizePieceTitle(song.title);
        if (!norm) return;

        if (!pieceMap.has(norm)) {
          pieceMap.set(norm, {
            displayTitle: song.title.trim(),
            composer: song.composer,
            playerMap: new Map()
          });
        }

        const entry = pieceMap.get(norm)!;
        if (!entry.composer && song.composer) {
          entry.composer = song.composer;
        }

        if (!entry.playerMap.has(student.id)) {
          entry.playerMap.set(student.id, {
            student,
            instrumentName: instName,
            sourceType: 'instrument',
            sourceLabel: 'Enstrüman Repertuarı',
            detailNotes: song.notes,
            attachmentName: song.fileName,
            attachmentUrl: song.fileUrl,
            date: song.addedAt
          });
        }
      });
    });

    // Source B: Etüt ve Ek Derslerde Verilen Çalışma & Ödevler
    (students || []).forEach((student) => {
      if (!student) return;
      const instName = student.instrumentInfo?.playsInstrument
        ? student.instrumentInfo.instrumentName || 'Müzik'
        : 'Genel Müzik';

      (student.extraWorkSessions || []).forEach((session) => {
        if (!session || !session.topic || !session.topic.trim()) return;
        const norm = normalizePieceTitle(session.topic);
        if (!norm) return;

        if (!pieceMap.has(norm)) {
          pieceMap.set(norm, {
            displayTitle: session.topic.trim(),
            playerMap: new Map()
          });
        }

        const entry = pieceMap.get(norm)!;
        if (!entry.playerMap.has(student.id)) {
          entry.playerMap.set(student.id, {
            student,
            instrumentName: instName,
            sourceType: 'etut',
            sourceLabel: 'Etüt / Ek Ders Ödevi',
            detailNotes: session.contentNotes || session.outcome,
            attachmentName: session.attachmentName,
            attachmentUrl: session.attachmentUrl,
            date: session.date
          });
        }
      });
    });

    // Source C: Kulüp ve Koro Derslerinde Verilen Ödevler / Çalışılan Eserler
    (ensembles || []).forEach((ens) => {
      if (!ens) return;
      (ens.attendanceHistory || []).forEach((att) => {
        if (!att) return;
        const topic = att.songTitle || att.topic;
        if (!topic || !topic.trim()) return;
        const norm = normalizePieceTitle(topic);
        if (!norm) return;

        if (!pieceMap.has(norm)) {
          pieceMap.set(norm, {
            displayTitle: topic.trim(),
            playerMap: new Map()
          });
        }

        const entry = pieceMap.get(norm)!;
        (ens.studentIds || []).forEach((sId) => {
          const student = students.find((s) => s.id === sId);
          if (student && !entry.playerMap.has(student.id)) {
            const role = ens.studentRoles?.[student.id] || ens.name;
            const instName = student.instrumentInfo?.playsInstrument
              ? student.instrumentInfo.instrumentName || role
              : role;

            entry.playerMap.set(student.id, {
              student,
              instrumentName: instName,
              sourceType: 'club',
              sourceLabel: `${ens.name} Ödevi`,
              detailNotes: att.generalNote || att.notes?.[student.id],
              attachmentName: att.attachmentName,
              attachmentUrl: att.attachmentUrl,
              date: att.date
            });
          }
        });
      });
    });

    // Source D: Sınıf Ders Yoklamasında Öğretilen Şarkılar & Notalar
    (classAttendanceRecords || []).forEach((att) => {
      if (!att) return;
      const topic = att.songTitle || att.topic;
      if (!topic || !topic.trim()) return;
      const norm = normalizePieceTitle(topic);
      if (!norm) return;

      if (!pieceMap.has(norm)) {
        pieceMap.set(norm, {
          displayTitle: topic.trim(),
          playerMap: new Map()
        });
      }

      const entry = pieceMap.get(norm)!;
      const cStudents = students.filter(
        (s) => (s.grade || '').trim().toLowerCase() === (att.classNameOrGrade || '').trim().toLowerCase()
      );

      cStudents.forEach((student) => {
        if (!entry.playerMap.has(student.id)) {
          const status = att.records?.[student.id] || 'geldi';
          const instName = student.instrumentInfo?.playsInstrument
            ? student.instrumentInfo.instrumentName || 'Müzik'
            : 'Müzik Dersi';

          entry.playerMap.set(student.id, {
            student,
            instrumentName: instName,
            sourceType: 'class',
            sourceLabel: `${att.classNameOrGrade} Dersi (${status === 'geldi' ? 'Katıldı' : status})`,
            detailNotes: att.generalNote,
            attachmentName: att.attachmentName,
            attachmentUrl: att.attachmentUrl,
            date: att.date
          });
        }
      });
    });

    // Archive items
    (archiveItems || []).forEach((item) => {
      if (!item) return;
      if (
        item.category === 'Ödev & Çalışmalar' ||
        item.category === 'Solfej & Teori' ||
        item.category === 'Etkinlikler & Konserler'
      ) {
        if (!item.title || !item.title.trim()) return;
        const norm = normalizePieceTitle(item.title);
        if (!norm) return;

        if (item.targetStudentId) {
          const student = students.find((s) => s.id === item.targetStudentId);
          if (student) {
            if (!pieceMap.has(norm)) {
              pieceMap.set(norm, {
                displayTitle: item.title.trim(),
                composer: item.authorOrComposer,
                playerMap: new Map()
              });
            }
            const entry = pieceMap.get(norm)!;
            if (!entry.playerMap.has(student.id)) {
              entry.playerMap.set(student.id, {
                student,
                instrumentName: student.instrumentInfo?.instrumentName || item.instrument || 'Genel Müzik',
                sourceType: 'etut',
                sourceLabel: 'Arşiv Ödevi',
                detailNotes: item.notes,
                attachmentName: item.fileName,
                attachmentUrl: item.fileUrl,
                date: item.createdAt?.split('T')[0]
              });
            }
          }
        }
      }
    });

    const result: AggregatedPiece[] = [];
    pieceMap.forEach((entry, normKey) => {
      const playerRecords = Array.from(entry.playerMap.values());
      if (playerRecords.length === 0) return;

      const instrumentCounts: Record<string, number> = {};
      playerRecords.forEach((r) => {
        const inst = r.instrumentName || 'Diğer';
        instrumentCounts[inst] = (instrumentCounts[inst] || 0) + 1;
      });

      result.push({
        id: `piece-${normKey}`,
        title: entry.displayTitle,
        composer: entry.composer,
        playerRecords,
        instrumentCounts,
        totalPlayers: playerRecords.length
      });
    });

    return result;
  }, [students, archiveItems, ensembles, classAttendanceRecords]);

  const availableInstruments = useMemo(() => {
    const set = new Set<string>();
    aggregatedPieces.forEach((p) => {
      Object.keys(p.instrumentCounts).forEach((inst) => set.add(inst));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [aggregatedPieces]);

  const filteredPieces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return aggregatedPieces
      .filter((piece) => {
        if (q) {
          const matchTitle = piece.title.toLowerCase().includes(q);
          const matchComposer = piece.composer?.toLowerCase().includes(q) || false;
          const matchStudent = piece.playerRecords.some(
            (r) =>
              r.student.fullName.toLowerCase().includes(q) ||
              r.student.studentNumber.toLowerCase().includes(q) ||
              r.student.grade.toLowerCase().includes(q)
          );
          if (!matchTitle && !matchComposer && !matchStudent) return false;
        }

        if (filterInstrument !== 'all') {
          if (!piece.instrumentCounts[filterInstrument]) return false;
        }

        if (filterSource !== 'all') {
          const hasSource = piece.playerRecords.some((r) => r.sourceType === filterSource);
          if (!hasSource) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'count-desc') {
          return b.totalPlayers - a.totalPlayers;
        }
        return a.title.localeCompare(b.title, 'tr');
      });
  }, [aggregatedPieces, searchQuery, filterInstrument, filterSource, sortBy]);

  const stats = useMemo(() => {
    const totalPieces = aggregatedPieces.length;
    let maxPlayers = 0;
    let mostPopularPiece = '-';

    aggregatedPieces.forEach((p) => {
      if (p.totalPlayers > maxPlayers) {
        maxPlayers = p.totalPlayers;
        mostPopularPiece = `${p.title} (${p.totalPlayers} Öğrenci)`;
      }
    });

    const uniqueStudentsPlaying = new Set<string>();
    aggregatedPieces.forEach((p) => {
      p.playerRecords.forEach((r) => uniqueStudentsPlaying.add(r.student.id));
    });

    return {
      totalPieces,
      mostPopularPiece,
      totalActiveStudents: uniqueStudentsPlaying.size
    };
  }, [aggregatedPieces]);

  const handleExportPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const activeSchool = getActiveSchoolName();
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;

      doc.setFillColor(30, 58, 138);
      doc.rect(0, 0, pageWidth, 5, 'F');

      const logo = getActiveSchoolLogo();
      let textStartX = margin;
      if (logo) {
        try {
          const loadedPngDataUrl = await new Promise<string | null>((resolve) => {
            const img = new Image();
            if (!logo.startsWith('data:')) img.crossOrigin = 'anonymous';
            img.onload = () => {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || 200;
                canvas.height = img.naturalHeight || 200;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(img, 0, 0);
                  resolve(canvas.toDataURL('image/png'));
                } else {
                  resolve(logo);
                }
              } catch {
                resolve(logo);
              }
            };
            img.onerror = () => resolve(null);
            img.src = logo;
          });
          if (loadedPngDataUrl) {
            doc.addImage(loadedPngDataUrl, 'PNG', margin, 7, 16, 16);
            textStartX = margin + 19;
          }
        } catch (err) {
          console.warn('PDF logo render warning:', err);
        }
      }

      doc.setFontSize(13);
      doc.setTextColor(30, 41, 59);
      doc.text(trToEn(activeSchool.toUpperCase()), textStartX, 13);

      doc.setFontSize(9);
      doc.setTextColor(37, 99, 235);
      doc.text(trToEn('MUZIK VE ENSTRUMAN REPERTUAR DAGILIM RAPORU'), textStartX, 18);

      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(trToEn(`Tarih: ${new Date().toLocaleDateString('tr-TR')}`), pageWidth - margin, 13, {
        align: 'right'
      });
      doc.text(
        trToEn(`Toplam ${filteredPieces.length} Eser | ${stats.totalActiveStudents} Ogrenci`),
        pageWidth - margin,
        18,
        { align: 'right' }
      );

      let currentY = 27;

      const colWidths = [12, 55, 30, 85];
      const tableW = colWidths.reduce((a, b) => a + b, 0);

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, currentY, tableW, 7, 'F');
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, currentY + 7, margin + tableW, currentY + 7);

      doc.setFontSize(7.5);
      doc.setTextColor(30, 41, 59);
      doc.text(trToEn('#'), margin + 2, currentY + 5);
      doc.text(trToEn('Sarki / Eser Adi'), margin + colWidths[0] + 2, currentY + 5);
      doc.text(trToEn('Calan Sayisi & Enstruman'), margin + colWidths[0] + colWidths[1] + 2, currentY + 5);
      doc.text(trToEn('Calan Ogrenciler (Sinif, Enstruman, Kaynak)'), margin + colWidths[0] + colWidths[1] + colWidths[2] + 2, currentY + 5);

      currentY += 7;

      filteredPieces.forEach((piece, idx) => {
        const studentListText = piece.playerRecords
          .map((r) => `${r.student.fullName} (${r.student.grade} - ${r.instrumentName})`)
          .join(', ');

        const instSummary = Object.entries(piece.instrumentCounts)
          .map(([k, v]) => `${v} ${k}`)
          .join(', ');

        const descLines = doc.splitTextToSize(trToEn(studentListText), colWidths[3] - 4);
        const rowH = Math.max(7, descLines.length * 3.8 + 3);

        if (currentY + rowH > pageHeight - 20) {
          doc.addPage();
          currentY = 20;
        }

        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, currentY, tableW, rowH, 'F');
        }

        doc.setFontSize(7.5);
        doc.setTextColor(51, 65, 85);

        doc.text(String(idx + 1), margin + 2, currentY + 4.5);

        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        const titleLine = doc.splitTextToSize(trToEn(piece.title), colWidths[1] - 4);
        doc.text(titleLine, margin + colWidths[0] + 2, currentY + 4.5);

        doc.setFontSize(7);
        doc.setTextColor(37, 99, 235);
        doc.text(trToEn(`${piece.totalPlayers} Ogrenci`), margin + colWidths[0] + colWidths[1] + 2, currentY + 4.5);
        doc.setTextColor(100, 116, 139);
        const instLines = doc.splitTextToSize(trToEn(instSummary), colWidths[2] - 4);
        doc.text(instLines, margin + colWidths[0] + colWidths[1] + 2, currentY + 8);

        doc.setFontSize(6.5);
        doc.setTextColor(71, 85, 105);
        doc.text(descLines, margin + colWidths[0] + colWidths[1] + colWidths[2] + 2, currentY + 4.5);

        doc.setDrawColor(241, 245, 249);
        doc.line(margin, currentY + rowH, margin + tableW, currentY + rowH);
        currentY += rowH;
      });

      const pageCount = doc.internal.pages.length - 1;
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(
          trToEn(`${activeSchool} - Ortak Eser ve Calan Ogrenci Analizi`),
          margin,
          pageHeight - 5
        );
        doc.text(`Sayfa ${i} / ${pageCount}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
      }

      doc.save(`Ortak_Eser_Calan_Ogrenciler_Analizi.pdf`);
      if (onShowNotification) onShowNotification('Eser dağılım analizi PDF olarak indirildi!');
    } catch (err) {
      console.error('PDF error:', err);
      if (onShowNotification) onShowNotification('PDF oluşturulurken bir hata meydana geldi.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleShareWhatsApp = () => {
    const activeSchool = getActiveSchoolName();
    const topPieces = filteredPieces
      .slice(0, 10)
      .map((p, idx) => {
        const insts = Object.entries(p.instrumentCounts)
          .map(([k, v]) => `${v} ${k}`)
          .join(', ');
        return `${idx + 1}. *${p.title}* → ${p.totalPlayers} Öğrenci (${insts})`;
      })
      .join('\n');

    const message = [
      `🎼 *${activeSchool.toUpperCase()}*`,
      `🎵 *ORTAK ESER & ENSTRÜMAN ÇALAN ÖĞRENCİ DAĞILIMI*`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `📊 *Toplam Eser:* ${aggregatedPieces.length} Farklı Eser`,
      `👥 *Aktif Müzisyen Öğrenci:* ${stats.totalActiveStudents} Öğrenci`,
      `🌟 *En Çok Çalınan Eser:* ${stats.mostPopularPiece}`,
      ``,
      `📋 *ÖNE ÇIKAN ESERLER & ÇALAN KİŞİ SAYILARI:*`,
      topPieces,
      filteredPieces.length > 10 ? `...ve ${filteredPieces.length - 10} eser daha.` : null,
      ``,
      `Müzik Zümre Başkanlığı`
    ]
      .filter(Boolean)
      .join('\n');

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const backdropMouseDownRef = useRef(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && backdropMouseDownRef.current) {
          onClose();
        }
      }}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in zoom-in-95"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-400/30 shrink-0">
              <Music className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">
                  Eser Bazlı Öğrenci Dağılımı & Çalan Kişi Analizi
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Enstrüman + Etüt + Kulüp Ödevleri
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                Aynı eseri kaç öğrencinin çalabildiğini görün; enstrüman, etüt ve kulüp bazlı karşılaştırın
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isGeneratingPdf}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Resmi Antetli PDF İndir"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'PDF İndir'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Özet Listeyi WhatsApp ile Paylaş"
            >
              <Send className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="px-6 py-3 bg-gradient-to-r from-amber-50/70 via-indigo-50/40 to-emerald-50/60 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-bold">Toplam Farklı Eser:</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-black text-slate-900">
                {stats.totalPieces} Eser
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-bold">Aktif Müzisyen Öğrenci:</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-black text-indigo-700">
                {stats.totalActiveStudents} Öğrenci
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-bold">En Çok Çalınan Eser:</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 font-bold">
                🌟 {stats.mostPopularPiece}
              </span>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="px-6 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Eser adı, besteci veya çalan öğrenci ara..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Instrument Filter */}
            <select
              value={filterInstrument}
              onChange={(e) => setFilterInstrument(e.target.value)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="all">Tüm Enstrümanlar ({availableInstruments.length})</option>
              {availableInstruments.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>

            {/* Source Filter */}
            <select
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value as any)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="all">Tüm Kaynaklar</option>
              <option value="instrument">🎸 Sadece Enstrüman Repertuarı</option>
              <option value="class">🏫 Sadece Sınıf Dersi Şarkıları</option>
              <option value="etut">📚 Sadece Etüt Ödevleri</option>
              <option value="club">🎼 Sadece Kulüp / Koro Ödevleri</option>
            </select>

            {/* Sort Filter */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="count-desc">Sırala: En Çok Çalınanlar (Öğrenci Sayısı)</option>
              <option value="title-asc">Sırala: Eser Adı (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Content: Pieces List with Player Expand */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 bg-slate-50/60">
          {filteredPieces.length === 0 ? (
            <div className="py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              <Music className="w-12 h-12 mx-auto text-slate-300 mb-2 opacity-50" />
              <p className="text-sm font-bold text-slate-600">Aramanıza uygun eser bulunamadı.</p>
              <p className="text-xs text-slate-400 mt-1">Filtreleri sıfırlayarak tekrar deneyebilirsiniz.</p>
            </div>
          ) : (
            filteredPieces.map((piece, index) => {
              const isExpanded = expandedPieceId === piece.id;

              return (
                <div
                  key={piece.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all overflow-hidden"
                >
                  {/* Piece Header Bar */}
                  <div
                    onClick={() => setExpandedPieceId(isExpanded ? null : piece.id)}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 font-mono text-xs font-black flex items-center justify-center shrink-0 border border-indigo-100">
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900 truncate">
                            {piece.title}
                          </h4>
                          {piece.composer && (
                            <span className="text-[11px] font-semibold text-slate-500">
                              • {piece.composer}
                            </span>
                          )}
                        </div>

                        {/* Instruments Breakdown Badges */}
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          {Object.entries(piece.instrumentCounts).map(([inst, count]) => (
                            <span
                              key={inst}
                              className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-slate-100 text-slate-700 border border-slate-200"
                            >
                              {inst}: <strong className="text-indigo-700">{count}</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Total Players Badge & Toggle */}
                    <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
                      <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-extrabold shadow-2xs">
                        👥 {piece.totalPlayers} Öğrenci Çalıyor
                      </span>

                      <button
                        type="button"
                        className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-transform ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Player Cards List */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/60 p-4 space-y-2.5 animate-in fade-in duration-150">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Bu Eseri Çalan Öğrenciler ({piece.playerRecords.length} Kişi):</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {piece.playerRecords.map((r, pIdx) => {
                          const s = r.student;

                          return (
                            <div
                              key={`${s.id}-${pIdx}`}
                              className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2.5 hover:border-indigo-300 transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={
                                    s.photoUrl ||
                                    'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'
                                  }
                                  alt={s.fullName}
                                  className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                                />

                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-[10px] font-bold text-indigo-600">
                                      #{s.studentNumber}
                                    </span>
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 font-semibold text-slate-600">
                                      {s.grade}
                                    </span>
                                  </div>

                                  <h5 className="text-xs font-bold text-slate-900 truncate">
                                    {s.fullName}
                                  </h5>

                                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    <span className="text-[10px] font-bold text-slate-600">
                                      {r.instrumentName}
                                    </span>
                                    <span
                                      className={`text-[9.5px] px-1.5 py-0.2 rounded font-bold ${
                                        r.sourceType === 'instrument'
                                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                          : r.sourceType === 'etut'
                                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                          : 'bg-purple-50 text-purple-800 border border-purple-200'
                                      }`}
                                    >
                                      {r.sourceLabel}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {onSelectStudent && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectStudent(s);
                                    onClose();
                                  }}
                                  className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold shrink-0 transition-colors cursor-pointer"
                                  title="Öğrenci Profilini Aç"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
