import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Student, LessonStatus, ParentMeetingRecord, ExtraWorkSession } from '../types';
import { importAllDataFromJSON } from '../utils/storage';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle,
  AlertCircle,
  X,
  Users,
  Check,
  FileText,
  HelpCircle,
  Database,
  Sparkles
} from 'lucide-react';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportStudents: (newStudents: Student[]) => void;
  existingStudents: Student[];
  onFullSystemRestore?: () => void;
}

interface ParsedStudentRow {
  studentNumber: string;
  fullName: string;
  grade: string;
  instrumentName?: string;
  instructorName?: string;
  lessonStatus?: LessonStatus;
  experienceYears?: number;
  level?: 'Başlangıç' | 'Orta' | 'İleri' | 'Konservatuvar';
  motherName?: string;
  motherPhone?: string;
  fatherName?: string;
  fatherPhone?: string;
  singlePitchScore?: number;
  twoPitchScore?: number;
  rhythmRepetitionScore?: number;
  melodyRepetitionScore?: number;
  instrumentScore?: number;
  notes?: string;
  status: 'valid' | 'warning' | 'error';
  message?: string;
  attachedMeetings?: ParentMeetingRecord[];
  attachedExtraWorks?: ExtraWorkSession[];
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  onClose,
  onImportStudents,
  existingStudents,
  onFullSystemRestore
}) => {
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const [jsonRestoreSuccess, setJsonRestoreSuccess] = useState<boolean>(false);
  const [duplicateOption, setDuplicateOption] = useState<'update' | 'skip'>('update');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Download a clean Excel template with pre-filled sample rows
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'Okul No': '101',
        'Adı Soyadı': 'Ada Yılmaz',
        'Sınıfı': '5-A',
        'Enstrüman': 'Keman',
        'Eğitmeni / Kursu': 'Selin Hoca',
        'Ders Durumu': 'Devam Ediyor',
        'Deneyim (Yıl)': 2,
        'Enstrüman Seviyesi': 'Orta',
        'Anne Adı': 'Zeynep Yılmaz',
        'Anne Telefonu': '0532 111 22 33',
        'Baba Adı': 'Mehmet Yılmaz',
        'Baba Telefonu': '0533 444 55 66',
        '1. Tek Ses Duyum (0-100)': 90,
        '2. 2 Ses Duyum (0-100)': 85,
        '3. Ritm Tekrarı (0-100)': 95,
        '4. Ezgi Tekrarı (0-100)': 90,
        '5. Çalma Yetkinliği (0-100)': 85,
        'Kulak Testi Notları': 'Keman etütlerinde ritmik ve melodik kavrayışı yüksek.'
      },
      {
        'Okul No': '102',
        'Adı Soyadı': 'Baran Kaya',
        'Sınıfı': '6-B',
        'Enstrüman': 'Piyano',
        'Eğitmeni / Kursu': 'Konservatuvar',
        'Ders Durumu': 'Devam Ediyor',
        'Deneyim (Yıl)': 3,
        'Enstrüman Seviyesi': 'İleri',
        'Anne Adı': 'Aysel Kaya',
        'Anne Telefonu': '0542 222 33 44',
        'Baba Adı': 'Ahmet Kaya',
        'Baba Telefonu': '0543 555 66 77',
        '1. Tek Ses Duyum (0-100)': 95,
        '2. 2 Ses Duyum (0-100)': 90,
        '3. Ritm Tekrarı (0-100)': 90,
        '4. Ezgi Tekrarı (0-100)': 95,
        '5. Çalma Yetkinliği (0-100)': 92,
        'Kulak Testi Notları': 'Polifonik işitme düzeyi çok başarılı.'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    ws['!cols'] = [
      { wch: 10 }, { wch: 22 }, { wch: 10 }, { wch: 14 }, { wch: 18 },
      { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 18 }, { wch: 16 },
      { wch: 18 }, { wch: 16 }, { wch: 22 }, { wch: 20 }, { wch: 20 },
      { wch: 20 }, { wch: 24 }, { wch: 35 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Öğrenciler & Puanlama');
    XLSX.writeFile(wb, 'Armoni_Muzik_Ogrenci_ve_Puanlama_Sablonu.xlsx');
  };

  // Process uploaded Excel / JSON file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsProcessing(true);
    setSuccessCount(null);
    setJsonRestoreSuccess(false);

    // Check if uploaded file is JSON backup
    if (file.name.toLowerCase().endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const content = evt.target?.result as string;
          const success = importAllDataFromJSON(content);
          if (success) {
            setJsonRestoreSuccess(true);
            if (onFullSystemRestore) onFullSystemRestore();
            setTimeout(() => {
              onClose();
              setJsonRestoreSuccess(false);
            }, 1800);
          } else {
            alert('JSON yedek dosyası okunamadı veya biçimi geçersiz.');
          }
          setIsProcessing(false);
        } catch (err) {
          console.error(err);
          alert('JSON dosyası işlenirken hata oluştu.');
          setIsProcessing(false);
        }
      };
      reader.readAsText(file);
      return;
    }

    // Process as Excel file
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });

        // Prefer "Öğrenciler & Puanlama" or "Öğrenciler" sheet, else first sheet
        let targetSheetName = wb.SheetNames[0];
        const preferred = wb.SheetNames.find(
          (name) =>
            name.toLowerCase().includes('öğrenci') ||
            name.toLowerCase().includes('ogrenci') ||
            name.toLowerCase().includes('puan')
        );
        if (preferred) targetSheetName = preferred;

        const ws = wb.Sheets[targetSheetName];
        const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(ws);

        if (!rawData || rawData.length === 0) {
          alert('Excel dosyasında öğrenci verisi bulunamadı.');
          setIsProcessing(false);
          return;
        }

        // Check if there are other sheets like "Veli Görüşmeleri" and "Ek Çalışmalar"
        const meetingsSheetName = wb.SheetNames.find(
          (n) => n.toLowerCase().includes('veli') || n.toLowerCase().includes('görüşme')
        );
        const extraWorkSheetName = wb.SheetNames.find(
          (n) => n.toLowerCase().includes('ek') || n.toLowerCase().includes('etüt')
        );

        const parsedMeetingsByNumber = new Map<string, ParentMeetingRecord[]>();
        if (meetingsSheetName && wb.Sheets[meetingsSheetName]) {
          const rawMeetings = XLSX.utils.sheet_to_json<Record<string, any>>(
            wb.Sheets[meetingsSheetName]
          );
          rawMeetings.forEach((mRow, mIdx) => {
            const num = String(mRow['Öğrenci No'] || mRow['Okul No'] || '').trim();
            if (num) {
              const rec: ParentMeetingRecord = {
                id: `pm-imported-${Date.now()}-${mIdx}`,
                date: String(mRow['Görüşme Tarihi'] || mRow['Tarih'] || new Date().toISOString().split('T')[0]),
                time: String(mRow['Görüşme Saati'] || mRow['Saat'] || '14:30'),
                person: (mRow['Görüşülen Veli'] || mRow['Veli'] || 'Veli') as any,
                topic: String(mRow['Görüşme Konusu'] || mRow['Konu'] || 'Genel Değerlendirme'),
                discussionSummary: String(mRow['Görüşme Özeti & Değerlendirme'] || mRow['Özet'] || ''),
                actionDecisions: String(mRow['Alınan Kararlar & Tavsiyeler'] || mRow['Kararlar'] || ''),
                followUpDate: String(mRow['Takip Tarihi'] || ''),
                sharedWithParent: true
              };
              const list = parsedMeetingsByNumber.get(num) || [];
              list.push(rec);
              parsedMeetingsByNumber.set(num, list);
            }
          });
        }

        const parsedExtraWorksByNumber = new Map<string, ExtraWorkSession[]>();
        if (extraWorkSheetName && wb.Sheets[extraWorkSheetName]) {
          const rawWorks = XLSX.utils.sheet_to_json<Record<string, any>>(
            wb.Sheets[extraWorkSheetName]
          );
          rawWorks.forEach((wRow, wIdx) => {
            const num = String(wRow['Öğrenci No'] || wRow['Okul No'] || '').trim();
            if (num) {
              const session: ExtraWorkSession = {
                id: `ews-imported-${Date.now()}-${wIdx}`,
                date: String(wRow['Tarih'] || new Date().toISOString().split('T')[0]),
                time: String(wRow['Saat'] || '15:30'),
                topic: String(wRow['Çalışma Konusu'] || wRow['Konu'] || 'Etüt'),
                durationMinutes: Number(wRow['Süre (Dk)'] || wRow['Süre'] || 40) || 40,
                contentNotes: String(wRow['İçerik & Notlar'] || wRow['Notlar'] || ''),
                outcome: String(wRow['Kazanım / Sonuç'] || wRow['Kazanım'] || 'Tamamlandı'),
                nextGoals: String(wRow['Sonraki Hedef'] || '')
              };
              const list = parsedExtraWorksByNumber.get(num) || [];
              list.push(session);
              parsedExtraWorksByNumber.set(num, list);
            }
          });
        }

        const rows: ParsedStudentRow[] = rawData.map((row, idx) => {
          const keys = Object.keys(row);
          const findVal = (...aliases: string[]) => {
            for (const alias of aliases) {
              const matchedKey = keys.find(
                (k) => k.trim().toLowerCase() === alias.trim().toLowerCase()
              );
              if (matchedKey && row[matchedKey] !== undefined && row[matchedKey] !== '') {
                return String(row[matchedKey]).trim();
              }
            }
            return '';
          };

          const findNum = (...aliases: string[]) => {
            const val = findVal(...aliases);
            if (!val) return undefined;
            const parsed = Number(val);
            return isNaN(parsed) ? undefined : parsed;
          };

          const studentNumber =
            findVal('Okul No', 'Öğrenci No', 'No', 'Numara', 'Numarası') || `${100 + idx + 1}`;
          const fullName =
            findVal('Adı Soyadı', 'Ad Soyad', 'Ad', 'İsim', 'Öğrenci Adı', 'Ogrenci Adi') ||
            `Öğrenci ${idx + 1}`;
          const grade = findVal('Sınıf', 'Sınıfı', 'Sinif', 'Şube') || '5-A';
          let instrumentName = findVal('Enstrüman', 'Enstruman', 'Çalgı', 'Calgi', 'Alet');
          if (instrumentName.toLowerCase().includes('vokal') || instrumentName.toLowerCase().includes('genel')) {
            // Keep empty if it was generic placeholder
            instrumentName = '';
          }

          const instructorName = findVal('Eğitmen / Kursu', 'Eğitmen', 'Hoca', 'Öğretmen', 'Egitmen');
          
          let lessonStatusRaw = findVal('Ders Durumu', 'Ders Devam Durumu', 'Devam Durumu', 'Durum');
          let lessonStatus: LessonStatus = 'Devam Ediyor';
          if (lessonStatusRaw.toLowerCase().includes('ara')) lessonStatus = 'Ara Verdi';
          else if (lessonStatusRaw.toLowerCase().includes('bırak') || lessonStatusRaw.toLowerCase().includes('birak')) lessonStatus = 'Bıraktı';

          const experienceYears = findNum('Deneyim (Yıl)', 'Deneyim', 'Yıl', 'Kaç Yıllık');
          const levelRaw = findVal('Enstrüman Seviyesi', 'Seviye', 'Düzey');
          let level: 'Başlangıç' | 'Orta' | 'İleri' | 'Konservatuvar' = 'Başlangıç';
          if (levelRaw.toLowerCase().includes('orta')) level = 'Orta';
          else if (levelRaw.toLowerCase().includes('ileri')) level = 'İleri';
          else if (levelRaw.toLowerCase().includes('konser') || levelRaw.toLowerCase().includes('sahne')) level = 'Konservatuvar';

          const motherName = findVal('Anne Adı', 'Anne', 'Anne Isim');
          const motherPhone = findVal('Anne Telefonu', 'Anne Telefon', 'Anne Tel', 'Anne İletişim');
          const fatherName = findVal('Baba Adı', 'Baba', 'Baba Isim');
          const fatherPhone = findVal('Baba Telefonu', 'Baba Telefon', 'Baba Tel', 'Baba İletişim');

          // Ear Test scores with flexible aliases
          const singlePitchScore = findNum(
            '1. Tek Ses Duyum (0-100)',
            '1. Tek Ses Duyum',
            'Tek Ses Duyum',
            'Tek Ses',
            'Tek Ses Puanı',
            'Solfej Yeteneği (0-100)'
          );
          const twoPitchScore = findNum(
            '2. 2 Ses Duyum (0-100)',
            '2. 2 Ses Duyum',
            '2 Ses Duyum',
            '2 Ses',
            'İki Ses'
          );
          const rhythmRepetitionScore = findNum(
            '3. Ritm Tekrarı (0-100)',
            '3. Ritm Tekrarı',
            'Ritm Tekrarı',
            'Ritm Becerisi (0-100)',
            'Ritm',
            'Ritim'
          );
          const melodyRepetitionScore = findNum(
            '4. Ezgi Tekrarı (0-100)',
            '4. Ezgi Tekrarı',
            'Ezgi Tekrarı',
            'Ezgi',
            'Melodi'
          );
          const instrumentScore = findNum(
            '5. Çalma Yetkinliği (0-100)',
            '5. Çalma Düzeyi',
            'Çalma Yetkinliği',
            'Enstrüman Yetkinliği (0-100)',
            'Çalma Düzeyi',
            'Enstrüman Puanı'
          );

          const notes = findVal('Kulak Testi Notları', 'Puan Notları', 'Puan Notu', 'Notlar', 'Açıklama');

          const isDuplicate = existingStudents.some((s) => s.studentNumber === studentNumber);

          return {
            studentNumber,
            fullName,
            grade,
            instrumentName,
            instructorName,
            lessonStatus,
            experienceYears: experienceYears ?? (instrumentName ? 1 : 0),
            level,
            motherName,
            motherPhone,
            fatherName,
            fatherPhone,
            singlePitchScore: singlePitchScore ?? 80,
            twoPitchScore: twoPitchScore ?? 80,
            rhythmRepetitionScore: rhythmRepetitionScore ?? 85,
            melodyRepetitionScore: melodyRepetitionScore ?? 80,
            instrumentScore: instrumentScore ?? (instrumentName ? 85 : 70),
            notes,
            status: isDuplicate ? 'warning' : 'valid',
            message: isDuplicate ? 'Mevcut öğrenci (Bilgileri güncellenecek)' : 'Yeni kayıt',
            attachedMeetings: parsedMeetingsByNumber.get(studentNumber) || [],
            attachedExtraWorks: parsedExtraWorksByNumber.get(studentNumber) || []
          };
        });

        setParsedRows(rows);
        setIsProcessing(false);
      } catch (err) {
        console.error(err);
        alert('Excel dosyası işlenirken hata oluştu. Lütfen dosya formatını kontrol edin.');
        setIsProcessing(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;

    const avatars = [
      'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80'
    ];

    const studentsToSave: Student[] = parsedRows.map((row, idx) => {
      const existing = existingStudents.find((s) => s.studentNumber === row.studentNumber);
      const playsInstrument = Boolean(row.instrumentName && row.instrumentName.trim() !== '');

      // Merge meetings if any
      const existingMeetings = existing?.parentMeetings || [];
      const newMeetings = row.attachedMeetings || [];
      const mergedMeetings = [...newMeetings, ...existingMeetings];

      // Merge extra work sessions if any
      const existingWorks = existing?.extraWorkSessions || [];
      const newWorks = row.attachedExtraWorks || [];
      const mergedWorks = [...newWorks, ...existingWorks];

      const newStudent: Student = {
        id: existing ? existing.id : `std-excel-${Date.now()}-${idx}`,
        fullName: row.fullName,
        studentNumber: row.studentNumber,
        grade: row.grade,
        photoUrl: existing ? existing.photoUrl : avatars[idx % avatars.length],
        assignedEnsembleIds: existing ? existing.assignedEnsembleIds : [],
        instrumentInfo: {
          playsInstrument,
          instrumentName: row.instrumentName || '',
          instructorName: row.instructorName || '',
          institution: playsInstrument ? 'Özel / Okul' : '',
          experienceYears: row.experienceYears || (playsInstrument ? 1 : 0),
          level: row.level || 'Başlangıç',
          lessonStatus: row.lessonStatus || 'Devam Ediyor',
          hasOwnInstrument: playsInstrument,
          notes: ''
        },
        parentInfo: {
          motherName: row.motherName || (existing ? existing.parentInfo.motherName : ''),
          motherPhone: row.motherPhone || (existing ? existing.parentInfo.motherPhone : ''),
          motherEmail: existing ? existing.parentInfo.motherEmail : '',
          fatherName: row.fatherName || (existing ? existing.parentInfo.fatherName : ''),
          fatherPhone: row.fatherPhone || (existing ? existing.parentInfo.fatherPhone : ''),
          fatherEmail: existing ? existing.parentInfo.fatherEmail : ''
        },
        musicSkills: {
          singlePitchScore: row.singlePitchScore ?? 80,
          twoPitchScore: row.twoPitchScore ?? 80,
          rhythmRepetitionScore: row.rhythmRepetitionScore ?? 85,
          melodyRepetitionScore: row.melodyRepetitionScore ?? 80,
          rhythmScore: row.singlePitchScore ?? 80,
          pitchDiscriminationScore: row.twoPitchScore ?? 80,
          solfegeScore: row.rhythmRepetitionScore ?? 85,
          vocalAccuracyScore: row.melodyRepetitionScore ?? 80,
          instrumentScore: row.instrumentScore ?? (playsInstrument ? 85 : 70),
          hasInstrumentKnowledge: playsInstrument,
          evaluationDate: new Date().toISOString().split('T')[0],
          notes: row.notes || 'Excel üzerinden içe aktarıldı.'
        },
        extraWorkSessions: mergedWorks,
        parentMeetings: mergedMeetings,
        progressAssessments: existing ? existing.progressAssessments : [],
        createdAt: existing?.createdAt || new Date().toISOString()
      };

      return newStudent;
    });

    onImportStudents(studentsToSave);
    setSuccessCount(studentsToSave.length);
    setTimeout(() => {
      onClose();
      setParsedRows([]);
      setFileName('');
      setSuccessCount(null);
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-teal-800 via-emerald-900 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-400/20 text-emerald-300">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <span>Excel veya Yedek Dosyası İçe Aktar</span>
                <span className="text-[10px] font-bold bg-emerald-500/30 px-2 py-0.5 rounded-full text-emerald-200 border border-emerald-400/30">
                  .xlsx / .xls / .json
                </span>
              </h2>
              <p className="text-xs text-emerald-100/80">
                Dışa aktarılan Excel veya JSON yedek dosyanızı geri yükleyin
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 bg-slate-50 overflow-y-auto">
          {/* Top banner: download template & file picker */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  Excel Şablonunu İndir
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Öğrenci numaraları, enstrüman bilgileri, kulak testi puanları ve veli iletişim sütunlarını içeren örnek şablon.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="mt-3 w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-600" />
                <span>Örnek Excel Şablonunu İndir (.xlsx)</span>
              </button>
            </div>

            {/* Upload Area */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-4 bg-white hover:bg-emerald-50/40 rounded-2xl border-2 border-dashed border-emerald-300 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .json"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-full group-hover:scale-110 transition-transform">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-800 mt-2">
                Excel (.xlsx) veya Sistem Yedeği (.json) Seçin
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {fileName ? (
                  <span className="font-bold text-emerald-700">Seçildi: {fileName}</span>
                ) : (
                  'Dosyayı sürükleyip bırakın veya seçmek için tıklayın'
                )}
              </p>
            </div>
          </div>

          {/* JSON Restore success message */}
          {jsonRestoreSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center gap-3 text-emerald-900 text-xs font-bold animate-in fade-in">
              <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-black">Tam Sistem Yedeği Başarıyla Yüklendi!</p>
                <p className="text-emerald-700 font-normal mt-0.5">
                  Öğrenciler, kulüpler, haftalık ders akışı ve etkinliklerin tümü başarıyla geri yüklendi.
                </p>
              </div>
            </div>
          )}

          {/* Parsed Student Preview Table */}
          {parsedRows.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <span>Okunan Öğrenci Kayıtları</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {parsedRows.length} Öğrenci
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Kulak testi puanları ve veli iletişimleri otomatik eşleştirildi
                  </p>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0 border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">Adı Soyadı</th>
                      <th className="py-2.5 px-3">Sınıf</th>
                      <th className="py-2.5 px-3">Enstrüman</th>
                      <th className="py-2.5 px-3">Kulak Testi</th>
                      <th className="py-2.5 px-3">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80">
                        <td className="py-2 px-3 font-mono font-bold text-slate-700">
                          #{row.studentNumber}
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900">{row.fullName}</td>
                        <td className="py-2 px-3">{row.grade}</td>
                        <td className="py-2 px-3">
                          {row.instrumentName ? (
                            <span className="font-semibold text-blue-700">
                              🎻 {row.instrumentName}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-1 font-mono text-[10px]">
                            <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded" title="Tek Ses">
                              1S:{row.singlePitchScore}
                            </span>
                            <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded" title="2 Ses">
                              2S:{row.twoPitchScore}
                            </span>
                            <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded" title="Ritm">
                              R:{row.rhythmRepetitionScore}
                            </span>
                            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded" title="Ezgi">
                              E:{row.melodyRepetitionScore}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          {row.status === 'valid' ? (
                            <span className="text-emerald-600 flex items-center gap-1 text-[11px] font-semibold">
                              <Check className="w-3.5 h-3.5" /> Yeni
                            </span>
                          ) : (
                            <span className="text-amber-600 flex items-center gap-1 text-[11px] font-semibold" title="Mevcut numara">
                              <AlertCircle className="w-3.5 h-3.5" /> Güncelle
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {successCount !== null && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-xs font-bold animate-in fade-in">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <span>{successCount} öğrenci başarıyla içe aktarıldı ve sisteme kaydedildi!</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            İptal
          </button>

          <button
            type="button"
            disabled={parsedRows.length === 0 || isProcessing}
            onClick={handleConfirmImport}
            className={`px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer ${
              parsedRows.length > 0 && !isProcessing
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            <span>{parsedRows.length} Öğrenciyi İçe Aktar ve Kaydet</span>
          </button>
        </div>
      </div>
    </div>
  );
};
