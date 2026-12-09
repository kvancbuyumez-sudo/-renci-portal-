import React, { useState, useMemo, useRef } from 'react';
import { Student, Ensemble, WeeklyScheduleSlot, ParentMeetingRecord, ExtraWorkSession } from '../types';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Share2,
  MessageCircle,
  Mail,
  Printer,
  Search,
  Filter,
  Users,
  Music,
  GraduationCap,
  Sparkles,
  Phone,
  Calendar,
  Layers,
  CheckCircle2,
  Award,
  ChevronDown,
  UserCheck,
  TrendingUp,
  Percent,
  Activity,
  BookmarkCheck,
  BookOpen,
  PieChart,
  User,
  SlidersHorizontal,
  FolderKanban,
  FileCheck,
  Compass
} from 'lucide-react';
import { TalentRadarChart } from './TalentRadarChart';
import { TalentMapModal } from './TalentMapModal';
import {
  filterInstrumentStudents,
  exportInstrumentRepertoirePdf,
  exportActiveStudentsRepertoirePdf,
  exportSingleStudentRepertoirePdf,
  exportActiveStudentsRepertoireExcel,
  generateActiveStudentsRepertoireWhatsApp,
  exportInstrumentRepertoireExcel,
  generateInstrumentRepertoireWhatsApp,
  exportParentDirectoryPdf,
  exportParentDirectoryExcel,
  exportSkillsAssessmentPdf,
  exportWeeklySchedulePdf,
  exportParentMeetingsPdf,
  exportParentMeetingsExcel,
  exportGenderDistributionPdf,
  exportGenderDistributionExcel,
  exportClubRolesPdf,
  exportClubRolesExcel,
  exportConsolidatedMasterPdf,
  exportConsolidatedMasterExcel
} from '../utils/comprehensiveReportExport';
import {
  buildTalentMapExactVectorPdf,
  exportTalentMapExactPdf,
  exportBatchTalentReportsPdf,
  exportBatchTalentReportsExcel,
  exportBatchTalentMapsPortfolioPdf,
  shareStudentTalentWhatsApp,
  shareStudentTalentEmail,
  shareClassTalentWhatsApp,
  shareClassTalentEmail
} from '../utils/pdfTalentMapExport';
import { loadAppSettings, getActiveSchoolName } from '../utils/storage';
import { sortGradeList } from '../utils/gradeUtils';
import { turkishIncludes } from '../utils/turkishSearch';

export type ReportSectionType =
  | 'all_bulk'
  | 'repertoire'
  | 'parent_meetings'
  | 'gender_distribution'
  | 'club_roles'
  | 'skills'
  | 'extra_work'
  | 'parents_directory'
  | 'schedule';

interface ComprehensiveReportsViewProps {
  students: Student[];
  ensembles: Ensemble[];
  weeklySlots?: WeeklyScheduleSlot[];
  onOpenStudentModal?: (student: Student) => void;
}

export const ComprehensiveReportsView: React.FC<ComprehensiveReportsViewProps> = ({
  students,
  ensembles,
  weeklySlots = [],
  onOpenStudentModal
}) => {
  // 1. Rapor Alınacak Bölüm (Combobox)
  const [reportSection, setReportSection] = useState<ReportSectionType>('all_bulk');

  // 2. Sınıf Seçimi (Combobox)
  const [selectedGrade, setSelectedGrade] = useState<string>('all');

  // 3. Analiz Şekli: Toplu Analiz vs Tek Tek Öğrenci İncele
  const [analysisMode, setAnalysisMode] = useState<'toplu' | 'tek_tek'>('toplu');

  // 4. Tek Tek İnceleme Seçili Öğrenci ID
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  // 5. Ekstra Filtreler
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedInstrument, setSelectedInstrument] = useState<string>('all');
  const [selectedEnsembleId, setSelectedEnsembleId] = useState<string>('all');
  const [selectedLessonStatus, setSelectedLessonStatus] = useState<string>('all');

  // Modal and Feedback States
  const [selectedStudentForTalentModal, setSelectedStudentForTalentModal] = useState<Student | null>(null);
  const [earTestNotice, setEarTestNotice] = useState<string | null>(null);
  const [repertoireActiveOnly, setRepertoireActiveOnly] = useState<boolean>(false);

  const printAreaRef = useRef<HTMLDivElement>(null);
  const settings = loadAppSettings();
  const schoolDisplayName = getActiveSchoolName(settings.schoolName);

  // Distinct Grades list sorted Okul Öncesi -> 1..12
  const availableGrades = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.grade && s.grade.trim()) set.add(s.grade.trim());
    });
    return sortGradeList(Array.from(set));
  }, [students]);

  // Distinct Instruments list
  const availableInstruments = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      const inst = s.instrumentInfo?.instrumentName;
      if (inst && inst.trim()) set.add(inst.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  // Filter students based on Grade, Search, Instrument, and Status
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      // Grade filter (combobox)
      if (selectedGrade !== 'all' && s.grade !== selectedGrade) return false;

      // Instrument filter
      if (selectedInstrument !== 'all') {
        const inst = s.instrumentInfo?.instrumentName || '';
        if (!turkishIncludes(inst, selectedInstrument)) return false;
      }

      // Lesson status filter
      if (selectedLessonStatus !== 'all') {
        const st = s.lessonStatus || s.instrumentInfo?.lessonStatus || 'Devam Ediyor';
        if (st !== selectedLessonStatus) return false;
      }

      // Ensemble filter
      if (selectedEnsembleId !== 'all') {
        if (!s.assignedEnsembleIds || !s.assignedEnsembleIds.includes(selectedEnsembleId)) return false;
      }

      // Search query (Turkish case-insensitive across name, number, grade, songs, parents)
      if (searchQuery.trim()) {
        const matchName = turkishIncludes(s.fullName, searchQuery);
        const matchNo = turkishIncludes(s.studentNumber, searchQuery);
        const matchGrade = turkishIncludes(s.grade, searchQuery);
        const matchInst = turkishIncludes(s.instrumentInfo?.instrumentName, searchQuery);
        const matchMother = turkishIncludes(s.parentInfo?.motherName, searchQuery);
        const matchFather = turkishIncludes(s.parentInfo?.fatherName, searchQuery);
        const matchPhone =
          turkishIncludes(s.parentInfo?.motherPhone, searchQuery) ||
          turkishIncludes(s.parentInfo?.fatherPhone, searchQuery);
        const matchSongs = (s.instrumentInfo?.repertoireSongs || []).some((song) =>
          turkishIncludes(song.title, searchQuery)
        );

        if (!matchName && !matchNo && !matchGrade && !matchInst && !matchMother && !matchFather && !matchPhone && !matchSongs) {
          return false;
        }
      }

      return true;
    });
  }, [students, selectedGrade, selectedInstrument, selectedLessonStatus, selectedEnsembleId, searchQuery]);

  // Selected student for single inspection
  const activeSingleStudent = useMemo(() => {
    if (selectedStudentId) {
      const found = filteredStudents.find((s) => s.id === selectedStudentId);
      if (found) return found;
    }
    return filteredStudents[0] || null;
  }, [filteredStudents, selectedStudentId]);

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    const total = filteredStudents.length;
    const girls = filteredStudents.filter((s) => s.gender === 'Kız').length;
    const boys = filteredStudents.filter((s) => s.gender === 'Erkek').length;
    const instrumentPlayers = filteredStudents.filter(
      (s) => s.instrumentInfo?.playsInstrument || Boolean(s.instrumentInfo?.instrumentName)
    ).length;

    let totalSongs = 0;
    filteredStudents.forEach((s) => {
      totalSongs += (s.instrumentInfo?.repertoireSongs || []).length;
    });

    let totalMeetings = 0;
    filteredStudents.forEach((s) => {
      totalMeetings += (s.parentMeetings || []).length;
    });

    let totalEtuts = 0;
    filteredStudents.forEach((s) => {
      totalEtuts += (s.extraWorkSessions || []).length;
    });

    const ensembleMembersCount = filteredStudents.filter(
      (s) => s.assignedEnsembleIds && s.assignedEnsembleIds.length > 0
    ).length;

    return {
      total,
      girls,
      boys,
      girlsPct: total > 0 ? Math.round((girls / total) * 100) : 0,
      boysPct: total > 0 ? Math.round((boys / total) * 100) : 0,
      instrumentPlayers,
      totalSongs,
      totalMeetings,
      totalEtuts,
      ensembleMembersCount
    };
  }, [filteredStudents]);

  // Single Student Ear Test & Radar Scores Computation
  const singleEarScores = useMemo(() => {
    if (!activeSingleStudent) return null;
    const ms = activeSingleStudent.musicSkills;
    const p1 = ms?.singlePitchScore ?? ms?.rhythmScore ?? (ms ? 80 : 0);
    const p2 = ms?.twoPitchScore ?? ms?.pitchDiscriminationScore ?? (ms ? 75 : 0);
    const p3 = ms?.rhythmRepetitionScore ?? ms?.solfegeScore ?? (ms ? 80 : 0);
    const p4 = ms?.melodyRepetitionScore ?? ms?.vocalAccuracyScore ?? (ms ? 75 : 0);
    const p5 = ms?.instrumentScore ?? (activeSingleStudent.instrumentInfo?.playsInstrument ? 80 : (ms ? 60 : 0));
    const avg = ms ? Math.round((p1 + p2 + p3 + p4 + p5) / 5) : 0;

    let badgeLabel = 'Gelişiyor';
    let badgeColor = 'bg-slate-100 text-slate-800 border-slate-200';
    if (avg >= 90) {
      badgeLabel = 'Üstün Yetenek';
      badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    } else if (avg >= 80) {
      badgeLabel = 'İleri Düzey';
      badgeColor = 'bg-blue-100 text-blue-800 border-blue-300';
    } else if (avg >= 70) {
      badgeLabel = 'Yetkin / Başarılı';
      badgeColor = 'bg-indigo-100 text-indigo-800 border-indigo-300';
    } else if (avg >= 60) {
      badgeLabel = 'Temel Düzey';
      badgeColor = 'bg-amber-100 text-amber-800 border-amber-300';
    } else {
      badgeLabel = 'Geliştirilmeli';
      badgeColor = 'bg-rose-100 text-rose-800 border-rose-300';
    }

    return {
      hasTest: Boolean(ms),
      p1,
      p2,
      p3,
      p4,
      p5,
      avg,
      badgeLabel,
      badgeColor,
      date: ms?.evaluationDate || new Date().toISOString().split('T')[0],
      notes: ms?.notes || 'Öğrencinin müziksel algısı, ritmik hafızası ve kulak gelişimi çok iyi durumdadır.',
      recommendations:
        ms?.recommendations ||
        (activeSingleStudent.instrumentInfo?.playsInstrument
          ? `${activeSingleStudent.instrumentInfo.instrumentName}, Okul Korosu / Bando`
          : 'Keman, Yan Flüt, Okul Korosu')
    };
  }, [activeSingleStudent]);

  // Batch Skills & Ear Test Summary Metrics
  const skillsMetrics = useMemo(() => {
    const evaluated = filteredStudents.filter((s) => s.musicSkills);
    let totalScore = 0;
    let superiorCount = 0; // >= 85
    let advancedCount = 0; // 75 - 84
    let developingCount = 0;

    filteredStudents.forEach((s) => {
      const sk = s.musicSkills;
      const p1 = sk?.singlePitchScore ?? sk?.rhythmScore ?? 80;
      const p2 = sk?.twoPitchScore ?? sk?.pitchDiscriminationScore ?? 75;
      const p3 = sk?.rhythmRepetitionScore ?? sk?.solfegeScore ?? 85;
      const p4 = sk?.melodyRepetitionScore ?? sk?.vocalAccuracyScore ?? 80;
      const p5 = sk?.instrumentScore ?? (s.instrumentInfo?.playsInstrument ? 85 : 60);
      const avg = Math.round((p1 + p2 + p3 + p4 + p5) / 5);

      totalScore += avg;
      if (avg >= 85) superiorCount++;
      else if (avg >= 75) advancedCount++;
      else developingCount++;
    });

    const average = filteredStudents.length > 0 ? Math.round(totalScore / filteredStudents.length) : 0;
    return {
      totalEvaluated: evaluated.length,
      average,
      superiorCount,
      advancedCount,
      developingCount,
      superiorPct: filteredStudents.length > 0 ? Math.round((superiorCount / filteredStudents.length) * 100) : 0,
      advancedPct: filteredStudents.length > 0 ? Math.round((advancedCount / filteredStudents.length) * 100) : 0
    };
  }, [filteredStudents]);

  // Flattened Repertoire songs across filtered students
  const flattenedRepertoire = useMemo(() => {
    const list: Array<{
      student: Student;
      songTitle: string;
      composer?: string;
      notes?: string;
      addedAt?: string;
      hasFile: boolean;
    }> = [];

    filteredStudents.forEach((student) => {
      // Must strictly have playsInstrument true
      if (!student.instrumentInfo?.playsInstrument) return;
      const songs = student.instrumentInfo?.repertoireSongs || [];
      songs.forEach((song) => {
        list.push({
          student,
          songTitle: song.title,
          composer: song.composer,
          notes: song.notes,
          addedAt: song.addedAt,
          hasFile: Boolean(song.fileUrl)
        });
      });
    });

    return list;
  }, [filteredStudents]);

  // Active continuing instrument students repertoire (strictly playsInstrument && Devam Ediyor)
  const activeContinuingRepertoire = useMemo(() => {
    return flattenedRepertoire.filter((item) => {
      const plays = Boolean(item.student.instrumentInfo?.playsInstrument);
      const st = item.student.instrumentInfo?.lessonStatus || item.student.lessonStatus || 'Devam Ediyor';
      return plays && st === 'Devam Ediyor';
    });
  }, [flattenedRepertoire]);

  const displayedRepertoire = repertoireActiveOnly ? activeContinuingRepertoire : flattenedRepertoire;

  // Flattened Parent Meetings
  const flattenedMeetings = useMemo(() => {
    const list: Array<{
      student: Student;
      meeting: ParentMeetingRecord;
    }> = [];

    filteredStudents.forEach((student) => {
      const meets = student.parentMeetings || [];
      meets.forEach((m) => {
        list.push({ student, meeting: m });
      });
    });

    return list.sort((a, b) => (b.meeting.date || '').localeCompare(a.meeting.date || ''));
  }, [filteredStudents]);

  // Flattened Extra Work / Etüts
  const flattenedEtuts = useMemo(() => {
    const list: Array<{
      student: Student;
      etut: ExtraWorkSession;
    }> = [];

    filteredStudents.forEach((student) => {
      const etuts = student.extraWorkSessions || [];
      etuts.forEach((e) => {
        list.push({ student, etut: e });
      });
    });

    return list.sort((a, b) => (b.etut.date || '').localeCompare(a.etut.date || ''));
  }, [filteredStudents]);

  // Grade-by-grade gender breakdown
  const gradeGenderBreakdown = useMemo(() => {
    const map: Record<string, { total: number; girls: number; boys: number }> = {};
    filteredStudents.forEach((s) => {
      const g = s.grade || 'Belirtilmemiş';
      if (!map[g]) map[g] = { total: 0, girls: 0, boys: 0 };
      map[g].total += 1;
      if (s.gender === 'Kız') map[g].girls += 1;
      else if (s.gender === 'Erkek') map[g].boys += 1;
    });

    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b, 'tr'));
  }, [filteredStudents]);

  // Clubs and their class breakdown + member roles
  const clubAnalysis = useMemo(() => {
    const studentMap = new Map(students.map((s) => [s.id, s]));

    return ensembles.map((ens) => {
      const ensStudents = (ens.studentIds || [])
        .map((id) => studentMap.get(id))
        .filter((s): s is Student => Boolean(s));

      // Filtered to current grade selection if not 'all'
      const matchedStudents = selectedGrade === 'all'
        ? ensStudents
        : ensStudents.filter((s) => s.grade === selectedGrade);

      // Class distribution for this ensemble
      const classCounts: Record<string, number> = {};
      ensStudents.forEach((s) => {
        const gr = s.grade || 'Belirtilmemiş';
        classCounts[gr] = (classCounts[gr] || 0) + 1;
      });

      return {
        ensemble: ens,
        totalMembers: ensStudents.length,
        matchedStudents,
        classCounts
      };
    });
  }, [ensembles, students, selectedGrade]);

  // Export handlers
  const handleExportPdf = () => {
    const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;

    if (analysisMode === 'tek_tek' && activeSingleStudent) {
      exportTalentMapExactPdf(null, activeSingleStudent);
      setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin resmi Çok Eksenli Kulak Haritası ve Yetenek Karnesi PDF olarak indirildi.`);
      setTimeout(() => setEarTestNotice(null), 6000);
      return;
    }

    if (reportSection === 'all_bulk') {
      exportConsolidatedMasterPdf(filteredStudents, ensembles, title);
    } else if (reportSection === 'repertoire') {
      if (repertoireActiveOnly) {
        exportActiveStudentsRepertoirePdf(filteredStudents, title);
      } else {
        exportInstrumentRepertoirePdf(filteredStudents, title);
      }
    } else if (reportSection === 'parent_meetings') {
      exportParentMeetingsPdf(flattenedMeetings, title);
    } else if (reportSection === 'gender_distribution') {
      exportGenderDistributionPdf(filteredStudents, title);
    } else if (reportSection === 'club_roles') {
      exportClubRolesPdf(ensembles, filteredStudents, title);
    } else if (reportSection === 'parents_directory') {
      exportParentDirectoryPdf(filteredStudents, title);
    } else if (reportSection === 'skills') {
      exportBatchTalentReportsPdf(filteredStudents, title);
    } else if (reportSection === 'schedule') {
      exportWeeklySchedulePdf(weeklySlots, title);
    }
  };

  const handleExportExcel = () => {
    const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;

    if (reportSection === 'all_bulk') {
      exportConsolidatedMasterExcel(filteredStudents, ensembles, title);
    } else if (reportSection === 'repertoire') {
      if (repertoireActiveOnly) {
        exportActiveStudentsRepertoireExcel(filteredStudents, title);
      } else {
        exportInstrumentRepertoireExcel(filteredStudents, title);
      }
    } else if (reportSection === 'parent_meetings') {
      exportParentMeetingsExcel(flattenedMeetings, title);
    } else if (reportSection === 'gender_distribution') {
      exportGenderDistributionExcel(filteredStudents, title);
    } else if (reportSection === 'club_roles') {
      exportClubRolesExcel(ensembles, filteredStudents, title);
    } else if (reportSection === 'parents_directory') {
      exportParentDirectoryExcel(filteredStudents, title);
    } else if (reportSection === 'skills') {
      exportBatchTalentReportsExcel(filteredStudents, title);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BANNER */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gelişmiş Zümre Raporlama ve Analiz Merkezi</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Raporlama ve İstatistik Merkezi
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Programdaki tüm verileri (çaldığı eserler, veli görüşmeleri, cinsiyet dağılımı, kulüp görevleri ve sınıf dağılımları)
              ister <strong>tek tek öğrenci bazında</strong>, ister <strong>toplu okul/sınıf analizi</strong> şeklinde filtreleyip inceleyin;
              resmi <strong>PDF</strong>, <strong>Excel</strong> ve <strong>Yazdırılabilir Çıktı</strong> alın.
            </p>
          </div>

          {/* Quick Action Export Buttons */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer active:scale-95"
              title="Resmi İmzalı & Mühürlü PDF Raporu Oluştur"
            >
              <Download className="w-4 h-4" />
              <span>PDF İndir</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all cursor-pointer active:scale-95"
              title="Excel (.xlsx) Tablosu Olarak İndir"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel İndir</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-all cursor-pointer"
              title="Yazıcıdan Çıktı Al"
            >
              <Printer className="w-4 h-4" />
              <span>Yazdır</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. COMBOBOX CONTROL BAR (Sınıf, Rapor Bölümü, Analiz Şekli & Arama) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-800">
              Raporlama ve Filtreleme Seçenekleri
            </span>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Filtrelenen: <strong className="text-blue-600">{filteredStudents.length}</strong> Öğrenci
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* COMBOBOX 1: Sınıf Seçimi */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
              <span>Sınıf Seçimi (Sınıflar Combobox)</span>
            </label>
            <div className="relative">
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none pr-8 cursor-pointer"
              >
                <option value="all">Tüm Sınıflar (Okul Geneli)</option>
                {availableGrades.map((g) => (
                  <option key={g} value={g}>
                    {g} Sınıfı
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* COMBOBOX 2: Rapor Alınacak Bölüm */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-indigo-600" />
              <span>Rapor Alınacak Bölüm (Modül Combobox)</span>
            </label>
            <div className="relative">
              <select
                value={reportSection}
                onChange={(e) => setReportSection(e.target.value as ReportSectionType)}
                className="w-full px-3 py-2.5 bg-indigo-50/50 border border-indigo-200 rounded-xl text-xs font-bold text-indigo-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none pr-8 cursor-pointer"
              >
                <option value="all_bulk">📊 Toplu Genel Analiz & Tüm Bilgiler</option>
                <option value="repertoire">🎵 Öğrencinin Çaldığı Eserler & Şarkılar</option>
                <option value="parent_meetings">📞 Veli İle Yapılan Görüşmeler & Notlar</option>
                <option value="gender_distribution">👥 Kız / Erkek Dağılımı & Cinsiyet Analizi</option>
                <option value="club_roles">🎭 Kulüp Görevleri & Sınıf Dağılımı</option>
                <option value="skills">🏆 Müziksel Yetenek & Kulak Puanları</option>
                <option value="extra_work">⏰ Etüt & Ekstra Çalışma Takip</option>
                <option value="parents_directory">📱 Veli İletişim Rehberi & Telefonlar</option>
                <option value="schedule">📅 Haftalık Ders Akışı & Kazanım Akışı</option>
              </select>
              <ChevronDown className="w-4 h-4 text-indigo-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* COMBOBOX 3 / MODE TOGGLE: Tek Tek vs Toplu Analiz */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-600" />
              <span>Analiz Şekli (Tek Tek veya Toplu)</span>
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setAnalysisMode('toplu')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  analysisMode === 'toplu'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Toplu Analiz
              </button>
              <button
                type="button"
                onClick={() => setAnalysisMode('tek_tek')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  analysisMode === 'tek_tek'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tek Tek İncele
              </button>
            </div>
          </div>

          {/* INPUT: Turkish Case-Insensitive Search Box */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span>Öğrenci, Şarkı veya Veli Ara</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="İsim, şarkı, veli veya numara..."
                className="w-full pl-9 pr-7 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Secondary Filters row when applicable */}
        <div className="flex flex-wrap items-center gap-3 pt-2 text-xs border-t border-slate-100">
          <span className="font-bold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Detay Filtreler:
          </span>

          {/* Enstrüman filtresi */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Enstrüman:</span>
            <select
              value={selectedInstrument}
              onChange={(e) => setSelectedInstrument(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
            >
              <option value="all">Tüm Enstrümanlar</option>
              {availableInstruments.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          {/* Topluluk filtresi */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Kulüp/Topluluk:</span>
            <select
              value={selectedEnsembleId}
              onChange={(e) => setSelectedEnsembleId(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
            >
              <option value="all">Tüm Kulüpler</option>
              {ensembles.map((ens) => (
                <option key={ens.id} value={ens.id}>
                  {ens.name}
                </option>
              ))}
            </select>
          </div>

          {/* Kurs devam durumu */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Ders Durumu:</span>
            <select
              value={selectedLessonStatus}
              onChange={(e) => setSelectedLessonStatus(e.target.value)}
              className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer"
            >
              <option value="all">Tümü (Devam/Ara/Bıraktı)</option>
              <option value="Devam Ediyor">Devam Ediyor</option>
              <option value="Ara Verdi">Ara Verdi</option>
              <option value="Bıraktı">Bıraktı</option>
            </select>
          </div>

          {(selectedGrade !== 'all' || selectedInstrument !== 'all' || selectedEnsembleId !== 'all' || selectedLessonStatus !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedGrade('all');
                setSelectedInstrument('all');
                setSelectedEnsembleId('all');
                setSelectedLessonStatus('all');
                setSearchQuery('');
              }}
              className="ml-auto text-blue-600 hover:text-blue-800 font-bold text-xs underline cursor-pointer"
            >
              Filtreleri Temizle
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. KPI STAT CARDS SUMMARY (Toplu Sayılar & Dağılım) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Toplam Öğrenci */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Toplam Öğrenci</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{summaryMetrics.total}</div>
          <p className="text-[11px] text-slate-500 truncate">
            {selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`}
          </p>
        </div>

        {/* Kız / Erkek Dağılımı */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Kız / Erkek</span>
            <Percent className="w-4 h-4 text-pink-600" />
          </div>
          <div className="text-lg font-black text-slate-900 flex items-center gap-1.5">
            <span className="text-pink-600">{summaryMetrics.girls} Kız</span>
            <span className="text-slate-300">/</span>
            <span className="text-blue-600">{summaryMetrics.boys} Erkek</span>
          </div>
          <p className="text-[11px] text-slate-500">
            %{summaryMetrics.girlsPct} Kız • %{summaryMetrics.boysPct} Erkek
          </p>
        </div>

        {/* Çalınan Eserler */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Çalınan Eserler</span>
            <Music className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-600">{summaryMetrics.totalSongs}</div>
          <p className="text-[11px] text-slate-500">
            {summaryMetrics.instrumentPlayers} enstrüman öğrencisi
          </p>
        </div>

        {/* Veli Görüşmeleri */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Veli Görüşmeleri</span>
            <Phone className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600">{summaryMetrics.totalMeetings}</div>
          <p className="text-[11px] text-slate-500">Kayıtlı resmi görüşme</p>
        </div>

        {/* Kulüp Görevleri */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Kulüp Üyeleri</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600">{summaryMetrics.ensembleMembersCount}</div>
          <p className="text-[11px] text-slate-500">{ensembles.length} Topluluk & Koro</p>
        </div>

        {/* Etüt & Ek Çalışmalar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Etüt Seansları</span>
            <Calendar className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-600">{summaryMetrics.totalEtuts}</div>
          <p className="text-[11px] text-slate-500">Bireysel ve grup etüdü</p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MODE CONDITIONAL RENDERING: 'tek_tek' vs 'toplu' */}
      {/* ========================================================================= */}

      {analysisMode === 'tek_tek' ? (
        /* ========================================================================= */
        /* MODE: TEK TEK İNCELE / ÖĞRENCİ BAZLI DERİNLEMESİNE ANALİZ */
        /* ========================================================================= */
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" />
                <span>Tek Tek Öğrenci Raporu ve Analiz Kartı</span>
              </h3>
              <p className="text-xs text-slate-500">
                Seçtiğiniz öğrencinin çaldığı tüm eserler, veli görüşmeleri, kulüp görevleri ve gelişim detaylarını tek ekranda inceleyin.
              </p>
            </div>

            {/* Student Picker Combobox */}
            <div className="flex items-center gap-2 w-full sm:w-auto min-w-[280px]">
              <span className="text-xs font-bold text-slate-600 shrink-0">Öğrenci:</span>
              <div className="relative w-full">
                <select
                  value={activeSingleStudent?.id || ''}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none pr-8"
                >
                  {filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.grade} - No: {s.studentNumber || '-'})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {activeSingleStudent ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-8">
              {/* Student Header Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-slate-100 pb-6">
                <div className="flex items-center gap-4">
                  <img
                    src={activeSingleStudent.photoUrl || 'https://images.unsplash.com/photo-1544717302-de2939b7ef71?w=200&auto=format&fit=crop&q=80'}
                    alt={activeSingleStudent.fullName}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-md ring-2 ring-slate-100 shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-black text-slate-900">
                        {activeSingleStudent.fullName}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                        {activeSingleStudent.grade}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 font-mono">
                        No: {activeSingleStudent.studentNumber || '-'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          activeSingleStudent.gender === 'Kız'
                            ? 'bg-pink-100 text-pink-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {activeSingleStudent.gender || 'Cinsiyet Belirtilmemiş'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
                      <span>Beden/Kostüm: <strong>{activeSingleStudent.uniformSize || 'Belirtilmemiş'}</strong></span>
                      <span>•</span>
                      <span>
                        Enstrüman:{' '}
                        <strong>
                          {activeSingleStudent.instrumentInfo?.playsInstrument
                            ? activeSingleStudent.instrumentInfo.instrumentName
                            : 'Enstrüman Çalmıyor'}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        Durum:{' '}
                        <strong>
                          {activeSingleStudent.lessonStatus ||
                            activeSingleStudent.instrumentInfo?.lessonStatus ||
                            'Devam Ediyor'}
                        </strong>
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
                  {/* Quick Export buttons in student header */}
                  <button
                    type="button"
                    onClick={() => {
                      exportTalentMapExactPdf(null, activeSingleStudent);
                      setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin resmi Çok Eksenli Kulak Haritası ve Yetenek Karnesi PDF olarak indirildi.`);
                      setTimeout(() => setEarTestNotice(null), 6000);
                    }}
                    className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    title="A4 Çok Eksenli Radarlı Kulak Haritası PDF Çıktısı Al"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Kulak Haritası PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      shareStudentTalentWhatsApp(activeSingleStudent);
                      setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin kulak haritası PDF olarak indirildi ve WhatsApp gönderim ekranı açıldı.`);
                      setTimeout(() => setEarTestNotice(null), 7000);
                    }}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    title="WhatsApp İle Veliye Gönder"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      shareStudentTalentEmail(activeSingleStudent);
                      setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin kulak haritası PDF olarak indirildi ve E-Posta gönderim ekranı açıldı.`);
                      setTimeout(() => setEarTestNotice(null), 7000);
                    }}
                    className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                    title="E-Posta / Mail İle Veliye Gönder"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Mail Gönder</span>
                  </button>

                  {onOpenStudentModal && (
                    <button
                      type="button"
                      onClick={() => onOpenStudentModal(activeSingleStudent)}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                    >
                      Öğrenci Profilini Aç
                    </button>
                  )}
                </div>
              </div>

              {/* Status Alert Notification */}
              {earTestNotice && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-bold flex items-center justify-between gap-3 animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{earTestNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEarTestNotice(null)}
                    className="text-emerald-700 hover:text-emerald-900 font-extrabold text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* ========================================================================= */}
              {/* PRIMARY SECTION: MÜZİK KULAK HARİTASI & ÇOK EKSENLİ KULAK RADARI */}
              {/* ========================================================================= */}
              {singleEarScores?.hasTest ? (
                <div className="bg-gradient-to-br from-purple-50/70 via-white to-indigo-50/50 rounded-3xl p-6 sm:p-7 border-2 border-purple-200/90 shadow-sm space-y-6">
                  {/* Ear Map Header Banner */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-purple-100 pb-5">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-300">
                          5 Boyutlu Değerlendirme • Çok Eksenli Radar
                        </span>
                        <span className="text-xs text-slate-500 font-mono">
                          Tarih: {singleEarScores.date}
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                        <Award className="w-5 h-5 text-purple-600" />
                        <span>Müzik Yetenek ve Kulak Haritası</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Tek Ses, 2 Ses, Ritm, Ezgi ve Çalgı Koordinasyonu karnesi. Çok eksenli radar görseliyle veli paylaşımına hazırdır.
                      </p>
                    </div>

                    <div className="flex items-center gap-4 self-start md:self-center shrink-0">
                      {/* Overall Index Score Badge */}
                      <div className="bg-slate-900 text-white rounded-2xl p-3.5 text-center min-w-[125px] shadow-sm">
                        <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">
                          Yetenek İndeksi
                        </span>
                        <div className="text-2xl font-black text-amber-400 mt-0.5">
                          {singleEarScores.avg}
                          <span className="text-xs font-normal text-slate-400">/100</span>
                        </div>
                        <span className={`text-[10px] font-bold inline-block px-2 py-0.5 rounded-md mt-1 border ${singleEarScores.badgeColor}`}>
                          {singleEarScores.badgeLabel}
                        </span>
                      </div>

                      {/* Action buttons inside Ear Map card */}
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            exportTalentMapExactPdf(null, activeSingleStudent);
                            setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin resmi Çok Eksenli Kulak Haritası ve Yetenek Karnesi PDF olarak indirildi.`);
                            setTimeout(() => setEarTestNotice(null), 6000);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          title="Görseldeki tasarımla birebir aynı A4 PDF çıktısını al"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF Çıktısı Al</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            shareStudentTalentWhatsApp(activeSingleStudent);
                            setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin kulak haritası PDF olarak indirildi ve WhatsApp ekranı açıldı.`);
                            setTimeout(() => setEarTestNotice(null), 7000);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          title="WhatsApp İle Veliye Gönder"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Gönder</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            shareStudentTalentEmail(activeSingleStudent);
                            setEarTestNotice(`✓ ${activeSingleStudent.fullName} öğrencisinin kulak haritası PDF olarak indirildi ve E-Posta ekranı açıldı.`);
                            setTimeout(() => setEarTestNotice(null), 7000);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          title="E-Posta / Mail Gönder"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Mail Gönder</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedStudentForTalentModal(activeSingleStudent)}
                          className="px-3 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title="Tam Ekran Yetenek Karnesini Aç ve İmzaları Düzenle"
                        >
                          <Compass className="w-3 h-3 text-purple-600" />
                          <span>Tam Ekran / Yazdır</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 2-Column Responsive Layout: 5 Criteria Bars (Left) vs. Çok Eksenli Kulak Radarı (Right) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    {/* LEFT COLUMN: 5 Criteria Breakdown with Progress Bars */}
                    <div className="lg:col-span-7 space-y-3">
                      {/* 1. Tek Ses Duyum */}
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
                            1. Tek Ses Duyum (Frekans & Perde)
                          </span>
                          <span className="font-black text-blue-600 font-mono text-sm">
                            {singleEarScores.p1} / 100
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-blue-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${singleEarScores.p1}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Tekil piyano/enstrüman perdesini net algılama ve işitme duyarlılığı
                        </p>
                      </div>

                      {/* 2. 2 Ses Duyum */}
                      <div className="bg-white p-3.5 rounded-2xl border border-purple-200 shadow-2xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-purple-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-purple-600 inline-block" />
                            2. 2 Ses Duyum (Armonik Aralık & Tiz/Pes)
                          </span>
                          <span className="font-black text-purple-700 font-mono text-sm">
                            {singleEarScores.p2} / 100
                          </span>
                        </div>
                        <div className="w-full bg-purple-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-purple-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${singleEarScores.p2}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-purple-600/80">
                          Eşzamanlı veya ardışık iki sesi, aralıkları ve incelik-kalınlık farkını ayırt edebilme
                        </p>
                      </div>

                      {/* 3. Ritm Tekrarı */}
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                            3. Ritm Tekrarı (Tartım & Metronom)
                          </span>
                          <span className="font-black text-emerald-600 font-mono text-sm">
                            {singleEarScores.p3} / 100
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${singleEarScores.p3}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Verilen tartım kalıbını eşzamanlı ve eksiksiz tekrarlama & motor bellek
                        </p>
                      </div>

                      {/* 4. Ezgi Tekrarı */}
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                            4. Ezgi Tekrarı (Melodik Hafıza & Entonasyon)
                          </span>
                          <span className="font-black text-amber-600 font-mono text-sm">
                            {singleEarScores.p4} / 100
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-amber-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${singleEarScores.p4}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Duyduğu melodik motifi kendi sesiyle tam perdesinde doğru entonasyonla söyleme
                        </p>
                      </div>

                      {/* 5. Enstrüman Çalma Düzeyi */}
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-pink-500 inline-block" />
                            5. Enstrüman Çalma & Koordinasyon Düzeyi
                          </span>
                          <span className="font-black text-pink-600 font-mono text-sm">
                            {singleEarScores.p5} / 100
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-pink-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${singleEarScores.p5}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Çalgı hakimiyeti, tuşe, parmak koordinasyonu ve icra yetkinliği puanı
                        </p>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: ÇOK EKSENLİ KULAK RADARI (CANLI RADAR SVG) */}
                    <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-col items-center justify-center space-y-3">
                      <div className="flex items-center justify-between w-full border-b border-slate-100 pb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                          <Compass className="w-4 h-4 text-purple-600" />
                          Çok Eksenli Kulak Radarı
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-purple-100 text-purple-700">
                          CANLI RADAR
                        </span>
                      </div>

                      <div className="py-2">
                        <TalentRadarChart
                          rhythmScore={singleEarScores.p1}
                          pitchDiscriminationScore={singleEarScores.p2}
                          solfegeScore={singleEarScores.p3}
                          vocalAccuracyScore={singleEarScores.p4}
                          instrumentScore={singleEarScores.p5}
                          size={275}
                          showLabels={true}
                        />
                      </div>

                      {/* Zümre Enstrüman & Alan Yönlendirmesi */}
                      <div className="w-full p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                        <div className="flex items-center gap-1.5 font-extrabold text-[11px] text-emerald-800 uppercase tracking-wide">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Zümre Alan / Enstrüman Yönlendirmesi</span>
                        </div>
                        <p className="font-bold text-emerald-950">
                          {singleEarScores.recommendations}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Strip: Öğretmen Gözlem Notu */}
                  <div className="p-4 bg-white/90 rounded-2xl border border-slate-200 space-y-1 text-xs">
                    <p className="font-bold text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-purple-600" />
                      <span>Öğretmen Gözlem Notu & Değerlendirme:</span>
                    </p>
                    <p className="text-slate-600 pl-5.5 leading-relaxed">
                      {singleEarScores.notes}
                    </p>
                  </div>
                </div>
              ) : (
                /* Bu Öğrenci İçin Kulak Testi Henüz Kaydedilmemişse */
                <div className="bg-amber-50/70 rounded-3xl p-6 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xl shrink-0">
                      👂
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-extrabold text-amber-950">
                        Bu Öğrenci İçin Kulak Testi Henüz Kaydedilmedi
                      </h4>
                      <p className="text-xs text-amber-800">
                        {activeSingleStudent.fullName} öğrencisinin 5 boyutlu müziksel kulak testini değerlendirip çok eksenli radar haritasını oluşturabilirsiniz.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => exportSingleStudentRepertoirePdf(activeSingleStudent)}
                      className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
                      title="Bu öğrencinin çaldığı eserler ve enstrüman detayları raporunu (PDF) indir"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Eserler Raporunu İndir (PDF)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedStudentForTalentModal(activeSingleStudent)}
                      className="px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
                    >
                      <Compass className="w-4 h-4" />
                      <span>Kulak Testi & Harita</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 4 Key Details Sections for This Single Student */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. ÇALDIĞI ESERLER & ŞARKI REPERTUARI */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3 flex-wrap gap-2">
                    <h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2">
                      <Music className="w-4 h-4 text-blue-600" />
                      <span>Çaldığı Şarkılar & Eserler</span>
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md text-xs font-bold font-mono">
                        {(activeSingleStudent.instrumentInfo?.repertoireSongs || []).length} Eser
                      </span>
                      <button
                        type="button"
                        onClick={() => exportSingleStudentRepertoirePdf(activeSingleStudent)}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-2xs"
                        title="Bu öğrencinin eserler raporunu PDF olarak indir"
                      >
                        <FileText className="w-3 h-3 text-blue-600" />
                        <span>PDF İndir</span>
                      </button>
                    </div>
                  </div>

                  {(activeSingleStudent.instrumentInfo?.repertoireSongs || []).length > 0 ? (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {activeSingleStudent.instrumentInfo.repertoireSongs.map((piece, idx) => (
                        <div
                          key={piece.id || idx}
                          className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              {piece.title}
                            </span>
                            {piece.composer && (
                              <span className="text-[11px] text-slate-500 italic">
                                {piece.composer}
                              </span>
                            )}
                          </div>
                          {piece.notes && (
                            <p className="text-[11px] text-slate-600 pl-6">
                              {piece.notes}
                            </p>
                          )}
                          {piece.fileUrl && (
                            <div className="pl-6 pt-1 flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <FileCheck className="w-3 h-3" /> Nota Dosyası Ekli ({piece.fileType || 'pdf'})
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-slate-400 space-y-1">
                      <Music className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="text-xs font-bold">Kayıtlı Şarkı / Eser Yok</p>
                      <p className="text-[11px]">Öğrenci profili üzerinden çalınan parçalar eklenebilir.</p>
                    </div>
                  )}
                </div>

                {/* 2. VELİ GÖRÜŞMELERİ & İLETİŞİM */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2">
                      <Phone className="w-4 h-4 text-emerald-600" />
                      <span>Veli Görüşmeleri ({activeSingleStudent.parentMeetings?.length || 0})</span>
                    </h4>
                    <span className="text-[11px] font-bold text-slate-500">
                      Anne: {activeSingleStudent.parentInfo?.motherPhone || '-'}
                    </span>
                  </div>

                  {(activeSingleStudent.parentMeetings || []).length > 0 ? (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {activeSingleStudent.parentMeetings.map((meet, idx) => (
                        <div
                          key={meet.id || idx}
                          className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                {meet.person}
                              </span>
                              {meet.topic || 'Görüşme'}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {meet.date} {meet.time ? `• ${meet.time}` : ''}
                            </span>
                          </div>
                          {meet.discussionSummary && (
                            <p className="text-[11px] text-slate-600">
                              <strong>Özet:</strong> {meet.discussionSummary}
                            </p>
                          )}
                          {meet.actionDecisions && (
                            <p className="text-[11px] text-blue-700 bg-blue-50/70 p-1.5 rounded-lg border border-blue-100">
                              <strong>Karar:</strong> {meet.actionDecisions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center text-slate-400 space-y-1">
                      <Phone className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="text-xs font-bold">Kayıtlı Veli Görüşmesi Yok</p>
                      <p className="text-[11px]">Anne: {activeSingleStudent.parentInfo?.motherName || 'Berna Hanım'}</p>
                    </div>
                  )}
                </div>

                {/* 3. KULÜP GÖREVLERİ & TOPLULUKLARI */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-600" />
                      <span>Kulüp ve Topluluk Görevleri</span>
                    </h4>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md text-xs font-bold font-mono">
                      {(activeSingleStudent.assignedEnsembleIds || []).length} Kulüp
                    </span>
                  </div>

                  {(activeSingleStudent.assignedEnsembleIds || []).length > 0 ? (
                    <div className="space-y-2.5">
                      {activeSingleStudent.assignedEnsembleIds.map((ensId) => {
                        const ens = ensembles.find((e) => e.id === ensId);
                        if (!ens) return null;
                        const role = ens.studentRoles?.[activeSingleStudent.id] || 'Kulüp Üyesi';

                        return (
                          <div
                            key={ens.id}
                            className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs flex items-center justify-between"
                          >
                            <div className="space-y-0.5">
                              <p className="text-xs font-bold text-slate-900">{ens.name}</p>
                              <p className="text-[11px] text-slate-500">
                                {ens.rehearsalDay} {ens.rehearsalTime} • {ens.location}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-amber-50 text-amber-800 border border-amber-200">
                              {role}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-slate-400 space-y-1">
                      <Award className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="text-xs font-bold">Kulüp Görevi Bulunmuyor</p>
                    </div>
                  )}
                </div>

                {/* 4. ETÜT & EKSTRA ÇALIŞMALAR */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h4 className="text-xs font-black uppercase text-slate-800 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-purple-600" />
                      <span>Etüt & Ekstra Çalışma Takibi</span>
                    </h4>
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-md text-xs font-bold font-mono">
                      {(activeSingleStudent.extraWorkSessions || []).length} Seans
                    </span>
                  </div>

                  {(activeSingleStudent.extraWorkSessions || []).length > 0 ? (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {activeSingleStudent.extraWorkSessions.map((session, idx) => (
                        <div
                          key={session.id || idx}
                          className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">
                              {session.topic}
                            </span>
                            <span className="text-[11px] font-mono text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                              {session.date} ({session.durationMinutes} dk)
                            </span>
                          </div>
                          {session.outcome && (
                            <p className="text-[11px] text-slate-600">
                              <strong>Kavrama / Sonuç:</strong> {session.outcome}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-slate-400 space-y-1">
                      <Calendar className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="text-xs font-bold">Kayıtlı Etüt Seansı Yok</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 text-center text-slate-400 space-y-2">
              <User className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-700">Filtre kriterlerinize uyan öğrenci bulunamadı.</p>
              <p className="text-xs text-slate-500">Lütfen sınıf veya arama filtresini kontrol ediniz.</p>
            </div>
          )}
        </div>
      ) : (
        /* ========================================================================= */
        /* MODE: TOPLU ANALİZ ÇIKAR (TÜM BİLGİLER, TABLOLAR VE DAĞILIMLAR) */
        /* ========================================================================= */
        <div className="space-y-6" ref={printAreaRef}>
          {/* TAB / SECTION SPECIFIC VIEW */}

          {/* SECTION 1: TOPLU GENEL ANALİZ & TÜM BİLGİLER RAPORU */}
          {reportSection === 'all_bulk' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <FolderKanban className="w-5 h-5 text-indigo-600" />
                    <span>Toplu Okul & Sınıf Konsolide Raporu</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                      {selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Öğrencilerin enstrümanları, çaldığı şarkı sayıları, veli görüşmeleri ve kulüp görevlerinin birleşik toplu dökümü.
                  </p>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] tracking-wide uppercase">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Öğrenci Adı Soyadı</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-3">Cinsiyet</th>
                      <th className="py-3.5 px-3">Enstrüman</th>
                      <th className="py-3.5 px-3">Çaldığı Eserler</th>
                      <th className="py-3.5 px-3">Kulüp Görevleri</th>
                      <th className="py-3.5 px-3 text-center">Veli Görüşmesi</th>
                      <th className="py-3.5 px-3">Veli İletişim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((s, idx) => {
                        const songCount = (s.instrumentInfo?.repertoireSongs || []).length;
                        const songsList = (s.instrumentInfo?.repertoireSongs || []).map((x) => x.title).join(', ');
                        const meetingCount = (s.parentMeetings || []).length;
                        const studentEnsembles = (s.assignedEnsembleIds || [])
                          .map((id) => {
                            const e = ensembles.find((ens) => ens.id === id);
                            if (!e) return '';
                            const role = e.studentRoles?.[s.id];
                            return role ? `${e.name} (${role})` : e.name;
                          })
                          .filter(Boolean)
                          .join(', ');

                        return (
                          <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 text-center font-mono text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3 font-bold text-slate-900">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedStudentId(s.id);
                                  setAnalysisMode('tek_tek');
                                }}
                                className="text-blue-600 hover:text-blue-800 hover:underline text-left cursor-pointer"
                              >
                                {s.fullName}
                              </button>
                              <span className="block text-[10px] text-slate-400 font-normal">
                                No: {s.studentNumber || '-'}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-bold text-slate-800">{s.grade}</td>
                            <td className="py-3 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  s.gender === 'Kız'
                                    ? 'bg-pink-100 text-pink-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                {s.gender || '-'}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              {s.instrumentInfo?.playsInstrument ? (
                                <span className="font-bold text-blue-700">
                                  {s.instrumentInfo.instrumentName}
                                  <span className="block text-[10px] text-slate-400 font-normal">
                                    {s.instrumentInfo.level || 'Orta'} • {s.instrumentInfo.lessonStatus || 'Devam Ediyor'}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-3 px-3 max-w-xs">
                              {songCount > 0 ? (
                                <div className="space-y-0.5">
                                  <span className="font-bold text-indigo-700">
                                    {songCount} Eser:
                                  </span>
                                  <p className="text-[11px] text-slate-600 truncate" title={songsList}>
                                    {songsList}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400">Yok</span>
                              )}
                            </td>
                            <td className="py-3 px-3 max-w-xs">
                              {studentEnsembles ? (
                                <span className="text-[11px] text-emerald-800 font-medium">
                                  {studentEnsembles}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {meetingCount > 0 ? (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                  {meetingCount} Görüşme
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-slate-600 font-mono text-[11px]">
                              {s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone || '-'}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-400">
                          Seçilen kriterlere uygun öğrenci kaydı bulunamadı.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 2: ÖĞRENCİNİN ÇALDIĞI ESERLER & REPERTUAR */}
          {reportSection === 'repertoire' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Music className="w-5 h-5 text-blue-600" />
                    <span>Öğrencilerin Çaldığı Eserler & Şarkı Repertuvar Listesi</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                      {displayedRepertoire.length} Parça
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Öğrencilerin çalıştığı, tamamladığı ve repertuvarına aldığı tüm eserler, besteciler ve prova notları.
                  </p>

                  {/* Filter Sub-Pills: Tümü vs Sadece Devam Edenler */}
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRepertoireActiveOnly(false)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        !repertoireActiveOnly
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      Tüm Eserler ({flattenedRepertoire.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRepertoireActiveOnly(true)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        repertoireActiveOnly
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Sadece Enstrümanı "Devam Edenler" ({activeContinuingRepertoire.length})</span>
                    </button>
                  </div>
                </div>

                {/* Repertoire Export Actions Toolbar */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      exportActiveStudentsRepertoirePdf(filteredStudents, title);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                    title="Enstrüman eğitimi 'Devam Ediyor' olan öğrencilerin çaldıkları eserlerin resmi PDF raporunu indir"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Devam Edenlerin Eserleri (PDF)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      exportInstrumentRepertoirePdf(filteredStudents, title);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    title="Tüm kayıtlı enstrüman öğrencileri ve eserleri PDF raporu"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-300" />
                    <span>Tüm Eserler (PDF)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      if (repertoireActiveOnly) {
                        exportActiveStudentsRepertoireExcel(filteredStudents, title);
                      } else {
                        exportInstrumentRepertoireExcel(filteredStudents, title);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all"
                    title="Excel listesi olarak indir"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      const text = repertoireActiveOnly
                        ? generateActiveStudentsRepertoireWhatsApp(filteredStudents, title)
                        : generateInstrumentRepertoireWhatsApp(filteredStudents, title);
                      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                    title="WhatsApp ile repertuvar özetini paylaş"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Repertoire Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Öğrenci Adı Soyadı</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-3">Enstrüman</th>
                      <th className="py-3.5 px-3">Ders Durumu</th>
                      <th className="py-3.5 px-3">Çaldığı Şarkı / Eser Adı</th>
                      <th className="py-3.5 px-3">Besteci / Sanatçı</th>
                      <th className="py-3.5 px-3">Çalışma Notları</th>
                      <th className="py-3.5 px-3 text-center">Nota Dosyası</th>
                      <th className="py-3.5 px-3 text-center">İşlem / Rapor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {displayedRepertoire.length > 0 ? (
                      displayedRepertoire.map((item, idx) => {
                        const status = item.student.lessonStatus || item.student.instrumentInfo?.lessonStatus || 'Devam Ediyor';
                        const isOngoing = status === 'Devam Ediyor';

                        return (
                          <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 text-center font-mono text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedStudentId(item.student.id);
                                  setAnalysisMode('tek_tek');
                                }}
                                className="font-bold text-slate-900 hover:text-blue-600 hover:underline cursor-pointer text-left block"
                                title="Öğrencinin detaylı tekil analiz sayfasına git"
                              >
                                {item.student.fullName}
                              </button>
                            </td>
                            <td className="py-3 px-3 font-bold text-slate-700">
                              {item.student.grade}
                            </td>
                            <td className="py-3 px-3 font-bold text-blue-700">
                              {item.student.instrumentInfo?.instrumentName || '-'}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                                  isOngoing
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : status === 'Ara Verdi'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {isOngoing && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                                <span>{status}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3 font-black text-slate-900">
                              {item.songTitle}
                            </td>
                            <td className="py-3 px-3 text-slate-500 italic">
                              {item.composer || '-'}
                            </td>
                            <td className="py-3 px-3 text-slate-600 max-w-xs">
                              {item.notes || '-'}
                            </td>
                            <td className="py-3 px-3 text-center">
                              {item.hasFile ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Ekli
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => exportSingleStudentRepertoirePdf(item.student)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10.5px] font-bold cursor-pointer transition-all shadow-2xs"
                                title={`${item.student.fullName} için tekil eserler ve enstrüman raporunu (PDF) indir`}
                              >
                                <FileText className="w-3 h-3 text-blue-600" />
                                <span>Tekil PDF</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={10} className="py-8 text-center text-slate-400">
                          {repertoireActiveOnly
                            ? 'Seçili kriterlerde enstrüman eğitimi "Devam Ediyor" olan ve eser kaydı bulunan öğrenci bulunamadı.'
                            : 'Seçili kriterlere ait eser kaydı bulunamadı.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 3: VELİ GÖRÜŞMELERİ & İLETİŞİM KAYITLARI */}
          {reportSection === 'parent_meetings' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-emerald-600" />
                    <span>Veli İle Yapılan Görüşmeler & İletişim Raporu</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      {flattenedMeetings.length} Toplam Görüşme
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Görüşülen veli, görüşme tarihi, tartışılan konu özeti ve alınan kararların resmi dökümü.
                  </p>
                </div>
              </div>

              {/* Meetings Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Tarih & Saat</th>
                      <th className="py-3.5 px-3">Öğrenci</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-3">Görüşülen</th>
                      <th className="py-3.5 px-3">İletişim Tel</th>
                      <th className="py-3.5 px-3">Görüşme Konusu</th>
                      <th className="py-3.5 px-3">Görüşme Özeti</th>
                      <th className="py-3.5 px-3">Alınan Kararlar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {flattenedMeetings.length > 0 ? (
                      flattenedMeetings.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 text-center font-mono text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                            {item.meeting.date}
                            {item.meeting.time && (
                              <span className="block text-[10px] text-slate-400 font-normal">
                                {item.meeting.time}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900">
                            {item.student.fullName}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-700">
                            {item.student.grade}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">
                              {item.meeting.person}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                            {item.student.parentInfo?.motherPhone || item.student.parentInfo?.fatherPhone || '-'}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900">
                            {item.meeting.topic}
                          </td>
                          <td className="py-3 px-3 text-slate-600 max-w-xs">
                            {item.meeting.discussionSummary || '-'}
                          </td>
                          <td className="py-3 px-3 text-blue-700 font-medium max-w-xs">
                            {item.meeting.actionDecisions || '-'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-400">
                          Seçilen filtrelerde kayıtlı veli görüşmesi bulunamadı.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: KIZ / ERKEK DAĞILIMI & CİNSİYET ANALİZİ */}
          {reportSection === 'gender_distribution' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-pink-600" />
                    <span>Öğrenci Cinsiyet Dağılımı ve Sınıf Bazlı İstatistikler</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Okul ve sınıf düzeyinde kız/erkek öğrenci sayıları, oranları ve görsel yüzde çubukları.
                  </p>
                </div>
              </div>

              {/* Visual Distribution Summary Bar */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-pink-600 flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-pink-500 inline-block" />
                    Kız Öğrenci: {summaryMetrics.girls} (%{summaryMetrics.girlsPct})
                  </span>
                  <span className="text-blue-600 flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
                    Erkek Öğrenci: {summaryMetrics.boys} (%{summaryMetrics.boysPct})
                  </span>
                </div>
                <div className="w-full h-4 bg-slate-200 rounded-full overflow-hidden flex shadow-inner">
                  <div
                    style={{ width: `${summaryMetrics.girlsPct}%` }}
                    className="bg-pink-500 h-full transition-all duration-500"
                    title={`Kız: %${summaryMetrics.girlsPct}`}
                  />
                  <div
                    style={{ width: `${summaryMetrics.boysPct}%` }}
                    className="bg-blue-500 h-full transition-all duration-500"
                    title={`Erkek: %${summaryMetrics.boysPct}`}
                  />
                </div>
              </div>

              {/* Class-by-Class Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Sınıf / Şube</th>
                      <th className="py-3.5 px-3 text-center">Toplam Öğrenci</th>
                      <th className="py-3.5 px-3 text-center">Kız Öğrenci (Sayı / Oran)</th>
                      <th className="py-3.5 px-3 text-center">Erkek Öğrenci (Sayı / Oran)</th>
                      <th className="py-3.5 px-3">Görsel Oran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {gradeGenderBreakdown.map(([grade, data], idx) => {
                      const girlPct = data.total > 0 ? Math.round((data.girls / data.total) * 100) : 0;
                      const boyPct = data.total > 0 ? Math.round((data.boys / data.total) * 100) : 0;

                      return (
                        <tr key={grade} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 text-center font-mono text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-black text-slate-900">
                            {grade}
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">
                            {data.total}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-pink-700">
                            {data.girls} (%{girlPct})
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-blue-700">
                            {data.boys} (%{boyPct})
                          </td>
                          <td className="py-3 px-3 w-48">
                            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden flex">
                              <div
                                style={{ width: `${girlPct}%` }}
                                className="bg-pink-500 h-full"
                              />
                              <div
                                style={{ width: `${boyPct}%` }}
                                className="bg-blue-500 h-full"
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 5: KULÜP GÖREVLERİ & KULÜPLERİN SINIF DAĞILIMI */}
          {reportSection === 'club_roles' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-600" />
                    <span>Kulüp Görevleri ve Kulüplerin Hangi Sınıflarda Olduğu Raporu</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Her kulübün üyeleri, kulüpteki resmi rolleri ve kulüp üyelerinin hangi sınıflardan oluştuğunun dağılımı.
                  </p>
                </div>
              </div>

              {/* Ensembles Cards & Member Rosters */}
              <div className="space-y-6">
                {clubAnalysis.map((item) => {
                  const ens = item.ensemble;
                  const classDistributionEntries = Object.entries(item.classCounts).sort(([a], [b]) =>
                    a.localeCompare(b, 'tr')
                  );

                  return (
                    <div
                      key={ens.id}
                      className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4 shadow-2xs"
                    >
                      {/* Ensemble Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-black text-slate-900">{ens.name}</h4>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                              {item.totalMembers} Üye
                            </span>
                            <span className="text-xs text-slate-500">
                              Şef: <strong>{ens.conductorOrLeader || 'Müzik Zümresi'}</strong>
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {ens.rehearsalDay} {ens.rehearsalTime} • {ens.location}
                          </p>
                        </div>

                        {/* Sınıf Dağılımı Rozetleri */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-slate-500">
                            Kulübün Sınıf Dağılımı:
                          </span>
                          {classDistributionEntries.map(([grade, count]) => (
                            <span
                              key={grade}
                              className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white text-slate-700 border border-slate-200 shadow-2xs"
                            >
                              {grade} ({count})
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Member Roster with Roles */}
                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 text-slate-700 font-bold text-[10px] uppercase">
                            <tr>
                              <th className="py-2.5 px-3 w-10 text-center">No</th>
                              <th className="py-2.5 px-3">Öğrenci No</th>
                              <th className="py-2.5 px-3">Öğrenci Adı Soyadı</th>
                              <th className="py-2.5 px-3">Öğrencinin Sınıfı</th>
                              <th className="py-2.5 px-3">Cinsiyet</th>
                              <th className="py-2.5 px-3">Kulüp Görevi / Rolü</th>
                              <th className="py-2.5 px-3">Beden / Kostüm</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {item.matchedStudents.length > 0 ? (
                              item.matchedStudents.map((st, idx) => {
                                const role = ens.studentRoles?.[st.id] || 'Kulüp Üyesi';
                                const size = ens.studentSizes?.[st.id] || st.uniformSize || '-';

                                return (
                                  <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="py-2 px-3 text-center text-slate-400 font-mono">
                                      {idx + 1}
                                    </td>
                                    <td className="py-2 px-3 font-mono text-slate-500">
                                      {st.studentNumber || '-'}
                                    </td>
                                    <td className="py-2 px-3 font-bold text-slate-900">
                                      {st.fullName}
                                    </td>
                                    <td className="py-2 px-3 font-black text-blue-700">
                                      {st.grade}
                                    </td>
                                    <td className="py-2 px-3">
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                          st.gender === 'Kız'
                                            ? 'bg-pink-50 text-pink-700'
                                            : 'bg-blue-50 text-blue-700'
                                        }`}
                                      >
                                        {st.gender || '-'}
                                      </span>
                                    </td>
                                    <td className="py-2 px-3 font-bold text-emerald-700">
                                      {role}
                                    </td>
                                    <td className="py-2 px-3 text-slate-600 font-mono text-[11px]">
                                      {size}
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={7} className="py-4 text-center text-slate-400">
                                  Seçilen sınıftan bu kulübe kayıtlı üye bulunmamaktadır.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SECTION 6: ETÜT & EKSTRA ÇALIŞMALAR */}
          {reportSection === 'extra_work' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-purple-600" />
                    <span>Etüt ve Ekstra Çalışma Takip Raporu</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                      {flattenedEtuts.length} Toplam Seans
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Öğrencilerle yapılan bireysel enstrüman etütleri, süreleri, konuları ve kazanım sonuçları.
                  </p>
                </div>
              </div>

              {/* Etüt Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Tarih</th>
                      <th className="py-3.5 px-3">Öğrenci Adı Soyadı</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-3">Süre</th>
                      <th className="py-3.5 px-3">Çalışılan Konu / Etüt</th>
                      <th className="py-3.5 px-3">İçerik ve Prova Notu</th>
                      <th className="py-3.5 px-3">Kavrama / Sonuç</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {flattenedEtuts.length > 0 ? (
                      flattenedEtuts.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 text-center font-mono text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-800">
                            {item.etut.date}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900">
                            {item.student.fullName}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-700">
                            {item.student.grade}
                          </td>
                          <td className="py-3 px-3 font-mono text-purple-700 font-bold">
                            {item.etut.durationMinutes} dk
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900">
                            {item.etut.topic}
                          </td>
                          <td className="py-3 px-3 text-slate-600 max-w-xs">
                            {item.etut.contentNotes || '-'}
                          </td>
                          <td className="py-3 px-3 text-emerald-700 font-bold max-w-xs">
                            {item.etut.outcome || '-'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          Kayıtlı etüt seansı bulunamadı.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 7: VELİ İLETİŞİM REHBERİ */}
          {reportSection === 'parents_directory' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-blue-600" />
                    <span>Veli İletişim Rehberi & Telefon Listesi</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Anne ve baba iletişim numaraları, e-postalar ve acil durum notları.
                  </p>
                </div>
              </div>

              {/* Parent Directory Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Öğrenci No</th>
                      <th className="py-3.5 px-3">Öğrenci Adı</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-3">Anne Adı Soyadı</th>
                      <th className="py-3.5 px-3">Anne Telefonu</th>
                      <th className="py-3.5 px-3">Baba Adı Soyadı</th>
                      <th className="py-3.5 px-3">Baba Telefonu</th>
                      <th className="py-3.5 px-3">Acil Durum Notu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredStudents.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-3 font-mono text-slate-500">{s.studentNumber || '-'}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">{s.fullName}</td>
                        <td className="py-3 px-3 font-bold text-slate-800">{s.grade}</td>
                        <td className="py-3 px-3 text-slate-700">{s.parentInfo?.motherName || '-'}</td>
                        <td className="py-3 px-3 font-mono font-bold text-blue-700">
                          {s.parentInfo?.motherPhone || '-'}
                        </td>
                        <td className="py-3 px-3 text-slate-700">{s.parentInfo?.fatherName || '-'}</td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-700">
                          {s.parentInfo?.fatherPhone || '-'}
                        </td>
                        <td className="py-3 px-3 text-slate-500 text-[11px]">
                          {s.parentInfo?.emergencyNote || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 8: MÜZİKSEL YETENEK & KULAK RAPORU */}
          {reportSection === 'skills' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-300">
                      Resmi MEB Zümre Formatı
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                      {selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-purple-600" />
                    <span>Müziksel Yetenek ve Kulak Değerlendirme Analizi</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Öğrencilerin tek ses, 2 ses, ritm, ezgi ve çalgı icra puanları dökümü. Toplu resmi çizelge veya her öğrenci için çok eksenli radarlı A4 karne portföyü çıktısı alabilirsiniz.
                  </p>
                </div>

                {/* Batch Action Toolbar for Ear Tests */}
                <div className="flex items-center gap-2 flex-wrap self-start lg:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      exportBatchTalentReportsPdf(filteredStudents, title);
                      setEarTestNotice(`✓ ${title} için resmi imzalı Toplu Kulak Testi Çizelgesi PDF olarak indirildi.`);
                      setTimeout(() => setEarTestNotice(null), 6000);
                    }}
                    className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Yatay A4 Tablo Şeklinde Resmi İmzalı Çizelge PDF İndir"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Toplu Çizelge PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      exportBatchTalentMapsPortfolioPdf(filteredStudents, title);
                      setEarTestNotice(`✓ ${title} için her öğrencinin çok eksenli radarlı A4 Yetenek Karnesi tek bir portföy PDF'inde hazırlandı ve indirildi.`);
                      setTimeout(() => setEarTestNotice(null), 7000);
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Her Öğrenci İçin Radarlı A4 Tam Sayfa Portföy Kitapçığı PDF İndir"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Toplu Radarlı Portföy PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      shareClassTalentWhatsApp(filteredStudents, title);
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Sınıf Kulak Testi Özetini WhatsApp İle Paylaş"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Paylaş</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      shareClassTalentEmail(filteredStudents, title);
                    }}
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Sınıf Kulak Testi Özetini E-Posta İle Gönder"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Mail Gönder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const title = selectedGrade === 'all' ? 'Tüm Sınıflar' : `${selectedGrade} Sınıfı`;
                      exportBatchTalentReportsExcel(filteredStudents, title);
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Excel (.xlsx) Tablosu İndir"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>

              {/* Status Alert Notification */}
              {earTestNotice && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-bold flex items-center justify-between gap-3 animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{earTestNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEarTestNotice(null)}
                    className="text-emerald-700 hover:text-emerald-900 font-extrabold text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 4 Summary KPI Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200/80 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-purple-900 block">
                    Değerlendirilen Öğrenci
                  </span>
                  <div className="text-2xl font-black text-purple-700">
                    {skillsMetrics.totalEvaluated}
                    <span className="text-xs font-normal text-purple-500"> / {filteredStudents.length}</span>
                  </div>
                  <p className="text-[10px] text-purple-600">Kulak testi tamamlananlar</p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-blue-900 block">
                    Genel Kulak Ortalaması
                  </span>
                  <div className="text-2xl font-black text-blue-700">
                    %{skillsMetrics.average}
                  </div>
                  <p className="text-[10px] text-blue-600">Sınıf/okul genel duyum indeksi</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-emerald-900 block">
                    Üstün Yetenek (≥85)
                  </span>
                  <div className="text-2xl font-black text-emerald-700">
                    {skillsMetrics.superiorCount}
                    <span className="text-xs font-normal text-emerald-600"> (%{skillsMetrics.superiorPct})</span>
                  </div>
                  <p className="text-[10px] text-emerald-600">Enstrüman & koro adayları</p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-amber-900 block">
                    İleri Düzey (75-84)
                  </span>
                  <div className="text-2xl font-black text-amber-700">
                    {skillsMetrics.advancedCount}
                    <span className="text-xs font-normal text-amber-600"> (%{skillsMetrics.advancedPct})</span>
                  </div>
                  <p className="text-[10px] text-amber-600">Gelişime açık kulak potansiyeli</p>
                </div>
              </div>

              {/* Skills & Ear Test Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-3 w-10 text-center">No</th>
                      <th className="py-3.5 px-3">Öğrenci No</th>
                      <th className="py-3.5 px-3">Öğrenci Adı Soyadı</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-2.5 text-center">1. Tek Ses</th>
                      <th className="py-3.5 px-2.5 text-center">2. 2 Ses</th>
                      <th className="py-3.5 px-2.5 text-center">3. Ritm</th>
                      <th className="py-3.5 px-2.5 text-center">4. Ezgi</th>
                      <th className="py-3.5 px-2.5 text-center">5. Çalgı</th>
                      <th className="py-3.5 px-3 text-center">Genel İndeks</th>
                      <th className="py-3.5 px-3 text-center">Yetenek Düzeyi</th>
                      <th className="py-3.5 px-3">Zümre Yönlendirmesi</th>
                      <th className="py-3.5 px-3 text-center">Hızlı İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {filteredStudents.map((s, idx) => {
                      const sk = s.musicSkills;
                      const p1 = sk?.singlePitchScore ?? sk?.rhythmScore ?? 80;
                      const p2 = sk?.twoPitchScore ?? sk?.pitchDiscriminationScore ?? 75;
                      const p3 = sk?.rhythmRepetitionScore ?? sk?.solfegeScore ?? 85;
                      const p4 = sk?.melodyRepetitionScore ?? sk?.vocalAccuracyScore ?? 80;
                      const p5 = sk?.instrumentScore ?? (s.instrumentInfo?.playsInstrument ? 85 : 60);
                      const avg = Math.round((p1 + p2 + p3 + p4 + p5) / 5);

                      let levelText = 'Gelişiyor';
                      let levelClass = 'bg-slate-100 text-slate-700';
                      if (avg >= 85) {
                        levelText = 'Üstün Yetenek';
                        levelClass = 'bg-emerald-100 text-emerald-800 font-black';
                      } else if (avg >= 75) {
                        levelText = 'İleri Düzey';
                        levelClass = 'bg-blue-100 text-blue-800 font-bold';
                      } else if (avg >= 60) {
                        levelText = 'Yetkin';
                        levelClass = 'bg-indigo-100 text-indigo-800 font-bold';
                      }

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3 text-center font-mono text-slate-400">{idx + 1}</td>
                          <td className="py-3 px-3 font-mono text-slate-500">{s.studentNumber || '-'}</td>
                          <td className="py-3 px-3 font-bold text-slate-900">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStudentId(s.id);
                                setAnalysisMode('tek_tek');
                              }}
                              className="text-blue-600 hover:text-blue-800 hover:underline text-left cursor-pointer"
                              title="Bu öğrencinin kulak haritasını ve tek tek analizini aç"
                            >
                              {s.fullName}
                            </button>
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-700">{s.grade}</td>
                          <td className="py-3 px-2.5 text-center font-mono font-bold text-blue-700">{p1}</td>
                          <td className="py-3 px-2.5 text-center font-mono font-bold text-purple-700">{p2}</td>
                          <td className="py-3 px-2.5 text-center font-mono font-bold text-emerald-700">{p3}</td>
                          <td className="py-3 px-2.5 text-center font-mono font-bold text-amber-700">{p4}</td>
                          <td className="py-3 px-2.5 text-center font-mono font-bold text-pink-700">{p5}</td>
                          <td className="py-3 px-3 text-center font-mono font-black text-purple-900">
                            <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                              {avg}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] ${levelClass}`}>
                              {levelText}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                            {sk?.recommendations || s.instrumentInfo?.instrumentName || 'Müzik Korosu / Çalgı'}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  exportTalentMapExactPdf(null, s);
                                  setEarTestNotice(`✓ ${s.fullName} öğrencisinin resmi Çok Eksenli Kulak Haritası ve Yetenek Karnesi PDF olarak indirildi.`);
                                  setTimeout(() => setEarTestNotice(null), 6000);
                                }}
                                className="p-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors cursor-pointer"
                                title="Bu öğrencinin A4 Radarlı Kulak Haritası PDF'ini indir"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  shareStudentTalentWhatsApp(s);
                                  setEarTestNotice(`✓ ${s.fullName} öğrencisinin kulak haritası PDF olarak indirildi ve WhatsApp açıldı.`);
                                  setTimeout(() => setEarTestNotice(null), 6000);
                                }}
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer"
                                title="WhatsApp İle Veliye Gönder"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  shareStudentTalentEmail(s);
                                  setEarTestNotice(`✓ ${s.fullName} öğrencisinin kulak haritası PDF olarak indirildi ve E-Posta açıldı.`);
                                  setTimeout(() => setEarTestNotice(null), 6000);
                                }}
                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors cursor-pointer"
                                title="E-Posta İle Veliye Gönder"
                              >
                                <Mail className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedStudentForTalentModal(s)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                                title="Tam Ekran Yetenek Karnesi Önizleme"
                              >
                                <Compass className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 9: HAFTALIK DERS AKIŞI & PROGRAM */}
          {reportSection === 'schedule' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-600" />
                    <span>Haftalık Ders Programı ve Derslik Akışı</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Haftalık ders saatleri, sınıflar, işlenen konular ve atölye yerleşimi.
                  </p>
                </div>
              </div>

              {/* Schedule Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white font-bold text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-3">Gün</th>
                      <th className="py-3.5 px-3">Saat</th>
                      <th className="py-3.5 px-3">Sınıf</th>
                      <th className="py-3.5 px-3">Ders / Konu</th>
                      <th className="py-3.5 px-3">Derslik / Atölye</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {weeklySlots
                      .filter((s) => selectedGrade === 'all' || s.classNameOrGrade === selectedGrade)
                      .map((slot, idx) => (
                        <tr key={slot.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 text-center font-mono text-slate-400">{idx + 1}</td>
                          <td className="py-3 px-3 font-bold text-slate-900">{slot.day}</td>
                          <td className="py-3 px-3 font-mono font-bold text-blue-700">
                            {slot.startTime} - {slot.endTime}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-800">{slot.classNameOrGrade}</td>
                          <td className="py-3 px-3 font-bold text-slate-900">{slot.subject}</td>
                          <td className="py-3 px-3 text-slate-600">{slot.classroom}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Talent Map Modal when requested */}
      {selectedStudentForTalentModal && (
        <TalentMapModal
          student={selectedStudentForTalentModal}
          isOpen={Boolean(selectedStudentForTalentModal)}
          onClose={() => setSelectedStudentForTalentModal(null)}
        />
      )}
    </div>
  );
};
