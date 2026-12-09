import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Student,
  Ensemble,
  ArchiveItem,
  LessonPlan,
  LessonPresentation,
  DepartmentMinutes,
  CalendarEvent,
  WeeklyScheduleSlot,
  EventPlanningItem,
  ClassAttendanceRecord
} from './types';
import {
  loadStudents,
  saveStudents,
  loadEnsembles,
  saveEnsembles,
  loadArchiveItems,
  saveArchiveItems,
  loadLessonPlans,
  saveLessonPlans,
  loadPresentations,
  savePresentations,
  loadDepartmentMinutes,
  saveDepartmentMinutes,
  loadCalendarEvents,
  saveCalendarEvents,
  loadWeeklySchedule,
  saveWeeklySchedule,
  loadEventPlanningList,
  saveEventPlanningList,
  loadClassAttendanceRecords,
  saveClassAttendanceRecords,
  getActiveSchoolLogo,
  saveActiveSchoolLogo,
  removeActiveSchoolLogo,
  exportAllDataAsJSON,
  importAllDataFromJSON,
  resetToInitialData,
  hydrateAllDataFromIndexedDB,
  idbSet,
  loadAppSettings,
  saveAppSettings,
  getActiveSchoolName,
  loadAutoBackupSettings,
  saveAutoBackupSettings,
  AutoBackupSettings,
  buildFullPortalBackupPackage,
  KEYS
} from './utils/storage';
import { compressImage } from './utils/imageCompressor';
import { uploadPortalBackupToDrive, getCachedAccessToken } from './utils/googleDriveService';
import { sortStudents, sortGradeList } from './utils/gradeUtils';
import { turkishIncludes, toTurkishLowerCase, phoneMatches } from './utils/turkishSearch';

import { StudentCard } from './components/StudentCard';
import { StudentModal } from './components/StudentModal';
import { StudentFormModal } from './components/StudentFormModal';
import { BulkMessagingModal } from './components/BulkMessagingModal';
import { ParentLetterModal } from './components/ParentLetterModal';
import { EnsemblesView } from './components/EnsemblesView';
import { ArchiveView } from './components/ArchiveView';
import { LessonPlansView } from './components/LessonPlansView';
import { CalendarScheduleView } from './components/CalendarScheduleView';
import { PdfAnnotatorModal } from './components/PdfAnnotatorModal';
import { MetronomeDrawer } from './components/MetronomeDrawer';
import { ExcelExportModal } from './components/ExcelExportModal';
import { StudentImportModal } from './components/StudentImportModal';
import { BulkMeetingModal } from './components/BulkMeetingModal';
import { BulkExtraWorkModal } from './components/BulkExtraWorkModal';
import { DirectMessageModal } from './components/DirectMessageModal';
import { ActiveLessonStudentsWidget } from './components/ActiveLessonStudentsWidget';
import { ActiveLessonPlanWidget } from './components/ActiveLessonPlanWidget';
import { GoogleDriveBackupModal } from './components/GoogleDriveBackupModal';
import { EventPlanningModal } from './components/EventPlanningModal';
import { SheetMusicBookletModal } from './components/SheetMusicBookletModal';
import { ClassAttendanceModal } from './components/ClassAttendanceModal';
import { RepertoireDistributionModal } from './components/RepertoireDistributionModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AppInstallModal } from './components/AppInstallModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AdminPanelModal } from './components/AdminPanelModal';
import { getEnsembleMembers } from './utils/ensembleRosterExport';
import { mergeAllDuplicates } from './utils/studentDeduplication';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleLoginProvider } from './firebase';
import {
  AdminUserRecord,
  AuditLogEntry,
  PublicShowcaseData,
  checkUserStaffRole,
  upsertCurrentUserProfile,
  checkPortalMetaExists,
  subscribePortalMeta,
  subscribePublicShowcase,
  subscribeWorkspaceCollection,
  subscribeAdminList,
  subscribeAuditLogs,
  syncCollectionItemsDiff,
  savePortalMetaToCloud,
  updatePublicShowcaseInCloud,
  writeAuditLogToCloud,
  fetchAllCloudCollectionsOnce,
  clearCloudSyncCaches,
  serializeStudentForCloud,
  deserializeStudentFromCloud,
  serializeEnsembleForCloud,
  deserializeEnsembleFromCloud,
  serializeArchiveItemForCloud,
  deserializeArchiveItemFromCloud,
  serializeLessonPlanForCloud,
  deserializeLessonPlanFromCloud,
  serializePresentationForCloud,
  deserializePresentationFromCloud,
  serializeDepartmentMinuteForCloud,
  deserializeDepartmentMinuteFromCloud,
  serializeCalendarEventForCloud,
  deserializeCalendarEventFromCloud,
  serializeWeeklySlotForCloud,
  deserializeWeeklySlotFromCloud,
  serializeEventPlanningForCloud,
  deserializeEventPlanningFromCloud,
  serializeClassAttendanceForCloud,
  deserializeClassAttendanceFromCloud
} from './services/firebaseSync';

import {
  Users,
  Music,
  BookOpen,
  Calendar,
  FileText,
  Search,
  Plus,
  Send,
  MessageCircle,
  SlidersHorizontal,
  Volume2,
  Download,
  Upload,
  RotateCcw,
  Sparkles,
  CheckSquare,
  Square,
  GraduationCap,
  ShieldCheck,
  Headphones,
  ArrowUpDown,
  Smartphone,
  Presentation,
  FileSpreadsheet,
  Trash2,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Clock,
  PlusCircle,
  Edit,
  CheckCircle2,
  Bell,
  Sliders,
  Sun,
  BellRing,
  ArrowRight,
  ChevronDown,
  Check,
  Cloud,
  Layers,
  Undo2,
  MonitorSmartphone,
  Megaphone,
  RefreshCw,
  LogIn
} from 'lucide-react';

type NavTab = 'students' | 'ensembles' | 'archive' | 'calendar' | 'plans';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<NavTab>('students');
  const [archiveSubTab, setArchiveSubTab] = useState<'all' | 'methods' | 'all-pieces' | 'clubs' | 'homework' | 'reports' | 'settings'>('all');
  const [plansSubTab, setPlansSubTab] = useState<'haftalik' | 'gunluk' | 'yillik' | 'sunumlar' | 'zumre'>('haftalik');
  const [initialAddPlanGrade, setInitialAddPlanGrade] = useState<string | undefined>(undefined);

  // Core Datasets from LocalStorage / Initial Data
  const [students, setStudents] = useState<Student[]>(() => loadStudents());
  const [ensembles, setEnsembles] = useState<Ensemble[]>(() => loadEnsembles());
  const [archiveItems, setArchiveItems] = useState<ArchiveItem[]>(() => loadArchiveItems());
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>(() => loadLessonPlans());
  const [presentations, setPresentations] = useState<LessonPresentation[]>(() => loadPresentations());
  const [departmentMinutes, setDepartmentMinutes] = useState<DepartmentMinutes[]>(() =>
    loadDepartmentMinutes()
  );
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => loadCalendarEvents());
  const [weeklySlots, setWeeklySlots] = useState<WeeklyScheduleSlot[]>(() => loadWeeklySchedule());

  // Search & Filtering for Students
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterInstrumentOnly, setFilterInstrumentOnly] = useState<boolean>(false);
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [filterEnsembleId, setFilterEnsembleId] = useState<string>('all');
  const [filterLessonStatus, setFilterLessonStatus] = useState<string>('all'); // 'all' | 'Devam Ediyor' | 'Ara Verdi' | 'Bıraktı'
  const [filterInstrumentName, setFilterInstrumentName] = useState<string>('all'); // 'all' | 'none' | instrumentName
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [sortOption, setSortOption] = useState<
    'grade-asc' | 'grade-desc' | 'number-asc' | 'number-desc' | 'name-asc' | 'name-desc'
  >('grade-asc');
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState<boolean>(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setIsSortDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Modals state
  const [activeStudentForModal, setActiveStudentForModal] = useState<Student | null>(null);
  const [isStudentFormOpen, setIsStudentFormOpen] = useState<boolean>(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [isBulkMessageOpen, setIsBulkMessageOpen] = useState<boolean>(false);
  const [bulkMessagePreSelectedIds, setBulkMessagePreSelectedIds] = useState<string[]>([]);
  const [activeArchiveItemForAnnotate, setActiveArchiveItemForAnnotate] = useState<ArchiveItem | null>(
    null
  );
  const [isMetronomeOpen, setIsMetronomeOpen] = useState<boolean>(false);
  const [inspectedStudentId, setInspectedStudentId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isExcelExportOpen, setIsExcelExportOpen] = useState<boolean>(false);
  const [isStudentImportOpen, setIsStudentImportOpen] = useState<boolean>(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState<boolean>(false);
  const [isBulkMeetingModalOpen, setIsBulkMeetingModalOpen] = useState<boolean>(false);
  const [isBulkExtraWorkModalOpen, setIsBulkExtraWorkModalOpen] = useState<boolean>(false);
  const [modalInitialTab, setModalInitialTab] = useState<'instrument' | 'parents' | 'skills' | 'progress' | 'extraWork' | 'meetings' | 'ensembles'>('instrument');
  const [openModalAddForm, setOpenModalAddForm] = useState<boolean>(false);
  const [directMessageStudent, setDirectMessageStudent] = useState<Student | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isDriveBackupModalOpen, setIsDriveBackupModalOpen] = useState<boolean>(false);
  const [isParentLetterOpen, setIsParentLetterOpen] = useState<boolean>(false);
  const [selectedParentLetterStudentId, setSelectedParentLetterStudentId] = useState<string | undefined>(undefined);
  const [isEventPlanningOpen, setIsEventPlanningOpen] = useState<boolean>(false);
  const [eventPlanningList, setEventPlanningList] = useState<EventPlanningItem[]>(() => loadEventPlanningList());
  const [isSheetMusicBookletOpen, setIsSheetMusicBookletOpen] = useState<boolean>(false);

  // Class Attendance & Weekly Lesson Log
  const [classAttendanceRecords, setClassAttendanceRecords] = useState<ClassAttendanceRecord[]>(() =>
    loadClassAttendanceRecords()
  );
  const [isClassAttendanceModalOpen, setIsClassAttendanceModalOpen] = useState<boolean>(false);
  const [selectedAttendanceGrade, setSelectedAttendanceGrade] = useState<string | undefined>(undefined);

  // Repertoire / Piece Distribution Modal ("aynı eseri kaç kişi çalıyor?")
  const [isRepertoireDistributionOpen, setIsRepertoireDistributionOpen] = useState<boolean>(false);

  // App Install Modal (PC Desktop PWA & Android APK / Mobile PWA)
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);

  // Firebase Real-Time Cloud Auto-Sync & Admin Panel
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<'admin' | 'teacher' | 'viewer' | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline' | 'error'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(
    () => localStorage.getItem('armoni_cloud_auto_sync') !== 'false'
  );
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState<boolean>(false);
  const [headerNotice, setHeaderNotice] = useState<string>(
    () => localStorage.getItem('armoni_header_notice') || ''
  );
  const [publicShowcaseEnabled, setPublicShowcaseEnabled] = useState<boolean>(true);
  const [publicShowcase, setPublicShowcase] = useState<PublicShowcaseData | null>(null);
  const [adminsList, setAdminsList] = useState<AdminUserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const isApplyingRemoteRef = useRef<boolean>(false);
  const initialCloudBootstrapDoneRef = useRef<boolean>(false);


  // Undo History Stack (Son Yapılan İşlemleri Geri Alma Masası)
  interface UndoAction {
    id: string;
    description: string;
    undo: () => void;
  }
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);

  const pushUndoAction = (description: string, undoFn: () => void) => {
    setUndoStack((prev) => [
      {
        id: `undo-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        description,
        undo: undoFn
      },
      ...prev.slice(0, 24)
    ]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [lastAction, ...remaining] = undoStack;
    try {
      lastAction.undo();
      setUndoStack(remaining);
      showNotification(`✓ İşlem geri alındı: ${lastAction.description}`);
    } catch (err) {
      console.warn('Undo error:', err);
      showNotification('Geri alma işlemi sırasında bir sorun oluştu.');
    }
  };

  // Active School Logo
  const [schoolLogo, setSchoolLogo] = useState<string | null>(() => getActiveSchoolLogo());

  const handleSaveClassAttendance = (records: ClassAttendanceRecord[]) => {
    const prevRecords = [...classAttendanceRecords];
    pushUndoAction('Ders yoklaması ve şarkı kaydı güncelleme', () => {
      setClassAttendanceRecords(prevRecords);
      saveClassAttendanceRecords(prevRecords);
    });
    setClassAttendanceRecords(records);
    saveClassAttendanceRecords(records);
    showNotification('Ders yoklaması ve öğretilen şarkı notasının kaydı güncellendi.');
  };

  const handleSchoolLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotification('Lütfen geçerli bir görsel dosyası seçiniz (PNG, JPG, SVG).');
      return;
    }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string;
      if (!dataUrl) return;
      try {
        // Compress image immediately to max 320x320 to avoid large payload and quota errors
        const compressed = await compressImage(dataUrl, 320, 320, 0.9);
        setSchoolLogo(compressed);
        saveActiveSchoolLogo(compressed);
        showNotification('Okul logosu yüklendi ve tüm PDF çıktılarına otomatik tanımlandı.');
      } catch {
        setSchoolLogo(dataUrl);
        saveActiveSchoolLogo(dataUrl);
        showNotification('Okul logosu yüklendi.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveSchoolLogo = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSchoolLogo(null);
    removeActiveSchoolLogo();
    showNotification('Özel okul logosu kaldırıldı.');
  };

  // Upcoming Event Reminders (within 7 days)
  const upcomingEventReminders = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const list: Array<{
      id: string;
      title: string;
      date: string;
      time?: string;
      location?: string;
      daysRemaining: number;
    }> = [];

    eventPlanningList.forEach((ev) => {
      if (ev.status === 'Tamamlandı') return;
      if (!ev.date) return;
      const evDate = new Date(ev.date);
      evDate.setHours(0, 0, 0, 0);
      const diffTime = evDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= 7) {
        list.push({
          id: ev.id,
          title: ev.title,
          date: ev.date,
          time: ev.time,
          location: ev.location,
          daysRemaining: diffDays
        });
      }
    });

    return list.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [eventPlanningList]);

  const handleSaveEventList = (events: EventPlanningItem[]) => {
    const prevEvents = [...eventPlanningList];
    pushUndoAction('Etkinlik planlama listesi güncelleme', () => {
      setEventPlanningList(prevEvents);
      saveEventPlanningList(prevEvents);
    });
    setEventPlanningList(events);
    saveEventPlanningList(events);
  };

  const handleRefreshAllData = () => {
    setStudents(loadStudents());
    setEnsembles(loadEnsembles());
    setArchiveItems(loadArchiveItems());
    setLessonPlans(loadLessonPlans());
    setPresentations(loadPresentations());
    setDepartmentMinutes(loadDepartmentMinutes());
    setCalendarEvents(loadCalendarEvents());
    setWeeklySlots(loadWeeklySchedule());
    setEventPlanningList(loadEventPlanningList());
    setClassAttendanceRecords(loadClassAttendanceRecords());
    setSchoolLogo(getActiveSchoolLogo());
  };

  const duplicateCheckInfo = useMemo(() => {
    return mergeAllDuplicates(students);
  }, [students]);

  const handleMergeDuplicates = () => {
    const res = mergeAllDuplicates(students);
    if (res.duplicatesMergedCount === 0) {
      showNotification('Mükerrer (aynı) öğrenci kaydı bulunamadı.');
      return;
    }
    const confirmed = confirm(
      `Sistemde ${res.duplicateGroupsCount} grupta toplam ${res.duplicatesMergedCount} mükerrer kayıt tespit edildi.\n\n` +
      `Bu kayıtlar (eserler, etütler, fotoğraflar ve veli bilgileri korunarak) tek bir öğrenci kaydı altında birleştirilecek.\n\n` +
      `Onaylıyor musunuz?`
    );
    if (confirmed) {
      handleUpdateStudents(res.mergedStudents);
      showNotification(`${res.duplicatesMergedCount} mükerrer kayıt başarıyla birleştirildi!`);
    }
  };

  // Guaranteed Persistent Hydration from IndexedDB on startup
  useEffect(() => {
    let isMounted = true;
    hydrateAllDataFromIndexedDB().then((idbData) => {
      if (!isMounted) return;
      if (idbData.students && idbData.students.length > 0) {
        setStudents(idbData.students);
      } else {
        // First session: ensure initial/localStorage data is seeded into IndexedDB
        const initial = loadStudents();
        idbSet(KEYS.STUDENTS, initial);
      }

      if (idbData.ensembles && idbData.ensembles.length > 0) {
        setEnsembles(idbData.ensembles);
      } else {
        idbSet(KEYS.ENSEMBLES, loadEnsembles());
      }

      if (idbData.archive && idbData.archive.length > 0) {
        setArchiveItems(idbData.archive);
      }
      if (idbData.plans && idbData.plans.length > 0) {
        setLessonPlans(idbData.plans);
      } else {
        idbSet(KEYS.PLANS, loadLessonPlans());
      }
      if (idbData.presentations && idbData.presentations.length > 0) {
        setPresentations(idbData.presentations);
      }
      if (idbData.minutes && idbData.minutes.length > 0) {
        setDepartmentMinutes(idbData.minutes);
      }
      if (idbData.calendar && idbData.calendar.length > 0) {
        setCalendarEvents(idbData.calendar);
      }
      if (idbData.weeklySlots && idbData.weeklySlots.length > 0) {
        setWeeklySlots(idbData.weeklySlots);
      }
      if (idbData.eventPlanning && idbData.eventPlanning.length > 0) {
        setEventPlanningList(idbData.eventPlanning);
      }
      if (idbData.classAttendance && idbData.classAttendance.length > 0) {
        setClassAttendanceRecords(idbData.classAttendance);
      }
      if (idbData.schoolLogo && idbData.schoolLogo.trim()) {
        setSchoolLogo(idbData.schoolLogo.trim());
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Keyboard shortcut listener for Undo (Ctrl+Z / Cmd+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const target = e.target as HTMLElement;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undoStack]);

  // Automated Daily Backup Scheduler for Google Drive at user-defined time
  useEffect(() => {
    const checkDailyBackup = async () => {
      const config = loadAutoBackupSettings();
      if (!config.enabled || !config.scheduledTime) return;

      const token = getCachedAccessToken();
      if (!token) return;

      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      if (config.lastBackupDate === todayStr) return;

      const currentHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (currentHM >= config.scheduledTime) {
        try {
          const pkg = buildFullPortalBackupPackage({
            students,
            ensembles,
            archiveItems,
            lessonPlans,
            presentations,
            departmentMinutes,
            calendarEvents,
            weeklySlots
          });
          await uploadPortalBackupToDrive(
            token,
            pkg,
            `[Otomatik Günlük Yedek] Planlanan Saat: ${config.scheduledTime}`
          );
          const timeStr = now.toLocaleTimeString('tr-TR');
          const updated: AutoBackupSettings = {
            ...config,
            lastBackupDate: todayStr,
            lastBackupTime: timeStr,
            lastBackupStatus: 'success',
            lastBackupMessage: 'Başarıyla tamamlandı'
          };
          saveAutoBackupSettings(updated);
          showNotification(`⏰ Günlük otomatik Google Drive yedeği başarıyla alındı! (${config.scheduledTime})`);
        } catch (err: any) {
          console.warn('Otomatik günlük yedek alma kontrolü:', err.message);
        }
      }
    };

    // Check immediately and then every 30 seconds
    checkDailyBackup();
    const intervalId = setInterval(checkDailyBackup, 30000);
    return () => clearInterval(intervalId);
  }, [students, ensembles, archiveItems, lessonPlans, presentations, departmentMinutes, calendarEvents, weeklySlots]);

  // 1. Firebase Auth State Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        const resolved = await checkUserStaffRole(user);
        setUserRole(resolved);
        await upsertCurrentUserProfile(user, resolved || 'viewer');
      } else {
        setUserRole(null);
        setSyncStatus('idle');
        clearCloudSyncCaches();
        initialCloudBootstrapDoneRef.current = false;
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2. Public Non-PII Showcase Listener (works even on published unauthenticated view)
  useEffect(() => {
    const unsub = subscribePublicShowcase((showcase) => {
      setPublicShowcase(showcase);
    });
    return () => unsub();
  }, []);

  // Helper: Push all local portal datasets to Firestore
  const pushAllDataToCloud = async (uid: string, reason?: string) => {
    setSyncStatus('syncing');
    const settings = loadAppSettings();
    const currentLogo = getActiveSchoolLogo();
    await Promise.all([
      syncCollectionItemsDiff('students', students.map((s) => serializeStudentForCloud(s, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('ensembles', ensembles.map((e) => serializeEnsembleForCloud(e, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('archive_items', archiveItems.map((a) => serializeArchiveItemForCloud(a, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('lesson_plans', lessonPlans.map((p) => serializeLessonPlanForCloud(p, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('presentations', presentations.map((p) => serializePresentationForCloud(p, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('department_minutes', departmentMinutes.map((m) => serializeDepartmentMinuteForCloud(m, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('calendar_events', calendarEvents.map((c) => serializeCalendarEventForCloud(c, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('weekly_slots', weeklySlots.map((w) => serializeWeeklySlotForCloud(w, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('event_planning', eventPlanningList.map((ev) => serializeEventPlanningForCloud(ev, uid)), uid, { deleteMissing: true }),
      syncCollectionItemsDiff('class_attendance', classAttendanceRecords.map((rec) => serializeClassAttendanceForCloud(rec, uid)), uid, { deleteMissing: true }),
      savePortalMetaToCloud(
        {
          portalTitle,
          schoolName,
          teacherName: settings.teacherName || 'Müzik Öğretmeni',
          headerNotice,
          schoolLogo: currentLogo,
          publicShowcaseEnabled,
          autoSyncEnabled,
          appSettings: settings
        },
        uid
      ),
      updatePublicShowcaseInCloud(
        {
          portalTitle,
          schoolName,
          headerNotice,
          ensemblesSummary: ensembles.slice(0, 30).map((e) => ({
            name: e.name,
            type: e.type,
            rehearsalDay: e.rehearsalDay,
            rehearsalTime: e.rehearsalTime,
            location: e.location,
            memberCount: e.studentIds.length
          })),
          upcomingEventsSummary: eventPlanningList
            .filter((ev) => ev.status !== 'Tamamlandı')
            .slice(0, 30)
            .map((ev) => ({
              title: ev.title,
              date: ev.date,
              time: ev.time,
              location: ev.location
            }))
        },
        uid
      )
    ]);
    if (reason) {
      await writeAuditLogToCloud('Tam Senkronizasyon', 'workspace', reason);
    }
    setSyncStatus('synced');
    setLastSyncedAt(new Date().toLocaleTimeString('tr-TR'));
  };

  // 3. Real-time Firestore onSnapshot Subscriptions when authenticated as Admin/Teacher
  const isAuthorizedStaff = authReady && !!firebaseUser && (userRole === 'admin' || userRole === 'teacher');
  const currentUid = firebaseUser?.uid || '';

  useEffect(() => {
    if (!isAuthorizedStaff || !currentUid) return;

    let cancelled = false;
    const unsubs: Array<() => void> = [];

    const markRemoteApply = () => {
      isApplyingRemoteRef.current = true;
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toLocaleTimeString('tr-TR'));
      setTimeout(() => {
        isApplyingRemoteRef.current = false;
      }, 150);
    };

    const startSyncListeners = async () => {
      try {
        const metaExists = await checkPortalMetaExists();
        if (cancelled) return;

        // First-time cloud setup: seed once from current portal state if admin
        if (!metaExists && userRole === 'admin' && !initialCloudBootstrapDoneRef.current) {
          initialCloudBootstrapDoneRef.current = true;
          await pushAllDataToCloud(currentUid, 'İlk bulut kurulumu ve veri aktarımı tamamlandı.');
        }
      } catch (err) {
        console.warn('Cloud bootstrap check:', err);
      }

      if (cancelled) return;

      unsubs.push(
        subscribePortalMeta((meta) => {
          if (!meta) return;
          markRemoteApply();
          if (meta.portalTitle && meta.portalTitle !== portalTitle) {
            setPortalTitle(meta.portalTitle);
            localStorage.setItem('portal_title', meta.portalTitle);
          }
          if (meta.schoolName && meta.schoolName !== schoolName) {
            setSchoolName(meta.schoolName);
            localStorage.setItem('portal_school_name', meta.schoolName);
          }
          if (meta.headerNotice !== undefined) {
            setHeaderNotice(meta.headerNotice || '');
            localStorage.setItem('armoni_header_notice', meta.headerNotice || '');
          }
          if (meta.publicShowcaseEnabled !== undefined) {
            setPublicShowcaseEnabled(meta.publicShowcaseEnabled);
          }
          if (meta.schoolLogo && typeof meta.schoolLogo === 'string') {
            setSchoolLogo(meta.schoolLogo);
            saveActiveSchoolLogo(meta.schoolLogo);
          }
          if (meta.appSettings) {
            saveAppSettings(meta.appSettings);
          }
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('students', deserializeStudentFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setStudents(items);
          saveStudents(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('ensembles', deserializeEnsembleFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setEnsembles(items);
          saveEnsembles(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('archive_items', deserializeArchiveItemFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setArchiveItems(items);
          saveArchiveItems(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('lesson_plans', deserializeLessonPlanFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setLessonPlans(items);
          saveLessonPlans(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('presentations', deserializePresentationFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setPresentations(items);
          savePresentations(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('department_minutes', deserializeDepartmentMinuteFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setDepartmentMinutes(items);
          saveDepartmentMinutes(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('calendar_events', deserializeCalendarEventFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setCalendarEvents(items);
          saveCalendarEvents(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('weekly_slots', deserializeWeeklySlotFromCloud, (items) => {
          if (items.length === 0 && !initialCloudBootstrapDoneRef.current) return;
          markRemoteApply();
          setWeeklySlots(items);
          saveWeeklySchedule(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('event_planning', deserializeEventPlanningFromCloud, (items) => {
          markRemoteApply();
          setEventPlanningList(items);
          saveEventPlanningList(items);
        })
      );

      unsubs.push(
        subscribeWorkspaceCollection('class_attendance', deserializeClassAttendanceFromCloud, (items) => {
          markRemoteApply();
          setClassAttendanceRecords(items);
          saveClassAttendanceRecords(items);
        })
      );

      if (userRole === 'admin') {
        unsubs.push(subscribeAdminList(setAdminsList));
        unsubs.push(subscribeAuditLogs(setAuditLogs));
      }
    };

    startSyncListeners();

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [isAuthorizedStaff, currentUid, userRole]);

  // 4. Automatic Debounced Cloud Sync on any local change
  useEffect(() => {
    if (!isAuthorizedStaff || !currentUid || !autoSyncEnabled || isApplyingRemoteRef.current) {
      return;
    }

    const timer = setTimeout(async () => {
      if (isApplyingRemoteRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }

      try {
        setSyncStatus('syncing');
        const results = await Promise.all([
          syncCollectionItemsDiff('students', students.map((s) => serializeStudentForCloud(s, currentUid)), currentUid),
          syncCollectionItemsDiff('ensembles', ensembles.map((e) => serializeEnsembleForCloud(e, currentUid)), currentUid),
          syncCollectionItemsDiff('archive_items', archiveItems.map((a) => serializeArchiveItemForCloud(a, currentUid)), currentUid),
          syncCollectionItemsDiff('lesson_plans', lessonPlans.map((p) => serializeLessonPlanForCloud(p, currentUid)), currentUid),
          syncCollectionItemsDiff('presentations', presentations.map((p) => serializePresentationForCloud(p, currentUid)), currentUid),
          syncCollectionItemsDiff('department_minutes', departmentMinutes.map((m) => serializeDepartmentMinuteForCloud(m, currentUid)), currentUid),
          syncCollectionItemsDiff('calendar_events', calendarEvents.map((c) => serializeCalendarEventForCloud(c, currentUid)), currentUid),
          syncCollectionItemsDiff('weekly_slots', weeklySlots.map((w) => serializeWeeklySlotForCloud(w, currentUid)), currentUid),
          syncCollectionItemsDiff('event_planning', eventPlanningList.map((ev) => serializeEventPlanningForCloud(ev, currentUid)), currentUid),
          syncCollectionItemsDiff('class_attendance', classAttendanceRecords.map((rec) => serializeClassAttendanceForCloud(rec, currentUid)), currentUid)
        ]);

        const totalWritten = results.reduce((acc, r) => acc + r.written, 0);
        const totalDeleted = results.reduce((acc, r) => acc + r.deleted, 0);

        if (totalWritten > 0 || totalDeleted > 0) {
          if (publicShowcaseEnabled) {
            await updatePublicShowcaseInCloud(
              {
                portalTitle,
                schoolName,
                headerNotice,
                ensemblesSummary: ensembles.slice(0, 30).map((e) => ({
                  name: e.name,
                  type: e.type,
                  rehearsalDay: e.rehearsalDay,
                  rehearsalTime: e.rehearsalTime,
                  location: e.location,
                  memberCount: e.studentIds.length
                })),
                upcomingEventsSummary: eventPlanningList
                  .filter((ev) => ev.status !== 'Tamamlandı')
                  .slice(0, 30)
                  .map((ev) => ({
                    title: ev.title,
                    date: ev.date,
                    time: ev.time,
                    location: ev.location
                  }))
              },
              currentUid
            );
          }
          await writeAuditLogToCloud(
            'Otomatik Eşitleme',
            'workspace',
            `${totalWritten} kayıt güncellendi, ${totalDeleted} kayıt silindi.`
          );
        }

        setSyncStatus('synced');
        setLastSyncedAt(new Date().toLocaleTimeString('tr-TR'));
      } catch (err) {
        console.warn('Auto cloud sync error:', err);
        setSyncStatus('error');
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    isAuthorizedStaff,
    currentUid,
    autoSyncEnabled,
    students,
    ensembles,
    archiveItems,
    lessonPlans,
    presentations,
    departmentMinutes,
    calendarEvents,
    weeklySlots,
    eventPlanningList,
    classAttendanceRecords
  ]);

  const handleSignInGoogle = async () => {
    try {
      const res = await signInWithPopup(auth, googleLoginProvider);
      if (res.user) {
        const resolved = await checkUserStaffRole(res.user);
        setUserRole(resolved);
        await upsertCurrentUserProfile(res.user, resolved || 'viewer');
        showNotification(`✓ Hoş geldiniz ${res.user.displayName || res.user.email}! Canlı bulut senkronizasyonu başlatıldı.`);
      }
    } catch (err: any) {
      showNotification(`Giriş yapılamadı: ${err?.message || 'Lütfen açılır pencereye izin verin.'}`);
    }
  };

  const handleSignOutGoogle = async () => {
    await signOut(auth);
    setUserRole(null);
    setSyncStatus('idle');
    clearCloudSyncCaches();
    showNotification('Bulut oturumu kapatıldı.');
  };

  const handleToggleAutoSync = (enabled: boolean) => {
    setAutoSyncEnabled(enabled);
    localStorage.setItem('armoni_cloud_auto_sync', String(enabled));
    showNotification(enabled ? '✓ Otomatik bulut senkronizasyonu açıldı.' : 'Otomatik bulut senkronizasyonu duraklatıldı.');
  };

  const handlePushAllToCloud = async () => {
    if (!firebaseUser) {
      showNotification('Önce Google ile giriş yapmalısınız.');
      return;
    }
    try {
      await pushAllDataToCloud(firebaseUser.uid, 'Yönetici tarafından manuel tam bulut eşitlemesi yapıldı.');
      showNotification('✓ Tüm veriler buluta eşitlendi ve anlık yayınlandı!');
    } catch (err: any) {
      setSyncStatus('error');
      showNotification(`Bulut eşitleme hatası: ${err?.message || 'Hata'}`);
    }
  };

  const handlePullFromCloud = async () => {
    if (!isAuthorizedStaff) return;
    try {
      setSyncStatus('syncing');
      isApplyingRemoteRef.current = true;
      const cloud = await fetchAllCloudCollectionsOnce();
      if (cloud.students.length > 0) {
        setStudents(cloud.students);
        saveStudents(cloud.students);
      }
      if (cloud.ensembles.length > 0) {
        setEnsembles(cloud.ensembles);
        saveEnsembles(cloud.ensembles);
      }
      if (cloud.archiveItems.length > 0) {
        setArchiveItems(cloud.archiveItems);
        saveArchiveItems(cloud.archiveItems);
      }
      if (cloud.lessonPlans.length > 0) {
        setLessonPlans(cloud.lessonPlans);
        saveLessonPlans(cloud.lessonPlans);
      }
      if (cloud.presentations.length > 0) {
        setPresentations(cloud.presentations);
        savePresentations(cloud.presentations);
      }
      if (cloud.departmentMinutes.length > 0) {
        setDepartmentMinutes(cloud.departmentMinutes);
        saveDepartmentMinutes(cloud.departmentMinutes);
      }
      if (cloud.calendarEvents.length > 0) {
        setCalendarEvents(cloud.calendarEvents);
        saveCalendarEvents(cloud.calendarEvents);
      }
      if (cloud.weeklySlots.length > 0) {
        setWeeklySlots(cloud.weeklySlots);
        saveWeeklySchedule(cloud.weeklySlots);
      }
      setEventPlanningList(cloud.eventPlanningList);
      saveEventPlanningList(cloud.eventPlanningList);
      setClassAttendanceRecords(cloud.classAttendanceRecords);
      saveClassAttendanceRecords(cloud.classAttendanceRecords);
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toLocaleTimeString('tr-TR'));
      showNotification('✓ En güncel veriler buluttan çekildi.');
    } catch (err: any) {
      setSyncStatus('error');
      showNotification(`Buluttan veri çekilemedi: ${err?.message || 'Hata'}`);
    } finally {
      setTimeout(() => {
        isApplyingRemoteRef.current = false;
      }, 150);
    }
  };

  const handleSavePublishSettings = async (newSettings: {
    portalTitle: string;
    schoolName: string;
    teacherName: string;
    headerNotice: string;
    publicShowcaseEnabled: boolean;
  }) => {
    setPortalTitle(newSettings.portalTitle);
    setSchoolName(newSettings.schoolName);
    setHeaderNotice(newSettings.headerNotice);
    setPublicShowcaseEnabled(newSettings.publicShowcaseEnabled);

    localStorage.setItem('portal_title', newSettings.portalTitle);
    localStorage.setItem('portal_school_name', newSettings.schoolName);
    localStorage.setItem('armoni_header_notice', newSettings.headerNotice);

    const appCfg = loadAppSettings();
    appCfg.schoolName = newSettings.schoolName;
    appCfg.teacherName = newSettings.teacherName;
    appCfg.headerNotice = newSettings.headerNotice;
    saveAppSettings(appCfg);

    if (firebaseUser && userRole === 'admin') {
      await savePortalMetaToCloud(
        {
          portalTitle: newSettings.portalTitle,
          schoolName: newSettings.schoolName,
          teacherName: newSettings.teacherName,
          headerNotice: newSettings.headerNotice,
          schoolLogo: getActiveSchoolLogo(),
          publicShowcaseEnabled: newSettings.publicShowcaseEnabled,
          autoSyncEnabled,
          appSettings: appCfg
        },
        firebaseUser.uid
      );
      await updatePublicShowcaseInCloud(
        {
          portalTitle: newSettings.portalTitle,
          schoolName: newSettings.schoolName,
          headerNotice: newSettings.headerNotice,
          ensemblesSummary: ensembles.slice(0, 30).map((e) => ({
            name: e.name,
            type: e.type,
            rehearsalDay: e.rehearsalDay,
            rehearsalTime: e.rehearsalTime,
            location: e.location,
            memberCount: e.studentIds.length
          })),
          upcomingEventsSummary: eventPlanningList
            .filter((ev) => ev.status !== 'Tamamlandı')
            .slice(0, 30)
            .map((ev) => ({
              title: ev.title,
              date: ev.date,
              time: ev.time,
              location: ev.location
            }))
        },
        firebaseUser.uid
      );
      await writeAuditLogToCloud(
        'Yayın Güncelleme',
        'portal_meta',
        `Portal ayarları ve duyuru güncellendi (${newSettings.schoolName}).`
      );
      setLastSyncedAt(new Date().toLocaleTimeString('tr-TR'));
      setSyncStatus('synced');
    }
    showNotification('✓ Yayın ayarları kaydedildi ve tüm cihazlara anlık yayınlandı!');
  };

  const handleUpdateStudentPhone = (studentId: string, newPhone: string) => {
    const updated = students.map((s) => (s.id === studentId ? { ...s, studentPhone: newPhone } : s));
    setStudents(updated);
    saveStudents(updated);
    if (directMessageStudent && directMessageStudent.id === studentId) {
      setDirectMessageStudent({ ...directMessageStudent, studentPhone: newPhone });
    }
    if (activeStudentForModal && activeStudentForModal.id === studentId) {
      setActiveStudentForModal({ ...activeStudentForModal, studentPhone: newPhone });
    }
    showNotification('Öğrenci telefon numarası güncellendi.');
  };

  // Customizable Portal Title & School Name (Stored in localStorage)
  const [portalTitle, setPortalTitle] = useState<string>(
    () => localStorage.getItem('portal_title') || 'Müzik Asistan'
  );
  const [schoolName, setSchoolName] = useState<string>(
    () => getActiveSchoolName('Özel Okul & Mobil Portalı')
  );
  const [isEditBrandModalOpen, setIsEditBrandModalOpen] = useState<boolean>(false);
  const [tempPortalTitle, setTempPortalTitle] = useState<string>('');
  const [tempSchoolName, setTempSchoolName] = useState<string>('');

  const handleOpenEditBrand = () => {
    setTempPortalTitle(portalTitle);
    setTempSchoolName(schoolName);
    setIsEditBrandModalOpen(true);
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    const newTitle = tempPortalTitle.trim() || 'Müzik Asistan';
    const newSchool = tempSchoolName.trim() || 'Özel Okul & Mobil Portalı';
    setPortalTitle(newTitle);
    setSchoolName(newSchool);
    localStorage.setItem('portal_title', newTitle);
    localStorage.setItem('portal_school_name', newSchool);
    // Keep settings in sync so all PDF reports match this school name
    try {
      const s = loadAppSettings();
      s.schoolName = newSchool;
      saveAppSettings(s);
    } catch {}
    setIsEditBrandModalOpen(false);
    showNotification('Portal başlığı ve okul adı başarıyla güncellendi!');
  };

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Auto-healing & synchronization: strictly prunes orphan / phantom student IDs from ensembles
  // and guarantees both sides always show the exact same student count (e.g. eliminating 71 vs 75 error)
  useEffect(() => {
    if (!students || students.length === 0 || !ensembles || ensembles.length === 0) return;
    const validStudentIdSet = new Set(students.map((s) => s.id));
    let ensemblesChanged = false;

    const sanitizedEnsembles = ensembles.map((ens) => {
      const realMembers = getEnsembleMembers(ens, students);
      const realMemberIds = realMembers.map((s) => s.id);
      const currentIds = ens.studentIds || [];

      // Check if studentIds contains any orphan IDs or is missing any assigned member
      const hasOrphan = currentIds.some((id) => !validStudentIdSet.has(id));
      const isMissing = realMemberIds.some((id) => !currentIds.includes(id));
      const lengthDiff = currentIds.length !== realMemberIds.length;

      if (hasOrphan || isMissing || lengthDiff) {
        ensemblesChanged = true;
        const sanitizedRoles: Record<string, string> = {};
        const sanitizedSizes: Record<string, string> = {};
        const sanitizedGenders: Record<string, string> = {};

        realMemberIds.forEach((id) => {
          if (ens.studentRoles?.[id]) sanitizedRoles[id] = ens.studentRoles[id];
          if (ens.studentSizes?.[id]) sanitizedSizes[id] = ens.studentSizes[id];
          if (ens.studentGenders?.[id]) sanitizedGenders[id] = ens.studentGenders[id];
        });

        return {
          ...ens,
          studentIds: realMemberIds,
          studentRoles: sanitizedRoles,
          studentSizes: sanitizedSizes,
          studentGenders: sanitizedGenders
        };
      }
      return ens;
    });

    if (ensemblesChanged) {
      setEnsembles(sanitizedEnsembles);
      saveEnsembles(sanitizedEnsembles);
    }
  }, [students, ensembles]);

  // Bulk Parent Meeting Save Handler
  const handleSaveBulkMeeting = (meetingData: {
    date: string;
    time: string;
    person: 'Anne' | 'Baba' | 'Her İkisi' | 'Diğer';
    topic: string;
    discussionSummary: string;
    actionDecisions: string;
  }) => {
    const targetIds = selectedStudentIds.length > 0 ? selectedStudentIds : (inspectedStudentId ? [inspectedStudentId] : []);
    if (targetIds.length === 0) return;

    const updatedStudents = students.map((student) => {
      if (targetIds.includes(student.id)) {
        const newRecord = {
          id: `pm-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          date: meetingData.date,
          time: meetingData.time,
          person: meetingData.person,
          topic: meetingData.topic,
          discussionSummary: meetingData.discussionSummary,
          actionDecisions: meetingData.actionDecisions,
          sharedWithParent: true
        };
        return {
          ...student,
          parentMeetings: [newRecord, ...(student.parentMeetings || [])]
        };
      }
      return student;
    });

    handleUpdateStudents(updatedStudents);
    setIsBulkMeetingModalOpen(false);
    showNotification(`${targetIds.length} öğrenciye veli görüşme detayları başarıyla kaydedildi!`);
  };

  // Bulk Extra Work (Etüt) Save Handler
  const handleSaveBulkExtraWork = (extraWorkData: {
    date: string;
    time: string;
    durationMinutes: number;
    topic: string;
    contentNotes: string;
    outcome: string;
    nextGoals: string;
  }) => {
    const targetIds = selectedStudentIds.length > 0 ? selectedStudentIds : (inspectedStudentId ? [inspectedStudentId] : []);
    if (targetIds.length === 0) return;

    const updatedStudents = students.map((student) => {
      if (targetIds.includes(student.id)) {
        const newSession = {
          id: `ews-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          date: extraWorkData.date,
          time: extraWorkData.time,
          durationMinutes: extraWorkData.durationMinutes,
          topic: extraWorkData.topic,
          contentNotes: extraWorkData.contentNotes,
          outcome: extraWorkData.outcome,
          nextGoals: extraWorkData.nextGoals
        };
        return {
          ...student,
          extraWorkSessions: [newSession, ...(student.extraWorkSessions || [])]
        };
      }
      return student;
    });

    handleUpdateStudents(updatedStudents);
    setIsBulkExtraWorkModalOpen(false);
    showNotification(`${targetIds.length} öğrenciye ek çalışma (etüt) başarıyla kaydedildi!`);
  };

  // Persistence helpers
  const handleUpdateStudents = (updated: Student[]) => {
    setStudents(updated);
    saveStudents(updated);
  };

  const handleImportStudentsComplete = (
    newOrUpdatedStudents: Student[],
    updatedEnsembles: Ensemble[],
    summary: { added: number; updated: number; skipped: number }
  ) => {
    const incomingMap = new Map<string, Student>();
    newOrUpdatedStudents.forEach((s) => incomingMap.set(s.id, s));

    const incomingNumberMap = new Map<string, Student>();
    newOrUpdatedStudents.forEach((s) => {
      if (s.studentNumber) incomingNumberMap.set(s.studentNumber.trim().toLowerCase(), s);
    });

    const mergedStudents: Student[] = [];
    const processedIds = new Set<string>();

    students.forEach((existing) => {
      const byId = incomingMap.get(existing.id);
      const byNum = existing.studentNumber
        ? incomingNumberMap.get(existing.studentNumber.trim().toLowerCase())
        : null;
      const replacement = byId || byNum;

      if (replacement) {
        mergedStudents.push(replacement);
        processedIds.add(replacement.id);
      } else {
        mergedStudents.push(existing);
      }
    });

    newOrUpdatedStudents.forEach((incoming) => {
      if (!processedIds.has(incoming.id)) {
        mergedStudents.unshift(incoming);
      }
    });

    handleUpdateStudents(mergedStudents);
    setEnsembles(updatedEnsembles);
    saveEnsembles(updatedEnsembles);

    showNotification(
      `Toplu içe aktarma tamamlandı: ${summary.added} yeni öğrenci eklendi, ${summary.updated} öğrenci güncellendi.`
    );
  };

  const handleSaveStudent = (savedStudent: Student) => {
    const prevStudents = [...students];
    const prevEnsembles = [...ensembles];
    const exists = students.some((s) => s.id === savedStudent.id);
    pushUndoAction(
      exists ? `"${savedStudent.fullName}" düzenlemesi` : `"${savedStudent.fullName}" yeni kaydı`,
      () => {
        handleUpdateStudents(prevStudents);
        setEnsembles(prevEnsembles);
        saveEnsembles(prevEnsembles);
      }
    );

    let updatedStudents: Student[];
    if (exists) {
      updatedStudents = students.map((s) => (s.id === savedStudent.id ? savedStudent : s));
    } else {
      updatedStudents = [savedStudent, ...students];
    }
    handleUpdateStudents(updatedStudents);

    // Bidirectional sync: update ensembles so studentIds and studentRoles match savedStudent.assignedEnsembleIds
    const assignedIds = new Set(savedStudent.assignedEnsembleIds || []);
    const updatedEnsembles = ensembles.map((ens) => {
      const isAssigned = assignedIds.has(ens.id);
      const hasStudent = ens.studentIds.includes(savedStudent.id);

      if (isAssigned && !hasStudent) {
        return {
          ...ens,
          studentIds: [...ens.studentIds.filter((id) => id !== 'temp-id'), savedStudent.id],
          studentRoles: {
            ...ens.studentRoles,
            [savedStudent.id]: ens.studentRoles[savedStudent.id] || 'Topluluk Üyesi'
          }
        };
      } else if (!isAssigned && hasStudent) {
        const newRoles = { ...ens.studentRoles };
        delete newRoles[savedStudent.id];
        return {
          ...ens,
          studentIds: ens.studentIds.filter((id) => id !== savedStudent.id),
          studentRoles: newRoles
        };
      }
      return ens;
    });

    setEnsembles(updatedEnsembles);
    saveEnsembles(updatedEnsembles);

    if (activeStudentForModal && activeStudentForModal.id === savedStudent.id) {
      setActiveStudentForModal(savedStudent);
    }
  };

  const handleDeleteStudent = (studentId: string) => {
    const studentToDelete = students.find((s) => s.id === studentId);
    const prevStudents = [...students];
    const prevEnsembles = [...ensembles];
    pushUndoAction(
      `"${studentToDelete?.fullName || 'Öğrenci'}" silme işlemi`,
      () => {
        handleUpdateStudents(prevStudents);
        setEnsembles(prevEnsembles);
        saveEnsembles(prevEnsembles);
      }
    );

    const updated = students.filter((s) => s.id !== studentId);
    handleUpdateStudents(updated);

    // Remove student from all ensembles
    const updatedEnsembles = ensembles.map((ens) => {
      if (ens.studentIds.includes(studentId)) {
        const newRoles = { ...ens.studentRoles };
        delete newRoles[studentId];
        return {
          ...ens,
          studentIds: ens.studentIds.filter((id) => id !== studentId),
          studentRoles: newRoles
        };
      }
      return ens;
    });
    setEnsembles(updatedEnsembles);
    saveEnsembles(updatedEnsembles);

    if (activeStudentForModal?.id === studentId) {
      setActiveStudentForModal(null);
    }
  };

  // Ensembles Handlers
  const handleSaveEnsemble = (ens: Ensemble) => {
    // Sanitize studentIds so only existing students are preserved
    const validStudentIdSet = new Set(students.map((s) => s.id));
    const sanitizedStudentIds = Array.from(
      new Set((ens.studentIds || []).filter((id) => validStudentIdSet.has(id)))
    );
    const sanitizedEns: Ensemble = {
      ...ens,
      studentIds: sanitizedStudentIds
    };

    const exists = ensembles.some((e) => e.id === sanitizedEns.id);
    const updatedEns = exists ? ensembles.map((e) => (e.id === sanitizedEns.id ? sanitizedEns : e)) : [...ensembles, sanitizedEns];
    setEnsembles(updatedEns);
    saveEnsembles(updatedEns);

    // Bidirectional sync: update students' assignedEnsembleIds
    const ensStudentIds = new Set(sanitizedStudentIds);
    let studentsChanged = false;
    const updatedStudents = students.map((s) => {
      const inEnsemble = ensStudentIds.has(s.id);
      const currentAssigned = s.assignedEnsembleIds || [];
      const hasId = currentAssigned.includes(ens.id);

      if (inEnsemble && !hasId) {
        studentsChanged = true;
        return {
          ...s,
          assignedEnsembleIds: [...currentAssigned, ens.id]
        };
      } else if (!inEnsemble && hasId) {
        studentsChanged = true;
        return {
          ...s,
          assignedEnsembleIds: currentAssigned.filter((id) => id !== ens.id)
        };
      }
      return s;
    });

    if (studentsChanged) {
      handleUpdateStudents(updatedStudents);
    }
  };

  const handleDeleteEnsemble = (ensId: string) => {
    const updated = ensembles.filter((e) => e.id !== ensId);
    setEnsembles(updated);
    saveEnsembles(updated);

    // Remove ensemble id from all students
    const updatedStudents = students.map((s) => {
      if (s.assignedEnsembleIds?.includes(ensId)) {
        return {
          ...s,
          assignedEnsembleIds: s.assignedEnsembleIds.filter((id) => id !== ensId)
        };
      }
      return s;
    });
    handleUpdateStudents(updatedStudents);
  };

  // Archive Handlers
  const handleSaveArchiveItem = (item: ArchiveItem) => {
    const exists = archiveItems.some((a) => a.id === item.id);
    const updated = exists
      ? archiveItems.map((a) => (a.id === item.id ? item : a))
      : [item, ...archiveItems];
    setArchiveItems(updated);
    saveArchiveItems(updated);
  };

  const handleDeleteArchiveItem = (itemId: string) => {
    const updated = archiveItems.filter((a) => a.id !== itemId);
    setArchiveItems(updated);
    saveArchiveItems(updated);
  };

  // Lesson Plans Handlers
  const handleSavePlan = (plan: LessonPlan) => {
    const prevPlans = [...lessonPlans];
    const exists = lessonPlans.some((p) => p.id === plan.id);
    pushUndoAction(
      `"${plan.title}" ders planı işlemi`,
      () => {
        setLessonPlans(prevPlans);
        saveLessonPlans(prevPlans);
      }
    );

    const updated = exists
      ? lessonPlans.map((p) => (p.id === plan.id ? plan : p))
      : [plan, ...lessonPlans];
    setLessonPlans(updated);
    saveLessonPlans(updated);
    showNotification(`"${plan.title}" ders planı başarıyla kaydedildi.`);
  };

  const handleDeletePlan = (planId: string) => {
    const plan = lessonPlans.find((p) => p.id === planId);
    const prevPlans = [...lessonPlans];
    pushUndoAction(
      plan ? `"${plan.title}" plan silme işlemi` : 'Ders planı silme işlemi',
      () => {
        setLessonPlans(prevPlans);
        saveLessonPlans(prevPlans);
      }
    );

    const updated = lessonPlans.filter((p) => p.id !== planId);
    setLessonPlans(updated);
    saveLessonPlans(updated);
    showNotification(plan ? `"${plan.title}" planı silindi.` : 'Ders planı silindi.');
  };

  // Presentations Handlers (PowerPoint PPT / PPTX)
  const handleSavePresentation = (pres: LessonPresentation) => {
    const exists = presentations.some((p) => p.id === pres.id);
    const updated = exists
      ? presentations.map((p) => (p.id === pres.id ? pres : p))
      : [pres, ...presentations];
    setPresentations(updated);
    savePresentations(updated);
  };

  const handleDeletePresentation = (presId: string) => {
    const updated = presentations.filter((p) => p.id !== presId);
    setPresentations(updated);
    savePresentations(updated);
  };

  // Department Minutes Handlers
  const handleSaveMinutes = (min: DepartmentMinutes) => {
    const exists = departmentMinutes.some((m) => m.id === min.id);
    const updated = exists
      ? departmentMinutes.map((m) => (m.id === min.id ? min : m))
      : [min, ...departmentMinutes];
    setDepartmentMinutes(updated);
    saveDepartmentMinutes(updated);
  };

  const handleDeleteMinutes = (minId: string) => {
    const updated = departmentMinutes.filter((m) => m.id !== minId);
    setDepartmentMinutes(updated);
    saveDepartmentMinutes(updated);
  };

  // Calendar & Schedule Handlers
  const handleSaveEvent = (evt: CalendarEvent) => {
    const exists = calendarEvents.some((e) => e.id === evt.id);
    const updated = exists
      ? calendarEvents.map((e) => (e.id === evt.id ? evt : e))
      : [evt, ...calendarEvents];
    setCalendarEvents(updated);
    saveCalendarEvents(updated);
  };

  const handleDeleteEvent = (evtId: string) => {
    const updated = calendarEvents.filter((e) => e.id !== evtId);
    setCalendarEvents(updated);
    saveCalendarEvents(updated);
  };

  const handleSaveScheduleSlot = (slot: WeeklyScheduleSlot) => {
    const exists = weeklySlots.some((s) => s.id === slot.id);
    const updated = exists ? weeklySlots.map((s) => (s.id === slot.id ? slot : s)) : [...weeklySlots, slot];
    setWeeklySlots(updated);
    saveWeeklySchedule(updated);
  };

  const handleDeleteScheduleSlot = (slotId: string) => {
    const updated = weeklySlots.filter((s) => s.id !== slotId);
    setWeeklySlots(updated);
    saveWeeklySchedule(updated);
  };

  // Available unique instrument names from students
  const availableInstruments = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.instrumentInfo?.playsInstrument && s.instrumentInfo?.instrumentName?.trim()) {
        set.add(s.instrumentInfo.instrumentName.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);

  // Counts of students by lesson status (only for students who play an instrument)
  const statusCounts = useMemo(() => {
    let ongoing = 0;
    let paused = 0;
    let dropped = 0;
    students.forEach((s) => {
      if (s.instrumentInfo?.playsInstrument) {
        const status = s.instrumentInfo?.lessonStatus || s.lessonStatus;
        if (status === 'Ara Verdi') paused++;
        else if (status === 'Bıraktı') dropped++;
        else ongoing++;
      }
    });
    return { ongoing, paused, dropped, totalInstrumentalists: ongoing + paused + dropped };
  }, [students]);

  // Filtered and Sorted Students (Küçükten Büyüğe Okul Öncesi A-E -> 1-A -> 12-A)
  const filteredStudents = useMemo(() => {
    const list = students.filter((student) => {
      const matchesSearch =
        !searchQuery.trim() ||
        turkishIncludes(student.fullName, searchQuery) ||
        turkishIncludes(student.studentNumber, searchQuery) ||
        turkishIncludes(student.grade, searchQuery) ||
        phoneMatches(student.studentPhone, searchQuery) ||
        phoneMatches(student.parentInfo?.motherPhone, searchQuery) ||
        phoneMatches(student.parentInfo?.fatherPhone, searchQuery) ||
        turkishIncludes(student.parentInfo?.motherName, searchQuery) ||
        turkishIncludes(student.parentInfo?.fatherName, searchQuery) ||
        (student.instrumentInfo?.playsInstrument &&
          turkishIncludes(student.instrumentInfo.instrumentName, searchQuery)) ||
        (student.instrumentInfo?.playsInstrument &&
          turkishIncludes(student.instrumentInfo.instructorName, searchQuery)) ||
        (student.instrumentInfo?.repertoireSongs &&
          student.instrumentInfo.repertoireSongs.some((s) => turkishIncludes(s.title, searchQuery)));

      const matchesInstrument = !filterInstrumentOnly || Boolean(student.instrumentInfo?.playsInstrument);
      const matchesGrade = filterGrade === 'all' || student.grade === filterGrade;
      const matchesEnsemble =
        filterEnsembleId === 'all' ||
        (student.assignedEnsembleIds && student.assignedEnsembleIds.includes(filterEnsembleId));

      // Filter: Enstrüman Eğitimi Durumu (Devam Ediyor, Ara Verdi, Bıraktı)
      const currentStatus = student.instrumentInfo?.lessonStatus || student.lessonStatus || (student.instrumentInfo?.playsInstrument ? 'Devam Ediyor' : undefined);
      const matchesLessonStatus =
        filterLessonStatus === 'all'
          ? true
          : Boolean(student.instrumentInfo?.playsInstrument && currentStatus === filterLessonStatus);

      // Filter: Belirli Enstrüman Filtrelemesi
      const matchesInstrumentName =
        filterInstrumentName === 'all' ||
        (filterInstrumentName === 'none'
          ? !student.instrumentInfo.playsInstrument
          : student.instrumentInfo.playsInstrument &&
            student.instrumentInfo.instrumentName?.toLowerCase().trim() === filterInstrumentName.toLowerCase().trim());

      return (
        matchesSearch &&
        matchesInstrument &&
        matchesGrade &&
        matchesEnsemble &&
        matchesLessonStatus &&
        matchesInstrumentName
      );
    });

    const sorted = sortStudents(list, sortOption);
    const q = searchQuery.trim().toLowerCase();
    const qDigits = searchQuery.replace(/\D/g, '');
    if (!q) {
      return sorted;
    }

    // Number & Search prioritization:
    // Priority 1: Exact match on student number
    // Priority 2: Student number starts with search query (e.g. "104", "105")
    // Priority 3: Phone number matches (student, mother or father phone)
    // Priority 4: Student number contains search query (e.g. "210")
    // Priority 5: Full name starts with search query or words start with search query
    // Priority 6: Other matches
    return [...sorted].sort((a, b) => {
      const aNum = (a.studentNumber || '').trim().toLowerCase();
      const bNum = (b.studentNumber || '').trim().toLowerCase();

      const matchesPhone = (s: Student) => {
        if (!qDigits || qDigits.length < 3) return false;
        return (
          phoneMatches(s.studentPhone, searchQuery) ||
          phoneMatches(s.parentInfo?.motherPhone, searchQuery) ||
          phoneMatches(s.parentInfo?.fatherPhone, searchQuery)
        );
      };

      const getTier = (num: string, student: Student) => {
        if (num === q) return 1; // Exact number match
        if (num.startsWith(q)) return 2; // Number starts with query
        if (matchesPhone(student)) return 3; // Phone number match
        if (num.includes(q)) return 4; // Number contains query
        const name = student.fullName.toLowerCase();
        if (name.startsWith(q) || name.split(/\s+/).some((part) => part.startsWith(q))) return 5;
        return 6;
      };

      const tierA = getTier(aNum, a);
      const tierB = getTier(bNum, b);

      if (tierA !== tierB) {
        return tierA - tierB;
      }
      return 0;
    });
  }, [
    students,
    searchQuery,
    filterInstrumentOnly,
    filterGrade,
    filterEnsembleId,
    filterLessonStatus,
    filterInstrumentName,
    sortOption
  ]);

  const inspectedStudent = useMemo(() => {
    if (inspectedStudentId) {
      return students.find((s) => s.id === inspectedStudentId) || filteredStudents[0] || students[0];
    }
    return filteredStudents[0] || students[0] || null;
  }, [students, inspectedStudentId, filteredStudents]);

  const ensembleNamesMap = useMemo(() => {
    const map: Record<string, string> = {};
    ensembles.forEach((e) => {
      map[e.id] = e.name;
    });
    return map;
  }, [ensembles]);

  // Dynamic day calculation for Daily Lesson Flow
  const todayDayName = useMemo(() => {
    const dayIndex = new Date().getDay();
    switch (dayIndex) {
      case 1:
        return 'Pazartesi';
      case 2:
        return 'Salı';
      case 3:
        return 'Çarşamba';
      case 4:
        return 'Perşembe';
      case 5:
        return 'Cuma';
      case 6:
        return 'Cumartesi';
      case 0:
        return 'Pazar';
      default:
        return 'Pazartesi';
    }
  }, []);

  // Dashboard Daily Flow & Etüt/Prova Reminders State
  const [dashboardScheduleDay, setDashboardScheduleDay] = useState<string>(todayDayName);
  const [dashboardScheduleTab, setDashboardScheduleTab] = useState<'dersler' | 'hatirlatici'>('dersler');
  const [quickReminderTitle, setQuickReminderTitle] = useState<string>('');
  const [quickReminderType, setQuickReminderType] = useState<'prova' | 'etut' | 'not'>('prova');
  const [quickReminderTime, setQuickReminderTime] = useState<string>('');

  const todayFormattedDateText = useMemo(() => {
    return new Date().toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      weekday: 'long'
    });
  }, []);

  const todayDateStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [currentClockTime, setCurrentClockTime] = useState<string>(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentClockTime(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Helper to convert 'HH:mm' to minutes from midnight
  const timeToMinutes = (timeStr: string | undefined): number => {
    if (!timeStr || !timeStr.includes(':')) return -1;
    const [h, m] = timeStr.trim().split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return -1;
    return h * 60 + m;
  };

  // Dashboard Live Active or Next Lesson (Accurate Real-Time Synchronization)
  const dashboardActiveOrNextLesson = useMemo(() => {
    const curMin = timeToMinutes(currentClockTime);
    if (curMin < 0) return null;

    const todaySlots = weeklySlots
      .filter((s) => s.day === todayDayName)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    // 1. Is active right now?
    const active = todaySlots.find((s) => {
      const start = timeToMinutes(s.startTime);
      const end = timeToMinutes(s.endTime);
      return curMin >= start && curMin < end;
    });

    if (active) {
      const endMin = timeToMinutes(active.endTime);
      const remainingMins = Math.max(0, endMin - curMin);
      return {
        isActive: true,
        slot: active,
        day: todayDayName,
        remainingMins,
        label: `Şu Anda Derstesiniz (${active.startTime} - ${active.endTime})`
      };
    }

    // 2. Next today?
    const upcomingToday = todaySlots.find((s) => {
      const start = timeToMinutes(s.startTime);
      return start > curMin;
    });

    if (upcomingToday) {
      const startMin = timeToMinutes(upcomingToday.startTime);
      const diffMins = Math.max(0, startMin - curMin);
      return {
        isActive: false,
        slot: upcomingToday,
        day: todayDayName,
        diffMins,
        label: `Bugün saat ${upcomingToday.startTime}`
      };
    }

    // 3. Next upcoming school day?
    const dayCycle = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
    const curIdx = dayCycle.indexOf(todayDayName);

    for (let offset = 1; offset <= 5; offset++) {
      const targetIdx = (curIdx >= 0 ? (curIdx + offset) : (offset - 1)) % 5;
      const targetDay = dayCycle[targetIdx];
      const targetSlots = weeklySlots
        .filter((s) => s.day === targetDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      if (targetSlots.length > 0) {
        const nextSlot = targetSlots[0];
        return {
          isActive: false,
          slot: nextSlot,
          day: targetDay,
          diffMins: null,
          label: `${targetDay} saat ${nextSlot.startTime}`
        };
      }
    }

    return null;
  }, [weeklySlots, todayDayName, currentClockTime]);

  // Today's Morning Etüt Sessions for Dashboard
  const dashboardTodayMorningEtuts = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      time?: string;
      studentName?: string;
      studentGrade?: string;
    }> = [];

    calendarEvents.forEach((evt) => {
      if (evt.date === todayDateStr) {
        const isEtut =
          evt.type === 'ek_calisma' ||
          evt.type === 'hatirlatici' ||
          turkishIncludes(evt.title, 'etüt') ||
          turkishIncludes(evt.title, 'etut');

        if (isEtut) {
          const student = students.find((s) => s.id === evt.relatedStudentId);
          list.push({
            id: evt.id,
            title: evt.title,
            time: evt.time || '15:30',
            studentName: student?.fullName,
            studentGrade: student?.grade
          });
        }
      }
    });

    students.forEach((s) => {
      (s.extraWorkSessions || []).forEach((ew) => {
        if (ew.date === todayDateStr) {
          if (!list.some((item) => item.studentName === s.fullName && item.time === ew.time)) {
            list.push({
              id: `ew-${ew.id}`,
              title: ew.topic || 'Bireysel Etüt',
              time: ew.time || '16:00',
              studentName: s.fullName,
              studentGrade: s.grade
            });
          }
        }
      });
    });

    return list.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [calendarEvents, students, todayDateStr]);

  const currentDashboardSlots = useMemo(() => {
    return weeklySlots
      .filter((s) => s.day === dashboardScheduleDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [weeklySlots, dashboardScheduleDay]);

  // Unified list of etüt, prova and reminders from calendar events + student extra sessions
  const allRemindersAndRehearsals = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      time?: string;
      type: 'prova' | 'etut' | 'not';
      description?: string;
      location?: string;
      date: string;
      completed: boolean;
      source: 'calendar' | 'student';
    }> = [];

    calendarEvents.forEach((evt) => {
      const isRelevant =
        evt.type === 'prova' ||
        evt.type === 'ek_calisma' ||
        evt.type === 'hatirlatici' ||
        evt.type === 'konser' ||
        evt.type === 'ders_harici_etkinlik' ||
        (evt.title && /prova|etüt|etüd|çalışma|not|hatırla/i.test(evt.title));

      if (isRelevant) {
        let mappedType: 'prova' | 'etut' | 'not' = 'not';
        if (evt.type === 'prova' || /prova/i.test(evt.title)) mappedType = 'prova';
        else if (evt.type === 'ek_calisma' || /etüt|etüd/i.test(evt.title)) mappedType = 'etut';

        list.push({
          id: evt.id,
          title: evt.title,
          time: evt.time,
          type: mappedType,
          description: evt.description,
          location: evt.location,
          date: evt.date,
          completed: Boolean(evt.isCompleted || evt.completed),
          source: 'calendar'
        });
      }
    });

    // Also include student extra work sessions (etütler)
    students.forEach((std) => {
      (std.extraWorkSessions || []).forEach((session) => {
        list.push({
          id: `std-extra-${session.id}`,
          title: `${std.fullName} • ${session.topic}`,
          time: session.durationMinutes ? `${session.durationMinutes} dk` : undefined,
          type: 'etut',
          description: session.contentNotes + (session.nextGoals ? ` (Hedef: ${session.nextGoals})` : ''),
          location: std.instrumentInfo.playsInstrument ? `${std.instrumentInfo.instrumentName} Odası` : 'Müzik Atölyesi',
          date: session.date,
          completed: false,
          source: 'student'
        });
      });
    });

    return list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return (b.date || '').localeCompare(a.date || '');
    });
  }, [calendarEvents, students]);

  const activeRemindersCount = useMemo(() => {
    return allRemindersAndRehearsals.filter((r) => !r.completed).length;
  }, [allRemindersAndRehearsals]);

  const handleAddQuickDashboardReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickReminderTitle.trim()) return;

    const newEvt: CalendarEvent = {
      id: `evt-quick-${Date.now()}`,
      title: quickReminderTitle.trim(),
      date: todayDateStr,
      time: quickReminderTime.trim() || undefined,
      type: quickReminderType === 'prova' ? 'prova' : quickReminderType === 'etut' ? 'ek_calisma' : 'hatirlatici',
      description: `${quickReminderType === 'prova' ? 'Topluluk Provası' : quickReminderType === 'etut' ? 'Etüt / Ek Çalışma' : 'Hatırlatıcı Not'} (Ana sayfadan eklendi)`,
      priority: 'yuksek',
      isCompleted: false
    };

    handleSaveEvent(newEvt);
    setQuickReminderTitle('');
    setQuickReminderTime('');
    showNotification('Hatırlatıcı başarıyla kaydedildi!');
  };

  const handleToggleReminderDone = (id: string, source: 'calendar' | 'student') => {
    if (source === 'calendar') {
      const target = calendarEvents.find((e) => e.id === id);
      if (target) {
        const isDone = !Boolean(target.isCompleted || target.completed);
        handleSaveEvent({
          ...target,
          isCompleted: isDone,
          completed: isDone
        });
      }
    } else {
      showNotification('Öğrenci etüt kaydı tamamlandı olarak işaretlendi.');
    }
  };

  const handleDeleteReminder = (id: string, source: 'calendar' | 'student') => {
    if (source === 'calendar') {
      handleDeleteEvent(id);
      showNotification('Hatırlatıcı silindi.');
    }
  };

  const todaySlots = useMemo(() => {
    const dayToFilter =
      todayDayName === 'Cumartesi' || todayDayName === 'Pazar' ? 'Pazartesi' : todayDayName;
    const slots = weeklySlots.filter((s) => s.day === dayToFilter);
    return slots.length > 0
      ? slots.sort((a, b) => a.startTime.localeCompare(b.startTime))
      : weeklySlots.slice(0, 4);
  }, [weeklySlots, todayDayName]);

  // Bulk Selection Helpers
  const handleToggleSelectStudent = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredStudents.map((s) => s.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedStudentIds.includes(id));
    if (allSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleClearSelection = () => {
    setSelectedStudentIds([]);
  };

  const handleBulkDeleteStudents = () => {
    if (selectedStudentIds.length === 0) return;
    const updated = students.filter((s) => !selectedStudentIds.includes(s.id));
    handleUpdateStudents(updated);
    if (inspectedStudentId && selectedStudentIds.includes(inspectedStudentId)) {
      setInspectedStudentId(null);
    }
    if (activeStudentForModal && selectedStudentIds.includes(activeStudentForModal.id)) {
      setActiveStudentForModal(null);
    }
    setSelectedStudentIds([]);
    setIsBulkDeleteModalOpen(false);
  };

  const handleOpenBulkMessageModal = (preIds?: string[]) => {
    if (preIds && preIds.length > 0) {
      setBulkMessagePreSelectedIds(preIds);
    } else if (selectedStudentIds.length > 0) {
      setBulkMessagePreSelectedIds(selectedStudentIds);
    } else {
      setBulkMessagePreSelectedIds(filteredStudents.map((s) => s.id));
    }
    setIsBulkMessageOpen(true);
  };

  const handleBackupExport = () => {
    exportAllDataAsJSON();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          const success = importAllDataFromJSON(evt.target.result as string);
          if (success) {
            setStudents(loadStudents());
            setEnsembles(loadEnsembles());
            setArchiveItems(loadArchiveItems());
            setLessonPlans(loadLessonPlans());
            setPresentations(loadPresentations());
            setDepartmentMinutes(loadDepartmentMinutes());
            setCalendarEvents(loadCalendarEvents());
            setWeeklySlots(loadWeeklySchedule());
            alert('Veriler başarıyla içe aktarıldı ve güncellendi!');
          } else {
            alert('Geçersiz yedek dosyası formatı.');
          }
        }
      };
      reader.readAsText(file);
    }
  };

  const handleResetData = () => {
    if (confirm('Tüm verileri varsayılan örnek okul kayıtlarına sıfırlamak istediğinize emin misiniz?')) {
      resetToInitialData();
      setStudents(loadStudents());
      setEnsembles(loadEnsembles());
      setArchiveItems(loadArchiveItems());
      setLessonPlans(loadLessonPlans());
      setPresentations(loadPresentations());
      setDepartmentMinutes(loadDepartmentMinutes());
      setCalendarEvents(loadCalendarEvents());
      setWeeklySlots(loadWeeklySchedule());
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-800 font-sans overflow-hidden flex-col md:flex-row pb-16 md:pb-0">
      {/* Mobile Drawer Backdrop */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs md:hidden animate-in fade-in"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`w-64 bg-slate-900 text-white flex flex-col shadow-xl shrink-0 z-50 transition-all duration-300 ${
          isMobileMenuOpen
            ? 'fixed inset-y-0 left-0 flex animate-in slide-in-from-left duration-200'
            : 'hidden md:flex'
        }`}
      >
        {/* Brand Header (Customizable Title, Logo & School Name) */}
        <div className="p-4 border-b border-slate-800 flex items-center gap-3 group">
          {/* Sol Üst Okul / Kurum Logosu Yükleme & Görüntüleme */}
          <div className="relative group/logo shrink-0">
            <label
              className="w-11 h-11 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-center overflow-hidden cursor-pointer hover:border-blue-400 hover:bg-slate-750 transition-all shadow-xs relative"
              title="Okul Logosu Yükle / Değiştir (Tüm PDF çıktılarına aktarılır)"
            >
              {schoolLogo ? (
                <img
                  src={schoolLogo}
                  alt="Okul Logosu"
                  onError={(e) => {
                    console.warn('Okul logosu görseli gösterilemedi.');
                  }}
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 group-hover/logo:text-blue-400">
                  <Upload className="w-3.5 h-3.5" />
                  <span className="text-[8px] font-bold mt-0.5 uppercase tracking-tighter">Logo</span>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleSchoolLogoUpload}
                className="hidden"
              />
            </label>
            {schoolLogo && (
              <button
                type="button"
                onClick={handleRemoveSchoolLogo}
                className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center justify-center text-[10px] shadow-sm opacity-0 group-hover/logo:opacity-100 transition-opacity cursor-pointer"
                title="Logoyu Kaldır"
              >
                ✕
              </button>
            )}
          </div>

          <div
            onClick={handleOpenEditBrand}
            className="flex-1 min-w-0 cursor-pointer pr-1 group/brand hover:opacity-95 transition-opacity"
            title="Başlık ve Okul Adını Düzenlemek İçin Tıklayın"
          >
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-bold tracking-tight text-blue-400 font-sans flex items-center gap-1.5 truncate">
                <Music className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="truncate">{portalTitle}</span>
              </h1>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenEditBrand();
                }}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                title="Başlık ve Okul Adını Düzenle"
              >
                <Edit className="w-3 h-3" />
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider font-mono truncate">
              {schoolName}
            </p>
          </div>
          {isMobileMenuOpen && (
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 shrink-0"
            >
              ✕
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto no-scrollbar">
          <button
            onClick={() => {
              setActiveTab('students');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'students'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <Users className="w-4 h-4 opacity-90 text-blue-400" />
              <span>Öğrencilerim</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
              {students.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('ensembles');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'ensembles'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <GraduationCap className="w-4 h-4 opacity-90 text-blue-400" />
              <span>Kulüpler & Korolar</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
              {ensembles.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('calendar');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'calendar'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 opacity-90 text-blue-400" />
              <span>Ders Programı</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
              {weeklySlots.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('plans');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'plans'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <Presentation className="w-4 h-4 opacity-90 text-blue-400" />
              <span>Ders Planı & PPT</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
              {lessonPlans.length + presentations.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('archive');
              setArchiveSubTab('all');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'archive' && (archiveSubTab === 'all' || archiveSubTab === 'methods' || archiveSubTab === 'all-pieces' || archiveSubTab === 'clubs' || archiveSubTab === 'homework')
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <BookOpen className="w-4 h-4 opacity-90 text-blue-400" />
              <span>Arşiv (PDF/Görsel)</span>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
              {archiveItems.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('archive');
              setArchiveSubTab('reports');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'archive' && archiveSubTab === 'reports'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Öğrenci, veli, ders ve enstrüman şarkı repertuvar raporları"
          >
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-4 h-4 opacity-90 text-emerald-400" />
              <span>Raporlama Merkezi</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
              Yeni
            </span>
          </button>

          {/* Etkinlik Planlama */}
          <button
            onClick={() => {
              setIsEventPlanningOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors text-slate-300 hover:bg-slate-800 hover:text-white"
            title="Etkinlik Planlama: Görevler, Notalar, Kostüm/Beden Ölçüleri ve İletişim"
          >
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 opacity-90 text-purple-400" />
              <span>Etkinlik Planlama</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-400/30">
              {eventPlanningList.length}
            </span>
          </button>

          {/* Nota Kitapçığı */}
          <button
            onClick={() => {
              setIsSheetMusicBookletOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors text-slate-300 hover:bg-slate-800 hover:text-white"
            title="Seçili veya tüm notalardan yazıcı çıktısı için kitapçık / fasikül oluştur"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="w-4 h-4 opacity-90 text-amber-400" />
              <span>Nota Kitapçığı</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-400/30">
              A4 PDF
            </span>
          </button>

          {/* Sınıf Ders Yoklaması & Şarkı Notaları */}
          <button
            onClick={() => {
              setSelectedAttendanceGrade(undefined);
              setIsClassAttendanceModalOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors text-slate-300 hover:bg-slate-800 hover:text-white"
            title="Ders yoklaması al ve öğretilen şarkı notasını (PDF/PNG/JPEG) ekle"
          >
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 opacity-90 text-emerald-400" />
              <span>Ders Yoklaması & Şarkı</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
              {classAttendanceRecords.length}
            </span>
          </button>

          {/* Eser Analizi (Kaç Kişi Çalıyor?) */}
          <button
            onClick={() => {
              setIsRepertoireDistributionOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors text-slate-300 hover:bg-slate-800 hover:text-white"
            title="Aynı eseri kaç kişi çalabiliyor? Enstrüman, etüt ve kulüp ödevlerini filtrele"
          >
            <div className="flex items-center gap-3">
              <Music className="w-4 h-4 opacity-90 text-indigo-400" />
              <span>Eser Analizi (Dağılım)</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-400/30">
              Filtrele
            </span>
          </button>
        </nav>

        {/* Quick Tools & Backup */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider px-2">
            Yönetim & Bulut Senkron
          </div>

          {/* Yönetici Paneli & Canlı Yayın Button */}
          <button
            onClick={() => {
              setIsAdminPanelOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold flex items-center justify-between shadow-md shadow-indigo-950/50 border border-indigo-400/30 transition-all cursor-pointer group"
            title="Yönetici Paneli, Canlı Bulut Senkronizasyonu ve Yetki Ayarları"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-200 group-hover:scale-110 transition-transform" />
              <span>Yönetici Paneli</span>
            </div>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                syncStatus === 'synced'
                  ? 'bg-emerald-500/30 text-emerald-200'
                  : syncStatus === 'syncing'
                  ? 'bg-blue-500/30 text-blue-200'
                  : 'bg-white/20 text-white'
              }`}
            >
              {syncStatus === 'synced' ? 'Canlı' : syncStatus === 'syncing' ? 'Eşitleniyor' : 'Yönet'}
            </span>
          </button>

          {/* Google Drive Button */}
          <button
            onClick={() => setIsDriveBackupModalOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white text-xs font-bold flex items-center justify-between shadow-md shadow-blue-950/50 border border-blue-400/30 transition-all cursor-pointer group"
            title="Google Drive ve Bulut Yedekleme / Geri Yükleme"
          >
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-blue-200 group-hover:scale-110 transition-transform" />
              <span>Google Drive Yedek</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 text-white font-mono">
              Bulut
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setIsDriveBackupModalOpen(true)}
              className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title="Tüm verileri yedekle"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Yedekle</span>
            </button>

            <button
              onClick={() => setIsDriveBackupModalOpen(true)}
              className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="Yedekten geri yükle"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Geri Yükle</span>
            </button>
          </div>

          <button
            onClick={() => setIsExcelExportOpen(true)}
            className="w-full px-2.5 py-2 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 border border-emerald-800/40 transition-colors"
            title="Öğrenci yetenek puanları ve veli görüşmelerini Excel (.xlsx) olarak indir"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Excel Raporu & Gönder</span>
          </button>

          <PWAInstallButton
            variant="sidebar"
            onOpenInstallModal={() => {
              setIsInstallModalOpen(true);
              setIsMobileMenuOpen(false);
            }}
          />

          <button
            onClick={handleResetData}
            className="w-full px-2.5 py-1.5 text-[11px] rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-950/40 flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Örnek Verilere Sıfırla
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0 shadow-2xs z-10 gap-3">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl border border-slate-200"
              title="Menüyü Aç"
            >
              <SlidersHorizontal className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2.5 min-w-0">
              <span className="text-sm font-black text-slate-900 tracking-tight truncate">
                Öğrenci & Enstrüman Takip Portalı
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                {students.length} Kayıtlı Öğrenci
              </span>
            </div>

            {/* Sol Üstte Küçük ve Zarif Geri Al Butonu */}
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className={`text-[11px] px-2.5 py-1 rounded-xl font-bold border flex items-center gap-1.5 transition-all shadow-2xs shrink-0 ${
                undoStack.length > 0
                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 cursor-pointer shadow-xs'
                  : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
              }`}
              title={undoStack.length > 0 ? `Son işlemi geri al (Ctrl+Z): ${undoStack[0].description}` : 'Geri alınacak son işlem yok (Ctrl+Z)'}
            >
              <Undo2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Geri Al</span>
              {undoStack.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[9px] flex items-center justify-center font-mono font-bold leading-none">
                  {undoStack.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsAdminPanelOpen(true)}
              className={`text-xs px-3 py-2 rounded-xl font-bold border flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0 ${
                syncStatus === 'synced'
                  ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
              }`}
              title="Yönetici Paneli & Canlı Bulut Senkronizasyonu"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="hidden lg:inline">Yönetici Paneli</span>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-500'
                    : syncStatus === 'syncing'
                    ? 'bg-blue-500 animate-pulse'
                    : 'bg-amber-500'
                }`}
              />
            </button>

            <PWAInstallButton
              variant="header"
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
            />

            <button
              onClick={() => setIsMetronomeOpen(true)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs px-3 py-2 rounded-xl font-semibold border border-slate-200 flex items-center gap-1.5 transition-colors shadow-2xs"
              title="Metronom & Akort Cihazı Aç"
            >
              <Volume2 className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden lg:inline">Metronom & Akort</span>
            </button>

            <button
              onClick={() => setIsExcelExportOpen(true)}
              className="bg-white hover:bg-slate-100 text-slate-700 text-xs px-3.5 py-2 rounded-xl font-semibold border border-slate-200 flex items-center gap-1.5 shadow-2xs transition-all"
              title="Öğrenci karneleri ve veli görüşmelerini Excel'e aktar"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Excel Raporu</span>
            </button>

            <button
              onClick={() => setIsStudentImportOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="Fotoğraf, veli, enstrüman ve sınıf bilgileriyle toplu öğrenci yükle"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Toplu İçe Aktar</span>
              <span className="sm:hidden">İçe Aktar</span>
            </button>

            <button
              onClick={() => handleOpenBulkMessageModal()}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Toplu Mesaj</span>
            </button>

            <button
              onClick={() => {
                setSelectedParentLetterStudentId(undefined);
                setIsParentLetterOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              title="Velilere antetli mektup yaz, logo ekle, PDF indir ve WhatsApp / Mail ile gönder"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-200" />
              <span className="hidden md:inline">Veli Bilgilendirme Mektubu</span>
              <span className="md:hidden">Veli Mektubu</span>
            </button>

            <button
              onClick={() => {
                setStudentToEdit(null);
                setIsStudentFormOpen(true);
              }}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs px-3.5 py-2 rounded-xl font-semibold flex items-center gap-1.5 shadow-xs transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Yeni Öğrenci</span>
            </button>
          </div>
        </header>

        {/* Dynamic Content Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50 text-slate-800 font-sans p-4 sm:p-6 lg:p-8">
          {/* LIVE PUBLISHED ANNOUNCEMENT BANNER */}
          {(headerNotice || publicShowcase?.headerNotice) && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 text-white shadow-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Megaphone className="w-4 h-4 text-amber-300 shrink-0" />
                <p className="text-xs sm:text-sm font-bold truncate">
                  {headerNotice || publicShowcase?.headerNotice}
                </p>
              </div>
              {isAuthorizedStaff && (
                <button
                  type="button"
                  onClick={() => setIsAdminPanelOpen(true)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold shrink-0 cursor-pointer"
                >
                  Düzenle
                </button>
              )}
            </div>
          )}

          {/* UPCOMING EVENT REMINDERS BANNER */}
          {upcomingEventReminders.length > 0 && (
            <div className="mb-5 p-3.5 sm:p-4 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/5 border border-amber-300/80 rounded-2xl flex items-center justify-between gap-3 flex-wrap shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-xs shrink-0">
                  <Bell className="w-5 h-5 animate-bounce" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-amber-950 uppercase tracking-wide">
                      🔔 YAKLAŞAN ETKİNLİK HATIRLATICISI
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-300">
                      {upcomingEventReminders.length} Yaklaşan Etkinlik
                    </span>
                  </div>
                  <p className="text-xs text-amber-900 font-semibold mt-0.5 truncate">
                    <strong>{upcomingEventReminders[0].title}</strong> — {upcomingEventReminders[0].date} {upcomingEventReminders[0].time ? `(${upcomingEventReminders[0].time})` : ''} •{' '}
                    <span className="underline font-bold">
                      {upcomingEventReminders[0].daysRemaining === 0 ? 'Bugün gerçekleşiyor!' : `${upcomingEventReminders[0].daysRemaining} gün kaldı!`}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEventPlanningOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Etkinlik Planını Aç
                </button>
              </div>
            </div>
          )}

          {/* TAB 1: STUDENTS DIRECTORY & DASHBOARD */}
          {activeTab === 'students' && (
            <div className="grid grid-cols-12 gap-6">
              {/* Left Column: Student List & Detail Panel */}
              <div className="col-span-12 xl:col-span-8 flex flex-col gap-5">
                {/* BİR ALTA İNDİRİLMİŞ, GENİŞ VE OKUNAKLI ÖĞRENCİ ARAMA KUTUSU */}
                <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="w-5 h-5 text-indigo-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Öğrenci, okul no veya telefon no ara (Örn: 104, 0532..., Defne, 6-B)..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-10 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm sm:text-base font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-inner placeholder:text-slate-400 placeholder:font-normal"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center text-xs font-bold transition-all cursor-pointer"
                          title="Aramayı Temizle"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {searchQuery && (
                      <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-bold border border-indigo-200 shrink-0">
                        <span>Arama Sonucu:</span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white font-black text-xs">
                          {filteredStudents.length} Öğrenci
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Header and Filter & Sorting Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                      Sınıf & Öğrenci Listesi
                      <span className="font-normal text-slate-400 text-xs">
                        ({filteredStudents.length} Öğrenci)
                      </span>
                    </h2>

                    {duplicateCheckInfo.duplicatesMergedCount > 0 ? (
                      <button
                        type="button"
                        onClick={handleMergeDuplicates}
                        className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer animate-pulse"
                        title="Aynı okul numaralı veya aynı isimli çift kayıtları tek kayıtta birleştir"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{duplicateCheckInfo.duplicatesMergedCount} Mükerrer Kaydı Birleştir</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleMergeDuplicates}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Mükerrer öğrenci kontrolü yap"
                      >
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        <span>Mükerrer Kontrolü</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Grade Selector */}
                    <select
                      value={filterGrade}
                      onChange={(e) => setFilterGrade(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
                    >
                      <option value="all">Tüm Kademeler</option>
                      {sortGradeList(Array.from(new Set(students.map((s) => s.grade).filter(Boolean)))).map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>

                    {/* Ensemble Selector */}
                    <select
                      value={filterEnsembleId}
                      onChange={(e) => setFilterEnsembleId(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500 max-w-[140px]"
                    >
                      <option value="all">Tüm Kulüpler</option>
                      {ensembles.map((ens) => (
                        <option key={ens.id} value={ens.id}>
                          {ens.name}
                        </option>
                      ))}
                    </select>

                    {/* Specific Instrument Selector */}
                    <select
                      value={filterInstrumentName}
                      onChange={(e) => setFilterInstrumentName(e.target.value)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors focus:outline-none focus:border-blue-500 max-w-[170px] ${
                        filterInstrumentName !== 'all'
                          ? 'bg-blue-50 text-blue-700 border-blue-300 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                      title="Enstrümana göre filtrele"
                    >
                      <option value="all">Tüm Enstrümanlar ({students.filter((s) => s.instrumentInfo.playsInstrument).length})</option>
                      {availableInstruments.map((inst) => {
                        const cnt = students.filter(
                          (s) =>
                            s.instrumentInfo.playsInstrument &&
                            s.instrumentInfo.instrumentName?.toLowerCase().trim() === inst.toLowerCase().trim()
                        ).length;
                        return (
                          <option key={inst} value={inst}>
                            {inst} ({cnt})
                          </option>
                        );
                      })}
                      <option value="none">Enstrüman Çalmayanlar ({students.filter((s) => !s.instrumentInfo.playsInstrument).length})</option>
                    </select>

                    {/* Lesson Status Filter: Devam Ediyor / Ara Verdi / Bıraktı */}
                    <select
                      value={filterLessonStatus}
                      onChange={(e) => setFilterLessonStatus(e.target.value)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors focus:outline-none focus:border-blue-500 ${
                        filterLessonStatus === 'Devam Ediyor'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold'
                          : filterLessonStatus === 'Ara Verdi'
                          ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold'
                          : filterLessonStatus === 'Bıraktı'
                          ? 'bg-rose-50 text-rose-800 border-rose-300 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                      title="Enstrüman eğitim durumuna göre filtrele"
                    >
                      <option value="all">Tüm Durumlar ({statusCounts.totalInstrumentalists})</option>
                      <option value="Devam Ediyor">🟢 Devam Edenler ({statusCounts.ongoing})</option>
                      <option value="Ara Verdi">🟡 Ara Verenler ({statusCounts.paused})</option>
                      <option value="Bıraktı">🔴 Bırakanlar ({statusCounts.dropped})</option>
                    </select>

                    {/* Reset Filters button if any active */}
                    {(filterGrade !== 'all' ||
                      filterEnsembleId !== 'all' ||
                      filterInstrumentName !== 'all' ||
                      filterLessonStatus !== 'all' ||
                      filterInstrumentOnly) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterGrade('all');
                          setFilterEnsembleId('all');
                          setFilterInstrumentName('all');
                          setFilterLessonStatus('all');
                          setFilterInstrumentOnly(false);
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                        title="Tüm filtreleri sıfırla"
                      >
                        ✕ Sıfırla
                      </button>
                    )}

                    {/* Sırala Dropdown Menu */}
                    <div className="relative" ref={sortDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                          isSortDropdownOpen
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Öğrenci sıralama kriterini seçin"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Sırala</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                            isSortDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isSortDropdownOpen && (
                        <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 p-1.5 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                          <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Sıralama Seçenekleri
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOption('name-asc');
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              sortOption === 'name-asc'
                                ? 'bg-blue-50 text-blue-700 font-extrabold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>🔤 İsim (A - Z)</span>
                            {sortOption === 'name-asc' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOption('name-desc');
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              sortOption === 'name-desc'
                                ? 'bg-blue-50 text-blue-700 font-extrabold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>🔤 İsim (Z - A)</span>
                            {sortOption === 'name-desc' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOption('number-asc');
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              sortOption === 'number-asc'
                                ? 'bg-blue-50 text-blue-700 font-extrabold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>🔢 Okul No (Küçükten Büyüğe)</span>
                            {sortOption === 'number-asc' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOption('number-desc');
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              sortOption === 'number-desc'
                                ? 'bg-blue-50 text-blue-700 font-extrabold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>🔢 Okul No (Büyükten Küçüğe)</span>
                            {sortOption === 'number-desc' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOption('grade-asc');
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              sortOption === 'grade-asc'
                                ? 'bg-blue-50 text-blue-700 font-extrabold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>🏫 Sınıf ve No (1 → 12)</span>
                            {sortOption === 'grade-asc' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOption('grade-desc');
                              setIsSortDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between transition-colors cursor-pointer ${
                              sortOption === 'grade-desc'
                                ? 'bg-blue-50 text-blue-700 font-extrabold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span>🏫 Sınıf (12 → 1)</span>
                            {sortOption === 'grade-desc' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bulk Selection Bar / Actions */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors cursor-pointer select-none"
                    >
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                          filteredStudents.length > 0 &&
                          filteredStudents.every((s) => selectedStudentIds.includes(s.id))
                            ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                            : selectedStudentIds.some((id) =>
                                filteredStudents.some((s) => s.id === id)
                              )
                            ? 'bg-blue-100 border-blue-400 text-blue-700'
                            : 'border-slate-300 bg-white hover:border-slate-400'
                        }`}
                      >
                        {filteredStudents.length > 0 &&
                        filteredStudents.every((s) => selectedStudentIds.includes(s.id)) ? (
                          <CheckCircle className="w-3.5 h-3.5 fill-current" />
                        ) : selectedStudentIds.some((id) =>
                            filteredStudents.some((s) => s.id === id)
                          ) ? (
                          <span className="w-2 h-0.5 bg-blue-600 rounded" />
                        ) : null}
                      </div>
                      <span>Tümünü Seç ({filteredStudents.length})</span>
                    </button>

                    {selectedStudentIds.length > 0 && (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {selectedStudentIds.length} Öğrenci Seçildi
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedStudentIds.length > 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsBulkMeetingModalOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                          title="Seçilen öğrencilere veli görüşme detayları ekle"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>+ Veli Görüşmesi ({selectedStudentIds.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsBulkExtraWorkModalOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                          title="Seçilen öğrencilere ek çalışma (etüt) ekle"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>+ Ek Çalışma ({selectedStudentIds.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenBulkMessageModal(selectedStudentIds)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                          title="Seçilen öğrencilerin velilerine toplu mesaj gönder"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Mesaj ({selectedStudentIds.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsExcelExportOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                          title="Seçilen öğrencileri ve puanlarını Excel'e aktar"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Excel'e Aktar ({selectedStudentIds.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsBulkDeleteModalOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          title="Seçilen öğrencileri toplu sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Seçilenleri Sil ({selectedStudentIds.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleClearSelection}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          Seçimi Kaldır
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAttendanceGrade(undefined);
                            setIsClassAttendanceModalOpen(true);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          title="Hangi sınıfın dersi var ise yoklamayı al ve öğretilen şarkı notasını (PDF/PNG/JPEG) ekle"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Ders Yoklaması & Şarkı</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsRepertoireDistributionOpen(true)}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          title="Aynı eseri kaç kişi çalabiliyor? Enstrüman, etüt ve kulüp ödevlerini filtrele"
                        >
                          <Music className="w-3.5 h-3.5" />
                          <span>Eser Analizi (Kaç Kişi Çalıyor?)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsExcelExportOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                          title="Tüm sınıf listesi, yetenek puanları ve veli görüşmelerini Excel (.xlsx) olarak indir"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Excel</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Grid of Student Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredStudents.map((student) => {
                    const isInspected = inspectedStudent?.id === student.id;
                    const isSelected = selectedStudentIds.includes(student.id);

                    return (
                      <div
                        key={student.id}
                        onClick={() => setInspectedStudentId(student.id)}
                        onDoubleClick={() => setActiveStudentForModal(student)}
                      >
                        <StudentCard
                          student={student}
                          isSelected={isSelected}
                          onSelectStudent={handleToggleSelectStudent}
                          onOpenDetailModal={() => {
                            setActiveStudentForModal(student);
                            setInspectedStudentId(student.id);
                          }}
                          onOpenDirectMessage={(std) => setDirectMessageStudent(std)}
                          onOpenParentLetter={(std) => {
                            setSelectedParentLetterStudentId(std.id);
                            setIsParentLetterOpen(true);
                          }}
                          onOpenMeetingModal={(std) => {
                            setActiveStudentForModal(std);
                            setModalInitialTab('meetings');
                            setOpenModalAddForm(true);
                          }}
                          onOpenExtraWorkModal={(std) => {
                            setActiveStudentForModal(std);
                            setModalInitialTab('extraWork');
                            setOpenModalAddForm(true);
                          }}
                          ensembleNames={ensembleNamesMap}
                          searchQuery={searchQuery}
                        />
                      </div>
                    );
                  })}

                  {/* Add New Student Card Trigger */}
                  <div
                    onClick={() => {
                      setStudentToEdit(null);
                      setIsStudentFormOpen(true);
                    }}
                    className="bg-white p-4 rounded-2xl border border-dashed border-slate-300 shadow-2xs flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 transition-all group min-h-[220px]"
                  >
                    <div className="w-14 h-14 bg-slate-50 rounded-2xl mb-3 flex items-center justify-center text-slate-400 text-2xl border-2 border-dashed border-slate-200 group-hover:border-blue-400 group-hover:text-blue-600 group-hover:scale-105 transition-all">
                      +
                    </div>
                    <p className="text-xs font-bold text-slate-700 uppercase tracking-tight group-hover:text-blue-600">
                      Yeni Öğrenci
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">Sınıf, Enstrüman & Veli</p>
                  </div>
                </div>

                {/* Student In-Depth Detail Panel */}
                {inspectedStudent && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col shadow-2xs">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <img
                          src={inspectedStudent.photoUrl}
                          alt={inspectedStudent.fullName}
                          className="w-12 h-12 rounded-2xl object-cover border-2 border-blue-500 shadow-xs"
                        />
                        <div>
                          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">
                            {inspectedStudent.fullName}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Okul No: #{inspectedStudent.studentNumber} • {inspectedStudent.grade} Sınıfı
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDirectMessageStudent(inspectedStudent)}
                          className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                          title="Öğrenciye doğrudan WhatsApp veya SMS ile mesaj gönder"
                        >
                          <span>💬</span>
                          <span>Öğrenciye Mesaj</span>
                        </button>
                        <button
                          onClick={() => setActiveStudentForModal(inspectedStudent)}
                          className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-xs"
                        >
                          Tam Detay & Gelişim
                        </button>
                        <button
                          onClick={() => {
                            setStudentToEdit(inspectedStudent);
                            setIsStudentFormOpen(true);
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 border border-slate-200 transition-colors"
                        >
                          Düzenle
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Parent Info & Instrument */}
                      <div className="space-y-3">
                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Veli İletişim Bilgileri
                          </p>
                          <div className="mt-2 space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-500">Anne:</span>
                              <span className="font-semibold text-slate-800">
                                {inspectedStudent.parentInfo.motherName || '-'} ({inspectedStudent.parentInfo.motherPhone || '-'})
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500">Baba:</span>
                              <span className="font-semibold text-slate-800">
                                {inspectedStudent.parentInfo.fatherName || '-'} ({inspectedStudent.parentInfo.fatherPhone || '-'})
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Music & Instrument Info */}
                        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Müzik Gelişimi & Enstrüman
                          </p>
                          <div className="mt-1.5">
                            {inspectedStudent.instrumentInfo.playsInstrument ? (
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-bold text-slate-800">
                                    {inspectedStudent.instrumentInfo.instrumentName}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-medium">
                                    ({inspectedStudent.instrumentInfo.level || 'Orta'})
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                      (inspectedStudent.instrumentInfo.lessonStatus || inspectedStudent.lessonStatus) === 'Devam Ediyor'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : (inspectedStudent.instrumentInfo.lessonStatus || inspectedStudent.lessonStatus) === 'Ara Verdi'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                        : 'bg-rose-50 text-rose-700 border-rose-200'
                                    }`}
                                  >
                                    ● {inspectedStudent.instrumentInfo.lessonStatus || inspectedStudent.lessonStatus || 'Devam Ediyor'}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 font-medium">
                                Enstrüman kaydı yok
                              </p>
                            )}
                          </div>
                          {inspectedStudent.instrumentInfo.instructorName && (
                            <p className="text-[11px] text-slate-500 italic mt-0.5">
                              Ders Aldığı Eğitmen: {inspectedStudent.instrumentInfo.instructorName} ({inspectedStudent.instrumentInfo.institution || 'Özel Ders'})
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right: Extra Work & Notes */}
                      <div className="space-y-3">
                        <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 h-full flex flex-col justify-between">
                          <div>
                            <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                              Son Ek Çalışma / Etüt
                            </p>
                            {inspectedStudent.extraWorkSessions && inspectedStudent.extraWorkSessions.length > 0 ? (
                              <div className="mt-2 text-xs leading-relaxed text-slate-700 font-medium space-y-1">
                                <p className="font-bold text-slate-800">
                                  {inspectedStudent.extraWorkSessions[0].date} - {inspectedStudent.extraWorkSessions[0].topic}
                                </p>
                                <p className="text-[11px] text-slate-600">
                                  {inspectedStudent.extraWorkSessions[0].contentNotes}
                                </p>
                                {inspectedStudent.extraWorkSessions[0].nextGoals && (
                                  <p className="text-[10px] text-blue-700 mt-2 italic font-semibold">
                                    Hedef: {inspectedStudent.extraWorkSessions[0].nextGoals}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500 mt-2">
                                Henüz kayıtlı ek çalışma bulunmuyor. Detay modalından ekleyebilirsiniz.
                              </p>
                            )}
                          </div>

                          <div className="pt-3 mt-3 border-t border-blue-100 flex items-center justify-between text-[11px] text-blue-700">
                            <span className="truncate max-w-[80%]" title={inspectedStudent.assignedEnsembleIds.map((id) => ensembleNamesMap[id] || id).filter(Boolean).join(', ')}>
                              Topluluk / Kulüpler: {inspectedStudent.assignedEnsembleIds.length > 0 
                                ? inspectedStudent.assignedEnsembleIds.map((id) => ensembleNamesMap[id] || id).filter(Boolean).join(', ') 
                                : 'Genel Koro'}
                            </span>
                            <button
                              onClick={() => setActiveStudentForModal(inspectedStudent)}
                              className="font-bold underline hover:text-blue-900"
                            >
                              Tüm Geçmişi Aç →
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Dark Daily Schedule & Quick Access Widget */}
              <div className="col-span-12 xl:col-span-4 flex flex-col gap-6">
                {/* 1. Dark Daily Schedule & Prova / Etüt Reminder Widget */}
                <div className="bg-slate-900 rounded-3xl p-5 text-white shadow-xl border border-slate-800 space-y-4">
                  {/* Header with Today's Date and Day */}
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-[11px] font-black tracking-wider uppercase text-slate-300">
                            GÜNLÜK DERS AKIŞI
                          </h3>
                          <p className="text-sm font-bold text-white flex items-center gap-1.5">
                            <span>{todayFormattedDateText}</span>
                            {dashboardScheduleDay === todayDayName && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/30 text-blue-300 border border-blue-400/40">
                                Bugün
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Quick Return to Today if viewing other day */}
                      {dashboardScheduleDay !== todayDayName && (
                        <button
                          type="button"
                          onClick={() => setDashboardScheduleDay(todayDayName)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          Bugüne Dön
                        </button>
                      )}
                    </div>

                    {/* Day Selector Pills (Pzt, Sal, Çar, Per, Cum, Cmt, Paz) */}
                    <div className="flex items-center gap-1 pt-3 overflow-x-auto">
                      {(['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const).map((day) => {
                        const isToday = day === todayDayName;
                        const isSelected = day === dashboardScheduleDay;
                        const shortName = day.substring(0, 3);

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setDashboardScheduleDay(day)}
                            className={`flex-1 py-1.5 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer relative text-center ${
                              isSelected
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white'
                            }`}
                            title={day}
                          >
                            <span>{shortName}</span>
                            {isToday && (
                              <span className="absolute -top-1 -right-0.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-900" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Real-Time Live Lesson & Next Lesson Indicator */}
                  {dashboardActiveOrNextLesson && (
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-blue-950/80 to-indigo-950/80 border border-blue-500/40 text-xs space-y-1 shadow-inner">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-blue-300 uppercase tracking-wider flex items-center gap-1.5">
                          {dashboardActiveOrNextLesson.isActive ? (
                            <>
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              Şu Anda Derstesiniz
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-blue-400" />
                              Sıradaki Dersiniz
                            </>
                          )}
                        </span>
                        {dashboardActiveOrNextLesson.isActive ? (
                          <span className="text-[10px] font-bold text-emerald-300 font-mono bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                            Kalan: {dashboardActiveOrNextLesson.remainingMins} dk
                          </span>
                        ) : dashboardActiveOrNextLesson.diffMins !== null ? (
                          <span className="text-[10px] font-bold text-blue-300 font-mono bg-blue-500/20 px-1.5 py-0.5 rounded border border-blue-500/30">
                            {dashboardActiveOrNextLesson.diffMins} dk sonra
                          </span>
                        ) : null}
                      </div>
                      <p className="font-bold text-white text-xs">
                        {dashboardActiveOrNextLesson.label} • {dashboardActiveOrNextLesson.slot.classNameOrGrade} ({dashboardActiveOrNextLesson.slot.subject})
                      </p>
                    </div>
                  )}

                  {/* Morning Etüt Alert on Dashboard */}
                  {dashboardTodayMorningEtuts.length > 0 && (
                    <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                          <Sun className="w-4 h-4 text-amber-400" />
                          <span>Bugünkü Sabah Etüt Hatırlatması</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 font-mono">
                          {dashboardTodayMorningEtuts.length} Etüt
                        </span>
                      </div>
                      <div className="space-y-1">
                        {dashboardTodayMorningEtuts.slice(0, 3).map((item) => (
                          <div key={item.id} className="text-[11px] text-amber-100 flex items-center justify-between gap-1">
                            <span className="font-medium truncate max-w-[200px]">
                              {item.studentName ? `${item.studentName}: ` : ''}{item.title}
                            </span>
                            <span className="font-mono text-amber-300 font-bold shrink-0">{item.time}</span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('calendar')}
                        className="w-full text-center text-[10px] font-bold text-amber-300 hover:text-amber-200 underline pt-1 cursor-pointer"
                      >
                        Tüm Etütleri Takvimde Gör →
                      </button>
                    </div>
                  )}

                  {/* Section Tabs: Dersler vs. Etüt / Prova / Notlar */}
                  <div className="flex rounded-xl bg-slate-800/90 p-1 border border-slate-700/60 text-xs">
                    <button
                      type="button"
                      onClick={() => setDashboardScheduleTab('dersler')}
                      className={`flex-1 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        dashboardScheduleTab === 'dersler'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>📚 Ders Akışı</span>
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-700 text-slate-300">
                        {currentDashboardSlots.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDashboardScheduleTab('hatirlatici')}
                      className={`flex-1 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        dashboardScheduleTab === 'hatirlatici'
                          ? 'bg-slate-900 text-amber-400 shadow-xs'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Etüt, Prova & Not</span>
                      {activeRemindersCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/30 text-amber-300 font-black border border-amber-400/40">
                          {activeRemindersCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* TAB 1: DERS AKIŞI (Current Day's Slots) */}
                  {dashboardScheduleTab === 'dersler' && (
                    <div className="space-y-3">
                      {currentDashboardSlots.length > 0 ? (
                        <ul className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                          {currentDashboardSlots.map((slot, idx) => {
                            const isEnsemble =
                              slot.classNameOrGrade?.toLowerCase().includes('koro') ||
                              slot.classNameOrGrade?.toLowerCase().includes('orkestra') ||
                              slot.classNameOrGrade?.toLowerCase().includes('keman') ||
                              slot.classNameOrGrade?.toLowerCase().includes('topluluk') ||
                              slot.classNameOrGrade?.toLowerCase().includes('kulüp');

                            const barColor = isEnsemble
                              ? 'bg-purple-500'
                              : idx % 3 === 0
                              ? 'bg-blue-500'
                              : idx % 3 === 1
                              ? 'bg-amber-500'
                              : 'bg-emerald-500';

                            return (
                              <li
                                key={slot.id || idx}
                                className="p-3 rounded-2xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 flex gap-3 transition-colors"
                              >
                                <div className={`w-1.5 ${barColor} rounded-full shrink-0 my-0.5`} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <p className="text-xs font-black text-white flex items-center gap-1.5 font-mono">
                                      <Clock className="w-3 h-3 text-slate-400" />
                                      {slot.startTime} - {slot.endTime}
                                    </p>
                                    {isEnsemble && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-400/30">
                                        Topluluk
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs font-bold text-slate-200 mt-1 truncate">
                                    {slot.classNameOrGrade} • {slot.subject}
                                  </p>
                                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                    <span>📍</span> {slot.classroom || 'Müzik Atölyesi'}
                                  </p>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <div className="py-8 text-center bg-slate-800/40 rounded-2xl border border-dashed border-slate-700/60 p-4 space-y-2">
                          <Calendar className="w-8 h-8 text-slate-500 mx-auto" />
                          <p className="text-xs font-bold text-slate-300">
                            {dashboardScheduleDay} günü için ders akışı bulunamadı.
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Haftalık programdan bu güne yeni ders saati ekleyebilirsiniz.
                          </p>
                        </div>
                      )}

                      <button
                        onClick={() => setActiveTab('calendar')}
                        className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-blue-300 text-xs font-bold rounded-xl transition-colors border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Haftalık Çizelgeyi Aç & Düzenle</span>
                        <span>→</span>
                      </button>
                    </div>
                  )}

                  {/* TAB 2: ETÜT, PROVA & YAZILAN NOTLAR (Reminders) */}
                  {dashboardScheduleTab === 'hatirlatici' && (
                    <div className="space-y-3.5">
                      {/* Quick Add Form: Etüt / Prova / Not Ekle */}
                      <form
                        onSubmit={handleAddQuickDashboardReminder}
                        className="p-3 bg-slate-800/90 rounded-2xl border border-slate-700 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                          <span className="flex items-center gap-1.5 text-amber-400">
                            <Plus className="w-3.5 h-3.5" /> Hızlı Hatırlatıcı / Not Ekle
                          </span>
                          <span className="text-[10px] text-slate-400">Bugüne ({dashboardScheduleDay}) Kaydeder</span>
                        </div>

                        <div className="space-y-2">
                          <input
                            type="text"
                            required
                            value={quickReminderTitle}
                            onChange={(e) => setQuickReminderTitle(e.target.value)}
                            placeholder="Örn: 15:30 Koro nefes provası, Keman pozisyon etüdü..."
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
                          />

                          <div className="flex items-center gap-2">
                            {/* Type selector */}
                            <div className="flex rounded-lg bg-slate-900 p-0.5 border border-slate-700 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => setQuickReminderType('prova')}
                                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                                  quickReminderType === 'prova'
                                    ? 'bg-purple-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                🎻 Prova
                              </button>
                              <button
                                type="button"
                                onClick={() => setQuickReminderType('etut')}
                                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                                  quickReminderType === 'etut'
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                ⏰ Etüt
                              </button>
                              <button
                                type="button"
                                onClick={() => setQuickReminderType('not')}
                                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                                  quickReminderType === 'not'
                                    ? 'bg-amber-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                📝 Not
                              </button>
                            </div>

                            {/* Optional Time input */}
                            <input
                              type="time"
                              value={quickReminderTime}
                              onChange={(e) => setQuickReminderTime(e.target.value)}
                              placeholder="Saat"
                              className="w-24 px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
                              title="Saat (İsteğe Bağlı)"
                            />

                            <button
                              type="submit"
                              className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-colors cursor-pointer shadow-xs"
                            >
                              Kaydet
                            </button>
                          </div>
                        </div>
                      </form>

                      {/* Reminders List */}
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                        {allRemindersAndRehearsals.length > 0 ? (
                          allRemindersAndRehearsals.map((item) => {
                            const isProva = item.type === 'prova';
                            const isEtut = item.type === 'etut';

                            const badgeColor = isProva
                              ? 'bg-purple-500/20 text-purple-300 border-purple-400/30'
                              : isEtut
                              ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                              : 'bg-amber-500/20 text-amber-300 border-amber-400/30';

                            const badgeLabel = isProva ? '🎻 Prova' : isEtut ? '⏰ Etüt' : '📝 Not';

                            return (
                              <div
                                key={item.id}
                                className={`p-3 rounded-2xl border transition-all ${
                                  item.completed
                                    ? 'bg-slate-800/30 border-slate-800 text-slate-400 opacity-60'
                                    : 'bg-slate-800/80 border-slate-700/80 text-white hover:border-slate-600'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleReminderDone(item.id, item.source)}
                                      className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                                        item.completed
                                          ? 'bg-emerald-600 border-emerald-600 text-white'
                                          : 'border-slate-600 hover:border-amber-400 text-transparent'
                                      }`}
                                      title={item.completed ? 'Tamamlandı olarak işaretlendi' : 'Tamamlandı olarak işaretle'}
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5 fill-current" />
                                    </button>

                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${badgeColor}`}>
                                          {badgeLabel}
                                        </span>
                                        {item.time && (
                                          <span className="text-[11px] font-mono text-amber-300 font-bold">
                                            ⏰ {item.time}
                                          </span>
                                        )}
                                        {item.date && (
                                          <span className="text-[10px] text-slate-400 font-medium">
                                            📅 {item.date}
                                          </span>
                                        )}
                                      </div>

                                      <p
                                        className={`text-xs font-bold mt-1 leading-snug break-words ${
                                          item.completed ? 'line-through text-slate-400' : 'text-slate-100'
                                        }`}
                                      >
                                        {item.title}
                                      </p>

                                      {item.description && (
                                        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed break-words bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                                          {item.description}
                                        </p>
                                      )}

                                      {item.location && (
                                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                          <span>📍</span> {item.location}
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  {item.source === 'calendar' && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteReminder(item.id, item.source)}
                                      className="text-slate-500 hover:text-rose-400 p-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                                      title="Hatırlatıcıyı Sil"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-6 text-center bg-slate-800/40 rounded-2xl border border-dashed border-slate-700/60 p-4 space-y-1.5">
                            <p className="text-xs font-bold text-slate-300">Henüz etüt veya prova notu yazılmamış.</p>
                            <p className="text-[11px] text-slate-400">
                              Yukarıdaki alandan hemen bugüne ait prova veya etüt hatırlatıcısı ekleyebilirsiniz.
                            </p>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab('calendar')}
                        className="w-full py-2 bg-slate-800/80 hover:bg-slate-700 text-amber-400 text-xs font-bold rounded-xl transition-colors border border-slate-700/60 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Ajanda & Takvim Etkinliklerini Aç</span>
                        <span>→</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Canlı Ders Saati ve Enstrüman Eğitimi Devam Eden Öğrenciler */}
                <ActiveLessonStudentsWidget
                  students={students}
                  weeklySlots={weeklySlots}
                  todayDayName={todayDayName}
                  onSelectStudent={(student) => setActiveStudentForModal(student)}
                  onOpenAttendance={(grade) => {
                    setSelectedAttendanceGrade(grade);
                    setIsClassAttendanceModalOpen(true);
                  }}
                  onOpenRepertoireAnalysis={() => setIsRepertoireDistributionOpen(true)}
                />

                {/* O Anda Dersi Olan Sınıfın Ders & Haftalık Planı (Word, Excel, PDF, PPT) */}
                <ActiveLessonPlanWidget
                  plans={lessonPlans}
                  presentations={presentations}
                  weeklySlots={weeklySlots}
                  todayDayName={todayDayName}
                  onNavigateToPlans={(sub) => {
                    setActiveTab('plans');
                    if (sub) setPlansSubTab(sub);
                  }}
                  onAddNewPlan={(cls, type) => {
                    setActiveTab('plans');
                    setPlansSubTab(type || 'haftalik');
                    setInitialAddPlanGrade(cls);
                  }}
                />

                {/* 3. Quick Ensemble Overview */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-800 mb-3 border-b border-slate-100 pb-2 flex justify-between items-center">
                    <span className="flex items-center gap-2">
                      <span>🎼</span> AKTİF KOROLAR & TOPLULUKLAR
                    </span>
                    <button
                      onClick={() => setActiveTab('ensembles')}
                      className="text-xs text-blue-600 hover:underline font-semibold"
                    >
                      Yönet ({ensembles.length})
                    </button>
                  </h3>

                  <div className="space-y-2">
                    {ensembles.slice(0, 3).map((ens) => (
                      <div
                        key={ens.id}
                        onClick={() => setActiveTab('ensembles')}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                          <span className="font-bold text-slate-700 truncate">{ens.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono shrink-0">
                          {getEnsembleMembers(ens, students).length} Öğrenci
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ENSEMBLES & CLUBS VIEW */}
          {activeTab === 'ensembles' && (
            <EnsemblesView
              ensembles={ensembles}
              students={students}
              onSaveEnsemble={handleSaveEnsemble}
              onDeleteEnsemble={handleDeleteEnsemble}
              onOpenStudentModal={setActiveStudentForModal}
              onOpenBulkMessagingForEnsemble={(ids) => handleOpenBulkMessageModal(ids)}
              onUpdateStudent={handleSaveStudent}
              schoolName="TED Koleji & Müzik Bölümü"
            />
          )}

          {/* TAB 3: ARCHIVE & PDF ANNOTATOR */}
          {activeTab === 'archive' && (
            <ArchiveView
              archiveItems={archiveItems}
              ensembles={ensembles}
              students={students}
              weeklySlots={weeklySlots}
              initialSubTab={archiveSubTab}
              onOpenAnnotator={setActiveArchiveItemForAnnotate}
              onSaveArchiveItem={handleSaveArchiveItem}
              onDeleteArchiveItem={handleDeleteArchiveItem}
              onSaveEnsemble={handleSaveEnsemble}
              onDeleteEnsemble={handleDeleteEnsemble}
              onUpdateStudents={handleUpdateStudents}
              onOpenStudentModal={(student) => setActiveStudentForModal(student)}
              onOpenSheetMusicBooklet={() => setIsSheetMusicBookletOpen(true)}
            />
          )}

          {/* TAB 4: CALENDAR & SCHEDULE */}
          {activeTab === 'calendar' && (
            <CalendarScheduleView
              events={calendarEvents}
              weeklySlots={weeklySlots}
              students={students}
              ensembles={ensembles}
              onSaveEvent={handleSaveEvent}
              onDeleteEvent={handleDeleteEvent}
              onSaveScheduleSlot={handleSaveScheduleSlot}
              onDeleteScheduleSlot={handleDeleteScheduleSlot}
            />
          )}

          {/* TAB 5: LESSON PLANS & PPT PRESENTATIONS */}
          {activeTab === 'plans' && (
            <LessonPlansView
              plans={lessonPlans}
              minutes={departmentMinutes}
              presentations={presentations}
              initialSubTab={plansSubTab}
              initialAddPlanGrade={initialAddPlanGrade}
              onSavePlan={handleSavePlan}
              onDeletePlan={handleDeletePlan}
              onSaveMinutes={handleSaveMinutes}
              onDeleteMinutes={handleDeleteMinutes}
              onSavePresentation={handleSavePresentation}
              onDeletePresentation={handleDeletePresentation}
              onShowNotification={showNotification}
            />
          )}
        </div>

        {/* PERSISTENT BOTTOM COMMAND BAR: CLOUD SYNC STATUS & UYGULAMAYI YÜKLE (TELEFON • TABLET • BİLGİSAYAR) */}
        <footer className="shrink-0 bg-slate-900 text-white border-t border-slate-800 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => (firebaseUser ? setIsAdminPanelOpen(true) : handleSignInGoogle())}
              className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer truncate"
              title="Bulut senkronizasyonu ve Yönetici Paneli"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-400'
                    : syncStatus === 'syncing'
                    ? 'bg-blue-400 animate-pulse'
                    : 'bg-amber-400'
                }`}
              />
              <span className="truncate">
                {syncStatus === 'synced'
                  ? `Bulut Otomatik Senkronize${lastSyncedAt ? ` (${lastSyncedAt})` : ''}`
                  : syncStatus === 'syncing'
                  ? 'Buluta Eşitleniyor...'
                  : firebaseUser
                  ? 'Bulut Bağlı'
                  : 'Otomatik Bulut Senkronu İçin Bağlan'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsAdminPanelOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-400/30 transition-colors cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-300" />
              <span>Yönetici Paneli</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsInstallModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-black flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
            title="Uygulamayı telefonunuza, tabletinize ve bilgisayarınıza yükleyin"
          >
            <MonitorSmartphone className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Uygulamayı Yükle (Telefon • Tablet • Bilgisayar)</span>
            <span className="sm:hidden">Uygulamayı Yükle</span>
          </button>
        </footer>
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR (CEBİNİZDE / AKILLI TELEFONDA KULLANIM İÇİN) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 text-white z-40 flex items-center justify-around py-2 px-1">
        <button
          onClick={() => setActiveTab('students')}
          className={`flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${
            activeTab === 'students' ? 'text-blue-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px]">Öğrenciler</span>
        </button>

        <button
          onClick={() => setActiveTab('ensembles')}
          className={`flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${
            activeTab === 'ensembles' ? 'text-blue-400 font-bold' : 'text-slate-400'
          }`}
        >
          <GraduationCap className="w-5 h-5" />
          <span className="text-[10px]">Kulüpler</span>
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${
            activeTab === 'calendar' ? 'text-blue-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px]">Ders Prog.</span>
        </button>

        <button
          onClick={() => setActiveTab('plans')}
          className={`flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${
            activeTab === 'plans' ? 'text-blue-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Presentation className="w-5 h-5" />
          <span className="text-[10px]">PPT & Plan</span>
        </button>

        <button
          onClick={() => setActiveTab('archive')}
          className={`flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${
            activeTab === 'archive' ? 'text-blue-400 font-bold' : 'text-slate-400'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span className="text-[10px]">Arşiv</span>
        </button>

        <button
          onClick={() => setIsInstallModalOpen(true)}
          className="flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all text-emerald-400 font-bold"
          title="Telefon, Tablet veya Bilgisayara Yükle"
        >
          <Download className="w-5 h-5" />
          <span className="text-[10px]">Yükle</span>
        </button>
      </div>

      {/* MODAL 1: STUDENT DETAIL INSPECTOR */}
      {activeStudentForModal && (
        <StudentModal
          student={activeStudentForModal}
          ensembles={ensembles}
          isOpen={true}
          onClose={() => {
            setActiveStudentForModal(null);
            setModalInitialTab('instrument');
            setOpenModalAddForm(false);
          }}
          onUpdateStudent={handleSaveStudent}
          onEditStudent={(s) => {
            setStudentToEdit(s);
            setIsStudentFormOpen(true);
          }}
          onDeleteStudent={handleDeleteStudent}
          onOpenParentLetter={(s) => {
            setSelectedParentLetterStudentId(s.id);
            setIsParentLetterOpen(true);
          }}
          initialTab={modalInitialTab}
          openAddForm={openModalAddForm}
        />
      )}

      {/* MODAL 2: STUDENT CREATE / EDIT FORM */}
      {isStudentFormOpen && (
        <StudentFormModal
          studentToEdit={studentToEdit}
          existingStudents={students}
          ensembles={ensembles}
          isOpen={true}
          onClose={() => {
            setIsStudentFormOpen(false);
            setStudentToEdit(null);
          }}
          onSaveStudent={handleSaveStudent}
          onCreateEnsemble={handleSaveEnsemble}
          onOpenImportModal={() => setIsStudentImportOpen(true)}
        />
      )}

      {/* MODAL: GOOGLE DRIVE & BULUT YEDEKLEME */}
      <GoogleDriveBackupModal
        isOpen={isDriveBackupModalOpen}
        onClose={() => setIsDriveBackupModalOpen(false)}
        students={students}
        ensembles={ensembles}
        archiveItems={archiveItems}
        lessonPlans={lessonPlans}
        presentations={presentations}
        departmentMinutes={departmentMinutes}
        calendarEvents={calendarEvents}
        weeklySlots={weeklySlots}
        eventPlanningList={eventPlanningList}
        classAttendanceRecords={classAttendanceRecords}
        onRefreshAllData={handleRefreshAllData}
        onShowToast={showNotification}
      />

      {/* MODAL 3: BULK MESSAGING & EMAIL */}
      {isBulkMessageOpen && (
        <BulkMessagingModal
          students={students}
          ensembles={ensembles}
          preSelectedStudentIds={bulkMessagePreSelectedIds}
          isOpen={true}
          onClose={() => setIsBulkMessageOpen(false)}
        />
      )}

      {/* MODAL: VELİ BİLGİLENDİRME MEKTUBU & RESMİ DUYURU MODÜLÜ */}
      <ParentLetterModal
        isOpen={isParentLetterOpen}
        onClose={() => setIsParentLetterOpen(false)}
        students={students}
        ensembles={ensembles}
        appSettings={loadAppSettings()}
        initialStudentId={selectedParentLetterStudentId}
        onShowNotification={showNotification}
      />

      {/* MODAL: ETKİNLİK PLANLAMA & GÖREV / NOTA / BEDEN DAĞILIMI */}
      <EventPlanningModal
        isOpen={isEventPlanningOpen}
        onClose={() => setIsEventPlanningOpen(false)}
        students={students}
        ensembles={ensembles}
        archiveItems={archiveItems}
        eventList={eventPlanningList}
        onSaveEventList={handleSaveEventList}
        onUpdateStudent={handleSaveStudent}
        onShowNotification={showNotification}
      />

      {/* MODAL: NOTA KİTAPÇIĞI YAZDIRMA & FASİKÜL OLUŞTURUCU */}
      <SheetMusicBookletModal
        isOpen={isSheetMusicBookletOpen}
        onClose={() => setIsSheetMusicBookletOpen(false)}
        archiveItems={archiveItems}
        students={students}
        schoolName={schoolName}
        schoolLogo={schoolLogo}
        onShowNotification={showNotification}
      />

      {/* MODAL: SINIF DERS YOKLAMASI & ŞARKI / NOTA EKLEME */}
      <ClassAttendanceModal
        isOpen={isClassAttendanceModalOpen}
        onClose={() => {
          setIsClassAttendanceModalOpen(false);
          setSelectedAttendanceGrade(undefined);
        }}
        students={students}
        weeklySlots={weeklySlots}
        attendanceRecords={classAttendanceRecords}
        onSaveAttendanceRecords={handleSaveClassAttendance}
        initialGrade={selectedAttendanceGrade}
        onShowNotification={showNotification}
      />

      {/* MODAL: REPERTUAR & ESER DAĞILIM ANALİZİ (KAÇ KİŞİ ÇALIYOR?) */}
      <RepertoireDistributionModal
        isOpen={isRepertoireDistributionOpen}
        onClose={() => setIsRepertoireDistributionOpen(false)}
        students={students}
        archiveItems={archiveItems}
        ensembles={ensembles}
        onSelectStudent={(student) => setActiveStudentForModal(student)}
        onShowNotification={showNotification}
      />

      {/* MODAL 4: PDF & SHEET MUSIC ANNOTATOR */}
      {activeArchiveItemForAnnotate && (
        <PdfAnnotatorModal
          item={activeArchiveItemForAnnotate}
          isOpen={true}
          onClose={() => setActiveArchiveItemForAnnotate(null)}
          onSaveAnnotatedData={(annotatedData) => {
            const updated = {
              ...activeArchiveItemForAnnotate,
              annotatedCanvasData: annotatedData
            };
            handleSaveArchiveItem(updated);
            setActiveArchiveItemForAnnotate(null);
          }}
        />
      )}

      {/* DRAWER: METRONOME & CHROMATIC AUDIO TUNER */}
      <MetronomeDrawer isOpen={isMetronomeOpen} onClose={() => setIsMetronomeOpen(false)} />

      {/* MODAL 5: EXCEL SPREADSHEET EXPORT & SHARE */}
      {isExcelExportOpen && (
        <ExcelExportModal
          isOpen={true}
          onClose={() => setIsExcelExportOpen(false)}
          students={students}
          ensembles={ensembles}
          selectedStudentIds={selectedStudentIds}
        />
      )}

      {/* MODAL 5.5: BULK STUDENT IMPORT (EXCEL / CSV) */}
      {isStudentImportOpen && (
        <StudentImportModal
          isOpen={true}
          onClose={() => setIsStudentImportOpen(false)}
          existingStudents={students}
          existingEnsembles={ensembles}
          onImportComplete={handleImportStudentsComplete}
        />
      )}

      {/* MODAL 6: BULK STUDENT DELETION CONFIRMATION */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-50 rounded-2xl text-rose-600 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  Toplu Öğrenci Silme Onayı
                </h3>
                <p className="text-xs text-rose-600 font-semibold">
                  {selectedStudentIds.length} Öğrenci Seçildi
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Seçtiğiniz <strong className="text-slate-900">{selectedStudentIds.length}</strong> öğrenci ve bunlara ait tüm müziksel solfej/ritm puanları, veli görüşme tutanakları ve kulüp atamaları kalıcı olarak silinecektir.
            </p>

            {/* Selected Student list preview */}
            <div className="max-h-44 overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 divide-y divide-slate-100">
              {students
                .filter((s) => selectedStudentIds.includes(s.id))
                .map((s) => (
                  <div key={s.id} className="pt-1.5 first:pt-0 text-xs flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{s.fullName}</span>
                    <span className="text-slate-400 text-[11px]">{s.grade} • #{s.studentNumber}</span>
                  </div>
                ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleBulkDeleteStudents}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-200 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Evet, {selectedStudentIds.length} Öğrenciyi Sil</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: BULK PARENT MEETING MODAL */}
      {isBulkMeetingModalOpen && (
        <BulkMeetingModal
          isOpen={true}
          onClose={() => setIsBulkMeetingModalOpen(false)}
          selectedStudents={students.filter((s) =>
            selectedStudentIds.length > 0 ? selectedStudentIds.includes(s.id) : (inspectedStudentId ? s.id === inspectedStudentId : false)
          )}
          onSaveBulkMeeting={handleSaveBulkMeeting}
        />
      )}

      {/* MODAL 8: BULK EXTRA WORK (ETÜT) MODAL */}
      {isBulkExtraWorkModalOpen && (
        <BulkExtraWorkModal
          isOpen={true}
          onClose={() => setIsBulkExtraWorkModalOpen(false)}
          selectedStudents={students.filter((s) =>
            selectedStudentIds.length > 0 ? selectedStudentIds.includes(s.id) : (inspectedStudentId ? s.id === inspectedStudentId : false)
          )}
          onSaveBulkExtraWork={handleSaveBulkExtraWork}
        />
      )}

      {/* MODAL: EDIT PORTAL TITLE & SCHOOL NAME */}
      {isEditBrandModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Edit className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Portal Başlığı & Okul Adı</h3>
                  <p className="text-[11px] text-slate-400">Sol üst köşedeki başlık ve okul adını özelleştirin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditBrandModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBrand} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Portal / Program Başlığı
                </label>
                <input
                  type="text"
                  value={tempPortalTitle}
                  onChange={(e) => setTempPortalTitle(e.target.value)}
                  placeholder="Örn: Müzik Asistan, Armoni..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-blue-500 bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Okul Adı / Alt Başlık
                </label>
                <input
                  type="text"
                  value={tempSchoolName}
                  onChange={(e) => setTempSchoolName(e.target.value)}
                  placeholder="Örn: TED Koleji Müzik Zümresi, Özel Bilfen Okulları..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-blue-500 bg-white"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditBrandModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* APP-WIDE TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* MODAL: DIRECT STUDENT MESSAGING (WHATSAPP & SMS) */}
      {directMessageStudent && (
        <DirectMessageModal
          student={directMessageStudent}
          isOpen={true}
          onClose={() => setDirectMessageStudent(null)}
          onUpdateStudentPhone={handleUpdateStudentPhone}
        />
      )}

      {/* MODAL: APP INSTALL (PC DESKTOP PWA & ANDROID APK / TABLET / iOS) */}
      <AppInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        onShowToast={showNotification}
      />

      {/* MODAL: ADMIN PANEL & REAL-TIME CLOUD PUBLISHING */}
      <AdminPanelModal
        isOpen={isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        currentUser={firebaseUser}
        userRole={userRole}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        autoSyncEnabled={autoSyncEnabled}
        onToggleAutoSync={handleToggleAutoSync}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onPushAllToCloud={handlePushAllToCloud}
        onPullFromCloud={handlePullFromCloud}
        portalTitle={portalTitle}
        schoolName={schoolName}
        teacherName={loadAppSettings().teacherName || 'Müzik Öğretmeni'}
        headerNotice={headerNotice}
        publicShowcaseEnabled={publicShowcaseEnabled}
        onSavePublishSettings={handleSavePublishSettings}
        adminsList={adminsList}
        auditLogs={auditLogs}
        stats={{
          students: students.length,
          ensembles: ensembles.length,
          archive: archiveItems.length,
          plans: lessonPlans.length,
          presentations: presentations.length,
          minutes: departmentMinutes.length,
          events: eventPlanningList.length,
          attendance: classAttendanceRecords.length
        }}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onShowToast={showNotification}
      />

      {/* OFFLINE STATUS INDICATOR */}
      <OfflineIndicator />

    </div>
  );
}
