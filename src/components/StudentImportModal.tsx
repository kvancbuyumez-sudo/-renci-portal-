import React, { useState, useRef } from 'react';
import { Student, Ensemble } from '../types';
import JSZip from 'jszip';
import {
  X,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  Users,
  Camera,
  Music,
  Trash2,
  RefreshCw,
  Search,
  ChevronRight,
  Sparkles,
  Phone,
  Mail,
  UserCheck,
  Eye,
  Check,
  ExternalLink,
  ClipboardPaste,
  Archive,
  Image as ImageIcon,
  FolderArchive,
  GraduationCap
} from 'lucide-react';
import {
  ParsedImportStudent,
  downloadStudentImportTemplate,
  parseStudentImportFile,
  convertParsedToStudents,
  convertExistingStudentsToParsed,
  IMPORT_SAMPLE_AVATARS
} from '../utils/studentImportExport';
import { compressImage } from '../utils/imageCompressor';

interface StudentImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingStudents: Student[];
  existingEnsembles: Ensemble[];
  onImportComplete: (
    newOrUpdatedStudents: Student[],
    updatedEnsembles: Ensemble[],
    summary: { added: number; updated: number; skipped: number }
  ) => void;
}

/**
 * Normalizes a string for fuzzy matching (removes accents, punctuation, spaces).
 */
function normalizeForMatching(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Robust photo matching engine.
 * Matches student photos by:
 * 1. Okul No (exact match or leading zero stripped, e.g. "101.jpg", "0101.jpg")
 * 2. Okul No inside filename (e.g. "101_ali.jpg", "101-ali.png", "ali_101.jpg", "ogr_101.jpg", "foto_101.jpg", "101 ali.jpg")
 * 3. Student Full Name (normalized Turkish characters)
 * 4. Original Excel photo ref if present
 */
function checkPhotoMatch(
  studentNumber: string,
  studentFullName: string,
  originalPhotoRef: string | undefined,
  photoFileName: string
): { matched: boolean; matchType?: 'exact_number' | 'number_in_filename' | 'full_name' | 'ref' } {
  const baseName = photoFileName.replace(/\.[^/.]+$/, '').trim();
  const baseLower = baseName.toLowerCase();

  // 1. MATCH BY STUDENT NUMBER (Highest Priority)
  if (studentNumber && studentNumber.trim()) {
    const sNum = studentNumber.trim().toLowerCase();
    const sNumNoZero = sNum.replace(/^0+/, '');

    // Exact match (e.g. "1042" or "01042")
    if (baseLower === sNum || (sNumNoZero && baseLower.replace(/^0+/, '') === sNumNoZero)) {
      return { matched: true, matchType: 'exact_number' };
    }

    // Extract all digit chunks (handles "1042_ali", "ali_1042", "1042-ali", "ogr_1042", "foto1042", "1042 ali")
    const digitsInPhoto = baseName.match(/\d+/g) || [];
    for (const d of digitsInPhoto) {
      const dLower = d.toLowerCase();
      const dNoZero = dLower.replace(/^0+/, '');
      if (dLower === sNum || (sNumNoZero && dNoZero === sNumNoZero)) {
        return { matched: true, matchType: 'number_in_filename' };
      }
    }

    // Check prefix / suffix patterns
    if (
      baseLower.startsWith(sNum + '_') ||
      baseLower.startsWith(sNum + '-') ||
      baseLower.startsWith(sNum + ' ') ||
      baseLower.endsWith('_' + sNum) ||
      baseLower.endsWith('-' + sNum) ||
      baseLower.endsWith(' ' + sNum) ||
      (sNumNoZero &&
        (baseLower.startsWith(sNumNoZero + '_') ||
          baseLower.startsWith(sNumNoZero + '-') ||
          baseLower.startsWith(sNumNoZero + ' ') ||
          baseLower.endsWith('_' + sNumNoZero) ||
          baseLower.endsWith('-' + sNumNoZero) ||
          baseLower.endsWith(' ' + sNumNoZero)))
    ) {
      return { matched: true, matchType: 'number_in_filename' };
    }
  }

  // 2. MATCH BY FULL NAME
  if (studentFullName && studentFullName.trim()) {
    const normStudentName = normalizeForMatching(studentFullName);
    const normPhotoName = normalizeForMatching(baseName);

    if (normStudentName && normStudentName.length >= 3) {
      if (
        normPhotoName === normStudentName ||
        normPhotoName.includes(normStudentName) ||
        normStudentName.includes(normPhotoName)
      ) {
        return { matched: true, matchType: 'full_name' };
      }

      // Check reversed name parts e.g. "Yılmaz Ali" vs "Ali Yılmaz"
      const nameParts = studentFullName.trim().split(/\s+/);
      if (nameParts.length >= 2) {
        const reversedNorm = normalizeForMatching([...nameParts].reverse().join(' '));
        if (normPhotoName === reversedNorm || normPhotoName.includes(reversedNorm)) {
          return { matched: true, matchType: 'full_name' };
        }
      }
    }
  }

  // 3. MATCH BY EXCEL PHOTO REF
  if (originalPhotoRef) {
    const cleanRef = originalPhotoRef.replace(/\.[^/.]+$/, '').trim();
    const normRef = normalizeForMatching(cleanRef);
    const normPhotoName = normalizeForMatching(baseName);
    if (normRef && (normRef === normPhotoName || normRef.includes(normPhotoName) || normPhotoName.includes(normRef))) {
      return { matched: true, matchType: 'ref' };
    }
  }

  return { matched: false };
}

export const StudentImportModal: React.FC<StudentImportModalProps> = ({
  isOpen,
  onClose,
  existingStudents,
  existingEnsembles,
  onImportComplete
}) => {
  const [step, setStep] = useState<'upload' | 'preview' | 'success'>('upload');
  const [importMode, setImportMode] = useState<'excel' | 'existing_photos'>('excel');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'matched' | 'missing'>('all');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [photoMatchMessage, setPhotoMatchMessage] = useState<string | null>(null);

  // Persistent pool of uploaded photos (from files or ZIP)
  const [uploadedPhotoPool, setUploadedPhotoPool] = useState<Array<{ name: string; dataUrl: string }>>([]);

  // Parsed student rows
  const [parsedRows, setParsedRows] = useState<ParsedImportStudent[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [duplicateStrategy, setDuplicateStrategy] = useState<'update' | 'skip' | 'keepBoth'>('update');
  const [createMissingClubs, setCreateMissingClubs] = useState(true);

  // Result summary
  const [importSummary, setImportSummary] = useState<{ added: number; updated: number; skipped: number }>({
    added: 0,
    updated: 0,
    skipped: 0
  });

  // Photo editing state for individual student in preview
  const [editingPhotoTempId, setEditingPhotoTempId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bulkPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const singlePhotoInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  /**
   * Intelligently matches photos from photoPool to student rows.
   */
  const matchPhotosToRows = (
    rows: ParsedImportStudent[],
    photos: Array<{ name: string; dataUrl: string }>
  ): { updatedRows: ParsedImportStudent[]; matchedCount: number } => {
    if (!photos || photos.length === 0) {
      return { updatedRows: rows, matchedCount: 0 };
    }

    let matchedCount = 0;
    const nextRows = rows.map((student) => {
      let matchedPhoto: { name: string; dataUrl: string } | undefined;
      let matchedReason: string | undefined;

      for (const p of photos) {
        const res = checkPhotoMatch(
          student.studentNumber,
          student.fullName,
          student.originalPhotoRef,
          p.name
        );
        if (res.matched) {
          matchedPhoto = p;
          matchedReason = res.matchType;
          break;
        }
      }

      if (matchedPhoto) {
        matchedCount++;
        return {
          ...student,
          photoUrl: matchedPhoto.dataUrl,
          originalPhotoRef: matchedPhoto.name,
          matchedPhotoName: matchedPhoto.name,
          photoMatchReason: matchedReason
        };
      }

      return student;
    });

    return { updatedRows: nextRows, matchedCount };
  };

  /**
   * Loads existing students into the preview view for inspecting or matching photos.
   */
  const handleLoadExistingStudents = () => {
    if (existingStudents.length === 0) {
      setErrorMessage('Sistemde henüz kayıtlı öğrenci bulunmamaktadır. Önce Excel ile öğrenci yükleyiniz.');
      return;
    }
    const existingAsParsed = convertExistingStudentsToParsed(existingStudents);
    const { updatedRows, matchedCount } = matchPhotosToRows(existingAsParsed, uploadedPhotoPool);
    setParsedRows(updatedRows);
    setFileName(`Mevcut Kayıtlı Öğrenciler (${existingStudents.length} Öğrenci)`);
    setStep('preview');
    if (matchedCount > 0) {
      setPhotoMatchMessage(`📸 ${matchedCount} öğrencinin fotoğrafı hafızadaki resimlerle eşleştirildi.`);
    }
  };

  /**
   * Handle Bulk Photos (Files or ZIP).
   */
  const handleBulkPhotoFiles = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const newPhotos: Array<{ name: string; dataUrl: string }> = [];

      for (const file of files) {
        const lowerName = file.name.toLowerCase();

        // 1. ZIP file archive
        if (lowerName.endsWith('.zip') || file.type === 'application/zip' || file.type === 'application/x-zip-compressed') {
          try {
            const buffer = await file.arrayBuffer();
            const zip = await JSZip.loadAsync(buffer);
            const entries = Object.keys(zip.files);

            for (const filename of entries) {
              const entry = zip.files[filename];
              if (entry.dir) continue;
              // Ignore MacOS hidden metadata files
              if (filename.includes('__MACOSX') || filename.startsWith('.')) continue;

              const entryLower = filename.toLowerCase();
              if (
                entryLower.endsWith('.jpg') ||
                entryLower.endsWith('.jpeg') ||
                entryLower.endsWith('.png') ||
                entryLower.endsWith('.webp') ||
                entryLower.endsWith('.bmp') ||
                entryLower.endsWith('.gif')
              ) {
                try {
                  const base64 = await entry.async('base64');
                  const ext = entryLower.split('.').pop() || 'jpeg';
                  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
                  const rawUrl = `data:${mime};base64,${base64}`;
                  const compressed = await compressImage(rawUrl, 360, 360, 0.82);
                  newPhotos.push({
                    name: filename.split('/').pop() || filename,
                    dataUrl: compressed
                  });
                } catch (entryErr) {
                  console.warn('Error reading ZIP entry:', filename, entryErr);
                }
              }
            }
          } catch (zipErr: any) {
            console.warn('ZIP extraction error:', zipErr);
            setErrorMessage('ZIP dosyası açılırken bir sorun oluştu: ' + (zipErr?.message || 'Bilinmeyen hata'));
          }
        }
        // 2. Direct Image files
        else if (
          file.type.startsWith('image/') ||
          /\.(jpg|jpeg|png|webp|gif|bmp|heic|avif)$/i.test(file.name)
        ) {
          try {
            const compressed = await compressImage(file, 360, 360, 0.82);
            if (compressed) {
              newPhotos.push({ name: file.name, dataUrl: compressed });
            }
          } catch (compErr) {
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = (ev) => resolve((ev.target?.result as string) || '');
              reader.onerror = () => resolve('');
              reader.readAsDataURL(file);
            });
            if (dataUrl) {
              newPhotos.push({ name: file.name, dataUrl });
            }
          }
        }
      }

      if (newPhotos.length === 0) {
        setErrorMessage('Seçilen dosyalardan geçerli resim (.jpg, .png) veya ZIP bulunamadı.');
        setIsLoading(false);
        return;
      }

      // Update persistent photo pool
      const updatedPool = [...uploadedPhotoPool, ...newPhotos];
      setUploadedPhotoPool(updatedPool);

      // If parsedRows already exist, apply matching immediately
      if (parsedRows.length > 0) {
        const { updatedRows, matchedCount } = matchPhotosToRows(parsedRows, updatedPool);
        setParsedRows(updatedRows);
        setPhotoMatchMessage(
          `📸 ${newPhotos.length} adet fotoğraf yüklendi. ${matchedCount} öğrenci ile okul numarasına göre başarıyla eşleştirildi!`
        );
      } else if (existingStudents.length > 0) {
        // User uploaded photos for students already saved in system!
        const existingAsParsed = convertExistingStudentsToParsed(existingStudents);
        const { updatedRows, matchedCount } = matchPhotosToRows(existingAsParsed, updatedPool);
        setParsedRows(updatedRows);
        setFileName(`Mevcut Kayıtlı Öğrenciler (${existingStudents.length} Öğrenci)`);
        setStep('preview');
        setPhotoMatchMessage(
          `📸 ${newPhotos.length} fotoğraf yüklendi. Sistemde kayıtlı ${matchedCount} / ${existingStudents.length} öğrenci okul numaralarına göre başarıyla eşleştirildi!`
        );
      } else {
        setPhotoMatchMessage(
          `📸 ${newPhotos.length} adet fotoğraf hafızaya alındı! Öğrenci listesi yüklendiğinde otomatik eşleşecek.`
        );
      }

      setTimeout(() => setPhotoMatchMessage(null), 7000);
    } catch (err: any) {
      setErrorMessage('Fotoğraflar işlenirken hata oluştu: ' + (err?.message || 'Bilinmeyen hata'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkPhotosInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleBulkPhotoFiles(Array.from(e.target.files));
    }
    e.target.value = '';
  };

  // Process Excel File
  const handleFileProcess = async (file: File) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const parsed = await parseStudentImportFile(file, existingStudents);
      // Auto match with any existing uploaded photos in pool
      const { updatedRows, matchedCount } = matchPhotosToRows(parsed, uploadedPhotoPool);
      setParsedRows(updatedRows);
      setFileName(file.name);
      setStep('preview');
      if (matchedCount > 0) {
        setPhotoMatchMessage(`📸 ${matchedCount} öğrencinin fotoğrafı hafızadaki resimlerle eşleştirildi!`);
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          'Dosya okunurken bir hata oluştu. Lütfen Excel (.xlsx, .xls) veya CSV formatında geçerli bir dosya yükleyiniz.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files: File[] = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;

    const excelFile = files.find((f) => f.name.endsWith('.xlsx') || f.name.endsWith('.xls') || f.name.endsWith('.csv'));
    if (excelFile) {
      handleFileProcess(excelFile);
    } else {
      // Photo files or ZIP dropped
      handleBulkPhotoFiles(files);
    }
  };

  // Toggle selection
  const handleToggleSelectAll = (selectAll: boolean) => {
    setParsedRows((prev) => prev.map((r) => ({ ...r, selected: selectAll })));
  };

  const handleToggleRow = (tempId: string) => {
    setParsedRows((prev) =>
      prev.map((r) => (r.tempId === tempId ? { ...r, selected: !r.selected } : r))
    );
  };

  // Edit fields directly in preview table
  const handleUpdateRowField = (tempId: string, field: keyof ParsedImportStudent, value: any) => {
    setParsedRows((prev) =>
      prev.map((r) => {
        if (r.tempId !== tempId) return r;
        const updated = { ...r, [field]: value };
        if (field === 'fullName' || field === 'studentNumber') {
          updated.isValid = Boolean(updated.fullName.trim() && updated.studentNumber.trim());
        }
        return updated;
      })
    );
  };

  // Single photo upload for a specific row
  const handleSinglePhotoUploaded = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingPhotoTempId) return;

    try {
      const compressedUrl = await compressImage(file, 360, 360, 0.82);
      if (compressedUrl) {
        handleUpdateRowField(editingPhotoTempId, 'photoUrl', compressedUrl);
      }
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          handleUpdateRowField(editingPhotoTempId, 'photoUrl', dataUrl);
        }
      };
      reader.readAsDataURL(file);
    }
    setEditingPhotoTempId(null);
    e.target.value = '';
  };

  // Execute Import
  const handleFinalizeImport = () => {
    const selectedCount = parsedRows.filter((r) => r.selected).length;
    if (selectedCount === 0) {
      alert('Lütfen sisteme aktarmak için en az 1 öğrenci seçiniz.');
      return;
    }

    const {
      studentsToAddOrUpdate,
      updatedEnsembles,
      addedCount,
      updatedCount,
      skippedCount
    } = convertParsedToStudents(parsedRows, existingStudents, existingEnsembles, {
      duplicateStrategy,
      createMissingEnsembles: createMissingClubs
    });

    setImportSummary({ added: addedCount, updated: updatedCount, skipped: skippedCount });
    onImportComplete(studentsToAddOrUpdate, updatedEnsembles, {
      added: addedCount,
      updated: updatedCount,
      skipped: skippedCount
    });
    setStep('success');
  };

  // Filtered rows for preview search and photo filter
  const filteredRows = parsedRows.filter((r) => {
    // 1. Photo filter condition
    if (photoFilter === 'matched') {
      const isMatched = Boolean(
        r.matchedPhotoName ||
        (r.photoUrl && !r.photoUrl.startsWith('https://images.unsplash.com'))
      );
      if (!isMatched) return false;
    } else if (photoFilter === 'missing') {
      const hasCustomPhoto = Boolean(
        r.photoUrl && !r.photoUrl.startsWith('https://images.unsplash.com')
      );
      if (hasCustomPhoto) return false;
    }

    // 2. Search query filter
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.studentNumber.toLowerCase().includes(q) ||
      r.grade.toLowerCase().includes(q) ||
      r.instrumentName.toLowerCase().includes(q) ||
      r.ensembleName.toLowerCase().includes(q) ||
      (r.matchedPhotoName && r.matchedPhotoName.toLowerCase().includes(q))
    );
  });

  const totalRowsCount = parsedRows.length;
  const selectedRowsCount = parsedRows.filter((r) => r.selected).length;
  const duplicateCount = parsedRows.filter((r) => r.isDuplicateWithExisting).length;
  const matchedPhotoCount = parsedRows.filter((r) => Boolean(r.matchedPhotoName)).length;
  const withCustomPhotoCount = parsedRows.filter(
    (r) => r.photoUrl && !r.photoUrl.startsWith('https://images.unsplash.com')
  ).length;
  const missingPhotoCount = Math.max(0, totalRowsCount - withCustomPhotoCount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      {/* Hidden photo inputs */}
      <input
        type="file"
        ref={bulkPhotoInputRef}
        multiple
        accept="image/*, .zip, .ZIP, application/zip, application/x-zip-compressed"
        onChange={handleBulkPhotosInput}
        className="hidden"
      />
      <input
        type="file"
        ref={singlePhotoInputRef}
        accept="image/*"
        onChange={handleSinglePhotoUploaded}
        className="hidden"
      />

      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh] transition-all">
        {/* MODAL HEADER */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-2xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                Excel & Fotoğraf ile Toplu Öğrenci Aktarımı
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  Otomatik Veli & Fotoğraf
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Ad Soyad, Sınıf, Okul No, Fotoğraf ve Veli iletişim bilgilerini Excel ve Fotoğraf dosyalarıyla zahmetsizce aktarın
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {uploadedPhotoPool.length > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold">
                <Camera className="w-3.5 h-3.5" />
                <span>{uploadedPhotoPool.length} Fotoğraf Hazır</span>
              </span>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STEP 1: UPLOAD & METHOD SELECTION */}
        {step === 'upload' && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Mode Switcher Tabs (Excel Import vs Existing Students Photo Match) */}
            {existingStudents.length > 0 && (
              <div className="flex border-b border-slate-200 bg-slate-100/70 px-6 pt-3 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setImportMode('excel')}
                  className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-t border-x transition-colors cursor-pointer ${
                    importMode === 'excel'
                      ? 'bg-white border-slate-200 text-blue-700 shadow-xs -mb-[1px]'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Excel ile Yeni / Toplu Öğrenci Aktarımı</span>
                </button>

                <button
                  type="button"
                  onClick={() => setImportMode('existing_photos')}
                  className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 border-t border-x transition-colors cursor-pointer ${
                    importMode === 'existing_photos'
                      ? 'bg-white border-slate-200 text-purple-700 shadow-xs -mb-[1px]'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                  }`}
                >
                  <Camera className="w-4 h-4 text-purple-600" />
                  <span>Mevcut Kayıtlı Öğrencilere Toplu Fotoğraf Ekle</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black">
                    {existingStudents.length} Kayıtlı
                  </span>
                </button>
              </div>
            )}

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Notification messages */}
              {photoMatchMessage && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-2xs">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {photoMatchMessage}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhotoMatchMessage(null)}
                    className="text-emerald-700 hover:text-emerald-900"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {errorMessage && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="text-rose-700 hover:text-rose-900"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* MODE 1: EXCEL IMPORT */}
              {importMode === 'excel' && (
                <>
                  {/* Template Download Banner */}
                  <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800">
                        Örnek Excel Şablonu (.xlsx)
                      </h3>
                      <p className="text-xs text-slate-600">
                        Fotoğraf, Ad Soyad, Okul No, Sınıf, Anne/Baba Adı, Veli Telefonları ve Enstrüman kolonları hazırdır.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={downloadStudentImportTemplate}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Şablonu İndir</span>
                    </button>
                  </div>

                  {/* Excel / CSV Drop zone */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-8 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isDragging
                        ? 'border-emerald-500 bg-emerald-50/50 scale-[1.01]'
                        : 'border-slate-300 hover:border-emerald-400 bg-slate-50/50 hover:bg-emerald-50/20'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".xlsx, .xls, .csv"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileProcess(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />

                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
                      {isLoading ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
                    </div>

                    <h4 className="text-sm font-bold text-slate-800 mb-1">
                      {isLoading ? 'Excel ve Fotoğraflar Çözümleniyor...' : 'Excel veya CSV Dosyanızı Buraya Sürükleyin veya Seçin'}
                    </h4>
                    <p className="text-xs text-slate-500 mb-2">
                      .xlsx, .xls ve .csv formatları desteklenir. Excel içindeki gömülü hücre fotoğrafları da otomatik olarak aktarılır.
                    </p>
                  </div>

                  {/* Bulk Photos or ZIP Upload Section */}
                  <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                        <FolderArchive className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                          Fotoğrafları Ayrı Dosyalar Halinde veya ZIP Olarak Yükleyin
                          {uploadedPhotoPool.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-purple-200 text-purple-900 text-[10px] font-black">
                              {uploadedPhotoPool.length} Adet Hazır
                            </span>
                          )}
                        </h4>
                        <p className="text-[11px] text-purple-900/80">
                          Fotoğrafları Excel öncesi veya sonrası yükleyebilirsiniz. Öğrenci numarasına göre (ör: 104.jpg, 0104.png, 104_Ahmet.jpg) otomatik eşleştirilir.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => bulkPhotoInputRef.current?.click()}
                      disabled={isLoading}
                      className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors shrink-0 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Fotoğraf Dosyaları veya ZIP Seç</span>
                    </button>
                  </div>

                  {/* Quick Shortcut to Match Existing Students if present */}
                  {existingStudents.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="text-xs text-blue-900 font-medium">
                          Sistemde zaten kayıtlı <strong>{existingStudents.length} öğrenciniz</strong> var mı? Excel yüklemeden sadece fotoğraflarını güncellemek için:
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setImportMode('existing_photos')}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
                      >
                        Fotoğraf Eşleştirme Moduna Geç
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* MODE 2: MATCH PHOTOS TO EXISTING STUDENTS */}
              {importMode === 'existing_photos' && (
                <>
                  {/* Info card */}
                  <div className="p-4 rounded-2xl bg-purple-50/90 border border-purple-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-purple-950 flex items-center gap-2">
                        <span>Kayıtlı Öğrencilerinize Toplu Fotoğraf Ekleyin</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-200 text-purple-900 text-xs font-black">
                          {existingStudents.length} Öğrenci Sistemde Kayıtlı
                        </span>
                      </h3>
                      <p className="text-xs text-purple-900/80 mt-1">
                        Daha önce Excel ile kaydettiğiniz öğrencilerin fotoğraflarını sonradan tek seferde yükleyebilirsiniz. Fotoğraflar <strong>Okul Numaralarına</strong> göre otomatik eşleştirilir.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleLoadExistingStudents}
                      className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors shrink-0 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Kayıtlı Öğrencileri Önizlemede Aç</span>
                    </button>
                  </div>

                  {/* Dedicated Photo / ZIP Dropzone */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onClick={() => bulkPhotoInputRef.current?.click()}
                    className={`p-10 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isDragging
                        ? 'border-purple-500 bg-purple-50/60 scale-[1.01]'
                        : 'border-purple-300 hover:border-purple-500 bg-purple-50/30 hover:bg-purple-50/60'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mb-3 shadow-2xs">
                      {isLoading ? <RefreshCw className="w-7 h-7 animate-spin" /> : <Camera className="w-7 h-7" />}
                    </div>

                    <h4 className="text-sm font-bold text-slate-800 mb-1">
                      {isLoading ? 'Fotoğraflar Çözümleniyor ve Eşleştiriliyor...' : 'Öğrenci Fotoğraflarını (.jpg, .png) veya ZIP Arşivini Buraya Sürükleyin'}
                    </h4>
                    <p className="text-xs text-slate-500 max-w-md mb-3">
                      Fotoğrafları seçtiğiniz veya bıraktığınız anda sistemde kayıtlı {existingStudents.length} öğrencinin okul numaralarıyla otomatik eşleştirilir ve önizleme ekranı açılır.
                    </p>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        bulkPhotoInputRef.current?.click();
                      }}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs"
                    >
                      <FolderArchive className="w-4 h-4" />
                      <span>Fotoğraf Dosyaları veya ZIP Seç</span>
                    </button>
                  </div>

                  {/* Naming rules card */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Desteklenen Dosya Adı Formatları (Numaraya Göre Otomatik Eşleşir):</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <div className="font-mono text-emerald-700 font-bold text-xs">101.jpg / 0101.png</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Sadece okul numarası</div>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <div className="font-mono text-emerald-700 font-bold text-xs">101_Ahmet.jpg / 101-Ali.png</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Numara ve öğrenci adı</div>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200">
                        <div className="font-mono text-emerald-700 font-bold text-xs">ogr_101.jpg / foto101.jpg</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Önekli okul numarası</div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Practical Matching Guide */}
              <div className="p-4 rounded-2xl bg-slate-100/70 border border-slate-200 text-slate-600 text-xs space-y-1.5">
                <div className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  İpucu: Fotoğrafların Otomatik Eşleşmesi
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-500">
                  <li>Fotoğrafları Excel dosyanızdan önce veya sonra yükleyebilirsiniz; sistem numaralara göre eşleştirir.</li>
                  <li>Tüm öğrencilerin fotoğraflarını tek bir ZIP dosyasında toplayıp tek seferde yükleyebilirsiniz.</li>
                  <li>Önizleme tablosundaki kamera simgelerine tıklayarak istediğiniz öğrencinin fotoğrafını tek tek de değiştirebilirsiniz.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: PREVIEW & VERIFY DATA TABLE */}
        {step === 'preview' && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Top Stats Bar & Tools */}
            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  {fileName}
                </span>

                <div className="flex items-center gap-1.5 text-xs flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold border border-blue-200">
                    Toplam: {totalRowsCount}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                    Seçili: {selectedRowsCount}
                  </span>
                  {matchedPhotoCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold border border-purple-200 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-purple-600" />
                      Eşleşen Fotoğraf: {matchedPhotoCount}
                    </span>
                  )}
                  {duplicateCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold border border-amber-200">
                      Mevcut Kayıt: {duplicateCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons: Bulk Photos, Filter & Search */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Photo Filter Pills */}
                <div className="flex items-center bg-slate-200/80 p-0.5 rounded-xl text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPhotoFilter('all')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      photoFilter === 'all'
                        ? 'bg-white text-slate-800 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tümü ({totalRowsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoFilter('matched')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
                      photoFilter === 'matched'
                        ? 'bg-white text-purple-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Camera className="w-3 h-3" />
                    <span>Fotoğraflı ({withCustomPhotoCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoFilter('missing')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      photoFilter === 'missing'
                        ? 'bg-white text-amber-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Eksik ({missingPhotoCount})
                  </button>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Öğrenci / no ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs w-36 sm:w-44 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Bulk photo folder matcher */}
                <button
                  type="button"
                  onClick={() => bulkPhotoInputRef.current?.click()}
                  className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Fotoğrafları seçin veya ZIP yükleyin (Okul no / Ad ile otomatik eşleşir)"
                >
                  <Camera className="w-3.5 h-3.5 text-purple-600" />
                  <span>Fotoğraf Eşleştir (ZIP/Çoklu)</span>
                </button>

                {/* Duplicate Strategy Dropdown */}
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="hidden lg:inline text-[11px] text-slate-400 font-medium">Aynı Numara:</span>
                  <select
                    value={duplicateStrategy}
                    onChange={(e: any) => setDuplicateStrategy(e.target.value)}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-blue-500"
                  >
                    <option value="update">Mevcut Kaydı Güncelle</option>
                    <option value="skip">Atla (Yoksay)</option>
                    <option value="keepBoth">Yeni Olarak Ekle</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Photo matching message notification if any */}
            {photoMatchMessage && (
              <div className="px-6 py-2 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {photoMatchMessage}
                </span>
                <button
                  type="button"
                  onClick={() => setPhotoMatchMessage(null)}
                  className="text-emerald-700 hover:text-emerald-900"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Table Area */}
            <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-100/50">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={selectedRowsCount === totalRowsCount && totalRowsCount > 0}
                          onChange={(e) => handleToggleSelectAll(e.target.checked)}
                          className="rounded text-blue-600 cursor-pointer"
                        />
                      </th>
                      <th className="p-3 w-16 text-center">Fotoğraf</th>
                      <th className="p-3 min-w-[140px]">Okul No & Adı Soyadı (*)</th>
                      <th className="p-3 min-w-[90px]">Sınıf / Şube (*)</th>
                      <th className="p-3 min-w-[160px]">Veli & İletişim Bilgileri</th>
                      <th className="p-3 min-w-[120px]">Enstrüman & Seviye</th>
                      <th className="p-3 min-w-[120px]">Kulüp / Topluluk</th>
                      <th className="p-3 w-28 text-center">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.map((row) => (
                      <tr
                        key={row.tempId}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          !row.selected ? 'opacity-40 bg-slate-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={() => handleToggleRow(row.tempId)}
                            className="rounded text-blue-600 cursor-pointer"
                          />
                        </td>

                        {/* Photo Thumbnail + Edit Trigger */}
                        <td className="p-3 text-center">
                          <div className="relative group mx-auto w-10 h-10">
                            <img
                              src={row.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100'}
                              alt={row.fullName}
                              className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-2xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPhotoTempId(row.tempId);
                                singlePhotoInputRef.current?.click();
                              }}
                              className="absolute inset-0 bg-slate-900/60 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] font-bold transition-opacity cursor-pointer"
                              title="Bu öğrencinin fotoğrafını değiştir"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>

                        {/* Number & Full Name */}
                        <td className="p-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-slate-700">
                                #{row.studentNumber || '—'}
                              </span>
                              <input
                                type="text"
                                value={row.fullName}
                                onChange={(e) =>
                                  handleUpdateRowField(row.tempId, 'fullName', e.target.value)
                                }
                                className="font-bold text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1 py-0.5 rounded text-xs w-full"
                              />
                            </div>
                            {row.matchedPhotoName ? (
                              <div className="flex items-center gap-1 text-[10px] text-purple-700 font-semibold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 max-w-fit">
                                <Sparkles className="w-2.5 h-2.5 text-purple-600 shrink-0" />
                                <span className="truncate max-w-[150px]" title={row.matchedPhotoName}>
                                  Eşleşti: {row.matchedPhotoName}
                                </span>
                              </div>
                            ) : !row.photoUrl || row.photoUrl.startsWith('https://images.unsplash.com') ? (
                              <div className="text-[10px] text-slate-400 font-medium">
                                Fotoğraf atanmadı
                              </div>
                            ) : null}
                          </div>
                        </td>

                        {/* Grade / Class */}
                        <td className="p-3">
                          <input
                            type="text"
                            value={row.grade}
                            onChange={(e) => handleUpdateRowField(row.tempId, 'grade', e.target.value)}
                            placeholder="Sınıf"
                            className="bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1.5 py-0.5 rounded font-semibold text-slate-700 w-20 text-xs"
                          />
                        </td>

                        {/* Parent Info */}
                        <td className="p-3">
                          <div className="space-y-0.5 text-[11px]">
                            {row.motherName || row.motherPhone ? (
                              <div className="flex items-center gap-1 text-slate-700 truncate">
                                <span className="font-bold text-slate-900">Anne:</span>
                                <span>{row.motherName || 'Anne'}</span>
                                {row.motherPhone && (
                                  <span className="text-blue-700 font-mono font-medium">({row.motherPhone})</span>
                                )}
                              </div>
                            ) : null}
                            {row.fatherName || row.fatherPhone ? (
                              <div className="flex items-center gap-1 text-slate-700 truncate">
                                <span className="font-bold text-slate-900">Baba:</span>
                                <span>{row.fatherName || 'Baba'}</span>
                                {row.fatherPhone && (
                                  <span className="text-blue-700 font-mono font-medium">({row.fatherPhone})</span>
                                )}
                              </div>
                            ) : null}
                            {!row.motherName && !row.fatherName && !row.motherPhone && !row.fatherPhone && (
                              <span className="text-slate-400 italic">Veli bilgisi yok</span>
                            )}
                          </div>
                        </td>

                        {/* Instrument & Level */}
                        <td className="p-3">
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={row.instrumentName}
                              onChange={(e) =>
                                handleUpdateRowField(row.tempId, 'instrumentName', e.target.value)
                              }
                              placeholder="Enstrüman"
                              className="bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none px-1 py-0.5 rounded font-medium text-emerald-800 w-full text-xs"
                            />
                            <select
                              value={row.instrumentLevel}
                              onChange={(e) =>
                                handleUpdateRowField(row.tempId, 'instrumentLevel', e.target.value)
                              }
                              className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-medium"
                            >
                              <option value="Başlangıç">Başlangıç</option>
                              <option value="Orta">Orta</option>
                              <option value="İleri">İleri</option>
                            </select>
                          </div>
                        </td>

                        {/* Ensemble */}
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200">
                            {row.ensembleName || 'Atanmadı'}
                          </span>
                        </td>

                        {/* Status Badge */}
                        <td className="p-3 text-center">
                          {row.isDuplicateWithExisting ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Mevcut Kayıt
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Yeni Öğrenci
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Controls and Import Execution */}
            <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Geri Dön
              </button>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={createMissingClubs}
                    onChange={(e) => setCreateMissingClubs(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  <span>Olmayan Kulüpleri Otomatik Oluştur</span>
                </label>

                <button
                  type="button"
                  onClick={handleFinalizeImport}
                  disabled={selectedRowsCount === 0}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>
                    {fileName.includes('Mevcut Kayıtlı')
                      ? `Fotoğrafları ${selectedRowsCount} Öğrenciye Kaydet ve Güncelle`
                      : `${selectedRowsCount} Öğrenciyi Sisteme Aktar`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SUCCESS CONFIRMATION */}
        {step === 'success' && (
          <div className="p-8 sm:p-12 text-center space-y-5 my-auto">
            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-lg animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-800">
                {importSummary.updated > 0 && importSummary.added === 0
                  ? 'Öğrenci Fotoğrafları ve Kayıtları Başarıyla Güncellendi!'
                  : 'Öğrenciler ve Veli Bilgileri Başarıyla Aktarıldı!'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {importSummary.updated > 0 && importSummary.added === 0
                  ? `${importSummary.updated} öğrencinin fotoğrafı okul numaralarına göre başarıyla kaydedildi.`
                  : 'Tüm öğrenci profilleri, fotoğrafları, veli iletişim numaraları ve kulüp kayıtları sisteme eksiksiz kaydedildi.'}
              </p>
            </div>

            {/* Summary badges */}
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <div className="p-3 px-5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <span className="text-2xl font-black text-emerald-700 block">
                  {importSummary.added}
                </span>
                <span className="text-[11px] font-bold text-emerald-600">Yeni Öğrenci Eklendi</span>
              </div>

              {importSummary.updated > 0 && (
                <div className="p-3 px-5 rounded-2xl bg-blue-50 border border-blue-200">
                  <span className="text-2xl font-black text-blue-700 block">
                    {importSummary.updated}
                  </span>
                  <span className="text-[11px] font-bold text-blue-600">Mevcut Kayıt Güncellendi</span>
                </div>
              )}

              {importSummary.skipped > 0 && (
                <div className="p-3 px-5 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-2xl font-black text-slate-600 block">
                    {importSummary.skipped}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">Atlanan Kayıt</span>
                </div>
              )}
            </div>

            <div className="pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-8 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all shadow-md cursor-pointer"
              >
                Öğrenci Listesine Dön
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
