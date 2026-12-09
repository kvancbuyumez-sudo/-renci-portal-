import React, { useState, useMemo, useRef } from 'react';
import { Ensemble, Student, EnsembleAttendanceRecord, AttendanceStatus, RepertoireWorkItem } from '../types';
import {
  Users,
  User,
  Plus,
  Music,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  Edit,
  Trash2,
  UserPlus,
  Send,
  BookOpen,
  CheckCircle2,
  X,
  FileText,
  Download,
  Share2,
  MessageCircle,
  Mail,
  Check,
  AlertTriangle,
  Upload,
  Eye,
  FileSpreadsheet,
  Award,
  Camera,
  Printer,
  Phone,
  Search,
  GraduationCap,
  Archive,
  Copy
} from 'lucide-react';
import { exportEnsembleAttendancePdf, formatAttendanceTextReport } from '../utils/pdfAttendanceExport';
import {
  AttendanceReportFilter,
  AttendanceReportScope,
  exportAttendanceReportExcel,
  exportAttendanceReportPdf
} from '../utils/ensembleAttendanceReport';
import { EnsembleExportModal } from './EnsembleExportModal';
import { EnsembleAttendanceReportModal } from './EnsembleAttendanceReportModal';
import { EnsembleShareSheetMusicModal } from './EnsembleShareSheetMusicModal';
import { BulkWhatsAppModal, BulkWhatsAppRecipient } from './BulkWhatsAppModal';
import { IndividualAttendanceWhatsAppModal } from './IndividualAttendanceWhatsAppModal';
import { normalizePhoneForWhatsApp, formatDisplayPhone } from '../utils/whatsappGroupUtils';
import {
  exportEnsembleMembersExcel,
  exportEnsembleMembersPdf,
  getEnsembleRosterItems,
  getEnsembleMembers,
  generateEnsembleWhatsAppShareText,
  generateEnsembleEmailShare
} from '../utils/ensembleRosterExport';

interface EnsemblesViewProps {
  ensembles: Ensemble[];
  students: Student[];
  onSaveEnsemble: (ensemble: Ensemble) => void;
  onDeleteEnsemble: (ensembleId: string) => void;
  onOpenStudentModal: (student: Student) => void;
  onOpenBulkMessagingForEnsemble: (studentIds: string[]) => void;
  onUpdateStudent?: (student: Student) => void;
  schoolName?: string;
}

export const EnsemblesView: React.FC<EnsemblesViewProps> = ({
  ensembles,
  students,
  onSaveEnsemble,
  onDeleteEnsemble,
  onOpenStudentModal,
  onOpenBulkMessagingForEnsemble,
  onUpdateStudent,
  schoolName = 'Özel Bilim & Sanat Koleji'
}) => {
  const [selectedEnsembleId, setSelectedEnsembleId] = useState<string>(ensembles[0]?.id || '');
  const [activeSubTab, setActiveSubTab] = useState<'members' | 'attendance' | 'repertoire'>('members');

  // Ensemble editing modal
  const [isEditingEnsemble, setIsEditingEnsemble] = useState<boolean>(false);
  const [editingEnsembleData, setEditingEnsembleData] = useState<Partial<Ensemble>>({});
  const [showAssignStudentModal, setShowAssignStudentModal] = useState<boolean>(false);
  const [showRosterExportModal, setShowRosterExportModal] = useState<boolean>(false);
  const [ensembleToDelete, setEnsembleToDelete] = useState<Ensemble | null>(null);

  // Assign Student Modal Search & Filter State
  const [assignSearchQuery, setAssignSearchQuery] = useState<string>('');
  const [assignSelectedGrade, setAssignSelectedGrade] = useState<string>('Tümü');
  const [assignStatusFilter, setAssignStatusFilter] = useState<'all' | 'assigned' | 'unassigned'>('all');

  // Repertoire form state
  const [showAddRepertoireModal, setShowAddRepertoireModal] = useState(false);
  const [newRepTitle, setNewRepTitle] = useState('');
  const [newRepComposer, setNewRepComposer] = useState('');
  const [newRepDate, setNewRepDate] = useState(new Date().toISOString().split('T')[0]);
  const [newRepNotes, setNewRepNotes] = useState('');
  const [newRepAttachment, setNewRepAttachment] = useState<{
    name: string;
    url: string;
    type: 'pdf' | 'image';
  } | null>(null);

  // File Preview Modal
  const [previewFile, setPreviewFile] = useState<{
    title: string;
    url: string;
    type: 'pdf' | 'image';
  } | null>(null);

  // Attendance Form State
  const [showTakeAttendanceModal, setShowTakeAttendanceModal] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceTopic, setAttendanceTopic] = useState('');
  const [attendanceGeneralNote, setAttendanceGeneralNote] = useState('');
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceStatus>>({});
  const [attendanceNotes, setAttendanceNotes] = useState<Record<string, string>>({});
  const [editingAttendanceRecordId, setEditingAttendanceRecordId] = useState<string | null>(null);
  const [cardFilterMap, setCardFilterMap] = useState<Record<string, 'all' | 'present' | 'absent' | 'excused'>>({});
  const [attendanceSuccessMessage, setAttendanceSuccessMessage] = useState<string | null>(null);

  // Bulk WhatsApp Modal state
  const [bulkWhatsAppConfig, setBulkWhatsAppConfig] = useState<{
    isOpen: boolean;
    title: string;
    initialTemplate?: 'attendance_all' | 'attendance_absent' | 'attendance_present' | 'rehearsal_reminder' | 'custom';
    filter?: 'all' | 'present' | 'absent' | 'excused';
    record?: EnsembleAttendanceRecord;
  } | null>(null);

  // Individual Attendance WhatsApp Modal state
  const [individualWhatsAppConfig, setIndividualWhatsAppConfig] = useState<{
    isOpen: boolean;
    student: Student | null;
    record: EnsembleAttendanceRecord | null;
  }>({
    isOpen: false,
    student: null,
    record: null
  });

  const handleOpenIndividualWhatsApp = (student: Student, record: EnsembleAttendanceRecord) => {
    setIndividualWhatsAppConfig({
      isOpen: true,
      student,
      record
    });
  };

  // Attendance Present/Absent Report Modal state
  const [attendanceReportModalConfig, setAttendanceReportModalConfig] = useState<{
    isOpen: boolean;
    scope: AttendanceReportScope;
    filter: AttendanceReportFilter;
  }>({
    isOpen: false,
    scope: 'overall',
    filter: 'all'
  });

  const handleOpenAttendanceReportModal = (
    scope: AttendanceReportScope = 'overall',
    filter: AttendanceReportFilter = 'all'
  ) => {
    setAttendanceReportModalConfig({
      isOpen: true,
      scope,
      filter
    });
  };

  // Attached sheet music for attendance session
  const [attendanceAttachment, setAttendanceAttachment] = useState<{
    name: string;
    url: string;
    type: 'pdf' | 'image';
    songTitle?: string;
  } | null>(null);
  const attendanceFileInputRef = useRef<HTMLInputElement | null>(null);
  const attendanceCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Share Sheet Music Modal state (for bulk or individual delivery via WhatsApp / Email and printing)
  const [shareSheetMusicItem, setShareSheetMusicItem] = useState<{
    title: string;
    composer?: string;
    url: string;
    type: 'pdf' | 'image';
    name?: string;
    dateWorked?: string;
  } | null>(null);
  const [shareMode, setShareMode] = useState<'toplu' | 'bireysel'>('toplu');
  const [shareSelectedStudentId, setShareSelectedStudentId] = useState<string>('');

  const activeEnsemble = ensembles.find((e) => e.id === selectedEnsembleId) || ensembles[0];

  // Unique grade levels for assign student modal combobox
  const uniqueStudentGrades = useMemo(() => {
    const gradesSet = new Set<string>();
    students.forEach((s) => {
      if (s.grade && s.grade.trim()) {
        gradesSet.add(s.grade.trim());
      }
    });
    const sorted = Array.from(gradesSet).sort((a, b) => a.localeCompare(b, 'tr-TR', { numeric: true }));
    return ['Tümü', ...sorted];
  }, [students]);

  // Turkish string normalization helper for case-insensitive and diacritic-insensitive search
  const normalizeTr = (text: string) => {
    return (text || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .trim();
  };

  // Filtered students for assign modal (search by Sınıf, Numara, İsim, Enstrüman)
  const filteredAssignStudents = useMemo(() => {
    if (!activeEnsemble) return [];

    const queryNorm = normalizeTr(assignSearchQuery);

    return students.filter((student) => {
      // 1. Sınıf filtresi
      if (assignSelectedGrade !== 'Tümü' && student.grade?.trim() !== assignSelectedGrade) {
        return false;
      }

      const isAssigned =
        activeEnsemble.studentIds.includes(student.id) ||
        Boolean(student.assignedEnsembleIds?.includes(activeEnsemble.id));

      // 2. Durum filtresi (Tümü / Toplulukta Olanlar / Henüz Eklenmemişler)
      if (assignStatusFilter === 'assigned' && !isAssigned) return false;
      if (assignStatusFilter === 'unassigned' && isAssigned) return false;

      // 3. Arama sorgusu: İsim, Okul Numarası (#), Sınıf veya Enstrüman
      if (queryNorm) {
        const matchName = normalizeTr(student.fullName).includes(queryNorm);
        const matchNumber = (student.studentNumber || '').trim().toLowerCase().includes(queryNorm);
        const matchGrade = normalizeTr(student.grade || '').includes(queryNorm);
        const matchInstrument = normalizeTr(student.instrumentInfo?.instrumentName || '').includes(queryNorm);

        if (!matchName && !matchNumber && !matchGrade && !matchInstrument) {
          return false;
        }
      }

      return true;
    });
  }, [students, activeEnsemble, assignSearchQuery, assignSelectedGrade, assignStatusFilter]);

  const handleAssignAllFiltered = () => {
    if (!activeEnsemble || filteredAssignStudents.length === 0) return;
    const filteredIds = filteredAssignStudents.map((s) => s.id);
    const updatedStudentIds = Array.from(new Set([...activeEnsemble.studentIds, ...filteredIds]));
    const updatedRoles = { ...activeEnsemble.studentRoles };
    filteredIds.forEach((id) => {
      if (!updatedRoles[id]) {
        updatedRoles[id] = 'Topluluk Üyesi';
      }
    });

    onSaveEnsemble({
      ...activeEnsemble,
      studentIds: updatedStudentIds,
      studentRoles: updatedRoles
    });
  };

  const handleUnassignAllFiltered = () => {
    if (!activeEnsemble || filteredAssignStudents.length === 0) return;
    const filteredIdSet = new Set<string>(filteredAssignStudents.map((s) => s.id));
    const updatedStudentIds = activeEnsemble.studentIds.filter((id) => !filteredIdSet.has(id));
    const updatedRoles = { ...activeEnsemble.studentRoles };
    filteredAssignStudents.forEach((s) => {
      delete updatedRoles[s.id];
    });

    onSaveEnsemble({
      ...activeEnsemble,
      studentIds: updatedStudentIds,
      studentRoles: updatedRoles
    });
  };

  // Calculate ensemble members by strictly filtering existing students
  const getEnsembleMemberCount = (ens: Ensemble) => {
    return getEnsembleMembers(ens, students).length;
  };

  const ensembleMemberStudents = useMemo(() => {
    if (!activeEnsemble) return [];
    return getEnsembleMembers(activeEnsemble, students);
  }, [students, activeEnsemble]);

  // Recipient list for BulkWhatsAppModal
  const bulkWhatsAppRecipients = useMemo((): BulkWhatsAppRecipient[] => {
    if (!activeEnsemble) return [];
    const members = ensembleMemberStudents;
    const rec = bulkWhatsAppConfig?.record;

    return members.map((student) => {
      const parent = student.parentInfo;
      const motherPhone = parent?.motherPhone ? normalizePhoneForWhatsApp(parent.motherPhone) : '';
      const fatherPhone = parent?.fatherPhone ? normalizePhoneForWhatsApp(parent.fatherPhone) : '';
      const studentPhone = student.studentPhone ? normalizePhoneForWhatsApp(student.studentPhone) : '';

      const phone = motherPhone || fatherPhone || studentPhone;
      let label = 'Veli';
      if (motherPhone) label = parent?.motherName ? `${parent.motherName} (Anne)` : 'Veli (Anne)';
      else if (fatherPhone) label = parent?.fatherName ? `${parent.fatherName} (Baba)` : 'Veli (Baba)';
      else if (studentPhone) label = 'Öğrenci';

      const status = rec?.records?.[student.id] || 'üye';

      return {
        id: student.id,
        name: `${student.fullName} - ${label}`,
        phone: phone,
        displayPhone: formatDisplayPhone(phone),
        waPhone: phone,
        source: label,
        studentName: student.fullName,
        grade: student.grade,
        status: status
      };
    });
  }, [activeEnsemble, ensembleMemberStudents, bulkWhatsAppConfig?.record]);

  const [memberGradeFilter, setMemberGradeFilter] = useState<string>('all');
  // Default to showing only actively participating members ('Evet'); 'Hayır' marked students go to archive
  const [memberParticipationFilter, setMemberParticipationFilter] = useState<'all' | 'Evet' | 'Hayır'>('Evet');
  // Search query for member roster (name, surname, student number)
  const [memberSearchQuery, setMemberSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const ensembleAvailableGrades = useMemo(() => {
    const gradesSet = new Set<string>();
    ensembleMemberStudents.forEach((s) => {
      if (s.grade && s.grade.trim()) gradesSet.add(s.grade.trim());
    });
    return Array.from(gradesSet).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [ensembleMemberStudents]);

  const filteredEnsembleMemberStudents = useMemo(() => {
    const q = memberSearchQuery.trim().toLocaleLowerCase('tr');
    const searchClean = q.replace(/\D/g, '');

    return ensembleMemberStudents.filter((s) => {
      const matchesGrade = memberGradeFilter === 'all' || s.grade === memberGradeFilter;
      const part =
        activeEnsemble?.studentParticipation?.[s.id] ||
        (activeEnsemble?.studentRoles?.[s.id] === 'Hayır' ? 'Hayır' : 'Evet');
      const matchesParticipation =
        memberParticipationFilter === 'all' || part === memberParticipationFilter;

      if (!matchesGrade || !matchesParticipation) return false;

      if (q) {
        const nameLower = (s.fullName || '').toLocaleLowerCase('tr');
        const matchesName =
          nameLower.includes(q) ||
          nameLower.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''));
        const rawNo = (s.studentNumber || '').toString().toLowerCase();
        const cleanNo = rawNo.replace(/\D/g, '');
        const matchesNumber =
          rawNo.includes(q) ||
          (cleanNo && searchClean && cleanNo.includes(searchClean));
        return matchesName || Boolean(matchesNumber);
      }

      return true;
    });
  }, [ensembleMemberStudents, memberGradeFilter, memberParticipationFilter, memberSearchQuery, activeEnsemble]);

  // Only students who actively participate in the ensemble/club appear in rehearsal attendance (Katılmıyor olanlar gizlenir)
  const activeAttendingEnsembleStudents = useMemo(() => {
    return ensembleMemberStudents.filter((student) => {
      const part =
        activeEnsemble?.studentParticipation?.[student.id] ||
        (activeEnsemble?.studentRoles?.[student.id] === 'Hayır' ? 'Hayır' : 'Evet');
      return part !== 'Hayır';
    });
  }, [ensembleMemberStudents, activeEnsemble]);

  // Attendance Student Search Query & Status Filter
  const [attendanceStudentSearchQuery, setAttendanceStudentSearchQuery] = useState<string>('');
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<
    'all' | 'geldi' | 'gelmedi' | 'izinli' | 'raporlu' | 'unmarked'
  >('all');

  const rehearsalSummaryCounts = useMemo(() => {
    let geldi = 0;
    let gelmedi = 0;
    let izinli = 0;
    let raporlu = 0;
    let unmarked = 0;

    activeAttendingEnsembleStudents.forEach((student) => {
      const st = attendanceRecords[student.id];
      if (st === 'geldi') geldi++;
      else if (st === 'gelmedi') gelmedi++;
      else if (st === 'izinli') izinli++;
      else if (st === 'raporlu') raporlu++;
      else unmarked++;
    });

    return { geldi, gelmedi, izinli, raporlu, unmarked, total: activeAttendingEnsembleStudents.length };
  }, [activeAttendingEnsembleStudents, attendanceRecords]);

  const searchedEnsembleAttendanceStudents = useMemo(() => {
    let list = activeAttendingEnsembleStudents;
    if (attendanceStatusFilter !== 'all') {
      list = list.filter((student) => {
        const st = attendanceRecords[student.id];
        if (attendanceStatusFilter === 'unmarked') return !st;
        return st === attendanceStatusFilter;
      });
    }

    if (!attendanceStudentSearchQuery.trim()) return list;
    const q = normalizeTr(attendanceStudentSearchQuery);
    return list.filter((student) => {
      const matchName = normalizeTr(student.fullName).includes(q);
      const matchNo = (student.studentNumber || '').trim().toLowerCase().includes(q.replace(/#/g, ''));
      const matchRole = normalizeTr(activeEnsemble?.studentRoles?.[student.id] || '').includes(q);
      const matchGrade = normalizeTr(student.grade || '').includes(q);
      const matchInstrument = normalizeTr(student.instrumentInfo?.instrumentName || '').includes(q);
      return matchName || matchNo || matchRole || matchGrade || matchInstrument;
    });
  }, [activeAttendingEnsembleStudents, attendanceStatusFilter, attendanceStudentSearchQuery, activeEnsemble, attendanceRecords]);

  // Handle opening attendance modal for new attendance
  const handleOpenAttendanceModal = () => {
    setEditingAttendanceRecordId(null);
    setAttendanceRecords({}); // Clean state: allows selecting gelmeyen/geldi without forcing
    setAttendanceNotes({});
    setAttendanceDate(new Date().toISOString().split('T')[0]);
    setAttendanceTopic(`${activeEnsemble?.name || 'Topluluk'} Haftalık Dersi ve Parça Provası`);
    setAttendanceGeneralNote('');
    setAttendanceAttachment(null);
    setAttendanceStudentSearchQuery('');
    setAttendanceStatusFilter('all');
    setShowTakeAttendanceModal(true);
  };

  // Handle editing an existing attendance record (re-editing past attendance)
  const handleEditAttendanceRecord = (record: EnsembleAttendanceRecord) => {
    setEditingAttendanceRecordId(record.id);
    setAttendanceRecords({ ...record.records });
    setAttendanceNotes({ ...(record.notes || {}) });
    setAttendanceDate(record.date);
    setAttendanceTopic(record.topic || `${activeEnsemble?.name || 'Topluluk'} Dersi ve Provası`);
    setAttendanceGeneralNote(record.generalNote || '');
    if (record.attachmentUrl) {
      setAttendanceAttachment({
        name: record.attachmentName || 'Ekli Nota / Belge',
        url: record.attachmentUrl,
        type: record.attachmentType || 'image',
        songTitle: record.songTitle || ''
      });
    } else {
      setAttendanceAttachment(null);
    }
    setAttendanceStudentSearchQuery('');
    setAttendanceStatusFilter('all');
    setShowTakeAttendanceModal(true);
  };

  // Mark all active students as "geldi"
  const handleMarkAllGeldi = () => {
    const updated: Record<string, AttendanceStatus> = {};
    activeAttendingEnsembleStudents.forEach((s) => {
      updated[s.id] = 'geldi';
    });
    setAttendanceRecords(updated);
  };

  // Mark all active students as "gelmedi"
  const handleMarkAllGelmedi = () => {
    const updated: Record<string, AttendanceStatus> = {};
    activeAttendingEnsembleStudents.forEach((s) => {
      updated[s.id] = 'gelmedi';
    });
    setAttendanceRecords(updated);
  };

  // Reset all rehearsal attendance statuses
  const handleResetRehearsalAttendance = () => {
    setAttendanceRecords({});
  };

  // Toggle student status in rehearsal attendance
  const handleToggleRehearsalStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords((prev) => {
      const next = { ...prev };
      if (next[studentId] === status) {
        delete next[studentId]; // toggle off
      } else {
        next[studentId] = status;
      }
      return next;
    });
  };

  // Handle sheet music file upload (or camera photo) for attendance
  const handleAttendanceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);

    if (!isPdf && !isImage) {
      showToast('Lütfen geçerli bir PDF veya Resim (JPEG, PNG) nota dosyası seçiniz.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setAttendanceAttachment({
        name: file.name,
        url: dataUrl,
        type: isPdf ? 'pdf' : 'image',
        songTitle: attendanceTopic.trim() || file.name.replace(/\.[^/.]+$/, '')
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Print Sheet Music
  const handlePrintSheetMusic = (item: {
    title: string;
    composer?: string;
    url: string;
    type: 'pdf' | 'image';
    name?: string;
  }) => {
    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>${item.title} - Nota Partisyonu</title>
            <style>
              @page { size: A4 portrait; margin: 6mm; }
              * { box-sizing: border-box; }
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 12px; color: #0f172a; }
              .sheet { display: grid; grid-template-rows: auto minmax(0, 1fr); width: 100%; height: 97vh; overflow: hidden; }
              .header { border-bottom: 1.5px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
              .school { font-size: 11px; font-weight: bold; color: #475569; text-transform: uppercase; letter-spacing: 0.05em; }
              .title { font-size: 18px; font-weight: 800; margin: 4px 0; color: #0f172a; }
              .meta { font-size: 11px; color: #64748b; }
              .content { min-height: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; }
              img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block; }
              iframe { width: 100%; height: 100%; border: none; }
              @media print {
                html, body { margin: 0 !important; padding: 0 !important; width: 100% !important; height: 97vh !important; max-height: 97vh !important; overflow: hidden !important; }
                .sheet { height: 97vh !important; max-height: 97vh !important; page-break-inside: avoid !important; break-inside: avoid !important; page-break-after: avoid !important; break-after: avoid !important; }
                .no-print { display: none !important; }
              }
            </style>
          </head>
          <body>
            <div class="sheet">
              <div class="header">
                <div class="school">${schoolName} • Müzik Zümre Başkanlığı</div>
                <div class="title">${item.title}</div>
                <div class="meta">
                  Topluluk: <strong>${activeEnsemble?.name || 'Müzik Kulübü'}</strong> ${item.composer ? `• Besteci/Aranjman: <strong>${item.composer}</strong>` : ''} • Tarih: ${new Date().toLocaleDateString('tr-TR')}
                </div>
              </div>
              <div class="content">
                ${
                  item.type === 'pdf'
                    ? `<iframe src="${item.url}"></iframe>`
                    : `<img src="${item.url}" alt="${item.title}" />`
                }
              </div>
            </div>
            <script>
              (function() {
                var printTriggered = false;
                var windowClosed = false;
                function safeClose() {
                  if (windowClosed) return;
                  windowClosed = true;
                  try { window.close(); } catch (e) {}
                }
                window.addEventListener('afterprint', function() { setTimeout(safeClose, 150); });
                window.onafterprint = function() { setTimeout(safeClose, 150); };
                if (window.matchMedia) {
                  var mql = window.matchMedia('print');
                  var onChange = function(e) {
                    if (!e.matches && printTriggered) setTimeout(safeClose, 200);
                  };
                  if (mql && mql.addEventListener) mql.addEventListener('change', onChange);
                  else if (mql && mql.addListener) mql.addListener(onChange);
                }
                function startPrint() {
                  if (printTriggered) return;
                  printTriggered = true;
                  try { window.focus(); } catch (e) {}
                  setTimeout(function() {
                    var beforePrint = Date.now();
                    window.print();
                    if (Date.now() - beforePrint > 500) setTimeout(safeClose, 200);
                  }, 150);
                }
                window.onload = function() {
                  var img = document.querySelector('img');
                  if (img && !img.complete) {
                    var timer = setTimeout(startPrint, 2500);
                    img.onload = function() { clearTimeout(timer); startPrint(); };
                    img.onerror = function() { clearTimeout(timer); startPrint(); };
                  } else {
                    setTimeout(startPrint, 300);
                  }
                };
              })();
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  // Open Share Sheet Music modal with target mode
  const handleOpenShareModal = (
    item: {
      title: string;
      composer?: string;
      url: string;
      type: 'pdf' | 'image';
      name?: string;
      dateWorked?: string;
    },
    mode: 'toplu' | 'bireysel' = 'toplu'
  ) => {
    setShareSheetMusicItem(item);
    setShareMode(mode);
    setShareSelectedStudentId(ensembleMemberStudents[0]?.id || '');
  };

  // Save attendance (supports both creating new and re-editing existing attendance)
  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnsemble) return;

    const recordId = editingAttendanceRecordId || `att-${Date.now()}`;
    const newRecord: EnsembleAttendanceRecord = {
      id: recordId,
      ensembleId: activeEnsemble.id,
      date: attendanceDate,
      topic: attendanceTopic.trim() || 'Haftalık Prova / Müzik Dersi',
      records: attendanceRecords,
      notes: attendanceNotes,
      generalNote: attendanceGeneralNote.trim(),
      createdAt: editingAttendanceRecordId
        ? (activeEnsemble.attendanceHistory?.find((h) => h.id === editingAttendanceRecordId)?.createdAt || new Date().toISOString())
        : new Date().toISOString(),
      attachmentName: attendanceAttachment?.name,
      attachmentUrl: attendanceAttachment?.url,
      attachmentType: attendanceAttachment?.type,
      songTitle: attendanceAttachment?.songTitle || attendanceTopic.trim()
    };

    const existingHistory = activeEnsemble.attendanceHistory || [];
    let updatedHistory: EnsembleAttendanceRecord[];
    if (editingAttendanceRecordId) {
      // Replace the record being edited
      updatedHistory = existingHistory.map((h) => (h.id === editingAttendanceRecordId ? newRecord : h));
    } else {
      // If a record for this exact date already exists, replace it; otherwise add to top
      const existingIndex = existingHistory.findIndex((h) => h.date === attendanceDate);
      if (existingIndex >= 0) {
        updatedHistory = [...existingHistory];
        updatedHistory[existingIndex] = newRecord;
      } else {
        updatedHistory = [newRecord, ...existingHistory];
      }
    }

    // Also enrich repertoireWorks if attendance has a sheet music attached
    let updatedRepertoireWorks = activeEnsemble.repertoireWorks ? [...activeEnsemble.repertoireWorks] : [];
    if (attendanceAttachment) {
      const repTitle = attendanceAttachment.songTitle || attendanceTopic.trim();
      const existingRep = updatedRepertoireWorks.find(
        (r) => r.title.toLowerCase() === repTitle.toLowerCase()
      );
      if (!existingRep && repTitle) {
        updatedRepertoireWorks = [
          {
            id: `rep-${Date.now()}`,
            title: repTitle,
            dateWorked: attendanceDate,
            attachmentName: attendanceAttachment.name,
            attachmentUrl: attendanceAttachment.url,
            attachmentType: attendanceAttachment.type,
            notes: `${attendanceDate} ders yoklamasında çalışılan eser partisyonu.`
          },
          ...updatedRepertoireWorks
        ];
      }
    }

    const updatedEnsemble: Ensemble = {
      ...activeEnsemble,
      attendanceHistory: updatedHistory,
      repertoireWorks: updatedRepertoireWorks
    };

    onSaveEnsemble(updatedEnsemble);
    setShowTakeAttendanceModal(false);
    setEditingAttendanceRecordId(null);
    setAttendanceAttachment(null);
    setAttendanceSuccessMessage(
      editingAttendanceRecordId
        ? `✓ ${attendanceDate} tarihli yoklama başarıyla güncellendi!`
        : `✓ ${attendanceDate} tarihli yoklama ${
            attendanceAttachment ? 've çalışılan şarkı notası ' : ''
          }başarıyla kaydedildi!`
    );
    setTimeout(() => setAttendanceSuccessMessage(null), 4000);
  };

  // Delete an attendance record
  const handleDeleteAttendanceRecord = (recordId: string) => {
    if (!activeEnsemble) return;
    const updatedHistory = (activeEnsemble.attendanceHistory || []).filter((r) => r.id !== recordId);
    onSaveEnsemble({
      ...activeEnsemble,
      attendanceHistory: updatedHistory
    });
  };

  // Export Attendance PDF
  const handleExportPdf = () => {
    if (!activeEnsemble) return;
    exportEnsembleAttendancePdf(activeEnsemble, students, schoolName);
  };

  // Share attendance via WhatsApp (supports all, present, absent)
  const handleShareAttendanceWhatsApp = (
    record?: EnsembleAttendanceRecord,
    reportType: 'all' | 'present' | 'absent' = 'all'
  ) => {
    if (!activeEnsemble) return;
    const textReport = formatAttendanceTextReport(activeEnsemble, students, record, reportType);
    
    // 1. Copy complete, un-truncated report to clipboard so teacher has 100% full detail
    navigator.clipboard.writeText(textReport);

    // 2. Keep GET URL length below 1200 characters to prevent HTTP 414 URI Too Long and WhatsApp errors
    const safeText = textReport.length > 1200
      ? textReport.substring(0, 1100) + '...\n\n(Tam detaylı yoklama raporu panoya kopyalanmıştır, WhatsApp sohbetine yapıştırabilirsiniz)'
      : textReport;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(safeText)}`;
    
    // 3. Open WhatsApp reusing single named tab (WITHOUT noopener/noreferrer which breaks window name target)
    window.open(waUrl, 'armoni_whatsapp_tab');

    const label = reportType === 'present' ? 'Gelenler listesi' : reportType === 'absent' ? 'Devamsızlar listesi' : 'Yoklama raporu';
    setAttendanceSuccessMessage(`✓ ${label} WhatsApp'ta açıldı ve tam rapor panoya kopyalandı!`);
    setTimeout(() => setAttendanceSuccessMessage(null), 4000);
  };

  // Share attendance via Email
  const handleShareAttendanceEmail = (
    record?: EnsembleAttendanceRecord,
    reportType: 'all' | 'present' | 'absent' = 'all'
  ) => {
    if (!activeEnsemble) return;
    const textReport = formatAttendanceTextReport(activeEnsemble, students, record, reportType);
    const typeLabel = reportType === 'present' ? 'Katılanlar Listesi' : reportType === 'absent' ? 'Devamsızlar Listesi' : 'Yoklama Raporu';
    const subject = `${activeEnsemble.name} - ${typeLabel} (${record ? record.date : 'Genel'})`;
    const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textReport)}`;
    window.location.href = mailto;
  };

  // Copy attendance report or list to clipboard
  const handleCopyAttendanceText = (
    record: EnsembleAttendanceRecord,
    reportType: 'all' | 'present' | 'absent' = 'all'
  ) => {
    if (!activeEnsemble) return;
    const textReport = formatAttendanceTextReport(activeEnsemble, students, record, reportType);
    navigator.clipboard.writeText(textReport);
    const label = reportType === 'present' ? 'Derse gelenler listesi' : reportType === 'absent' ? 'Derse gelmeyenler listesi' : 'Yoklama raporu';
    setAttendanceSuccessMessage(`✓ ${label} panoya kopyalandı!`);
    setTimeout(() => setAttendanceSuccessMessage(null), 3500);
  };

  // File Upload for Repertoire item
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);

    if (!isPdf && !isImage) {
      showToast('Lütfen geçerli bir PDF veya Resim (JPEG, PNG) nota dosyası yükleyiniz.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setNewRepAttachment({
        name: file.name,
        url: dataUrl,
        type: isPdf ? 'pdf' : 'image'
      });
    };
    reader.readAsDataURL(file);
  };

  // Add new repertoire work item
  const handleSaveRepertoireItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepTitle.trim() || !activeEnsemble) return;

    const newItem: RepertoireWorkItem = {
      id: `rep-${Date.now()}`,
      title: newRepTitle.trim(),
      composer: newRepComposer.trim() || undefined,
      dateWorked: newRepDate || undefined,
      attachmentName: newRepAttachment?.name,
      attachmentUrl: newRepAttachment?.url,
      attachmentType: newRepAttachment?.type,
      notes: newRepNotes.trim() || undefined
    };

    const currentWorks = activeEnsemble.repertoireWorks || [];
    const currentLegacy = activeEnsemble.repertoire || [];

    const updatedEnsemble: Ensemble = {
      ...activeEnsemble,
      repertoire: Array.from(new Set([...currentLegacy, newItem.title])),
      repertoireWorks: [newItem, ...currentWorks]
    };

    onSaveEnsemble(updatedEnsemble);
    setNewRepTitle('');
    setNewRepComposer('');
    setNewRepNotes('');
    setNewRepAttachment(null);
    setShowAddRepertoireModal(false);
  };

  // Delete repertoire work item
  const handleDeleteRepertoireItem = (itemId: string, title?: string) => {
    if (!activeEnsemble) return;
    const currentWorks = activeEnsemble.repertoireWorks || [];
    const updatedWorks = currentWorks.filter((w) => w.id !== itemId);
    const updatedLegacy = (activeEnsemble.repertoire || []).filter((t) => t !== title);

    onSaveEnsemble({
      ...activeEnsemble,
      repertoire: updatedLegacy,
      repertoireWorks: updatedWorks
    });
  };

  // Confirmation Delete Ensemble
  const handleConfirmDelete = () => {
    if (!ensembleToDelete) return;
    const toDeleteId = ensembleToDelete.id;
    onDeleteEnsemble(toDeleteId);
    if (selectedEnsembleId === toDeleteId) {
      const remaining = ensembles.filter((e) => e.id !== toDeleteId);
      setSelectedEnsembleId(remaining[0]?.id || '');
    }
    setEnsembleToDelete(null);
  };

  const handleOpenCreateNew = () => {
    setEditingEnsembleData({
      id: `ens-${Date.now()}`,
      name: '',
      type: 'koro',
      rehearsalDay: 'Çarşamba',
      rehearsalTime: '15:30 - 17:00',
      location: 'Müzik Salonu 1',
      description: '',
      studentIds: [],
      studentRoles: {},
      repertoire: [],
      repertoireWorks: [],
      attendanceHistory: [],
      notes: ''
    });
    setIsEditingEnsemble(true);
  };

  const handleOpenEdit = (ens: Ensemble) => {
    setEditingEnsembleData(ens);
    setIsEditingEnsemble(true);
  };

  const handleSaveEnsembleForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnsembleData.name) return;
    const finalEnsemble: Ensemble = {
      id: editingEnsembleData.id || `ens-${Date.now()}`,
      name: editingEnsembleData.name,
      type: editingEnsembleData.type || 'koro',
      rehearsalDay: editingEnsembleData.rehearsalDay || 'Çarşamba',
      rehearsalTime: editingEnsembleData.rehearsalTime || '15:30 - 17:00',
      location: editingEnsembleData.location || 'Müzik Salonu',
      description: editingEnsembleData.description || '',
      studentIds: editingEnsembleData.studentIds || [],
      studentRoles: editingEnsembleData.studentRoles || {},
      repertoire: editingEnsembleData.repertoire || [],
      repertoireWorks: editingEnsembleData.repertoireWorks || [],
      attendanceHistory: editingEnsembleData.attendanceHistory || [],
      notes: editingEnsembleData.notes || ''
    };
    onSaveEnsemble(finalEnsemble);
    setIsEditingEnsemble(false);
    setSelectedEnsembleId(finalEnsemble.id);
  };

  const handleToggleStudentInEnsemble = (studentId: string, defaultRole: string = 'Topluluk Üyesi') => {
    if (!activeEnsemble) return;
    const isAssigned =
      activeEnsemble.studentIds.includes(studentId) ||
      Boolean(students.find((s) => s.id === studentId)?.assignedEnsembleIds?.includes(activeEnsemble.id));

    let updatedStudentIds: string[];
    const updatedRoles = { ...activeEnsemble.studentRoles };

    if (isAssigned) {
      updatedStudentIds = activeEnsemble.studentIds.filter((id) => id !== studentId);
      delete updatedRoles[studentId];
    } else {
      updatedStudentIds = Array.from(new Set([...activeEnsemble.studentIds, studentId]));
      updatedRoles[studentId] = updatedRoles[studentId] || defaultRole;
    }

    const updatedEnsemble: Ensemble = {
      ...activeEnsemble,
      studentIds: updatedStudentIds,
      studentRoles: updatedRoles
    };
    onSaveEnsemble(updatedEnsemble);
  };

  const handleUpdateStudentRole = (studentId: string, newRole: string) => {
    if (!activeEnsemble) return;
    const updatedRoles = { ...activeEnsemble.studentRoles, [studentId]: newRole };
    onSaveEnsemble({
      ...activeEnsemble,
      studentRoles: updatedRoles
    });
  };

  const handleUpdateStudentParticipation = (studentId: string, participation: 'Evet' | 'Hayır') => {
    if (!activeEnsemble) return;
    const updatedParticipation = {
      ...(activeEnsemble.studentParticipation || {}),
      [studentId]: participation
    };
    const updatedRoles = {
      ...(activeEnsemble.studentRoles || {}),
      [studentId]: participation
    };
    onSaveEnsemble({
      ...activeEnsemble,
      studentParticipation: updatedParticipation,
      studentRoles: updatedRoles
    });

    if (participation === 'Hayır') {
      showToast('Öğrenci arşive kaldırıldı ve yoklama listesinden gizlendi. "Arşiv (Katılmayanlar)" sekmesinden tekrar aktif edebilirsiniz.');
    } else {
      showToast('Öğrenci aktif topluluk listesine ve prova yoklamasına dahil edildi.');
    }
  };

  const handleUpdateStudentSize = (studentId: string, newSize: string) => {
    if (!activeEnsemble) return;
    const updatedSizes = { ...(activeEnsemble.studentSizes || {}), [studentId]: newSize };
    onSaveEnsemble({
      ...activeEnsemble,
      studentSizes: updatedSizes
    });
    const targetStudent = students.find((s) => s.id === studentId);
    if (targetStudent && onUpdateStudent) {
      onUpdateStudent({
        ...targetStudent,
        uniformSize: (newSize || undefined) as any
      });
    }
  };

  const handleUpdateStudentGender = (studentId: string, newGender: string) => {
    if (!activeEnsemble) return;
    const updatedGenders = { ...(activeEnsemble.studentGenders || {}), [studentId]: newGender };
    onSaveEnsemble({
      ...activeEnsemble,
      studentGenders: updatedGenders
    });
    const targetStudent = students.find((s) => s.id === studentId);
    if (targetStudent && onUpdateStudent) {
      onUpdateStudent({
        ...targetStudent,
        gender: (newGender || undefined) as any
      });
    }
  };

  // Compute gender and size statistics for active ensemble members
  const memberRosterSummary = useMemo(() => {
    let femaleCount = 0;
    let maleCount = 0;
    let unspecifiedGenderCount = 0;
    const sizeCounts: Record<string, number> = {
      XXS: 0,
      XS: 0,
      S: 0,
      M: 0,
      L: 0,
      XL: 0,
      unspecified: 0
    };

    ensembleMemberStudents.forEach((student) => {
      const g = activeEnsemble?.studentGenders?.[student.id] || student.gender || '';
      if (g === 'Kız') femaleCount++;
      else if (g === 'Erkek') maleCount++;
      else unspecifiedGenderCount++;

      const s = activeEnsemble?.studentSizes?.[student.id] || student.uniformSize || '';
      if (s && sizeCounts[s] !== undefined) {
        sizeCounts[s]++;
      } else {
        sizeCounts.unspecified++;
      }
    });

    return {
      total: ensembleMemberStudents.length,
      femaleCount,
      maleCount,
      unspecifiedGenderCount,
      sizeCounts
    };
  }, [ensembleMemberStudents, activeEnsemble]);

  // Compute attendance stats for active ensemble
  const attendanceStats = useMemo(() => {
    const list = activeEnsemble?.attendanceHistory || [];
    const totalSessions = list.length;
    let totalPresentMarks = 0;
    let totalPossibleMarks = 0;

    list.forEach((rec) => {
      Object.values(rec.records).forEach((status) => {
        totalPossibleMarks++;
        if (status === 'geldi' || status === 'gec') {
          totalPresentMarks++;
        }
      });
    });

    const averageRate = totalPossibleMarks > 0 ? Math.round((totalPresentMarks / totalPossibleMarks) * 100) : 100;
    return {
      totalSessions,
      averageRate
    };
  }, [activeEnsemble]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Users className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">
              Müzik Toplulukları & Kulüpler
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Koro, orkestra, ritm ve bando kulüpleri; ders/prova yoklaması, tarihli repertuvar ve PDF nota arşivi
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleOpenCreateNew}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" /> Yeni Topluluk / Kulüp Oluştur
          </button>
        </div>
      </div>

      {attendanceSuccessMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{attendanceSuccessMessage}</span>
        </div>
      )}

      {/* Main Grid: Ensembles Sidebar + Ensemble Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Ensemble List Cards */}
        <div className="lg:col-span-4 space-y-3">
          {ensembles.map((ens) => {
            const isSelected = ens.id === activeEnsemble?.id;
            const memberCount = getEnsembleMemberCount(ens);
            const attCount = ens.attendanceHistory?.length || 0;
            const repCount = (ens.repertoireWorks?.length || ens.repertoire?.length || 0);

            return (
              <div
                key={ens.id}
                onClick={() => setSelectedEnsembleId(ens.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 relative group ${
                  isSelected
                    ? 'bg-blue-50/80 border-blue-400 shadow-xs ring-2 ring-blue-500/20'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-900 text-white uppercase tracking-wider">
                    {ens.type.replace('_', ' ')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-500">
                      {memberCount} Üye
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEnsembleToDelete(ens);
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-80 group-hover:opacity-100"
                      title={`${ens.name} Topluluğunu Sil`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-800 leading-snug">{ens.name}</h3>

                <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                  <span className="flex items-center gap-1 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" /> {ens.rehearsalDay}
                  </span>
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="w-3.5 h-3.5 text-blue-600" /> {ens.rehearsalTime}
                  </span>
                </div>

                <div className="pt-1 flex items-center gap-3 text-[11px] text-slate-400 border-t border-slate-100">
                  <span>📅 {attCount} Prova Yoklaması</span>
                  <span>🎼 {repCount} Eser</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Active Ensemble Dashboard with Sub-Tabs */}
        {activeEnsemble && (
          <div className="lg:col-span-8 space-y-6">
            {/* Ensemble Header Info */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-800">{activeEnsemble.name}</h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                      {ensembleMemberStudents.length} Öğrenci
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-600" /> {activeEnsemble.location}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" /> {activeEnsemble.rehearsalDay} ({activeEnsemble.rehearsalTime})
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setShowRosterExportModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                    title="Kulüp ve topluluk üyelerinin PDF ve Excel çıktısını al, WhatsApp veya e-posta ile gönder"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>PDF & Excel Çıktısı Al / Gönder</span>
                  </button>
                  <button
                    onClick={() => handleOpenEdit(activeEnsemble)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5 text-slate-500" /> Düzenle
                  </button>
                  <button
                    onClick={() => onOpenBulkMessagingForEnsemble(ensembleMemberStudents.map((s) => s.id))}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Velilere Mesaj At
                  </button>
                </div>
              </div>

              {activeEnsemble.description && (
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {activeEnsemble.description}
                </p>
              )}

              {/* Sub Navigation Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('members')}
                  className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeSubTab === 'members'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Üyeler ve Katılım Durumu ({ensembleMemberStudents.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSubTab('attendance')}
                  className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeSubTab === 'attendance'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Ders & Prova Yoklaması ({activeEnsemble.attendanceHistory?.length || 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSubTab('repertoire')}
                  className={`pb-2.5 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-all ${
                    activeSubTab === 'repertoire'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Music className="w-4 h-4 text-indigo-600" />
                  <span>Çalışılan Repertuvar & Notalar ({activeEnsemble.repertoireWorks?.length || activeEnsemble.repertoire?.length || 0})</span>
                </button>
              </div>
            </div>

            {/* ================================================================= */}
            {/* SUB-TAB 1: MEMBERS & PARTICIPATION (Katılım Durumu, Beden & Cinsiyet) */}
            {/* ================================================================= */}
            {activeSubTab === 'members' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      Topluluk Üyeleri, Katılım Durumu (Evet/Hayır), Beden ve Cinsiyet
                    </h3>
                    <p className="text-xs text-slate-400">
                      Öğrencilerin topluluğa/koroya katılım durumunu (Evet / Hayır), kostüm bedenlerini (XXS, XS, S, M, L, XL) ve cinsiyetlerini belirleyip filtreleyin.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setShowRosterExportModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="PDF & Excel Çıktısı Al ve Gönder"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>PDF / Excel Çıktısı & Gönder</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowAssignStudentModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Öğrenci Ekle / Çıkar</span>
                    </button>
                  </div>
                </div>

                {/* Beden & Cinsiyet Dağılım Çizelgesi */}
                {ensembleMemberStudents.length > 0 && (() => {
                  const attendingCount = ensembleMemberStudents.filter(
                    (s) => (activeEnsemble.studentParticipation?.[s.id] || (activeEnsemble.studentRoles?.[s.id] === 'Hayır' ? 'Hayır' : 'Evet')) === 'Evet'
                  ).length;
                  const notAttendingCount = ensembleMemberStudents.length - attendingCount;

                  return (
                    <div className="p-3 bg-gradient-to-r from-slate-50 via-blue-50/40 to-amber-50/40 rounded-xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-700 flex items-center gap-1">
                          📊 Topluluk Dağılımı:
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-slate-800">
                          {memberRosterSummary.total} Üye
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-300 font-bold text-emerald-800">
                          ✓ {attendingCount} Katılıyor (Evet)
                        </span>
                        {notAttendingCount > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-300 font-bold text-rose-800">
                            ✕ {notAttendingCount} Katılmıyor (Hayır)
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-pink-50 border border-pink-200 font-bold text-pink-700">
                          👩 {memberRosterSummary.femaleCount} Kız
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 font-bold text-sky-700">
                          👦 {memberRosterSummary.maleCount} Erkek
                        </span>

                        <span className="text-slate-300 mx-0.5">|</span>

                        <span className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
                          👕 Beden Dağılımı:
                        </span>
                        {(['XXS', 'XS', 'S', 'M', 'L', 'XL'] as const).map((sz) => (
                          <span
                            key={sz}
                            className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold border ${
                              memberRosterSummary.sizeCounts[sz] > 0
                                ? 'bg-amber-100/80 text-amber-900 border-amber-300'
                                : 'bg-white/60 text-slate-400 border-slate-200'
                            }`}
                          >
                            {sz}: {memberRosterSummary.sizeCounts[sz]}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => exportEnsembleMembersExcel(activeEnsemble, students, schoolName)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center gap-1 border border-emerald-200 transition-colors cursor-pointer"
                          title="Hızlı Excel İndir"
                        >
                          <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                          <span>Excel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => exportEnsembleMembersPdf(activeEnsemble, students, schoolName)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center gap-1 border border-indigo-200 transition-colors cursor-pointer"
                          title="Hızlı PDF İndir"
                        >
                          <FileText className="w-3 h-3 text-indigo-600" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Sınıf & Katılım Filtreleme Barı */}
                {ensembleMemberStudents.length > 0 && (() => {
                  const attendingCount = ensembleMemberStudents.filter(
                    (s) => (activeEnsemble.studentParticipation?.[s.id] || (activeEnsemble.studentRoles?.[s.id] === 'Hayır' ? 'Hayır' : 'Evet')) === 'Evet'
                  ).length;
                  const notAttendingCount = ensembleMemberStudents.length - attendingCount;

                  return (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50/90 border border-slate-200 rounded-xl">
                        <div className="flex items-center gap-3 flex-wrap">
                          {/* Katılım Filtresi */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-700 flex items-center gap-1 mr-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Kulüp Durumu:
                            </span>
                            <button
                              type="button"
                              onClick={() => setMemberParticipationFilter('Evet')}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                memberParticipationFilter === 'Evet'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>✓ Aktif Katılanlar ({attendingCount})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberParticipationFilter('Hayır')}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                memberParticipationFilter === 'Hayır'
                                  ? 'bg-rose-600 text-white shadow-xs ring-2 ring-rose-300'
                                  : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-300'
                              }`}
                              title="Katılmıyor olarak işaretlenen ve arşive kaldırılan öğrenciler"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span>📦 Katılmayanlar & Arşiv ({notAttendingCount})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setMemberParticipationFilter('all')}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                memberParticipationFilter === 'all'
                                  ? 'bg-slate-800 text-white shadow-xs'
                                  : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                              }`}
                            >
                              Tüm Liste ({ensembleMemberStudents.length})
                            </button>
                          </div>

                          <div className="h-4 w-px bg-slate-300 hidden sm:block" />

                          {/* Sınıf Filtresi */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                              <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                              Sınıf:
                            </span>
                            <button
                              type="button"
                              onClick={() => setMemberGradeFilter('all')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                memberGradeFilter === 'all'
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                              }`}
                            >
                              Tümü
                            </button>
                            {ensembleAvailableGrades.map((g) => {
                              const count = ensembleMemberStudents.filter((s) => s.grade === g).length;
                              return (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => setMemberGradeFilter(g)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    memberGradeFilter === g
                                      ? 'bg-blue-600 text-white shadow-xs'
                                      : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                                  }`}
                                >
                                  {g} ({count})
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Filtered Quick Action Buttons */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              const { items } = getEnsembleRosterItems(activeEnsemble, students);
                              const q = memberSearchQuery.trim().toLowerCase();
                              const searchClean = q.replace(/\D/g, '');
                              const filtered = items.filter((m) => {
                                const matchG = memberGradeFilter === 'all' || m.grade === memberGradeFilter;
                                const matchP = memberParticipationFilter === 'all' || m.participation === memberParticipationFilter;
                                if (!matchG || !matchP) return false;
                                if (q) {
                                  const matchName = m.fullName.toLowerCase().includes(q);
                                  const cleanNo = m.studentNumber ? m.studentNumber.toString().replace(/\D/g, '') : '';
                                  const matchNo =
                                    m.studentNumber.toLowerCase().includes(q) ||
                                    (cleanNo && searchClean && cleanNo.includes(searchClean));
                                  return matchName || Boolean(matchNo);
                                }
                                return true;
                              });
                              exportEnsembleMembersPdf(activeEnsemble, students, schoolName, undefined, filtered);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                            title="Filtrelenmiş listenin PDF çıktısını indir"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>PDF Çıktısı</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const { items } = getEnsembleRosterItems(activeEnsemble, students);
                              const q = memberSearchQuery.trim().toLowerCase();
                              const searchClean = q.replace(/\D/g, '');
                              const filtered = items.filter((m) => {
                                const matchG = memberGradeFilter === 'all' || m.grade === memberGradeFilter;
                                const matchP = memberParticipationFilter === 'all' || m.participation === memberParticipationFilter;
                                if (!matchG || !matchP) return false;
                                if (q) {
                                  const matchName = m.fullName.toLowerCase().includes(q);
                                  const cleanNo = m.studentNumber ? m.studentNumber.toString().replace(/\D/g, '') : '';
                                  const matchNo =
                                    m.studentNumber.toLowerCase().includes(q) ||
                                    (cleanNo && searchClean && cleanNo.includes(searchClean));
                                  return matchName || Boolean(matchNo);
                                }
                                return true;
                              });
                              const text = generateEnsembleWhatsAppShareText(activeEnsemble, students, schoolName, filtered);
                              navigator.clipboard.writeText(text);
                              const safeText = text.length > 1200
                                ? text.substring(0, 1100) + '...\n\n(Tam üye listesi panoya kopyalanmıştır)'
                                : text;
                              const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(safeText)}`;
                              window.open(url, 'armoni_whatsapp_tab');
                              showToast('✓ WhatsApp açıldı ve tam üye listesi panoya kopyalandı.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                            title="Filtrelenmiş listeyi WhatsApp ile gönder"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Listesi</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setBulkWhatsAppConfig({
                                isOpen: true,
                                title: `${activeEnsemble.name} - Üyelere Toplu WhatsApp Mesajı`,
                                initialTemplate: 'rehearsal_reminder',
                                filter: 'all'
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                            title="Topluluk üyelerine toplu WhatsApp mesajı gönder"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Toplu WhatsApp Mesajı</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const { items } = getEnsembleRosterItems(activeEnsemble, students);
                              const q = memberSearchQuery.trim().toLowerCase();
                              const searchClean = q.replace(/\D/g, '');
                              const filtered = items.filter((m) => {
                                const matchG = memberGradeFilter === 'all' || m.grade === memberGradeFilter;
                                const matchP = memberParticipationFilter === 'all' || m.participation === memberParticipationFilter;
                                if (!matchG || !matchP) return false;
                                if (q) {
                                  const matchName = m.fullName.toLowerCase().includes(q);
                                  const cleanNo = m.studentNumber ? m.studentNumber.toString().replace(/\D/g, '') : '';
                                  const matchNo =
                                    m.studentNumber.toLowerCase().includes(q) ||
                                    (cleanNo && searchClean && cleanNo.includes(searchClean));
                                  return matchName || Boolean(matchNo);
                                }
                                return true;
                              });
                              const mailto = generateEnsembleEmailShare(activeEnsemble, students, schoolName, filtered);
                              window.location.href = mailto;
                            }}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                            title="Filtrelenmiş listeyi E-posta ile gönder"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>E-posta</span>
                          </button>
                        </div>

                        {/* Arama Çubuğu (İsim, Soyisim ve Okul Numarasına Göre Arama) */}
                        <div className="pt-2.5 border-t border-slate-200/90 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="relative flex-1 max-w-md">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={memberSearchQuery}
                              onChange={(e) => setMemberSearchQuery(e.target.value)}
                              placeholder="Öğrenci adı, soyadı veya okul numarasıyla ara (#385, Zehra...)"
                              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-white border border-slate-300 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 font-medium text-slate-800 placeholder:text-slate-400 shadow-2xs transition-all"
                            />
                            {memberSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setMemberSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-100 cursor-pointer"
                                title="Aramayı Temizle"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium shrink-0">
                            <span className="font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                              {filteredEnsembleMemberStudents.length} / {ensembleMemberStudents.length} Öğrenci
                            </span>
                            {memberSearchQuery && (
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold border border-blue-200 text-[11px] flex items-center gap-1">
                                <span>"{memberSearchQuery}"</span>
                                <button
                                  type="button"
                                  onClick={() => setMemberSearchQuery('')}
                                  className="hover:text-blue-900 cursor-pointer"
                                  title="Filtreyi kaldır"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Katılmayanlar Arşivi Bilgilendirme Kutusu */}
                      {memberParticipationFilter === 'Hayır' ? (
                        <div className="p-3 bg-rose-50/80 border border-rose-200 rounded-xl flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-rose-900 font-semibold">
                            <Archive className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>
                              <strong>Katılmayanlar Arşivi:</strong> Bu öğrenciler kulübe katılmıyor olarak işaretlenmiştir ve prova/ders yoklama sayfasında gösterilmez. Durumlarını dilediğiniz zaman aşağıdan <strong>"✓ Katılıyor Yap"</strong> butonuna basarak düzeltebilir ve kulübe geri alabilirsiniz.
                            </span>
                          </div>
                        </div>
                      ) : notAttendingCount > 0 ? (
                        <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-xs text-slate-600">
                          <span className="flex items-center gap-1.5">
                            <Archive className="w-3.5 h-3.5 text-slate-400" />
                            <span>Bu kulüpte <strong>{notAttendingCount}</strong> öğrenci "Katılmıyor" olarak işaretlenip arşive alındı (yoklamada gizlidir).</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setMemberParticipationFilter('Hayır')}
                            className="text-xs font-bold text-rose-700 hover:underline cursor-pointer shrink-0"
                          >
                            Arşivi Görüntüle / Düzenle →
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })()}

                {filteredEnsembleMemberStudents.length > 0 ? (
                  <div className="relative bg-white divide-y divide-slate-100 border border-slate-200 rounded-xl shadow-2xs">
                    {filteredEnsembleMemberStudents.map((student) => {
                      const currentParticipation =
                        activeEnsemble.studentParticipation?.[student.id] ||
                        (activeEnsemble.studentRoles?.[student.id] === 'Hayır' ? 'Hayır' : 'Evet');

                      const currentSize = activeEnsemble.studentSizes?.[student.id] || student.uniformSize || '';
                      const currentGender = activeEnsemble.studentGenders?.[student.id] || student.gender || '';

                      // Count student's attendance in this ensemble
                      const history = activeEnsemble.attendanceHistory || [];
                      let attended = 0;
                      let missed = 0;
                      history.forEach((h) => {
                        const status = h.records[student.id];
                        if (status === 'geldi' || status === 'gec') attended++;
                        if (status === 'gelmedi') missed++;
                      });

                      return (
                        <div
                          key={student.id}
                          className="relative p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/80 transition-all hover:z-30"
                        >
                          <div
                            onClick={() => onOpenStudentModal(student)}
                            className="flex items-center gap-3 cursor-pointer group min-w-0"
                          >
                            {/* Öğrenci Fotoğrafı ve Üzerine Gelince Büyüyen Önizleme */}
                            <div className="relative group/photo shrink-0 z-10">
                              <img
                                src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                                alt={student.fullName}
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-2xs group-hover/photo:border-blue-500 group-hover/photo:ring-2 group-hover/photo:ring-blue-400/30 group-hover/photo:scale-105 transition-all duration-150 cursor-zoom-in"
                              />
                              {/* Hover Zoom Popover */}
                              <div className="absolute left-14 top-1/2 -translate-y-1/2 z-50 pointer-events-none opacity-0 invisible group-hover/photo:opacity-100 group-hover/photo:visible transition-all duration-200 scale-90 group-hover/photo:scale-100 origin-left drop-shadow-2xl">
                                <div className="bg-white/95 backdrop-blur-md p-2.5 rounded-2xl shadow-2xl border-2 border-blue-400 ring-4 ring-blue-500/10 w-48">
                                  <div className="relative w-43 h-43 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
                                    <img
                                      src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                                      alt={student.fullName}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="mt-2 text-center">
                                    <p className="text-xs font-black text-slate-900 truncate">{student.fullName}</p>
                                    <p className="text-[10px] text-blue-700 font-mono font-bold mt-0.5">#{student.studentNumber} • {student.grade}</p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-xs font-bold text-blue-700">
                                  #{student.studentNumber}
                                </span>
                                <span className="text-[11px] px-2 py-0.2 rounded-md bg-slate-100 font-semibold text-slate-600">
                                  {student.grade}
                                </span>
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-extrabold ${
                                    currentParticipation === 'Evet'
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                                      : 'bg-rose-50 text-rose-800 border border-rose-300'
                                  }`}
                                >
                                  {currentParticipation === 'Evet' ? '✓ Katılıyor' : '✕ Katılmıyor'}
                                </span>
                                {currentGender && (
                                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                    currentGender === 'Kız'
                                      ? 'bg-pink-50 text-pink-700 border border-pink-200'
                                      : 'bg-sky-50 text-sky-700 border border-sky-200'
                                  }`}>
                                    {currentGender}
                                  </span>
                                )}
                                {currentSize && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded font-black bg-amber-50 text-amber-900 border border-amber-200">
                                    Beden: {currentSize}
                                  </span>
                                )}
                                {history.length > 0 && (
                                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                    missed > 0 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}>
                                    {missed > 0 ? `${missed} Devamsızlık` : 'Eksiksiz Devam'}
                                  </span>
                                )}
                              </div>
                              <h4 className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors truncate">
                                {student.fullName}
                              </h4>
                              {student.instrumentInfo.playsInstrument && (
                                <p className="text-[11px] text-slate-400 truncate">
                                  {student.instrumentInfo.instrumentName} ({student.instrumentInfo.level || 'Orta'})
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Katılım (Evet / Hayır), Cinsiyet, Beden Dropdowns and Remove */}
                          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
                            {/* Katılım Seçenekleri (Evet / Hayır) */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {currentParticipation === 'Hayır' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStudentParticipation(student.id, 'Evet')}
                                  className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                                  title="Bu öğrenciyi arşivden çıkar ve kulübe aktif olarak geri al"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Kulübe Geri Al (Katılıyor Yap)</span>
                                </button>
                              )}
                              <span className="text-[10px] text-slate-500 font-bold">Katılım:</span>
                              <div className="inline-flex rounded-xl p-0.5 bg-slate-100 border border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStudentParticipation(student.id, 'Evet')}
                                  className={`px-2.5 py-1 text-xs font-black rounded-lg transition-all cursor-pointer ${
                                    currentParticipation === 'Evet'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'text-slate-500 hover:text-slate-900'
                                  }`}
                                  title="Koroya / Kulübe Katılıyor"
                                >
                                  ✓ Evet
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStudentParticipation(student.id, 'Hayır')}
                                  className={`px-2.5 py-1 text-xs font-black rounded-lg transition-all cursor-pointer ${
                                    currentParticipation === 'Hayır'
                                      ? 'bg-rose-600 text-white shadow-xs'
                                      : 'text-slate-500 hover:text-slate-900'
                                  }`}
                                  title="Koroya / Kulübe Katılmıyor (Arşive Kaldır)"
                                >
                                  ✕ Hayır
                                </button>
                              </div>
                            </div>

                            {/* Cinsiyet Combobox */}
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500 font-bold">Cinsiyet:</span>
                              <select
                                value={currentGender}
                                onChange={(e) => handleUpdateStudentGender(student.id, e.target.value)}
                                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl border focus:outline-none transition-all cursor-pointer shadow-2xs ${
                                  currentGender === 'Kız'
                                    ? 'bg-pink-50 text-pink-700 border-pink-200 focus:border-pink-500'
                                    : currentGender === 'Erkek'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200 focus:border-sky-500'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 focus:border-blue-500'
                                }`}
                              >
                                <option value="">Seçiniz</option>
                                <option value="Kız">Kız</option>
                                <option value="Erkek">Erkek</option>
                              </select>
                            </div>

                            {/* Beden Combobox */}
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] text-slate-500 font-bold">Beden:</span>
                              <select
                                value={currentSize}
                                onChange={(e) => handleUpdateStudentSize(student.id, e.target.value)}
                                className={`px-2.5 py-1.5 text-xs font-bold rounded-xl border focus:outline-none transition-all cursor-pointer shadow-2xs ${
                                  currentSize
                                    ? 'bg-amber-50 text-amber-900 border-amber-300 focus:border-amber-500 font-black'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 focus:border-blue-500'
                                }`}
                              >
                                <option value="">Seçiniz</option>
                                <option value="XXS">XXS</option>
                                <option value="XS">XS</option>
                                <option value="S">S</option>
                                <option value="M">M</option>
                                <option value="L">L</option>
                                <option value="XL">XL</option>
                              </select>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleStudentInEnsemble(student.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer ml-1"
                              title="Topluluktan Çıkar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-2">
                    <Users className="w-8 h-8 mx-auto text-slate-300" />
                    {memberSearchQuery ? (
                      <div className="space-y-2 max-w-sm mx-auto">
                        <p className="font-semibold text-slate-700">
                          "{memberSearchQuery}" aramasına uygun öğrenci bulunamadı.
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Öğrenci adı, soyadı veya okul numarasıyla tekrar arama yapabilir ya da aramayı temizleyebilirsiniz.
                        </p>
                        <button
                          type="button"
                          onClick={() => setMemberSearchQuery('')}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-colors cursor-pointer"
                        >
                          Aramayı Temizle
                        </button>
                      </div>
                    ) : ensembleMemberStudents.length > 0 ? (
                      <div className="space-y-2">
                        <p className="font-semibold text-slate-600">Seçilen filtre kriterlerine uygun kayıtlı üye bulunamadı.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setMemberGradeFilter('all');
                            setMemberParticipationFilter('all');
                            setMemberSearchQuery('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-colors cursor-pointer"
                        >
                          Tüm Filtreleri Temizle
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-semibold text-slate-600">Bu topluluğa henüz öğrenci atanmadı.</p>
                        <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                          Öğrenci eklemek için "Öğrenci Ekle / Çıkar" butonuna tıklayarak koro veya orkestraya öğrenci dahil edebilirsiniz.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* SUB-TAB 2: ATTENDANCE & PROVA YOKLAMASI */}
            {/* ================================================================= */}
            {activeSubTab === 'attendance' && (
              <div className="space-y-6">
                {/* Attendance Actions Header */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Ders & Prova Yoklama Takibi
                      </h3>
                      <p className="text-xs text-slate-500">
                        Toplulukta ders yaptığınız tarihi seçip yoklama alın, devamsızlıkları takip edin ve PDF dökümü alın
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleOpenAttendanceReportModal('overall', 'all')}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        title="Gelenler ve gelmeyenleri filtreleyerek raporlayın, Excel veya PDF çıktı alın"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Gelen / Gelmeyen Raporu (Excel & PDF)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!activeEnsemble) return;
                          exportAttendanceReportExcel({
                            ensemble: activeEnsemble,
                            students,
                            schoolName,
                            scope: 'overall',
                            filter: 'all'
                          });
                          showToast('✓ Genel yoklama Excel raporu (Gelenler & Gelmeyenler) indirildi.');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Tüm yoklamaları Gelenler ve Gelmeyenler sekmeleriyle Excel (.xlsx) olarak indir"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Excel İndir</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportPdf}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Tüm yoklama çizelgesini resmi PDF belgesi olarak indir"
                      >
                        <Download className="w-3.5 h-3.5 text-indigo-600" />
                        <span>PDF Çıktısı</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShareAttendanceWhatsApp()}
                        className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Yoklama özetini WhatsApp ile velilere veya gruba gönder"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>WhatsApp ile Paylaş</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setBulkWhatsAppConfig({
                            isOpen: true,
                            title: `${activeEnsemble.name} - Toplu WhatsApp Mesajı Gönder`,
                            initialTemplate: 'rehearsal_reminder',
                            filter: 'all'
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                        title="Tüm velilere veya öğrencilere toplu WhatsApp mesajı gönder"
                      >
                        <Send className="w-3.5 h-3.5 text-teal-600" />
                        <span>Toplu Mesaj Gönder</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenAttendanceModal}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Yeni Yoklama Al (Ders Tarihi Ekle)</span>
                      </button>
                    </div>
                  </div>

                  {/* Summary Metric Chips */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <span className="text-[11px] text-slate-400 font-semibold block">Toplam Yapılan Ders</span>
                      <span className="text-lg font-bold text-slate-800">{attendanceStats.totalSessions} Prova</span>
                    </div>

                    <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-center">
                      <span className="text-[11px] text-emerald-700 font-semibold block">Ortalama Devam Oranı</span>
                      <span className="text-lg font-extrabold text-emerald-800">%{attendanceStats.averageRate}</span>
                    </div>

                    <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200 text-center">
                      <span className="text-[11px] text-blue-700 font-semibold block">Topluluk Üye Sayısı</span>
                      <span className="text-lg font-bold text-blue-900">{ensembleMemberStudents.length} Öğrenci</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <span className="text-[11px] text-slate-400 font-semibold block">Düzenli Prova Zamanı</span>
                      <span className="text-xs font-bold text-slate-700 block mt-1">{activeEnsemble.rehearsalDay}</span>
                    </div>
                  </div>
                </div>

                {/* Past Attendance History List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    Geçmiş Ders & Prova Yoklama Kayıtları ({activeEnsemble.attendanceHistory?.length || 0})
                  </h4>

                  {activeEnsemble.attendanceHistory && activeEnsemble.attendanceHistory.length > 0 ? (
                    <div className="space-y-3">
                      {activeEnsemble.attendanceHistory.map((record) => {
                        const entries = Object.entries(record.records);
                        const presentCount = entries.filter(([_, st]) => st === 'geldi' || st === 'gec').length;
                        const absentCount = entries.filter(([_, st]) => st === 'gelmedi').length;
                        const excusedCount = entries.filter(([_, st]) => st === 'izinli' || st === 'raporlu').length;

                        const currentCardFilter = cardFilterMap[record.id] || 'all';

                        // Filter student entries according to selected card tab
                        const filteredEntries = entries.filter(([_, st]) => {
                          if (currentCardFilter === 'present') return st === 'geldi' || st === 'gec';
                          if (currentCardFilter === 'absent') return st === 'gelmedi';
                          if (currentCardFilter === 'excused') return st === 'izinli' || st === 'raporlu';
                          return true;
                        });

                        const isImageAttachment = Boolean(
                          record.attachmentUrl && (
                            record.attachmentType === 'image' ||
                            record.attachmentUrl.startsWith('data:image') ||
                            /\.(png|jpe?g|webp|gif)$/i.test(record.attachmentName || '')
                          )
                        );

                        return (
                          <div
                            key={record.id}
                            className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4 hover:border-slate-300 transition-all"
                          >
                            {/* Card Header & Global Actions */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-blue-600" />
                                    {record.date}
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {presentCount} Geldi
                                  </span>
                                  {absentCount > 0 && (
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                      {absentCount} Gelmedi
                                    </span>
                                  )}
                                  {excusedCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                      {excusedCount} İzinli
                                    </span>
                                  )}
                                </div>
                                <h5 className="text-xs font-bold text-slate-700">
                                  Çalışılan Konu: <span className="font-semibold text-slate-600">{record.topic || 'Genel Prova'}</span>
                                </h5>
                              </div>

                              {/* Card Action Buttons (Düzenle, WhatsApp, Toplu Mesaj, Mail, Kopyala, Sil) */}
                              <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenAttendanceReportModal(record.id, currentCardFilter)}
                                  className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Bu tarihin gelenler ve gelmeyenler raporunu aç (Excel / PDF)"
                                >
                                  <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
                                  <span className="hidden sm:inline">Raporla</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleEditAttendanceRecord(record)}
                                  className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
                                  title="Bu yoklamayı tekrar düzenle; gelen, gelmeyen ve notları güncelle"
                                >
                                  <Edit className="w-3.5 h-3.5 text-amber-700" />
                                  <span>Düzenle</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleShareAttendanceWhatsApp(record, 'all')}
                                  className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Tüm yoklama raporunu WhatsApp ile gönder"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="hidden sm:inline">WhatsApp</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setBulkWhatsAppConfig({
                                      isOpen: true,
                                      title: `${activeEnsemble.name} (${record.date}) - Toplu WhatsApp Mesajı`,
                                      initialTemplate: 'attendance_all',
                                      record,
                                      filter: 'all'
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Bu yoklamadaki velilere toplu WhatsApp mesajı gönder"
                                >
                                  <Send className="w-3.5 h-3.5 text-teal-600" />
                                  <span className="hidden sm:inline">Toplu Mesaj</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleShareAttendanceEmail(record, 'all')}
                                  className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Bu provanın yoklama raporunu mail at"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Mail</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleCopyAttendanceText(record, 'all')}
                                  className="p-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                                  title="Tüm yoklama raporunu panoya kopyala"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteAttendanceRecord(record.id)}
                                  className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                  title="Bu yoklama kaydını sil"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Student Listing with Filter Tabs and Targeted Send Actions */}
                            <div className="space-y-2.5">
                              {/* Filter Tabs & Quick List Share */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                                <div className="flex items-center gap-1 overflow-x-auto text-[11px]">
                                  <button
                                    type="button"
                                    onClick={() => setCardFilterMap((prev) => ({ ...prev, [record.id]: 'all' }))}
                                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                                      currentCardFilter === 'all'
                                        ? 'bg-slate-800 text-white shadow-2xs'
                                        : 'text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    Tümü ({entries.length})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCardFilterMap((prev) => ({ ...prev, [record.id]: 'present' }))}
                                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                                      currentCardFilter === 'present'
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'text-emerald-700 hover:bg-emerald-100'
                                    }`}
                                  >
                                    ✓ Gelenler ({presentCount})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCardFilterMap((prev) => ({ ...prev, [record.id]: 'absent' }))}
                                    className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                                      currentCardFilter === 'absent'
                                        ? 'bg-rose-600 text-white shadow-2xs'
                                        : 'text-rose-700 hover:bg-rose-100'
                                    }`}
                                  >
                                    ✗ Gelmeyenler ({absentCount})
                                  </button>
                                  {excusedCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => setCardFilterMap((prev) => ({ ...prev, [record.id]: 'excused' }))}
                                      className={`px-2.5 py-1 rounded-lg font-bold transition-colors shrink-0 cursor-pointer ${
                                        currentCardFilter === 'excused'
                                          ? 'bg-amber-600 text-white shadow-2xs'
                                          : 'text-amber-700 hover:bg-amber-100'
                                      }`}
                                    >
                                      İzinliler ({excusedCount})
                                    </button>
                                  )}
                                </div>

                                {/* Targeted share action for current list filter */}
                                <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                                  {presentCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => handleShareAttendanceWhatsApp(record, 'present')}
                                      className="px-2 py-0.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                      title="Yalnızca gelen öğrencilerin listesini WhatsApp ile paylaş"
                                    >
                                      <Send className="w-3 h-3 text-emerald-700" />
                                      <span>Gelenleri İlet</span>
                                    </button>
                                  )}

                                  {absentCount > 0 && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleShareAttendanceWhatsApp(record, 'absent')}
                                        className="px-2 py-0.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-900 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                        title="Yalnızca gelmeyen öğrencilerin devamsızlık listesini WhatsApp ile paylaş"
                                      >
                                        <AlertTriangle className="w-3 h-3 text-rose-700" />
                                        <span>Gelmeyenleri İlet</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setBulkWhatsAppConfig({
                                            isOpen: true,
                                            title: `${activeEnsemble.name} (${record.date}) - Devamsız Velilere Toplu Mesaj`,
                                            initialTemplate: 'attendance_absent',
                                            record,
                                            filter: 'absent'
                                          })
                                        }
                                        className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                        title="Gelmeyen öğrencilerin velilerine tek tek veya sıralı devamsızlık bildirimi gönder"
                                      >
                                        <Send className="w-3 h-3 text-white" />
                                        <span>Gelmeyenlere Toplu Mesaj</span>
                                      </button>
                                    </>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      exportAttendanceReportExcel({
                                        ensemble: activeEnsemble,
                                        students,
                                        schoolName,
                                        scope: record.id,
                                        filter: currentCardFilter
                                      });
                                      showToast(`✓ ${record.date} tarihli yoklama Excel dosyası indirildi.`);
                                    }}
                                    className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                    title="Seçili filtreye göre (Tümü / Gelenler / Gelmeyenler) Excel çıktısı al"
                                  >
                                    <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                                    <span>Excel</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      exportAttendanceReportPdf({
                                        ensemble: activeEnsemble,
                                        students,
                                        schoolName,
                                        scope: record.id,
                                        filter: currentCardFilter
                                      });
                                      showToast(`✓ ${record.date} tarihli yoklama PDF raporu indirildi.`);
                                    }}
                                    className="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                    title="Seçili filtreye göre (Tümü / Gelenler / Gelmeyenler) PDF çıktısı al"
                                  >
                                    <FileText className="w-3 h-3 text-indigo-600" />
                                    <span>PDF</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyAttendanceText(record, currentCardFilter === 'present' ? 'present' : currentCardFilter === 'absent' ? 'absent' : 'all')}
                                    className="p-1 rounded-lg bg-white hover:bg-slate-200 text-slate-600 border border-slate-200 text-[10px] font-bold transition-colors cursor-pointer"
                                    title="Bu listenin metnini kopyala"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>

                                  {filteredEntries.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const firstId = filteredEntries[0]?.[0];
                                        const std = students.find((s) => s.id === firstId);
                                        if (std) handleOpenIndividualWhatsApp(std, record);
                                      }}
                                      className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                      title="Öğrencilere bireysel WhatsApp bilgilendirmesi gönder"
                                    >
                                      <MessageCircle className="w-3 h-3 text-white" />
                                      <span>Bireysel WhatsApp</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Student Cards Grid */}
                              {filteredEntries.length === 0 ? (
                                <div className="p-3 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                                  Bu filtreye uygun öğrenci bulunmuyor.
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                  {filteredEntries.map(([stdId, st]) => {
                                    const std = students.find((s) => s.id === stdId);
                                    const isPresent = st === 'geldi' || st === 'gec';
                                    const isAbsent = st === 'gelmedi';
                                    const isExcused = st === 'izinli' || st === 'raporlu';

                                    return (
                                      <div
                                        key={stdId}
                                        className={`relative p-2 rounded-xl border flex items-center justify-between gap-2 transition-all hover:z-30 ${
                                          isPresent
                                            ? 'bg-emerald-50/50 border-emerald-200/80 text-emerald-950'
                                            : isAbsent
                                            ? 'bg-rose-50/50 border-rose-200/80 text-rose-950'
                                            : isExcused
                                            ? 'bg-amber-50/50 border-amber-200/80 text-amber-950'
                                            : 'bg-slate-50 border-slate-200 text-slate-800'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <div className="relative group/photo shrink-0 z-10">
                                            <img
                                              src={std?.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                                              alt={std?.fullName || 'Öğrenci'}
                                              className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 group-hover/photo:scale-110 group-hover/photo:border-blue-500 transition-all cursor-zoom-in"
                                            />
                                            {/* Hover Zoom Popover */}
                                            <div className="absolute left-10 top-1/2 -translate-y-1/2 z-50 pointer-events-none opacity-0 invisible group-hover/photo:opacity-100 group-hover/photo:visible transition-all duration-200 scale-90 group-hover/photo:scale-100 origin-left drop-shadow-xl">
                                              <div className="bg-white/95 backdrop-blur-md p-2 rounded-xl shadow-xl border-2 border-blue-400 ring-2 ring-blue-500/10 w-36">
                                                <div className="w-32 h-32 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
                                                  <img
                                                    src={std?.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                                                    alt={std?.fullName || 'Öğrenci'}
                                                    className="w-full h-full object-cover"
                                                  />
                                                </div>
                                                <div className="mt-1.5 text-center">
                                                  <p className="text-[11px] font-black text-slate-900 truncate">{std?.fullName}</p>
                                                  <p className="text-[9px] text-blue-700 font-mono font-bold mt-0.5">#{std?.studentNumber} • {std?.grade}</p>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-xs font-bold truncate">
                                              {std?.fullName || 'Öğrenci'}
                                            </p>
                                            <p className="text-[10px] text-slate-500 truncate">
                                              {std?.studentNumber ? `#${std.studentNumber} • ` : ''}{std?.grade || 'Üye'}
                                            </p>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <span
                                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-2xs ${
                                              st === 'geldi'
                                                ? 'bg-emerald-600 text-white'
                                                : st === 'gec'
                                                ? 'bg-purple-600 text-white'
                                                : st === 'gelmedi'
                                                ? 'bg-rose-600 text-white'
                                                : st === 'raporlu'
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-amber-600 text-white'
                                            }`}
                                          >
                                            {st === 'geldi' ? 'Geldi' : st === 'gec' ? 'Geç' : st === 'gelmedi' ? 'Gelmedi' : st === 'raporlu' ? 'Rapor' : 'İzinli'}
                                          </span>

                                          {std && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenIndividualWhatsApp(std, record);
                                              }}
                                              className="p-1 sm:px-1.5 sm:py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 shadow-2xs transition-all cursor-pointer active:scale-95"
                                              title={`${std.fullName} için veliye/öğrenciye bireysel WhatsApp bilgilendirmesi gönder`}
                                            >
                                              <MessageCircle className="w-3 h-3 text-white" />
                                              <span className="hidden xl:inline text-[9px]">WhatsApp</span>
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Rehearsal Sheet Music & Photo Attachment Section (Clean, Organized Preview & Actions) */}
                            {record.attachmentUrl && (
                              <div className="p-3 bg-gradient-to-r from-indigo-50/90 to-purple-50/90 border border-indigo-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                                <div className="flex items-center gap-3 min-w-0">
                                  {/* High-fidelity Thumbnail or PDF badge */}
                                  {isImageAttachment ? (
                                    <div
                                      onClick={() =>
                                        setPreviewFile({
                                          title: record.songTitle || record.topic || 'Nota Görseli',
                                          url: record.attachmentUrl!,
                                          type: 'image'
                                        })
                                      }
                                      className="relative w-14 h-14 rounded-xl overflow-hidden border border-indigo-300 shadow-2xs shrink-0 cursor-pointer group hover:opacity-90 transition-opacity"
                                      title="Fotoğrafı tam boyutta büyüt"
                                    >
                                      <img
                                        src={record.attachmentUrl}
                                        alt={record.songTitle || 'Nota'}
                                        className="w-full h-full object-cover"
                                      />
                                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                        <Eye className="w-4 h-4" />
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="w-14 h-14 rounded-xl bg-indigo-100 border border-indigo-300 text-indigo-700 flex flex-col items-center justify-center shrink-0">
                                      <FileText className="w-5 h-5" />
                                      <span className="text-[9px] font-black uppercase mt-0.5">PDF</span>
                                    </div>
                                  )}

                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-xs font-black text-indigo-950 truncate">
                                        {record.songTitle || record.topic || 'Çalışılan Şarkı Notası'}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-white text-[10px] font-bold text-indigo-700 border border-indigo-200">
                                        {isImageAttachment ? 'Nota Fotoğrafı' : 'PDF Belgesi'}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-indigo-700 truncate mt-0.5">
                                      Dosya: {record.attachmentName || 'Ekli Nota Dosyası'}
                                    </p>
                                  </div>
                                </div>

                                {/* Clean, Grouped Responsive Toolbar (No Layout Clutter) */}
                                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewFile({
                                        title: record.songTitle || record.topic || 'Nota Partisyonu',
                                        url: record.attachmentUrl!,
                                        type: isImageAttachment ? 'image' : 'pdf'
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                    title="Tam ekran görüntüle"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Görüntüle</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePrintSheetMusic({
                                        title: record.songTitle || record.topic || 'Nota Partisyonu',
                                        url: record.attachmentUrl!,
                                        type: isImageAttachment ? 'image' : 'pdf',
                                        name: record.attachmentName
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                    title="Yazdır"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-slate-600" />
                                    <span className="hidden sm:inline">Yazdır</span>
                                  </button>

                                  <a
                                    href={record.attachmentUrl}
                                    download={record.attachmentName || `${record.songTitle || 'ödev_belgesi'}.${isImageAttachment ? 'jpg' : 'pdf'}`}
                                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                    title="Cihaza İndir"
                                  >
                                    <Download className="w-3.5 h-3.5 text-slate-600" />
                                    <span className="hidden sm:inline">İndir</span>
                                  </a>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenShareModal(
                                        {
                                          title: record.songTitle || record.topic || 'Çalışılan Eser Notası',
                                          url: record.attachmentUrl!,
                                          type: isImageAttachment ? 'image' : 'pdf',
                                          name: record.attachmentName,
                                          dateWorked: record.date
                                        },
                                        'toplu'
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                                    title="Notayı tüm velilere WhatsApp veya Mail ile ilet"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                    <span>Toplu Gönder</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenShareModal(
                                        {
                                          title: record.songTitle || record.topic || 'Çalışılan Eser Notası',
                                          url: record.attachmentUrl!,
                                          type: isImageAttachment ? 'image' : 'pdf',
                                          name: record.attachmentName,
                                          dateWorked: record.date
                                        },
                                        'bireysel'
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                                    title="Öğrenciye özel mesajla gönder"
                                  >
                                    <User className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Bireysel</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {record.generalNote && (
                              <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                <strong>Eğitmen Notu:</strong> {record.generalNote}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-2">
                      <CheckCircle2 className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="font-semibold text-slate-600">Henüz kayıtlı ders yoklaması bulunmuyor.</p>
                      <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                        Yukarıdaki "Yeni Yoklama Al" butonuna tıklayarak yaptığınız provaların tarihini ve katılan/katılmayan öğrencileri kaydedebilirsiniz.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* SUB-TAB 3: REPERTOIRE & PARTISYONLAR (Tarih ve PDF / JPEG eklemeli) */}
            {/* ================================================================= */}
            {activeSubTab === 'repertoire' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <Music className="w-4 h-4 text-indigo-600" />
                        Çalışılan Repertuvar ve Şarkılar
                      </h3>
                      <p className="text-xs text-slate-500">
                        Çalışılan şarkıların başlama tarihini girin, PDF veya JPEG/PNG partisyon notalarını yükleyin
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddRepertoireModal(true)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Yeni Şarkı & Nota Dosyası Ekle</span>
                    </button>
                  </div>

                  {/* Repertoire Works Grid */}
                  {activeEnsemble.repertoireWorks && activeEnsemble.repertoireWorks.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      {activeEnsemble.repertoireWorks.map((work) => (
                        <div
                          key={work.id}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-indigo-300 hover:shadow-xs transition-all space-y-2.5 relative group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-slate-800 leading-snug">
                                {work.title}
                              </h4>
                              {work.composer && (
                                <p className="text-xs text-indigo-700 font-semibold mt-0.5">
                                  Besteci / Aranjman: {work.composer}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDeleteRepertoireItem(work.id, work.title)}
                              className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Bu eseri kaldır"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                            {work.dateWorked && (
                              <span className="flex items-center gap-1 font-medium">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                {work.dateWorked}
                              </span>
                            )}
                          </div>

                          {work.notes && (
                            <p className="text-[11px] text-slate-600 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">
                              {work.notes}
                            </p>
                          )}

                          {/* Attached Note File Badge & Actions */}
                          {work.attachmentUrl ? (
                            <div className="pt-2 border-t border-slate-200/60 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-indigo-700 flex items-center gap-1.5 truncate">
                                  <FileText className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{work.attachmentName || `${work.title} Notası`}</span>
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-[10px] font-bold text-indigo-700 shrink-0">
                                  {work.attachmentType === 'pdf' ? 'PDF' : 'Görsel'}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewFile({
                                      title: work.title,
                                      url: work.attachmentUrl!,
                                      type: work.attachmentType || 'pdf'
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Notayı Ekranda İncele"
                                >
                                  <Eye className="w-3 h-3" /> Görüntüle
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePrintSheetMusic({
                                      title: work.title,
                                      composer: work.composer,
                                      url: work.attachmentUrl!,
                                      type: work.attachmentType || 'pdf',
                                      name: work.attachmentName
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Notayı Yazdır"
                                >
                                  <Printer className="w-3 h-3 text-slate-600" /> Yazdır
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenShareModal(
                                      {
                                        title: work.title,
                                        composer: work.composer,
                                        url: work.attachmentUrl!,
                                        type: work.attachmentType || 'pdf',
                                        name: work.attachmentName,
                                        dateWorked: work.dateWorked
                                      },
                                      'toplu'
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                  title="Öğrencilere WhatsApp veya Mail ile Gönder"
                                >
                                  <Share2 className="w-3 h-3" /> Gönder (WhatsApp / Mail)
                                </button>

                                <a
                                  href={work.attachmentUrl}
                                  download={work.attachmentName || `${work.title}_nota.pdf`}
                                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                  title="Dosyayı İndir"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-1 border-t border-slate-200/40 text-[10px] text-slate-400">
                              Nota belgesi eklenmemiş
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Fallback to simple legacy repertoire list if any */
                    <div className="space-y-3">
                      {activeEnsemble.repertoire && activeEnsemble.repertoire.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {activeEnsemble.repertoire.map((song, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold flex items-center gap-2 border border-slate-200"
                            >
                              <span>{song}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const updatedRep = [...activeEnsemble.repertoire];
                                  updatedRep.splice(idx, 1);
                                  onSaveEnsemble({
                                    ...activeEnsemble,
                                    repertoire: updatedRep
                                  });
                                }}
                                className="text-slate-400 hover:text-rose-600"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-2">
                          <Music className="w-8 h-8 mx-auto text-slate-300" />
                          <p className="font-semibold text-slate-600">Repertuvarda henüz şarkı bulunmuyor.</p>
                          <p className="text-[11px] text-slate-400">
                            "Yeni Şarkı & Nota Dosyası Ekle" butonuna basarak şarkı adı, çalışma tarihi ve PDF/JPEG notalar ekleyebilirsiniz.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL: TAKE / EDIT ATTENDANCE (Ders & Prova Yoklama Al & Düzenle) */}
      {/* ===================================================================== */}
      {showTakeAttendanceModal && activeEnsemble && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${editingAttendanceRecordId ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                  {editingAttendanceRecordId ? <Edit className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold">
                      {editingAttendanceRecordId ? 'Ders & Prova Yoklamasını Düzenle' : 'Ders & Prova Yoklaması Al'}
                    </h3>
                    {editingAttendanceRecordId && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/30">
                        Düzenleme Modu
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300">{activeEnsemble.name} • {ensembleMemberStudents.length} Kayıtlı Öğrenci</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowTakeAttendanceModal(false);
                  setEditingAttendanceRecordId(null);
                }}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSaveAttendance} className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ders / Prova Tarihi *
                    </label>
                    <input
                      type="date"
                      required
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Çalışılan Konu / Eserler
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 23 Nisan Şarkıları ve Solfej Egzersizi"
                      value={attendanceTopic}
                      onChange={(e) => setAttendanceTopic(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Eğitmen Notu / Genel Gözlem (İsteğe Bağlı)
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Koro vokal tınıları çok iyiydi, alto grubu bir sonraki derste erken gelecek."
                    value={attendanceGeneralNote}
                    onChange={(e) => setAttendanceGeneralNote(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>

                {/* Sheet Music & Photo Attachment (PDF, PNG, JPEG, Camera) */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-indigo-600" />
                      Çalışılan Şarkının Notası / Yoklama Fotoğrafı (PDF, JPEG, PNG)
                    </label>
                    <span className="text-[10px] text-slate-400 font-medium">İsteğe Bağlı</span>
                  </div>

                  {attendanceAttachment ? (
                    <div className="flex items-center justify-between p-3 bg-indigo-50/70 rounded-2xl border border-indigo-200 gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {attendanceAttachment.type === 'image' || attendanceAttachment.url.startsWith('data:image') ? (
                          <img
                            src={attendanceAttachment.url}
                            alt="Nota / Yoklama Fotoğrafı"
                            className="w-14 h-14 rounded-xl object-cover border border-indigo-200 shrink-0 shadow-2xs"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0">
                            <FileText className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-indigo-950 truncate">
                            {attendanceAttachment.name}
                          </p>
                          <span className="text-[10px] font-semibold text-indigo-600">
                            {attendanceAttachment.type === 'pdf' ? 'PDF Belgesi' : 'Nota / Yoklama Fotoğrafı'}
                          </span>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">
                            {attendanceAttachment.songTitle || attendanceTopic || 'Ekli Belge'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewFile({
                              title: attendanceAttachment.songTitle || attendanceAttachment.name,
                              url: attendanceAttachment.url,
                              type: attendanceAttachment.type
                            })
                          }
                          className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" /> Büyüt
                        </button>
                        <button
                          type="button"
                          onClick={() => attendanceFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                          title="Farklı bir fotoğraf veya PDF seç"
                        >
                          <Upload className="w-3.5 h-3.5 text-indigo-600" /> Değiştir
                        </button>
                        <button
                          type="button"
                          onClick={() => setAttendanceAttachment(null)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer transition-colors border border-transparent hover:border-rose-200"
                          title="Notayı Kaldır"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        ref={attendanceFileInputRef}
                        accept=".pdf,image/png,image/jpeg,image/jpg"
                        onChange={handleAttendanceFileUpload}
                        className="hidden"
                      />
                      <input
                        type="file"
                        ref={attendanceCameraInputRef}
                        accept="image/*"
                        capture="environment"
                        onChange={handleAttendanceFileUpload}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => attendanceFileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      >
                        <Upload className="w-3.5 h-3.5 text-indigo-600" />
                        <span>PDF / Görsel Fotoğraf Yükle</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => attendanceCameraInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Kameradan Çek</span>
                      </button>
                    </div>
                  )}
                  <p className="text-[10px] text-slate-400 mt-1">
                    Eklediğiniz fotoğraf veya nota yoklamaya kaydedilir; veli ve öğrencilere tek tıkla iletilebilir.
                  </p>
                </div>
              </div>

              {/* Student Attendance Controls Header & Search */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-600" />
                      Yoklama Listesi ({activeAttendingEnsembleStudents.length} Aktif Üye)
                    </span>
                    {attendanceStudentSearchQuery.trim() && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                        {searchedEnsembleAttendanceStudents.length} arama sonucu
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleMarkAllGeldi}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Tümünü Geldi Yap
                    </button>
                    <button
                      type="button"
                      onClick={handleMarkAllGelmedi}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>✗</span> Tümünü Gelmedi Yap
                    </button>
                    <button
                      type="button"
                      onClick={handleResetRehearsalAttendance}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span>↺</span> Temizle
                    </button>
                  </div>
                </div>

                {/* Status Filter Tabs (Gelenler, Gelmeyenler, İzinliler) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setAttendanceStatusFilter('all')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                      attendanceStatusFilter === 'all'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Tümü ({activeAttendingEnsembleStudents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatusFilter('geldi')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                      attendanceStatusFilter === 'geldi'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
                    }`}
                  >
                    ✓ Gelenler ({activeAttendingEnsembleStudents.filter((s) => attendanceRecords[s.id] === 'geldi' || attendanceRecords[s.id] === 'gec').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatusFilter('gelmedi')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                      attendanceStatusFilter === 'gelmedi'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
                    }`}
                  >
                    ✗ Gelmeyenler ({activeAttendingEnsembleStudents.filter((s) => attendanceRecords[s.id] === 'gelmedi').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatusFilter('izinli')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                      attendanceStatusFilter === 'izinli'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-white text-amber-700 hover:bg-amber-50 border border-amber-200'
                    }`}
                  >
                    İzinli/Rapor ({activeAttendingEnsembleStudents.filter((s) => attendanceRecords[s.id] === 'izinli' || attendanceRecords[s.id] === 'raporlu').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceStatusFilter('unmarked')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 cursor-pointer ${
                      attendanceStatusFilter === 'unmarked'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-indigo-700 hover:bg-indigo-50 border border-indigo-200'
                    }`}
                  >
                    Seçilmemiş ({activeAttendingEnsembleStudents.filter((s) => !attendanceRecords[s.id]).length})
                  </button>
                </div>

                {/* Öğrenci İsim ve Numara Arama Girişi */}
                <div className="relative w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={attendanceStudentSearchQuery}
                    onChange={(e) => setAttendanceStudentSearchQuery(e.target.value)}
                    placeholder="Öğrencinin adı, soyadı veya okul numarası ile ara (#102, Zeynep)..."
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all shadow-2xs"
                  />
                  {attendanceStudentSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setAttendanceStudentSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 text-xs font-bold"
                      title="Aramayı Temizle"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Student Attendance List */}
              <div className="divide-y divide-slate-200 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                {searchedEnsembleAttendanceStudents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                    <p>
                      {attendanceStudentSearchQuery.trim()
                        ? `"${attendanceStudentSearchQuery}" aramasına uygun öğrenci bulunamadı.`
                        : `Bu filtrede listelenecek öğrenci bulunmuyor.`}
                    </p>
                    {(attendanceStudentSearchQuery.trim() || attendanceStatusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttendanceStudentSearchQuery('');
                          setAttendanceStatusFilter('all');
                        }}
                        className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer text-xs"
                      >
                        Filtreyi Temizle
                      </button>
                    )}
                  </div>
                ) : (
                  searchedEnsembleAttendanceStudents.map((student) => {
                    const currentStatus = attendanceRecords[student.id];

                    const handleToggle = (status: AttendanceStatus) => {
                      const next = { ...attendanceRecords };
                      if (next[student.id] === status) {
                        delete next[student.id];
                      } else {
                        next[student.id] = status;
                      }
                      setAttendanceRecords(next);
                    };

                    return (
                      <div
                        key={student.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                            alt={student.fullName}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {student.fullName}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              #{student.studentNumber} • {student.grade} • {activeEnsemble.studentRoles?.[student.id] || 'Üye'}
                            </p>
                            {student.assignedEnsembleIds && student.assignedEnsembleIds.length > 1 && (
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="text-[9px] text-slate-400 font-medium">Diğer Kulüpleri:</span>
                                {student.assignedEnsembleIds
                                  .filter((id) => id !== activeEnsemble.id)
                                  .map((id) => {
                                    const otherEns = ensembles.find((e) => e.id === id);
                                    const otherName = otherEns?.name || (id === 'ens-koro' ? 'Okul Korosu' : id === 'ens-orkestra' ? 'Çoksesli Orkestra' : id === 'ens-keman' ? 'Keman Grubu' : id === 'ens-gitar' ? 'Gitar Topluluğu' : id === 'ens-davul' ? 'Ritm Grubu' : id);
                                    return (
                                      <span key={id} className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                        {otherName}
                                      </span>
                                    );
                                  })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Status Toggle Buttons */}
                        <div className="flex items-center gap-1 self-end sm:self-auto shrink-0">
                          {!currentStatus && (
                            <span className="text-[10px] text-slate-400 font-semibold px-2 py-0.5 rounded-md bg-slate-100 mr-1 hidden sm:inline">
                              Seçilmedi
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggle('geldi')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              currentStatus === 'geldi'
                                ? 'bg-emerald-600 text-white shadow-2xs font-extrabold ring-1 ring-emerald-700'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title="Katıldı (Tekrar tıklandığında seçimi kaldırır)"
                          >
                            ✓ Geldi
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggle('gelmedi')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              currentStatus === 'gelmedi'
                                ? 'bg-rose-600 text-white shadow-2xs font-extrabold ring-1 ring-rose-700'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title="Katılmadı (Tekrar tıklandığında seçimi kaldırır)"
                          >
                            ✗ Gelmedi
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggle('izinli')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              currentStatus === 'izinli'
                                ? 'bg-amber-500 text-white shadow-2xs font-extrabold ring-1 ring-amber-600'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title="İzinli (Tekrar tıklandığında seçimi kaldırır)"
                          >
                            İzinli
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggle('raporlu')}
                            className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              currentStatus === 'raporlu'
                                ? 'bg-blue-600 text-white shadow-2xs font-extrabold ring-1 ring-blue-700'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title="Raporlu (Tekrar tıklandığında seçimi kaldırır)"
                          >
                            Rapor
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggle('gec')}
                            className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              currentStatus === 'gec'
                                ? 'bg-purple-600 text-white shadow-2xs font-extrabold ring-1 ring-purple-700'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title="Geç Kaldı (Tekrar tıklandığında seçimi kaldırır)"
                          >
                            Geç
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowTakeAttendanceModal(false);
                    setEditingAttendanceRecordId(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 transition-all active:scale-95 cursor-pointer"
                >
                  {editingAttendanceRecordId ? 'Değişiklikleri Güncelle & Kaydet' : 'Yoklamayı Kaydet & Tamamla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: ADD REPERTOIRE ITEM WITH DATE & PDF/JPEG */}
      {/* ===================================================================== */}
      {showAddRepertoireModal && activeEnsemble && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Music className="w-5 h-5 text-indigo-600" />
                Yeni Eser / Şarkı & Nota Dosyası Ekle
              </h3>
              <button
                onClick={() => setShowAddRepertoireModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRepertoireItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Şarkı / Eser / Partisyon Adı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Vivaldi Dört Mevsim - İlkbahar, Gençlik Marşı..."
                  value={newRepTitle}
                  onChange={(e) => setNewRepTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Besteci / Düzenleme
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Antonio Vivaldi"
                    value={newRepComposer}
                    onChange={(e) => setNewRepComposer(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Çalışılma Tarihi
                  </label>
                  <input
                    type="date"
                    value={newRepDate}
                    onChange={(e) => setNewRepDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* File Attachment: PDF or Image */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Nota / Partisyon Dosyası (PDF, JPEG, PNG)
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center bg-slate-50 hover:bg-slate-100/70 transition-colors relative cursor-pointer">
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/jpg"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div className="space-y-1">
                    <Upload className="w-6 h-6 mx-auto text-indigo-600" />
                    {newRepAttachment ? (
                      <div className="text-xs font-bold text-emerald-700 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> {newRepAttachment.name} ({newRepAttachment.type.toUpperCase()})
                      </div>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-slate-700">
                          Dosyayı buraya sürükleyin veya tıklayıp seçin
                        </p>
                        <p className="text-[11px] text-slate-400">PDF, PNG veya JPEG kabul edilir</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Çalışma & Prova Notları
                </label>
                <textarea
                  rows={2}
                  placeholder="Örn: Soprano 2. ölçüde staccato, allegro tempo..."
                  value={newRepNotes}
                  onChange={(e) => setNewRepNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddRepertoireModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  Eseri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: FILE PREVIEW (PDF / IMAGE) */}
      {/* ===================================================================== */}
      {previewFile && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" /> {previewFile.title}
                </h3>
                <span className="text-[11px] text-slate-400">Nota Önizleme Modülü</span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewFile.url}
                  download={`${previewFile.title}_nota.${previewFile.type === 'pdf' ? 'pdf' : 'png'}`}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> İndir
                </a>
                <button
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-100 min-h-[400px]">
              {previewFile.type === 'image' ? (
                <img
                  src={previewFile.url}
                  alt={previewFile.title}
                  className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-lg border border-slate-200"
                />
              ) : (
                <iframe
                  src={previewFile.url}
                  title={previewFile.title}
                  className="w-full h-[75vh] rounded-xl border border-slate-300 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* EDIT / CREATE ENSEMBLE MODAL */}
      {/* ===================================================================== */}
      {isEditingEnsemble && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800">
                {editingEnsembleData.name ? 'Topluluk Bilgilerini Düzenle' : 'Yeni Müzik Topluluğu'}
              </h3>
              <button onClick={() => setIsEditingEnsemble(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEnsembleForm} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topluluk Adı *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Okul Çoksesli Gençlik Korosu"
                  value={editingEnsembleData.name || ''}
                  onChange={(e) => setEditingEnsembleData({ ...editingEnsembleData, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Topluluk Türü</label>
                  <select
                    value={editingEnsembleData.type || 'koro'}
                    onChange={(e) =>
                      setEditingEnsembleData({
                        ...editingEnsembleData,
                        type: e.target.value as Ensemble['type']
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="koro">Koro Topluluğu</option>
                    <option value="keman">Keman & Yaylı Çalgılar</option>
                    <option value="davul_ritm">Bateri & Perküsyon Ritm</option>
                    <option value="gitar">Klasik & Akustik Gitar</option>
                    <option value="orkestra">Büyük Okul Orkestrası</option>
                    <option value="bando">Okul Bandosu & Trampet</option>
                    <option value="muzik_kulubu">Müzik Kulübü</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prova Günü</label>
                  <select
                    value={editingEnsembleData.rehearsalDay || 'Çarşamba'}
                    onChange={(e) =>
                      setEditingEnsembleData({ ...editingEnsembleData, rehearsalDay: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="Pazartesi">Pazartesi</option>
                    <option value="Salı">Salı</option>
                    <option value="Çarşamba">Çarşamba</option>
                    <option value="Perşembe">Perşembe</option>
                    <option value="Cuma">Cuma</option>
                    <option value="Cumartesi">Cumartesi</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prova Saati</label>
                  <input
                    type="text"
                    placeholder="15:30 - 17:00"
                    value={editingEnsembleData.rehearsalTime || ''}
                    onChange={(e) =>
                      setEditingEnsembleData({ ...editingEnsembleData, rehearsalTime: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Salon / Konum</label>
                  <input
                    type="text"
                    placeholder="Ana Sahne / Müzik Odası"
                    value={editingEnsembleData.location || ''}
                    onChange={(e) =>
                      setEditingEnsembleData({ ...editingEnsembleData, location: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Açıklama</label>
                <textarea
                  rows={2}
                  placeholder="Topluluğun amacı, törenler, hedeflenen gösteriler..."
                  value={editingEnsembleData.description || ''}
                  onChange={(e) =>
                    setEditingEnsembleData({ ...editingEnsembleData, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingEnsemble(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ASSIGN STUDENTS MODAL */}
      {/* ===================================================================== */}
      {showAssignStudentModal && activeEnsemble && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/40">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Topluluğa Öğrenci Ekle / Çıkar
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                      {ensembleMemberStudents.length} Üye
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 font-medium">{activeEnsemble.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAssignStudentModal(false);
                  setAssignSearchQuery('');
                  setAssignSelectedGrade('Tümü');
                  setAssignStatusFilter('all');
                }}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Filter Toolbar: Sınıf, Numara, İsim */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                {/* 1. İsim / Numara / Arama Çubuğu */}
                <div className="sm:col-span-8 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={assignSearchQuery}
                    onChange={(e) => setAssignSearchQuery(e.target.value)}
                    placeholder="Öğrenci adı, okul numarası (#) veya enstrüman ara..."
                    className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-2xs"
                  />
                  {assignSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setAssignSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                      title="Aramayı Temizle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* 2. Sınıf Seçimi Combobox */}
                <div className="sm:col-span-4 relative">
                  <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={assignSelectedGrade}
                    onChange={(e) => setAssignSelectedGrade(e.target.value)}
                    className="w-full pl-8 pr-7 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-2xs appearance-none cursor-pointer"
                  >
                    {uniqueStudentGrades.map((grade) => (
                      <option key={grade} value={grade}>
                        {grade === 'Tümü' ? 'Tüm Sınıflar' : `${grade}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 3. Durum Filtreleri ve Hızlı Toplu İşlem Butonları */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setAssignStatusFilter('all')}
                    className={`px-3 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                      assignStatusFilter === 'all'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Tümü ({students.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignStatusFilter('assigned')}
                    className={`px-3 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                      assignStatusFilter === 'assigned'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Toplulukta Olanlar ({ensembleMemberStudents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignStatusFilter('unassigned')}
                    className={`px-3 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                      assignStatusFilter === 'unassigned'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    Eklenebilecekler ({Math.max(0, students.length - ensembleMemberStudents.length)})
                  </button>
                </div>

                {/* Hızlı Seçim Butonları */}
                {filteredAssignStudents.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAssignAllFiltered}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition-colors cursor-pointer"
                      title="Listelenen tüm öğrencileri topluluğa ekle"
                    >
                      Filtrelenenleri Ekle ({filteredAssignStudents.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleUnassignAllFiltered}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition-colors cursor-pointer"
                      title="Listelenen öğrencileri topluluktan çıkar"
                    >
                      Filtrelenenleri Çıkar
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Student List View */}
            <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100 space-y-1">
              {filteredAssignStudents.length > 0 ? (
                filteredAssignStudents.map((student) => {
                  const isAssigned =
                    activeEnsemble.studentIds.includes(student.id) ||
                    Boolean(student.assignedEnsembleIds?.includes(activeEnsemble.id));
                  return (
                    <div
                      key={student.id}
                      onClick={() => handleToggleStudentInEnsemble(student.id)}
                      className={`relative p-3 rounded-2xl flex items-center justify-between cursor-pointer transition-all hover:z-30 ${
                        isAssigned
                          ? 'bg-blue-50/80 border border-blue-200/80 shadow-2xs'
                          : 'hover:bg-slate-50 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative group/photo shrink-0 z-10">
                          <img
                            src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                            alt={student.fullName}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0 group-hover/photo:scale-105 group-hover/photo:border-blue-500 transition-all cursor-zoom-in"
                          />
                          {/* Hover Zoom Popover */}
                          <div className="absolute left-14 top-1/2 -translate-y-1/2 z-50 pointer-events-none opacity-0 invisible group-hover/photo:opacity-100 group-hover/photo:visible transition-all duration-200 scale-90 group-hover/photo:scale-100 origin-left drop-shadow-xl">
                            <div className="bg-white/95 backdrop-blur-md p-2 rounded-xl shadow-xl border-2 border-blue-400 ring-2 ring-blue-500/10 w-40">
                              <div className="w-36 h-36 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
                                <img
                                  src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'}
                                  alt={student.fullName}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="mt-1.5 text-center">
                                <p className="text-xs font-black text-slate-900 truncate">{student.fullName}</p>
                                <p className="text-[10px] text-blue-700 font-mono font-bold mt-0.5">#{student.studentNumber} • {student.grade}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`text-xs font-bold truncate ${isAssigned ? 'text-blue-950 font-black' : 'text-slate-800'}`}>
                              {student.fullName}
                            </p>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              #{student.studentNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100/70 text-blue-800 border border-blue-200">
                              {student.grade}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1 flex-wrap">
                            {student.instrumentInfo.playsInstrument && (
                              <span className="text-slate-600 font-medium">
                                Enstrüman: {student.instrumentInfo.instrumentName} ({student.instrumentInfo.lessonStatus || student.lessonStatus || 'Devam Ediyor'})
                              </span>
                            )}
                            {student.gender && (
                              <>
                                <span>•</span>
                                <span className={student.gender === 'Kız' ? 'text-rose-600 font-medium' : 'text-blue-600 font-medium'}>
                                  {student.gender}
                                </span>
                              </>
                            )}
                            {student.uniformSize && (
                              <>
                                <span>•</span>
                                <span className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                  Beden: {student.uniformSize}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 pl-3">
                        <div
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                            isAssigned
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'border-slate-300 text-transparent bg-white hover:border-slate-400'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4 fill-current" />
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-700">Aramanıza uygun öğrenci bulunamadı</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    "{assignSearchQuery}" araması veya seçilen sınıf ({assignSelectedGrade}) için kayıtlı öğrenci yok.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAssignSearchQuery('');
                      setAssignSelectedGrade('Tümü');
                      setAssignStatusFilter('all');
                    }}
                    className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Filtreleri Temizle
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                Toplam <strong>{ensembleMemberStudents.length}</strong> öğrenci bu topluluğa atanmış durumda.
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowAssignStudentModal(false);
                  setAssignSearchQuery('');
                  setAssignSelectedGrade('Tümü');
                  setAssignStatusFilter('all');
                }}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                Tamamlandı
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DELETE ENSEMBLE CONFIRMATION MODAL */}
      {/* ===================================================================== */}
      {ensembleToDelete && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Topluluğu Silmek İstediğinize Emin Misiniz?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                <strong className="text-slate-800">"{ensembleToDelete.name}"</strong> ({getEnsembleMemberCount(ensembleToDelete)} kayıtlı öğrenci) topluluğu ve yoklama geçmişi kalıcı olarak silinecektir.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEnsembleToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-200 transition-colors cursor-pointer"
              >
                Evet, Topluluğu Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ENSEMBLE ROSTER EXPORT (PDF & EXCEL ÇIKTISI & PAYLAŞ) MODAL */}
      {/* ===================================================================== */}
      {showRosterExportModal && activeEnsemble && (
        <EnsembleExportModal
          ensemble={activeEnsemble}
          students={students}
          schoolName={schoolName}
          onClose={() => setShowRosterExportModal(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* ENSEMBLE SHARE SHEET MUSIC / HOMEWORK / DOCUMENT MODAL */}
      {/* ===================================================================== */}
      {shareSheetMusicItem && activeEnsemble && (
        <EnsembleShareSheetMusicModal
          item={shareSheetMusicItem}
          ensemble={activeEnsemble}
          students={ensembleMemberStudents}
          initialMode={shareMode}
          onClose={() => setShareSheetMusicItem(null)}
          onShowNotification={(msg) => showToast(msg)}
        />
      )}

      {/* ===================================================================== */}
      {/* ENSEMBLE BULK WHATSAPP MESSAGING MODAL */}
      {/* ===================================================================== */}
      {bulkWhatsAppConfig && bulkWhatsAppConfig.isOpen && activeEnsemble && (
        <BulkWhatsAppModal
          isOpen={bulkWhatsAppConfig.isOpen}
          onClose={() => setBulkWhatsAppConfig(null)}
          title={bulkWhatsAppConfig.title}
          ensembleName={activeEnsemble.name}
          recipients={bulkWhatsAppRecipients}
          initialTemplate={bulkWhatsAppConfig.initialTemplate || 'rehearsal_reminder'}
          date={bulkWhatsAppConfig.record?.date}
          topic={bulkWhatsAppConfig.record?.topic}
          onShowNotification={(msg) => showToast(msg)}
        />
      )}

      {/* ===================================================================== */}
      {/* INDIVIDUAL ATTENDANCE WHATSAPP MODAL */}
      {/* ===================================================================== */}
      {individualWhatsAppConfig.isOpen && individualWhatsAppConfig.student && individualWhatsAppConfig.record && activeEnsemble && (
        <IndividualAttendanceWhatsAppModal
          isOpen={individualWhatsAppConfig.isOpen}
          onClose={() => setIndividualWhatsAppConfig({ isOpen: false, student: null, record: null })}
          student={individualWhatsAppConfig.student}
          record={individualWhatsAppConfig.record}
          ensemble={activeEnsemble}
          schoolName={schoolName}
          allEnsembleStudents={ensembleMemberStudents}
          onSelectStudent={(newStd) =>
            setIndividualWhatsAppConfig((prev) => ({ ...prev, student: newStd }))
          }
          onUpdateStudent={onUpdateStudent}
          onShowNotification={(msg) => showToast(msg)}
        />
      )}

      {/* ===================================================================== */}
      {/* ENSEMBLE ATTENDANCE REPORT MODAL (GELENLER & GELMEYENLER EXCEL/PDF) */}
      {/* ===================================================================== */}
      {attendanceReportModalConfig.isOpen && activeEnsemble && (
        <EnsembleAttendanceReportModal
          isOpen={attendanceReportModalConfig.isOpen}
          onClose={() => setAttendanceReportModalConfig((prev) => ({ ...prev, isOpen: false }))}
          ensemble={activeEnsemble}
          students={students}
          schoolName={schoolName}
          initialScope={attendanceReportModalConfig.scope}
          initialFilter={attendanceReportModalConfig.filter}
        />
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-slate-900 text-white text-xs font-bold rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
