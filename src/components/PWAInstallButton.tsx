import React, { useState } from 'react';
import { Download, MonitorSmartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenInstallModal?: () => void;
  onOpenAndroidModal?: () => void;
  className?: string;
  variant?: 'nav' | 'mobile' | 'header' | 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenInstallModal,
  onOpenAndroidModal,
  className = '',
  variant = 'header'
}) => {
  const { isInstallable, isInstalled, install, isIOS } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running as standalone app, suppress button per PWA guidelines
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    const openModal = onOpenInstallModal || onOpenAndroidModal;
    if (openModal) {
      openModal();
      return;
    }

    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (variant === 'mobile' || variant === 'sidebar') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className={`w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-between shadow-md shadow-emerald-950/40 border border-emerald-400/30 transition-all cursor-pointer ${className}`}
          title="Uygulamayı PC masaüstüne veya Android telefonunuza (.apk / uygulama) yükleyin"
        >
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-emerald-100 shrink-0" />
            <span>Uygulamayı Yükle</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 text-white font-bold">
            PC & APK
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-slate-900 space-y-3">
              <h3 className="text-base font-bold text-slate-900">iPhone / iPad'e Yükleme</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                1. Safari alt çubuğundaki <strong>Paylaş</strong> (kare içinde yukarı ok) butonuna dokunun.<br />
                2. Menüyü kaydırıp <strong>"Ana Ekrana Ekle"</strong> seçeneğini seçin.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold transition-colors"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow-xs border border-emerald-500/30 transition-all cursor-pointer shrink-0 ${className}`}
        title="Uygulamayı bilgisayarınıza (PC) veya Android telefonunuza (.apk / PWA) yükleyin"
      >
        <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">Uygulamayı Yükle</span>
        <span className="md:hidden">Yükle</span>
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fadeIn">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-slate-900 space-y-3">
            <h3 className="text-base font-bold text-slate-900">iPhone / iPad'e Yükleme</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              1. Safari alt çubuğundaki <strong>Paylaş</strong> butonuna dokunun.<br />
              2. <strong>"Ana Ekrana Ekle"</strong> seçeneğini seçin.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold transition-colors"
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </>
  );
};
