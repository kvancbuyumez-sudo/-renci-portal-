import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Cloud,
  UploadCloud,
  DownloadCloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  FileText,
  Clock,
  Database,
  Users,
  Music,
  FolderGit2,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  LogOut,
  Layers,
  Archive,
  Calendar,
  Settings,
  Check,
  Package,
  FileArchive,
  Zap,
  Play
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  signInWithGoogleDrive,
  signOutGoogleDrive,
  listDriveBackups,
  uploadPortalBackupToDrive,
  downloadPortalBackupFromDrive,
  deletePortalBackupFromDrive,
  getCachedAccessToken,
  DriveBackupFile,
  initGoogleAuth,
  pruneOldDriveBackups
} from '../utils/googleDriveService';
import {
  buildFullPortalBackupPackage,
  restoreFullPortalBackup,
  exportAllDataAsJSON,
  importAllDataFromJSON,
  loadAutoBackupSettings,
  saveAutoBackupSettings,
  AutoBackupSettings,
  BackupDataOverrides,
  getActiveSchoolLogo
} from '../utils/storage';
import { mergeAllDuplicates } from '../utils/studentDeduplication';
import { exportPortalAsZip, importPortalFromZip } from '../utils/zipBackupUtils';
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
} from '../types';

interface GoogleDriveBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  ensembles?: Ensemble[];
  archiveItems?: ArchiveItem[];
  lessonPlans?: LessonPlan[];
  presentations?: LessonPresentation[];
  departmentMinutes?: DepartmentMinutes[];
  calendarEvents?: CalendarEvent[];
  weeklySlots?: WeeklyScheduleSlot[];
  eventPlanningList?: EventPlanningItem[];
  classAttendanceRecords?: ClassAttendanceRecord[];
  onRefreshAllData: () => void;
  onShowToast: (msg: string) => void;
}

export const GoogleDriveBackupModal: React.FC<GoogleDriveBackupModalProps> = ({
  isOpen,
  onClose,
  students,
  ensembles,
  archiveItems,
  lessonPlans,
  presentations,
  departmentMinutes,
  calendarEvents,
  weeklySlots,
  eventPlanningList,
  classAttendanceRecords,
  onRefreshAllData,
  onShowToast
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(getCachedAccessToken());
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [isImportingZip, setIsImportingZip] = useState(false);
  const [driveBackups, setDriveBackups] = useState<DriveBackupFile[]>([]);
  const [backupNote, setBackupNote] = useState('');
  const [selectedBackupForRestore, setSelectedBackupForRestore] = useState<DriveBackupFile | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'overwrite'>('merge');
  const [showConfirmRestoreModal, setShowConfirmRestoreModal] = useState(false);
  const [showDeleteConfirmId, setShowDeleteConfirmId] = useState<string | null>(null);

  // Auto Backup Settings State
  const [autoBackupConfig, setAutoBackupConfig] = useState<AutoBackupSettings>(() => loadAutoBackupSettings());
  const [isTestingAutoBackup, setIsTestingAutoBackup] = useState(false);

  const zipInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  // Live overrides ensuring 100% of data (449+ students, all photos, events, attendance, logos) is captured
  const liveDataOverrides: BackupDataOverrides = useMemo(() => ({
    students,
    ensembles,
    archiveItems,
    lessonPlans,
    presentations,
    departmentMinutes,
    calendarEvents,
    weeklySlots,
    eventPlanningList,
    classAttendanceRecords,
    schoolLogo: getActiveSchoolLogo()
  }), [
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

  const currentSummary = useMemo(() => {
    return buildFullPortalBackupPackage(liveDataOverrides).summary;
  }, [liveDataOverrides]);

  // Count students with full photos
  const studentsWithPhotoCount = useMemo(() => {
    return students.filter((s) => s.photoUrl && typeof s.photoUrl === 'string' && s.photoUrl.trim() !== '').length;
  }, [students]);

  // Initialize Auth listener on mount
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setCurrentUser(user);
        setAccessToken(token);
        fetchBackups(token);
      },
      () => {
        // Not authenticated
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch list of backups from Drive (enforces max 2 backups policy)
  const fetchBackups = async (token: string) => {
    setIsLoadingBackups(true);
    try {
      // Auto-prune to ensure at most 2 backups exist in Google Drive
      await pruneOldDriveBackups(token, 2);
      const list = await listDriveBackups(token);
      setDriveBackups(list);
    } catch (err: any) {
      console.warn('Yedekler yüklenemedi:', err.message);
    } finally {
      setIsLoadingBackups(false);
    }
  };

  if (!isOpen) return null;

  // Handle Google Sign In
  const handleSignIn = async () => {
    setIsAuthenticating(true);
    try {
      const res = await signInWithGoogleDrive();
      setCurrentUser(res.user);
      setAccessToken(res.accessToken);
      onShowToast(`Google Drive bağlandı: ${res.user.displayName || res.user.email}`);
      await fetchBackups(res.accessToken);
    } catch (err: any) {
      alert(`Google giriş hatası: ${err.message || 'Yetkilendirme sağlanamadı.'}`);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handle Google Sign Out
  const handleSignOut = async () => {
    await signOutGoogleDrive();
    setCurrentUser(null);
    setAccessToken(null);
    setDriveBackups([]);
    onShowToast('Google Drive oturumu kapatıldı.');
  };

  // Trigger Backup to Google Drive
  const handleUploadBackup = async () => {
    if (!accessToken) {
      alert('Lütfen önce Google hesabınızla giriş yapınız.');
      return;
    }

    // 1. Check for student duplicates before uploading
    const dupCheck = mergeAllDuplicates(students);
    if (dupCheck.duplicatesMergedCount > 0) {
      const wantMerge = confirm(
        `⚠️ DİKKAT: Portaldaki verilerinizde ${dupCheck.duplicateGroupsCount} grupta toplam ${dupCheck.duplicatesMergedCount} mükerrer (çift) öğrenci kaydı tespit edildi!\n\n` +
        `Yedek almadan önce bu mükerrer kayıtları (eserleri, fotoğrafları ve görüşmeleri birleştirerek) temizlemek ister misiniz?\n\n` +
        `• [Tamam] = Önce mükerrerleri birleştir ve tertemiz yedekle\n` +
        `• [İptal] = Mevcut haliyle yedekle`
      );
      if (wantMerge) {
        importAllDataFromJSON(
          JSON.stringify({
            version: '2.0.0',
            summary: { studentCount: dupCheck.mergedStudents.length },
            students: dupCheck.mergedStudents
          }),
          'overwrite'
        );
        onRefreshAllData();
        onShowToast(`${dupCheck.duplicatesMergedCount} mükerrer kayıt birleştirildi.`);
      }
    }

    // 2. Prevent unintentional duplicate backup upload if identical backup was recently uploaded
    const recentDuplicate = driveBackups.find((b) => {
      const bDate = new Date(b.createdTime).getTime();
      const now = Date.now();
      const minutesAgo = (now - bDate) / (1000 * 60);
      return minutesAgo < 30 && (!backupNote || b.description?.includes(backupNote));
    });

    if (recentDuplicate) {
      const continueUpload = confirm(
        `⚠️ UYARI: MÜKERRER YEDEKLEME KONTROLÜ\n\n` +
        `Google Drive'ınızda son 30 dakika içerisinde oluşturulmuş benzer bir sistem yedeği zaten mevcut:\n` +
        `• Dosya: ${recentDuplicate.name}\n` +
        `• Tarih: ${new Date(recentDuplicate.createdTime).toLocaleTimeString('tr-TR')}\n\n` +
        `Yine de yeni bir kopya yedek yüklemek istiyor musunuz?`
      );
      if (!continueUpload) {
        return;
      }
    }

    setIsBackingUp(true);
    try {
      // Build package with ALL live state ensuring full 449+ students and tam boyutlu fotoğraflar
      const backupPackage = buildFullPortalBackupPackage(liveDataOverrides);
      await uploadPortalBackupToDrive(accessToken, backupPackage, backupNote.trim() || undefined);
      onShowToast(`Tüm portal (${backupPackage.summary.studentCount} öğrenci, ${backupPackage.summary.eventPlanningCount || 0} etkinlik, ${backupPackage.summary.attendanceRecordCount || 0} yoklama) Google Drive'a yedeklendi! (En fazla 2 güncel yedek saklanır, eskileri otomatik silindi)`);
      setBackupNote('');
      await fetchBackups(accessToken);
    } catch (err: any) {
      alert(`Yedekleme hatası: ${err.message}`);
    } finally {
      setIsBackingUp(false);
    }
  };

  // Trigger Restore from Google Drive
  const handleConfirmRestore = async () => {
    if (!accessToken || !selectedBackupForRestore) return;

    setIsRestoring(true);
    setShowConfirmRestoreModal(false);
    try {
      const pkg = await downloadPortalBackupFromDrive(accessToken, selectedBackupForRestore.id);
      const res = restoreFullPortalBackup(pkg, restoreMode);
      if (res.success) {
        onRefreshAllData();
        onShowToast(res.message);
        onClose();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      alert(`Geri yükleme başarısız: ${err.message}`);
    } finally {
      setIsRestoring(false);
      setSelectedBackupForRestore(null);
    }
  };

  // Delete Backup from Google Drive
  const handleDeleteBackup = async (fileId: string) => {
    if (!accessToken) return;
    try {
      await deletePortalBackupFromDrive(accessToken, fileId);
      setDriveBackups((prev) => prev.filter((b) => b.id !== fileId));
      setShowDeleteConfirmId(null);
      onShowToast('Yedek Google Drive\'dan silindi.');
    } catch (err: any) {
      alert(`Silme hatası: ${err.message}`);
    }
  };

  // Save Auto Backup Settings
  const handleToggleAutoBackup = (enabled: boolean) => {
    const updated: AutoBackupSettings = { ...autoBackupConfig, enabled };
    setAutoBackupConfig(updated);
    saveAutoBackupSettings(updated);
    onShowToast(enabled ? `Otomatik Google Drive yedekleme açıldı (Saat: ${updated.scheduledTime}).` : 'Otomatik yedekleme kapatıldı.');
  };

  const handleTimeChange = (time: string) => {
    const updated: AutoBackupSettings = { ...autoBackupConfig, scheduledTime: time };
    setAutoBackupConfig(updated);
    saveAutoBackupSettings(updated);
  };

  // Test Auto Backup now
  const handleTestAutoBackupNow = async () => {
    if (!accessToken) {
      alert('Lütfen önce yukarıdaki buton ile Google Drive hesabınıza bağlanınız.');
      return;
    }
    setIsTestingAutoBackup(true);
    try {
      const backupPackage = buildFullPortalBackupPackage(liveDataOverrides);
      await uploadPortalBackupToDrive(
        accessToken,
        backupPackage,
        `[Otomatik Günlük Yedek Testi] Saat: ${autoBackupConfig.scheduledTime}`
      );
      const todayStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString('tr-TR');
      const updated: AutoBackupSettings = {
        ...autoBackupConfig,
        lastBackupDate: todayStr,
        lastBackupTime: timeStr,
        lastBackupStatus: 'success',
        lastBackupMessage: 'Başarıyla tamamlandı'
      };
      setAutoBackupConfig(updated);
      saveAutoBackupSettings(updated);
      onShowToast('Test başarılı! Otomatik günlük yedek Google Drive\'a başarıyla kaydedildi.');
      await fetchBackups(accessToken);
    } catch (err: any) {
      alert(`Otomatik yedek testi hatası: ${err.message}`);
    } finally {
      setIsTestingAutoBackup(false);
    }
  };

  // Full ZIP Archive Download
  const handleDownloadZipArchive = async () => {
    setIsExportingZip(true);
    try {
      const res = await exportPortalAsZip(liveDataOverrides);
      onShowToast(`Tam ZIP arşivi indirildi: ${res.filename} (${(res.sizeBytes / (1024 * 1024)).toFixed(2)} MB)`);
    } catch (err: any) {
      alert(`ZIP indirme hatası: ${err.message}`);
    } finally {
      setIsExportingZip(false);
    }
  };

  // Restore from ZIP Archive
  const handleZipFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImportingZip(true);
    try {
      const res = await importPortalFromZip(file, restoreMode);
      if (res.success) {
        onRefreshAllData();
        onShowToast(`ZIP Arşivinden Geri Yüklendi! ${res.package?.summary.studentCount || 0} öğrenci, fotoğraflar ve belgeler başarıyla aktarıldı.`);
        onClose();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      alert(`ZIP okuma hatası: ${err.message}`);
    } finally {
      setIsImportingZip(false);
      if (zipInputRef.current) zipInputRef.current.value = '';
    }
  };

  // Local JSON / .armonibak File Import
  const handleLocalFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const content = evt.target?.result as string;
        const success = importAllDataFromJSON(content, restoreMode);
        if (success) {
          onRefreshAllData();
          onShowToast('Yerel yedek başarıyla geri yüklendi!');
          onClose();
        } else {
          alert('Geçersiz yedek dosyası içeriği.');
        }
      } catch (err: any) {
        alert(`Dosya okuma hatası: ${err.message}`);
      } finally {
        if (jsonInputRef.current) jsonInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  // 1-Click Merge Existing Duplicates
  const handleMergeAllExistingDuplicates = () => {
    const result = mergeAllDuplicates(students);
    if (result.duplicatesMergedCount === 0) {
      alert('Harika! Sistemde mükerrer (aynı) kayıt bulunamadı.');
      return;
    }

    const confirmed = confirm(
      `Sistemde ${result.duplicateGroupsCount} farklı grupta toplam ${result.duplicatesMergedCount} mükerrer kayıt tespit edildi.\n\n` +
      `Bu kayıtlar (eserler, etütler, fotoğraflar ve veli görüşmeleri kaybolmadan) tek bir öğrenci kaydı altında birleştirilecek.\n\n` +
      `Onaylıyor musunuz?`
    );

    if (confirmed) {
      importAllDataFromJSON(
        JSON.stringify({
          version: '2.0.0',
          summary: { studentCount: result.mergedStudents.length },
          students: result.mergedStudents
        }),
        'overwrite'
      );
      onRefreshAllData();
      onShowToast(`${result.duplicatesMergedCount} mükerrer kayıt başarıyla birleştirildi!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 shadow-xs">
              <Cloud className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Google Drive & Tam Sistem Yedekleme
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/30 text-indigo-300 border border-indigo-400/30">
                  Bulut & ZIP Arşivi
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Kayıtlı tüm öğrenciler ({students.length}), tam boyutlu fotoğraflar, etütler, veli görüşmeleri, takvim ve arşiv tek tıkla güvende
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-slate-50/50">
          {/* Current Portal Data Snapshot Chips - 100% accurate count */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-800 font-extrabold">
                <Database className="w-4 h-4 text-indigo-600" />
                Şu An Portaldaki Tüm Veriler (Yedeklenecek Eksiksiz Paket)
              </span>
              <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5" />
                %100 Tam Boyutlu & Sıfır Veri Kaybı
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center gap-2.5">
                <Users className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-blue-950 text-base leading-none block">
                    {students.length}
                  </span>
                  <span className="text-blue-700 font-medium text-[11px] block mt-0.5 truncate">
                    Öğrenci Kaydı
                  </span>
                  <span className="text-[10px] text-blue-500 font-medium block">
                    ({studentsWithPhotoCount} Fotoğraflı)
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200/80 flex items-center gap-2.5">
                <Music className="w-5 h-5 text-purple-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-purple-950 text-base leading-none block">
                    {currentSummary.ensembleCount}
                  </span>
                  <span className="text-purple-700 font-medium text-[11px] block mt-0.5 truncate">
                    Koro & Kulüp
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-emerald-950 text-base leading-none block">
                    {currentSummary.archiveCount}
                  </span>
                  <span className="text-emerald-700 font-medium text-[11px] block mt-0.5 truncate">
                    Nota & Arşiv
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-amber-950 text-base leading-none block">
                    {currentSummary.lessonPlanCount}
                  </span>
                  <span className="text-amber-700 font-medium text-[11px] block mt-0.5 truncate">
                    Ders Planı
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-indigo-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-indigo-950 text-base leading-none block">
                    {currentSummary.calendarEventCount}
                  </span>
                  <span className="text-indigo-700 font-medium text-[11px] block mt-0.5 truncate">
                    Takvim & Etüt
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80 flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-rose-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-rose-950 text-base leading-none block">
                    {currentSummary.minuteCount}
                  </span>
                  <span className="text-rose-700 font-medium text-[11px] block mt-0.5 truncate">
                    Zümre Tutanağı
                  </span>
                </div>
              </div>

              {/* Etkinlik Planlama Modülü Chip */}
              <div className="p-3 rounded-xl bg-fuchsia-50/70 border border-fuchsia-200/80 flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-fuchsia-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-fuchsia-950 text-base leading-none block">
                    {currentSummary.eventPlanningCount || 0}
                  </span>
                  <span className="text-fuchsia-700 font-medium text-[11px] block mt-0.5 truncate">
                    Etkinlik Planı
                  </span>
                  <span className="text-[10px] text-fuchsia-500 font-medium block">
                    (Roller & Görevler)
                  </span>
                </div>
              </div>

              {/* Sınıf Ders Yoklamaları Chip */}
              <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/80 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                <div className="min-w-0">
                  <span className="font-extrabold text-teal-950 text-base leading-none block">
                    {currentSummary.attendanceRecordCount || 0}
                  </span>
                  <span className="text-teal-700 font-medium text-[11px] block mt-0.5 truncate">
                    Ders Yoklaması
                  </span>
                  <span className="text-[10px] text-teal-500 font-medium block">
                    (Şarkı Notalarıyla)
                  </span>
                </div>
              </div>

              {/* Kurum & Okul Logosu Chip */}
              <div className="p-3 rounded-xl bg-cyan-50/70 border border-cyan-200/80 flex items-center gap-2.5 col-span-2 sm:col-span-1">
                <div className="w-6 h-6 rounded-lg bg-white border border-cyan-200 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                  {currentSummary.hasSchoolLogo && getActiveSchoolLogo() ? (
                    <img src={getActiveSchoolLogo()!} alt="Logo" className="w-full h-full object-contain" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-cyan-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="font-extrabold text-cyan-950 text-xs leading-none block truncate">
                    {currentSummary.hasSchoolLogo ? 'Yüklü & Güvende' : 'Varsayılan Logo'}
                  </span>
                  <span className="text-cyan-700 font-medium text-[11px] block mt-0.5 truncate">
                    Kurum Logosu
                  </span>
                  <span className="text-[10px] text-cyan-500 font-medium block">
                    (%100 Yedekleniyor)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Google Account Authentication */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-blue-600" />
                  Google Drive Bulut Bağlantısı
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kişisel Google hesabınızdaki "Armoni Müzik Portalı Yedekleri" klasöründe otomatik ve manuel yedekler tutulur
                </p>
              </div>

              {currentUser && accessToken ? (
                <div className="flex items-center gap-2.5">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || ''}
                      className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                      {(currentUser.displayName || currentUser.email || 'G').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-800 leading-none">
                      {currentUser.displayName || 'Google Kullanıcısı'}
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">{currentUser.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="ml-2 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Oturumu Kapat"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isAuthenticating}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{isAuthenticating ? 'Bağlanıyor...' : 'Google Drive ile Giriş Yap'}</span>
                </button>
              )}
            </div>

            {/* Manual Google Drive Backup Bar */}
            {currentUser && accessToken && (
              <div className="pt-3 border-t border-slate-100">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200 space-y-2.5">
                  <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-blue-600" />
                    Tek Tuşla Google Drive'a Tam Yedek Al
                  </h4>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="İsteğe bağlı yedek notu (Örn: 1. Dönem Sonu, Konser Öncesi...)"
                      value={backupNote}
                      onChange={(e) => setBackupNote(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-blue-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleUploadBackup}
                      disabled={isBackingUp}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isBackingUp ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Yükleniyor ({students.length} Öğrenci)...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4" />
                          <span>Google Drive'a Yedekle</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section: Automatic Daily Google Drive Backup (User's custom time) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    Otomatik Günlük Google Drive Yedekleme
                    {autoBackupConfig.enabled && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Aktif
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Her gün belirlediğiniz saatte Google Drive'a tam boyutlu otomatik yedek alınır
                  </p>
                </div>
              </div>

              {/* Toggle Enable/Disable */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-600">
                  {autoBackupConfig.enabled ? 'Açık' : 'Kapalı'}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleAutoBackup(!autoBackupConfig.enabled)}
                  className={`w-12 h-6.5 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                    autoBackupConfig.enabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform" />
                </button>
              </div>
            </div>

            {/* Time Picker & Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                  Otomatik Yedekleme Saati
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={autoBackupConfig.scheduledTime || '18:00'}
                    onChange={(e) => handleTimeChange(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-slate-500 font-medium">Her gün bu saatte</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                  Son Otomatik Yedekleme Durumu
                </label>
                <div className="text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-2">
                  {autoBackupConfig.lastBackupDate ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate">
                        {autoBackupConfig.lastBackupDate} {autoBackupConfig.lastBackupTime && `(${autoBackupConfig.lastBackupTime})`}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400 italic">Henüz otomatik yedek çalışmadı</span>
                  )}
                </div>
              </div>

              <div className="pt-2 sm:pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleTestAutoBackupNow}
                  disabled={isTestingAutoBackup || !accessToken}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                  title="Otomatik yedek alma sürecini anında test eder"
                >
                  {isTestingAutoBackup ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Test Ediliyor...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Şimdi Otomatik Yedeği Test Et</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {!currentUser && (
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                Otomatik Google Drive yedeklemesinin çalışabilmesi için lütfen yukarıdan Google Drive hesabınıza bir kez giriş yapınız.
              </p>
            )}
          </div>

          {/* Section: Comprehensive ZIP Backup & Restore (User's explicit requirement) */}
          <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 rounded-3xl p-6 text-white shadow-xl border border-indigo-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center justify-center shrink-0">
                  <FileArchive className="w-6 h-6 text-indigo-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-white">
                      Tam Boyutlu ZIP Arşivi İndir & Yükle
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      ÖNERİLEN
                    </span>
                  </div>
                  <p className="text-xs text-indigo-200/80 mt-0.5">
                    {students.length} öğrencinin tüm fotoğrafları, veli görüşmeleri, etütleri ve belgeleri tek bir ZIP arşivi olarak bilgisayarınıza/telefonunuza indirilir
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 text-xs text-indigo-100/90 space-y-2">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <strong>Tam Boyutlu Fotoğraflar:</strong> Tüm öğrenci vesikalık fotoğrafları ZIP içinde <code>ogrenci_fotograflari/</code> klasörüne ayrı dosyalar olarak kaydedilir.
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <strong>Eksiksiz Arşiv & Belgeler:</strong> Nota PDF'leri, zümre tutanakları ve ses kayıtları tam çözünürlükle arşivlenir.
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <strong>Sıfır Veri Kaybı Garantisi:</strong> İnternet olmadan da ZIP dosyasını portala geri yükleyebilir, tüm sistemi saniyeler içinde ayağa kaldırabilirsiniz.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadZipArchive}
                disabled={isExportingZip}
                className="w-full sm:flex-1 px-5 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                {isExportingZip ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>ZIP Paketi Hazırlanıyor...</span>
                  </>
                ) : (
                  <>
                    <Package className="w-4 h-4 text-white" />
                    <span>📦 Tek Tıkla Tam ZIP Arşivi İndir (.zip)</span>
                  </>
                )}
              </button>

              <label className="w-full sm:flex-1 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer text-center">
                {isImportingZip ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>ZIP Açılıyor...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4 text-indigo-300" />
                    <span>📂 ZIP Yedek Dosyasından Geri Yükle</span>
                  </>
                )}
                <input
                  ref={zipInputRef}
                  type="file"
                  accept=".zip"
                  onChange={handleZipFileSelected}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Section: Drive Backups List */}
          {currentUser && accessToken && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Cloud className="w-4 h-4 text-indigo-600" />
                      Google Drive'daki Bulut Yedekleriniz
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                      En Fazla 2 Güncel Yedek Saklanır (Eskileri Otomatik Silinir)
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Buluttaki geçmiş yedeklerinizden dilediğinizi tek tuşla geri yükleyebilirsiniz. Yeni yedek alındığında en eski yedekler otomatik temizlenir.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fetchBackups(accessToken)}
                  disabled={isLoadingBackups}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer shrink-0 self-end sm:self-auto"
                  title="Listeyi Yenile"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingBackups ? 'animate-spin text-blue-600' : ''}`} />
                </button>
              </div>

              {isLoadingBackups ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                  Google Drive taranıyor...
                </div>
              ) : driveBackups.length > 0 ? (
                <div className="space-y-2.5">
                  {driveBackups.map((backup) => {
                    const createdDate = new Date(backup.createdTime);
                    const formattedDate = createdDate.toLocaleString('tr-TR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });

                    return (
                      <div
                        key={backup.id}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {backup.name}
                            </span>
                            {backup.size && (
                              <span className="text-[10px] font-mono text-slate-400">
                                ({(Number(backup.size) / (1024 * 1024)).toFixed(2)} MB)
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                            <span>📅 {formattedDate}</span>
                            {backup.description && (
                              <span className="text-indigo-700 font-semibold">• {backup.description}</span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBackupForRestore(backup);
                              setShowConfirmRestoreModal(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                          >
                            <DownloadCloud className="w-3.5 h-3.5" />
                            <span>Geri Yükle</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirmId(backup.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Yedeği Drive'dan Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs space-y-1.5">
                  <Cloud className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-600">Google Drive'da henüz yedek bulunamadı.</p>
                  <p className="text-[11px] text-slate-400">
                    Yukarıdaki "Google Drive'a Yedekle" butonunu kullanarak ilk yedeğinizi hemen oluşturabilirsiniz.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Local .armonibak (JSON) File & Smart Deduplication Utilities */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Local .armonibak File Export & Import */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                Tek Dosya (.armonibak / JSON) Olarak İndir / Yükle
              </h4>
              <p className="text-[11px] text-slate-500">
                Tüm portal verilerini hafif JSON formatında bilgisayarınıza veya telefonunuza kaydedebilirsiniz.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => exportAllDataAsJSON(liveDataOverrides)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <DownloadCloud className="w-3.5 h-3.5" />
                  <span>Dosyayı İndir</span>
                </button>

                <label className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-center">
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Dosyadan Yükle</span>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".armonibak,.json"
                    onChange={handleLocalFileImport}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Smart Deduplication Tool */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Mükerrer Kayıtları Akıllı Birleştirme
              </h4>
              <p className="text-[11px] text-slate-500">
                Aynı okul numarasına veya isme sahip çift kayıtları tek kayıtta toplar; eserler, veli görüşmeleri ve fotoğraflar eksiksiz birleştirilir.
              </p>
              <button
                type="button"
                onClick={handleMergeAllExistingDuplicates}
                className="w-full px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>Mükerrer Kayıtları Şimdi Birleştir</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Tüm yedekleriniz şifreli ve doğrudan kendi Google Drive hesabınızda barındırılır.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>

      {/* Confirmation Modal for Restore */}
      {showConfirmRestoreModal && selectedBackupForRestore && (
        <div className="fixed inset-0 z-60 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-indigo-600">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                <DownloadCloud className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Yedekten Geri Yükle</h3>
            </div>

            <p className="text-xs text-slate-600">
              <strong>{selectedBackupForRestore.name}</strong> yedeğini geri yüklemek üzeresiniz. Lütfen geri yükleme modunu seçiniz:
            </p>

            <div className="space-y-2">
              <label
                onClick={() => setRestoreMode('merge')}
                className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                  restoreMode === 'merge'
                    ? 'border-indigo-500 bg-indigo-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'merge'}
                  onChange={() => setRestoreMode('merge')}
                  className="mt-0.5"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    Mükerrerleri Akıllı Birleştir (Önerilen)
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    Mevcut kayıtlarınızı silmez; yedekteki yeni öğrencileri, eserleri ve planları mevcut verilere ekler ve aynı olanları zenginleştirir.
                  </span>
                </div>
              </label>

              <label
                onClick={() => setRestoreMode('overwrite')}
                className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                  restoreMode === 'overwrite'
                    ? 'border-rose-500 bg-rose-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="restoreMode"
                  checked={restoreMode === 'overwrite'}
                  onChange={() => setRestoreMode('overwrite')}
                  className="mt-0.5"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    Tam Üzerine Yaz (Temiz Kurulum)
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    Mevcut verileri temizler ve sistemi tam olarak bu yedeğin alındığı ana geri döndürür.
                  </span>
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowConfirmRestoreModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                disabled={isRestoring}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isRestoring ? 'Geri Yükleniyor...' : 'Geri Yüklemeyi Başlat'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmId && (
        <div className="fixed inset-0 z-60 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <h3 className="text-sm font-bold text-slate-900">Yedek Silinsin mi?</h3>
            </div>
            <p className="text-xs text-slate-600">
              Bu yedek dosyası Google Drive hesabınızdan silinecektir. Bu işlem geri alınamaz.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirmId(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBackup(showDeleteConfirmId)}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
