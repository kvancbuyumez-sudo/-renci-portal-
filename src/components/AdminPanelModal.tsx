import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  ShieldCheck,
  Cloud,
  RefreshCw,
  UploadCloud,
  Users,
  Activity,
  BarChart3,
  Globe,
  CheckCircle2,
  Copy,
  Check,
  LogIn,
  LogOut,
  Trash2,
  UserPlus,
  Megaphone,
  MonitorSmartphone,
  Sparkles,
  Lock
} from 'lucide-react';
import {
  AdminUserRecord,
  AuditLogEntry,
  addAuthorizedStaffInCloud,
  removeAuthorizedStaffInCloud
} from '../services/firebaseSync';
import { ADMIN_EMAIL } from '../firebase';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  userRole: 'admin' | 'teacher' | 'viewer' | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  lastSyncedAt: string | null;
  autoSyncEnabled: boolean;
  onToggleAutoSync: (enabled: boolean) => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onPushAllToCloud: () => Promise<void>;
  onPullFromCloud: () => Promise<void>;
  portalTitle: string;
  schoolName: string;
  teacherName: string;
  headerNotice: string;
  publicShowcaseEnabled: boolean;
  onSavePublishSettings: (settings: {
    portalTitle: string;
    schoolName: string;
    teacherName: string;
    headerNotice: string;
    publicShowcaseEnabled: boolean;
  }) => Promise<void>;
  adminsList: AdminUserRecord[];
  auditLogs: AuditLogEntry[];
  stats: {
    students: number;
    ensembles: number;
    archive: number;
    plans: number;
    presentations: number;
    minutes: number;
    events: number;
    attendance: number;
  };
  onOpenInstallModal: () => void;
  onShowToast: (msg: string) => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  userRole,
  syncStatus,
  lastSyncedAt,
  autoSyncEnabled,
  onToggleAutoSync,
  onSignInGoogle,
  onSignOutGoogle,
  onPushAllToCloud,
  onPullFromCloud,
  portalTitle,
  schoolName,
  teacherName,
  headerNotice,
  publicShowcaseEnabled,
  onSavePublishSettings,
  adminsList,
  auditLogs,
  stats,
  onOpenInstallModal,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'genel' | 'yetkiler' | 'kayitlar' | 'ozet'>('genel');
  const [draftTitle, setDraftTitle] = useState(portalTitle);
  const [draftSchool, setDraftSchool] = useState(schoolName);
  const [draftTeacher, setDraftTeacher] = useState(teacherName);
  const [draftNotice, setDraftNotice] = useState(headerNotice);
  const [draftPublicShowcase, setDraftPublicShowcase] = useState(publicShowcaseEnabled);

  const [newStaffUid, setNewStaffUid] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'teacher' | 'admin'>('teacher');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setDraftTitle(portalTitle);
    setDraftSchool(schoolName);
    setDraftTeacher(teacherName);
    setDraftNotice(headerNotice);
    setDraftPublicShowcase(publicShowcaseEnabled);
  }, [isOpen, portalTitle, schoolName, teacherName, headerNotice, publicShowcaseEnabled]);

  if (!isOpen) return null;

  const isAdmin = userRole === 'admin';
  const isStaff = userRole === 'admin' || userRole === 'teacher';
  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onShowToast('✓ Yayın adresi panoya kopyalandı.');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {}
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-settings');
    try {
      await onSavePublishSettings({
        portalTitle: draftTitle.trim() || 'Müzik Asistan',
        schoolName: draftSchool.trim() || 'Okul Müzik Zümresi',
        teacherName: draftTeacher.trim() || 'Müzik Öğretmeni',
        headerNotice: draftNotice.trim(),
        publicShowcaseEnabled: draftPublicShowcase
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePushNow = async () => {
    setBusyAction('push');
    try {
      await onPushAllToCloud();
    } finally {
      setBusyAction(null);
    }
  };

  const handlePullNow = async () => {
    setBusyAction('pull');
    try {
      await onPullFromCloud();
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffUid.trim() || !newStaffEmail.trim()) {
      onShowToast('Lütfen kullanıcı UID ve e-posta adresini girin.');
      return;
    }
    setBusyAction('add-staff');
    try {
      await addAuthorizedStaffInCloud(
        newStaffUid.trim(),
        newStaffEmail.trim(),
        newStaffName.trim(),
        newStaffRole
      );
      setNewStaffUid('');
      setNewStaffEmail('');
      setNewStaffName('');
      onShowToast('✓ Yetkili kullanıcı eklendi.');
    } catch (err: any) {
      onShowToast(`Yetki eklenemedi: ${err?.message || 'Hata'}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveStaff = async (uid: string, email: string) => {
    if (uid === currentUser?.uid) {
      onShowToast('Kendi yönetici yetkinizi silemezsiniz.');
      return;
    }
    setBusyAction(`del-${uid}`);
    try {
      await removeAuthorizedStaffInCloud(uid);
      onShowToast(`✓ ${email} yetkisi kaldırıldı.`);
    } catch (err: any) {
      onShowToast(`Yetki kaldırılamadı: ${err?.message || 'Hata'}`);
    } finally {
      setBusyAction(null);
    }
  };

  const syncBadge =
    syncStatus === 'synced'
      ? { label: 'Bulut Canlı Bağlı', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' }
      : syncStatus === 'syncing'
      ? { label: 'Eşitleniyor...', cls: 'bg-blue-500/20 text-blue-300 border-blue-400/40' }
      : syncStatus === 'offline'
      ? { label: 'Çevrimdışı', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/40' }
      : syncStatus === 'error'
      ? { label: 'Senkron Hatası', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/40' }
      : { label: 'Oturum Bekleniyor', cls: 'bg-slate-700 text-slate-300 border-slate-600' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Dark Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/25 border border-indigo-400/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-indigo-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  Yönetici Paneli & Anlık Bulut Yayını
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${syncBadge.cls}`}>
                  {syncBadge.label}
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                Yaptığınız her değişiklik buluta otomatik kaydedilir ve tüm cihazlarda anında görünür
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            title="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account Status Strip */}
        <div className="px-5 py-3 bg-slate-900/95 text-white border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          {currentUser ? (
            <>
              <div className="flex items-center gap-3 min-w-0">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'Kullanıcı'}
                    className="w-9 h-9 rounded-full border border-emerald-400/50 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-black shrink-0">
                    {(currentUser.email || 'A')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white truncate">
                      {currentUser.displayName || currentUser.email}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 uppercase">
                      {userRole === 'admin' ? 'Yönetici (Admin)' : userRole === 'teacher' ? 'Yetkili Öğretmen' : 'İzleyici'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {currentUser.email} • UID: <span className="font-mono text-slate-300">{currentUser.uid}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {lastSyncedAt && (
                  <span className="text-[11px] text-emerald-300 font-semibold hidden md:inline">
                    Son eşitlenme: {lastSyncedAt}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Çıkış Yap</span>
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">
                    Anlık Bulut Senkronizasyonu için Google Hesabınızla Bağlanın
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Yönetici hesabı ({ADMIN_EMAIL}) ile giriş yaptığınızda tüm veriler telefon, tablet ve bilgisayar arasında canlı eşitlenir.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignInGoogle}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Google ile Yönetici Girişi</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('genel')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'genel'
                ? 'bg-white text-indigo-700 border-indigo-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Canlı Yayın & Bulut Senkron</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('yetkiler')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'yetkiler'
                ? 'bg-white text-indigo-700 border-indigo-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Yetkili Kullanıcılar ({adminsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('kayitlar')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'kayitlar'
                ? 'bg-white text-indigo-700 border-indigo-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Anlık Değişiklik Akışı ({auditLogs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ozet')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'ozet'
                ? 'bg-white text-indigo-700 border-indigo-600'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Sistem Özeti</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-white">
          {/* TAB 1: CANLI YAYIN & SENKRONIZASYON */}
          {activeTab === 'genel' && (
            <div className="space-y-5">
              {/* Auto-Sync Control Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-emerald-950">
                        Otomatik Anlık Bulut Senkronizasyonu
                      </h3>
                      <p className="text-xs text-emerald-900/80">
                        Açık olduğunda eklediğiniz veya güncellediğiniz öğrenci, yoklama, nota ve etkinlikler anında buluta yazılır ve diğer cihazlarınıza düşer.
                      </p>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 bg-white px-3 py-2 rounded-xl border border-emerald-300 shadow-2xs">
                    <input
                      type="checkbox"
                      checked={autoSyncEnabled}
                      onChange={(e) => onToggleAutoSync(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                    />
                    <span className="text-xs font-black text-emerald-900">
                      {autoSyncEnabled ? 'Otomatik Açık' : 'Kapalı'}
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!isStaff || busyAction !== null}
                    onClick={handlePushNow}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>{busyAction === 'push' ? 'Gönderiliyor...' : 'Tüm Verileri Şimdi Buluta Eşitle'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isStaff || busyAction !== null}
                    onClick={handlePullNow}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-100 disabled:opacity-50 text-emerald-900 border border-emerald-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${busyAction === 'pull' ? 'animate-spin' : ''}`} />
                    <span>Buluttan Anlık Yenile</span>
                  </button>
                </div>
              </div>

              {/* Publish Settings Form */}
              <form onSubmit={handleSaveSettings} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-indigo-600" />
                    <span>Portal Yayın Bilgileri & Canlı Duyuru</span>
                  </h3>
                  {!isAdmin && (
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                      Yalnızca Yönetici Düzenleyebilir
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Portal Adı</label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      disabled={!isAdmin}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Okul / Kurum Adı</label>
                    <input
                      type="text"
                      value={draftSchool}
                      onChange={(e) => setDraftSchool(e.target.value)}
                      disabled={!isAdmin}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Yetkili Öğretmen</label>
                    <input
                      type="text"
                      value={draftTeacher}
                      onChange={(e) => setDraftTeacher(e.target.value)}
                      disabled={!isAdmin}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 disabled:bg-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Canlı Üst Duyuru Bandı (Tüm Cihazlarda Anlık Görünür)
                  </label>
                  <input
                    type="text"
                    value={draftNotice}
                    onChange={(e) => setDraftNotice(e.target.value)}
                    disabled={!isAdmin}
                    placeholder="Örn: Cuma 15:30 Koro Provası Konferans Salonunda yapılacaktır."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 disabled:bg-slate-100"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftPublicShowcase}
                    onChange={(e) => setDraftPublicShowcase(e.target.checked)}
                    disabled={!isAdmin}
                    className="mt-0.5 w-4 h-4 accent-indigo-600"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Genel Yayın Vitrini Özeti (Kişisel Öğrenci Bilgisi İçermez)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Etkinlik takvimi, duyuru ve topluluk saatlerini giriş yapmayan ziyaretçilere de özet olarak gösterir. Öğrenci telefon ve veli bilgileri her zaman gizli kalır.
                    </span>
                  </div>
                </label>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!isAdmin || busyAction !== null}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{busyAction === 'save-settings' ? 'Yayınlanıyor...' : 'Ayarları Kaydet & Anlık Yayınla'}</span>
                  </button>
                </div>
              </form>

              {/* Share URL + Multi-Device Install Box */}
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <h4 className="text-xs font-black text-blue-950">Yayınlanmış Uygulama Adresi</h4>
                  <p className="text-[11px] font-mono text-blue-800 truncate">{shareUrl}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Kopyalandı' : 'Adresi Kopyala'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInstallModal();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <MonitorSmartphone className="w-3.5 h-3.5" />
                    <span>Telefon / Tablet / PC Kurulumu</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: YETKİLİ KULLANICILAR */}
          {activeTab === 'yetkiler' && (
            <div className="space-y-4">
              {isAdmin && (
                <form onSubmit={handleAddStaff} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black text-slate-900 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-indigo-600" />
                    <span>Yeni Öğretmen veya Yardımcı Yönetici Yetkilendir</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Diğer öğretmenin uygulamada Google girişi yaptığında üstte görünen UID kodunu ve e-postasını girerek erişim verebilirsiniz.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      placeholder="Kullanıcı UID"
                      value={newStaffUid}
                      onChange={(e) => setNewStaffUid(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                    />
                    <input
                      type="email"
                      placeholder="E-posta (Gmail)"
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Ad Soyad"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                    <div className="flex gap-2">
                      <select
                        value={newStaffRole}
                        onChange={(e) => setNewStaffRole(e.target.value as 'teacher' | 'admin')}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                      >
                        <option value="teacher">Öğretmen</option>
                        <option value="admin">Yönetici</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busyAction !== null}
                        className="flex-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer"
                      >
                        Ekle
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-indigo-950">{ADMIN_EMAIL}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-600 text-white">
                        Ana Yönetici
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-700">Sistem kurucusu ve tam yetkili süper yönetici</p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />
                </div>

                {adminsList
                  .filter((a) => a.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase())
                  .map((adm) => (
                    <div
                      key={adm.uid}
                      className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">{adm.displayName}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {adm.role === 'admin' ? 'Yönetici' : 'Öğretmen'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {adm.email} • <span className="font-mono">{adm.uid}</span>
                        </p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(adm.uid, adm.email)}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Yetkiyi Kaldır"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 3: ANLIK DEĞİŞİKLİK AKIŞI */}
          {activeTab === 'kayitlar' && (
            <div className="space-y-2.5">
              {auditLogs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                  Henüz bulut işlem kaydı oluşmadı. Yaptığınız değişiklikler burada canlı olarak listelenecektir.
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                          {log.action}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">{log.collectionName}</span>
                      </div>
                      <p className="font-semibold text-slate-800">{log.summary}</p>
                      <p className="text-[11px] text-slate-500">{log.actorEmail}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {log.createdAt?.toDate ? log.createdAt.toDate().toLocaleString('tr-TR') : 'Şimdi'}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 4: SİSTEM ÖZETİ */}
          {activeTab === 'ozet' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Öğrenci Kaydı', value: stats.students, color: 'text-blue-700 bg-blue-50 border-blue-200' },
                { label: 'Koro & Kulüp', value: stats.ensembles, color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
                { label: 'Nota & Arşiv', value: stats.archive, color: 'text-amber-700 bg-amber-50 border-amber-200' },
                { label: 'Ders Planı', value: stats.plans, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                { label: 'Ders Sunumu', value: stats.presentations, color: 'text-purple-700 bg-purple-50 border-purple-200' },
                { label: 'Zümre Tutanağı', value: stats.minutes, color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
                { label: 'Etkinlik Planı', value: stats.events, color: 'text-rose-700 bg-rose-50 border-rose-200' },
                { label: 'Ders Yoklaması', value: stats.attendance, color: 'text-teal-700 bg-teal-50 border-teal-200' }
              ].map((card) => (
                <div key={card.label} className={`p-4 rounded-2xl border ${card.color} space-y-1`}>
                  <div className="text-2xl font-black">{card.value}</div>
                  <div className="text-xs font-bold opacity-85">{card.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500">
            Bulut veritabanı aktif • Çevrimdışı yaptığınız değişiklikler bağlantı gelince eşitlenir.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
