import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Music,
  FileText,
  Image as ImageIcon,
  Trash2,
  Plus,
  Eye,
  X,
  RefreshCw,
  Upload,
  Check,
  ZoomIn,
  Download
} from 'lucide-react';
import { StudentSongPiece } from '../types';

interface StudentRepertoireSectionProps {
  songs: StudentSongPiece[];
  onChange: (updatedSongs: StudentSongPiece[]) => void;
  instrumentName?: string;
  readOnly?: boolean;
}

export const StudentRepertoireSection: React.FC<StudentRepertoireSectionProps> = ({
  songs = [],
  onChange,
  instrumentName,
  readOnly = false
}) => {
  // New song draft state
  const [newTitle, setNewTitle] = useState('');
  const [newComposer, setNewComposer] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    url: string;
    name: string;
    type: 'pdf' | 'image';
    size?: string;
  } | null>(null);

  // Live Camera state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedSnapshot, setCapturedSnapshot] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Lightbox / File Preview state
  const [previewFile, setPreviewFile] = useState<{
    title: string;
    url: string;
    type: 'pdf' | 'image';
    name?: string;
  } | null>(null);

  // Handle start live camera
  const startCamera = async (facing: 'environment' | 'user') => {
    stopCamera();
    setCameraError(null);
    setCapturedSnapshot(null);

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facing,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Kamera açma hatası:', err);
      setCameraError('Kamera erişimine izin verilmedi veya kamera bulunamadı. Lütfen cihaz izinlerini kontrol edin veya doğrudan cihaz kamerasından dosya seçin.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
  };

  const openCameraModal = () => {
    setIsCameraOpen(true);
    startCamera(cameraFacing);
  };

  const closeCameraModal = () => {
    stopCamera();
    setIsCameraOpen(false);
    setCapturedSnapshot(null);
    setCameraError(null);
  };

  const switchCameraFacing = () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    startCamera(nextFacing);
  };

  const takeSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedSnapshot(dataUrl);
    }
  };

  const confirmCapturedSnapshot = () => {
    if (!capturedSnapshot) return;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    setAttachedFile({
      url: capturedSnapshot,
      name: `Kamera_Nota_${timestamp}.jpg`,
      type: 'image',
      size: 'Fotoğraf'
    });
    closeCameraModal();
  };

  // Handle standard file upload (PDF, PNG, JPG, JPEG)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImg = file.type.startsWith('image/') || /\.(png|jpg|jpeg|webp)$/i.test(file.name);

    if (!isPdf && !isImg) {
      alert('Lütfen geçerli bir PDF, PNG veya JPEG nota belgesi yükleyin.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const sizeKb = Math.round(file.size / 1024);
      const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

      setAttachedFile({
        url: result,
        name: file.name,
        type: isPdf ? 'pdf' : 'image',
        size: sizeStr
      });
    };
    reader.readAsDataURL(file);

    // Reset file input so same file can be selected again
    e.target.value = '';
  };

  // Add piece to list
  const handleAddPiece = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTitle.trim()) {
      alert('Lütfen şarkı veya eser adını giriniz.');
      return;
    }

    const newPiece: StudentSongPiece = {
      id: `piece-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      title: newTitle.trim(),
      composer: newComposer.trim() || undefined,
      notes: newNotes.trim() || undefined,
      fileUrl: attachedFile?.url,
      fileName: attachedFile?.name,
      fileType: attachedFile?.type,
      fileSize: attachedFile?.size,
      addedAt: new Date().toISOString().split('T')[0]
    };

    onChange([...songs, newPiece]);

    // Reset inputs
    setNewTitle('');
    setNewComposer('');
    setNewNotes('');
    setAttachedFile(null);
  };

  // Delete piece
  const handleDeletePiece = (id: string) => {
    onChange(songs.filter((p) => p.id !== id));
  };

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="space-y-4 pt-2">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Music className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">
              Çalabildiği Şarkılar, Eserler & Notalar
            </h4>
            <p className="text-[11px] text-slate-500">
              {instrumentName ? `${instrumentName} için ` : ''}öğrencinin bildiği parçaları ve nota belgelerini (PDF/Görsel/Kamera) ekleyebilirsiniz.
            </p>
          </div>
        </div>

        <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
          Kayıtlı Parça: {songs.length}
        </span>
      </div>

      {/* Add New Song Form (Only if not readOnly) */}
      {!readOnly && (
        <div className="p-3.5 bg-white rounded-xl border border-indigo-100 shadow-2xs space-y-3">
          <span className="text-xs font-bold text-slate-700 block">
            + Yeni Şarkı / Nota Ekle
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Şarkı / Eser Adı *
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Örn: Für Elise, Caddelerde Rüzgar, Samanyolu"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold focus:border-indigo-600 focus:outline-none bg-white text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Besteci / Sanatçı (Opsiyonel)
              </label>
              <input
                type="text"
                value={newComposer}
                onChange={(e) => setNewComposer(e.target.value)}
                placeholder="Örn: L. v. Beethoven, Anonim, Barış Manço"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-indigo-600 focus:outline-none bg-white text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nota Belgesi Ekle (PDF, PNG, JPEG veya Kameradan Çek)
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {/* File Upload Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-slate-600" />
                <span>Dosya Seç (PDF / PNG / JPEG)</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,image/png,image/jpeg,image/jpg"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* Live Camera Button */}
              <button
                type="button"
                onClick={openCameraModal}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Kameradan Çek (Canlı Çekim)</span>
              </button>

              {/* Native Mobile Camera fallback input */}
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-medium flex items-center gap-1 border border-slate-200 transition-colors cursor-pointer"
                title="Mobil Cihaz Kamerasıyla Çek"
              >
                <Camera className="w-3 h-3 text-slate-500" />
                <span>Mobil Kamera</span>
              </button>
              <input
                ref={nativeCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* Attached File Preview Bar */}
            {attachedFile && (
              <div className="mt-2.5 p-2.5 rounded-lg bg-indigo-50/80 border border-indigo-200 flex items-center justify-between gap-2 animate-in fade-in">
                <div className="flex items-center gap-2 min-w-0">
                  {attachedFile.type === 'pdf' ? (
                    <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                  )}
                  <span className="text-xs font-bold text-slate-800 truncate">
                    {attachedFile.name}
                  </span>
                  {attachedFile.size && (
                    <span className="text-[10px] text-slate-500 font-mono">
                      ({attachedFile.size})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        title: newTitle || attachedFile.name,
                        url: attachedFile.url,
                        type: attachedFile.type,
                        name: attachedFile.name
                      })
                    }
                    className="p-1 rounded-md text-indigo-700 hover:bg-indigo-100"
                    title="Önizle"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    className="p-1 rounded-md text-rose-600 hover:bg-rose-100"
                    title="Dosyayı Kaldır"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end pt-1">
            <button
              type="button"
              onClick={handleAddPiece}
              disabled={!newTitle.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Şarkıyı Listeye Ekle</span>
            </button>
          </div>
        </div>
      )}

      {/* Pieces List */}
      {songs.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
          Henüz parça veya nota eklenmedi. Yukarıdan şarkı ismi ve nota görseli/PDF ekleyebilirsiniz.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {songs.map((piece, idx) => (
            <div
              key={piece.id || idx}
              className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between gap-2 hover:border-indigo-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <h5 className="text-xs font-bold text-slate-900 truncate">
                      {piece.title}
                    </h5>
                  </div>
                  {piece.composer && (
                    <p className="text-[11px] text-slate-500 pl-6 truncate">
                      Besteci: {piece.composer}
                    </p>
                  )}
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => handleDeletePiece(piece.id)}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Parçayı Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Attachment Preview Card */}
              {piece.fileUrl ? (
                <div className="mt-1 p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {piece.fileType === 'pdf' ? (
                      <div className="p-1.5 rounded-md bg-rose-100 text-rose-700">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-md overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                        <img
                          src={piece.fileUrl}
                          alt="Nota Görseli"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-slate-700 block truncate">
                        {piece.fileName || (piece.fileType === 'pdf' ? 'PDF Nota' : 'Nota Görseli')}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase font-mono">
                        {piece.fileType === 'pdf' ? 'PDF Belgesi' : 'Fotoğraf / Görsel'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFile({
                        title: piece.title,
                        url: piece.fileUrl!,
                        type: piece.fileType || 'image',
                        name: piece.fileName
                      })
                    }
                    className="px-2.5 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Notayı Aç</span>
                  </button>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400 italic pl-6">
                  Nota dosyası eklenmemiş
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* LIVE CAMERA MODAL */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 max-w-lg w-full overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95">
            {/* Camera Header */}
            <div className="p-4 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">
                  Nota Fotoğrafı Çek (Kamera)
                </h3>
              </div>
              <button
                type="button"
                onClick={closeCameraModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Viewfinder or Captured Result */}
            <div className="relative bg-black min-h-[320px] max-h-[460px] flex items-center justify-center overflow-hidden">
              {cameraError ? (
                <div className="p-6 text-center space-y-3">
                  <p className="text-xs text-rose-400 font-medium leading-relaxed">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => startCamera(cameraFacing)}
                    className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold flex items-center gap-1.5 mx-auto"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Tekrar Dene
                  </button>
                </div>
              ) : capturedSnapshot ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img
                    src={capturedSnapshot}
                    alt="Çekilen Nota"
                    className="max-h-[440px] w-full object-contain"
                  />
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-emerald-600/90 text-white text-xs font-bold flex items-center gap-1 shadow-md">
                    <Check className="w-3.5 h-3.5" /> Fotoğraf Çekildi
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-full flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full max-h-[440px] object-cover"
                  />
                  {/* Viewfinder frame guidelines for sheet music */}
                  <div className="absolute inset-4 sm:inset-8 border-2 border-white/40 border-dashed rounded-xl pointer-events-none flex flex-col justify-between p-2">
                    <span className="text-[10px] text-white/70 bg-black/50 px-2 py-0.5 rounded self-start font-mono">
                      Notayı bu çerçevenin içine hizalayınız
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Camera Controls Footer */}
            <div className="p-4 bg-slate-800 border-t border-slate-700 flex items-center justify-between gap-3">
              {capturedSnapshot ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCapturedSnapshot(null);
                      startCamera(cameraFacing);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Yeniden Çek
                  </button>
                  <button
                    type="button"
                    onClick={confirmCapturedSnapshot}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
                  >
                    <Check className="w-4 h-4" /> Bu Notayı Kullan
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={switchCameraFacing}
                    className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold flex items-center gap-1.5"
                    title="Ön / Arka Kamerayı Değiştir"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Kamera Çevir
                  </button>

                  <button
                    type="button"
                    onClick={takeSnapshot}
                    disabled={!!cameraError}
                    className="px-6 py-2.5 rounded-full bg-white text-slate-950 hover:bg-slate-100 disabled:opacity-50 text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-white/20 transition-all transform active:scale-95"
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-rose-600"></div>
                    <span>Fotoğrafı Çek</span>
                  </button>

                  <button
                    type="button"
                    onClick={closeCameraModal}
                    className="px-3 py-2 rounded-xl text-slate-400 hover:text-white text-xs"
                  >
                    Vazgeç
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW LIGHTBOX MODAL */}
      {previewFile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                {previewFile.type === 'pdf' ? (
                  <FileText className="w-5 h-5 text-rose-600 shrink-0" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-indigo-600 shrink-0" />
                )}
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {previewFile.title} {previewFile.name ? `- ${previewFile.name}` : ''}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={previewFile.url}
                  download={previewFile.name || `${previewFile.title}_nota`}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> İndir
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center">
              {previewFile.type === 'pdf' ? (
                <iframe
                  src={previewFile.url}
                  className="w-full h-[65vh] rounded-xl border border-slate-300 bg-white"
                  title="PDF Nota Önizleme"
                />
              ) : (
                <img
                  src={previewFile.url}
                  alt={previewFile.title}
                  className="max-h-[70vh] max-w-full object-contain rounded-lg shadow-md"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
