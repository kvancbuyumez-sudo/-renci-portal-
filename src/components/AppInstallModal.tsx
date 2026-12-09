import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Monitor,
  Smartphone,
  Download,
  CheckCircle2,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  Share,
  ShieldCheck,
  Sparkles,
  Laptop
} from 'lucide-react';
import QRCode from 'qrcode';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AppInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
}

export const AppInstallModal: React.FC<AppInstallModalProps> = ({
  isOpen,
  onClose,
  onShowToast
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'pc' | 'android' | 'ios'>(() => {
    if (isAndroid) return 'android';
    if (isIOS) return 'ios';
    return 'pc';
  });
  const [qrMode, setQrMode] = useState<'apk' | 'web'>('apk');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [installingNow, setInstallingNow] = useState(false);

  const originUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return window.location.origin;
  }, []);

  const appUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/`;
  }, []);

  const apkUrl = useMemo(() => {
    return `${originUrl}/Armoni_Muzik_Portali.apk`;
  }, [originUrl]);

  useEffect(() => {
    if (!isOpen) return;
    if (isAndroid) setActiveTab('android');
    else if (isIOS) setActiveTab('ios');
    else setActiveTab('pc');
  }, [isOpen, isAndroid, isIOS]);

  useEffect(() => {
    if (!isOpen) return;
    const targetUrl = qrMode === 'apk' ? apkUrl : appUrl;
    if (!targetUrl) return;
    QRCode.toDataURL(targetUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      }
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [isOpen, qrMode, apkUrl, appUrl]);

  if (!isOpen) return null;

  const handleOneClickInstall = async () => {
    setInstallingNow(true);
    try {
      const accepted = await install();
      if (accepted) {
        onShowToast?.('✓ Uygulama cihazınıza başarıyla yüklendi!');
        onClose();
      }
    } finally {
      setInstallingNow(false);
    }
  };

  const handleCopyUrl = async (urlToCopy: string) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedUrl(true);
      onShowToast?.('✓ Bağlantı adresi panoya kopyalandı.');
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadApk = () => {
    const link = document.createElement('a');
    link.href = '/Armoni_Muzik_Portali.apk';
    link.download = 'Armoni_Muzik_Portali.apk';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast?.('✓ Android APK dosyası indiriliyor (Armoni_Muzik_Portali.apk)...');
  };

  const handleDownloadDesktopShortcut = () => {
    const shortcutContent = `[InternetShortcut]\r\nURL=${appUrl}\r\nIconIndex=0\r\n`;
    const blob = new Blob([shortcutContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Armoni_Muzik_Portali.url';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast?.('✓ Masaüstü kısayol dosyası (Armoni_Muzik_Portali.url) indirildi.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl max-h-[92vh] rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Download className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  Uygulamayı İndir ve Yükle
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Telefon • Tablet • Bilgisayar
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                Armoni Müzik Öğretmeni Portalı’nı telefonunuza, tabletinize ve bilgisayarınıza uygulama olarak kurun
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

        {/* Instant Native Install Banner if supported */}
        {isInstallable && !isInstalled && (
          <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-emerald-200 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-black">
                  Tek Tıkla Doğrudan Kurulum Hazır!
                </p>
                <p className="text-[11px] text-emerald-100">
                  Tarayıcınız uygulamayı doğrudan masaüstüne veya telefon/tablet ana ekranına kurmayı destekliyor.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={installingNow}
              onClick={handleOneClickInstall}
              className="px-4 py-2 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{installingNow ? 'Kuruluyor...' : 'Şimdi Uygulamayı Yükle'}</span>
            </button>
          </div>
        )}

        {isInstalled && (
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 text-xs font-bold text-emerald-800 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Bu cihazda şu anda kurulu uygulama modunda çalışıyorsunuz. Aşağıdan diğer telefon, tablet veya bilgisayarlarınıza kurulum yapabilirsiniz.
            </span>
          </div>
        )}

        {/* Platform Switch Tabs */}
        <div className="px-5 pt-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('pc')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'pc'
                ? 'bg-white text-blue-700 border-blue-600 shadow-2xs'
                : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>Bilgisayara Yükle (Windows / Mac)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('android')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'android'
                ? 'bg-white text-emerald-700 border-emerald-600 shadow-2xs'
                : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Android Telefon & Tablet (APK / Uygulama)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ios')}
            className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'ios'
                ? 'bg-white text-slate-900 border-slate-800 shadow-2xs'
                : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Share className="w-4 h-4" />
            <span>iPhone & iPad Tablet (iOS)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-white">
          {/* TAB 1: PC / DESKTOP */}
          {activeTab === 'pc' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-blue-950 flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-blue-600" />
                    <span>Windows / Mac Masaüstü Uygulaması (PWA)</span>
                  </h3>
                  <p className="text-xs text-blue-900/80 leading-relaxed">
                    Portalı tarayıcı sekmesinden bağımsız, masaüstü simgesiyle açılan ve çevrimdışı önbellek desteği sunan tam ekran bir bilgisayar uygulaması olarak yükleyin.
                  </p>
                </div>

                {isInstallable ? (
                  <button
                    type="button"
                    onClick={handleOneClickInstall}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>Bilgisayara Yükle</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDownloadDesktopShortcut}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0"
                    title="Bilgisayar masaüstüne doğrudan kısayol dosyası indir"
                  >
                    <Download className="w-4 h-4" />
                    <span>Masaüstü Kısayolu İndir</span>
                  </button>
                )}
              </div>

              {isInIframe && !isInstallable && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <p className="font-bold">
                    Tarayıcıdan doğrudan masaüstü kurulumu için uygulamayı yeni sekmede açın:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Yeni Tarayıcı Sekmesinde Aç</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(appUrl)}
                      className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedUrl ? 'Kopyalandı' : 'Adresi Kopyala'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-black text-slate-800">Google Chrome ile Kurulum</h4>
                  <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>Adres çubuğunun sağındaki <strong>Yükle (Bilgisayar + Ok)</strong> simgesine tıklayın.</li>
                    <li>Veya sağ üst <strong>⋮</strong> menüsünden <strong>Yayınla, kaydet ve paylaş &gt; Armoni’yi yükle</strong> seçeneğini seçin.</li>
                    <li>Açılan pencerede <strong>Yükle</strong> butonuna basın; masaüstünüze simge eklenecektir.</li>
                  </ol>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-black text-slate-800">Microsoft Edge ile Kurulum</h4>
                  <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>Adres çubuğunun sağındaki <strong>Uygulama Kullanılabilir</strong> simgesine tıklayın.</li>
                    <li>Veya sağ üst <strong>⋯</strong> menüsünden <strong>Uygulamalar &gt; Bu siteyi uygulama olarak yükle</strong> deyin.</li>
                    <li><strong>Görev çubuğuna sabitle</strong> ve <strong>Masaüstü kısayolu oluştur</strong> kutucuklarını işaretleyin.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ANDROID */}
          {activeTab === 'android' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                {/* Left: Direct APK Download + PWA Install */}
                <div className="md:col-span-7 space-y-3">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white uppercase tracking-wider">
                          Önerilen Android Paketi
                        </span>
                        <h3 className="text-sm font-black text-emerald-950 mt-1.5">
                          Android Kurulum Dosyası (.APK) İndir
                        </h3>
                      </div>
                      <Smartphone className="w-6 h-6 text-emerald-600 shrink-0" />
                    </div>

                    <p className="text-xs text-emerald-900/85 leading-relaxed">
                      <strong>Armoni_Muzik_Portali.apk</strong> dosyasını doğrudan Android telefonunuza (veya önce bilgisayarınıza indirip telefonunuza aktararak) kurabilirsiniz.
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleDownloadApk}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Android APK İndir (.apk)</span>
                      </button>

                      {isInstallable && (
                        <button
                          type="button"
                          onClick={handleOneClickInstall}
                          className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Ana Ekrana Uygulama Kur</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Android Telefona Yükleme Adımları</span>
                    </h4>
                    <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li><strong>Android APK İndir</strong> butonuna basın veya sağdaki QR kodu telefonunuzla okutun.</li>
                      <li>İndirilen <strong>Armoni_Muzik_Portali.apk</strong> dosyasına dokunun.</li>
                      <li>Telefon sorarsa <strong>"Bu kaynaktan yüklemeye izin ver"</strong> seçeneğini açıp <strong>Yükle</strong> deyin.</li>
                      <li>Alternatif olarak Chrome üzerinden portalı açıp menüden <strong>"Uygulamayı yükle"</strong> seçeneğiyle de kurabilirsiniz.</li>
                    </ol>
                  </div>
                </div>

                {/* Right: QR Code for quick phone transfer */}
                <div className="md:col-span-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-between text-center space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-black text-slate-800">
                      <QrCode className="w-4 h-4 text-indigo-600" />
                      <span>Telefonla Hemen Okut</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Telefon kamerasını ekrana tutarak doğrudan indirin
                    </p>
                  </div>

                  <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setQrMode('apk')}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        qrMode === 'apk'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      APK Linki
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrMode('web')}
                      className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                        qrMode === 'web'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Web Uygulaması
                    </button>
                  </div>

                  {qrDataUrl ? (
                    <div className="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
                      <img
                        src={qrDataUrl}
                        alt="Android Kurulum QR Kodu"
                        className="w-40 h-40 object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-44 h-44 rounded-2xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                      QR Oluşturuluyor...
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyUrl(qrMode === 'apk' ? apkUrl : appUrl)}
                    className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{qrMode === 'apk' ? 'APK Bağlantısını Kopyala' : 'Uygulama Linkini Kopyala'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: iOS */}
          {activeTab === 'ios' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Share className="w-4 h-4 text-blue-600" />
                  <span>iPhone & iPad (Safari) Ana Ekrana Ekleme</span>
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Apple cihazlarda uygulamayı tam ekran simge olarak ana ekranınıza eklemek için Safari tarayıcısı üzerinden aşağıdaki adımları izleyin:
                </p>
                <ol className="text-xs text-slate-700 space-y-2 list-decimal list-inside leading-relaxed font-medium">
                  <li>Portal adresini iPhone veya iPad cihazınızda <strong>Safari</strong> ile açın.</li>
                  <li>Ekranın alt (veya iPad’de üst) araç çubuğundaki <strong>Paylaş</strong> simgesine (yukarı ok çıkan kare) dokunun.</li>
                  <li>Açılan menüyü aşağı kaydırıp <strong>"Ana Ekrana Ekle"</strong> seçeneğine dokunun.</li>
                  <li>Sağ üstten <strong>Ekle</strong> butonuna dokunun; Armoni simgesi ana ekranınıza gelecektir.</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500">
            Verileriniz tarayıcınızda güvenle saklanır; kurulum sonrası mevcut kayıtlarınız korunur.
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
