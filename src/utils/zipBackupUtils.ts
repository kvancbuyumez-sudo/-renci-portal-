import JSZip from 'jszip';
import {
  PortalBackupPackage,
  buildFullPortalBackupPackage,
  restoreFullPortalBackup
} from './storage';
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

export interface LivePortalData {
  students?: Student[];
  ensembles?: Ensemble[];
  archiveItems?: ArchiveItem[];
  lessonPlans?: LessonPlan[];
  presentations?: LessonPresentation[];
  departmentMinutes?: DepartmentMinutes[];
  calendarEvents?: CalendarEvent[];
  weeklySlots?: WeeklyScheduleSlot[];
  eventPlanningList?: EventPlanningItem[];
  classAttendanceRecords?: ClassAttendanceRecord[];
  schoolLogo?: string | null;
}

/**
 * Extracts raw binary base64 data and mime type from a data URL
 */
function parseDataUrl(dataUrl: string): { mimeType: string; base64: string; extension: string } | null {
  try {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    const mimeType = match[1];
    const base64 = match[2];
    let extension = 'bin';
    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) extension = 'jpg';
    else if (mimeType.includes('png')) extension = 'png';
    else if (mimeType.includes('webp')) extension = 'webp';
    else if (mimeType.includes('pdf')) extension = 'pdf';
    else if (mimeType.includes('mp3')) extension = 'mp3';
    else if (mimeType.includes('wav')) extension = 'wav';
    return { mimeType, base64, extension };
  } catch {
    return null;
  }
}

/**
 * Creates a clean safe filename string
 */
function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[ğ]/g, 'g')
    .replace(/[ü]/g, 'u')
    .replace(/[ş]/g, 's')
    .replace(/[ı]/g, 'i')
    .replace(/[ö]/g, 'o')
    .replace(/[ç]/g, 'c')
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 50);
}

/**
 * Generates and downloads a complete ZIP backup containing all portal datasets,
 * full-resolution photos, documents, and JSON manifests.
 */
export async function exportPortalAsZip(liveData?: LivePortalData): Promise<{ success: boolean; filename: string; sizeBytes: number }> {
  try {
    const pkg = buildFullPortalBackupPackage(liveData);
    const zip = new JSZip();

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
    const zipFileName = `armoni_tam_portal_arsivi_${dateStr}_${timeStr}.zip`;

    // 1. Root comprehensive backup JSON (can be directly restored)
    zip.file('tam_sistem_yedegi.json', JSON.stringify(pkg, null, 2));

    // 2. Specialized human-readable sub-manifests
    zip.file(
      'ogrenciler_ve_etutler_manifest.json',
      JSON.stringify(
        {
          studentCount: pkg.students.length,
          generatedAt: pkg.exportedAt,
          students: pkg.students
        },
        null,
        2
      )
    );

    zip.file(
      'takvim_ve_etutler_manifest.json',
      JSON.stringify(
        {
          calendarEventCount: pkg.calendarEvents.length,
          weeklySlotCount: pkg.weeklySlots.length,
          calendarEvents: pkg.calendarEvents,
          weeklySlots: pkg.weeklySlots
        },
        null,
        2
      )
    );

    zip.file(
      'kulup_ve_korolar_manifest.json',
      JSON.stringify(
        {
          ensembleCount: pkg.ensembles.length,
          ensembles: pkg.ensembles
        },
        null,
        2
      )
    );

    zip.file(
      'arsiv_ve_planlar_manifest.json',
      JSON.stringify(
        {
          archiveCount: pkg.archiveItems.length,
          lessonPlanCount: pkg.lessonPlans.length,
          presentationCount: pkg.presentations.length,
          minuteCount: pkg.departmentMinutes.length,
          archiveItems: pkg.archiveItems,
          lessonPlans: pkg.lessonPlans,
          presentations: pkg.presentations,
          departmentMinutes: pkg.departmentMinutes
        },
        null,
        2
      )
    );

    zip.file(
      'etkinlik_planlama_manifest.json',
      JSON.stringify(
        {
          eventPlanningCount: pkg.eventPlanningList.length,
          events: pkg.eventPlanningList
        },
        null,
        2
      )
    );

    zip.file(
      'ders_yoklamalari_manifest.json',
      JSON.stringify(
        {
          attendanceRecordCount: pkg.classAttendanceRecords.length,
          records: pkg.classAttendanceRecords
        },
        null,
        2
      )
    );

    // 3. Extract School Logo into dedicated logo folder
    const logoFolder = zip.folder('kurum_logolari');
    if (pkg.schoolLogo && typeof pkg.schoolLogo === 'string' && logoFolder) {
      const parsedLogo = parseDataUrl(pkg.schoolLogo);
      if (parsedLogo) {
        logoFolder.file(`okul_logosu.${parsedLogo.extension}`, parsedLogo.base64, { base64: true });
      }
    }

    // 4. Extract Student Photos in FULL SIZE into a dedicated folder
    const photosFolder = zip.folder('ogrenci_fotograflari');
    let photoFilesCount = 0;

    pkg.students.forEach((std) => {
      if (std.photoUrl && typeof std.photoUrl === 'string') {
        const parsed = parseDataUrl(std.photoUrl);
        const cleanName = sanitizeFileName(std.fullName || 'ogrenci');
        const num = std.studentNumber ? std.studentNumber.trim() : std.id;
        if (parsed && photosFolder) {
          const fileName = `foto_${num}_${cleanName}.${parsed.extension}`;
          photosFolder.file(fileName, parsed.base64, { base64: true });
          photoFilesCount++;
        }
      }
    });

    // 5. Extract Archive Documents & Scores in FULL SIZE
    const docsFolder = zip.folder('arsiv_ve_nota_belgeleri');
    const mediaFolder = zip.folder('arsiv_ses_ve_video_kayitlari');
    let docFilesCount = 0;

    pkg.archiveItems.forEach((item, idx) => {
      if (item.fileUrl && typeof item.fileUrl === 'string') {
        const parsed = parseDataUrl(item.fileUrl);
        if (parsed && docsFolder) {
          const cleanTitle = sanitizeFileName(item.title || `belge_${idx + 1}`);
          const fileName = `${idx + 1}_${cleanTitle}.${parsed.extension}`;
          docsFolder.file(fileName, parsed.base64, { base64: true });
          docFilesCount++;
        }
      }

      // Audio MP3 companion
      if (item.audioUrl && typeof item.audioUrl === 'string') {
        const parsedAudio = parseDataUrl(item.audioUrl);
        if (parsedAudio && mediaFolder) {
          const cleanTitle = sanitizeFileName(item.audioName || `${item.title}_eslik_sesi`);
          mediaFolder.file(`${idx + 1}_${cleanTitle}.${parsedAudio.extension}`, parsedAudio.base64, { base64: true });
        }
      }

      // Video MP4 companion
      if (item.videoUrl && typeof item.videoUrl === 'string') {
        const parsedVideo = parseDataUrl(item.videoUrl);
        if (parsedVideo && mediaFolder) {
          const cleanTitle = sanitizeFileName(item.videoName || `${item.title}_prova_videosu`);
          mediaFolder.file(`${idx + 1}_${cleanTitle}.${parsedVideo.extension}`, parsedVideo.base64, { base64: true });
        }
      }
    });

    // 6. Extract Department Minutes Attachments in FULL SIZE
    const minutesFolder = zip.folder('zumre_tutanaklari_ekleri');
    let minuteAttachmentsCount = 0;

    pkg.departmentMinutes.forEach((minute, mIdx) => {
      if (minute.attachments && Array.isArray(minute.attachments)) {
        minute.attachments.forEach((att, aIdx) => {
          const fileSource = att.fileUrl || (att as any).url;
          if (fileSource && typeof fileSource === 'string') {
            const parsed = parseDataUrl(fileSource);
            if (parsed && minutesFolder) {
              const cleanName = sanitizeFileName(att.fileName || (att as any).name || `ek_${aIdx + 1}`);
              const cleanMinuteTitle = sanitizeFileName(minute.title || `tutanak_${mIdx + 1}`);
              const fileName = `${cleanMinuteTitle}_${cleanName}.${parsed.extension}`;
              minutesFolder.file(fileName, parsed.base64, { base64: true });
              minuteAttachmentsCount++;
            }
          }
        });
      }
    });

    // 7. Extract Class Attendance Song Notes & Attachments
    const attendanceFolder = zip.folder('yoklama_notalari');
    pkg.classAttendanceRecords.forEach((att) => {
      if (att.attachmentUrl && typeof att.attachmentUrl === 'string') {
        const parsed = parseDataUrl(att.attachmentUrl);
        if (parsed && attendanceFolder) {
          const cleanClass = sanitizeFileName(att.classNameOrGrade);
          const cleanSong = sanitizeFileName(att.songTitle || att.topic || 'ders_notasi');
          attendanceFolder.file(`${att.date}_${cleanClass}_${cleanSong}.${parsed.extension}`, parsed.base64, { base64: true });
        }
      }
    });

    // 8. Detailed Turkish README text file inside the ZIP
    const readmeContent = [
      '========================================================================',
      'ARMONİ MÜZİK ÖĞRETMENİ PORTALI - TAM SİSTEM YEDEK VE ARŞİV PAKETİ (.ZIP)',
      '========================================================================',
      `Oluşturulma Tarihi : ${now.toLocaleDateString('tr-TR')} ${now.toLocaleTimeString('tr-TR')}`,
      `Kurum / Okul Adı   : ${pkg.schoolName || 'Özel Bilim & Sanat Koleji'}`,
      `Portal Başlığı     : ${pkg.appTitle || 'Müzik Asistan'}`,
      `Okul Logosu        : ${pkg.summary.hasSchoolLogo ? 'Mevcut (Yedeklendi)' : 'Varsayılan'}`,
      `Yedek Formatı      : Armoni Portal v2.1 (ZIP & JSON Standart)`,
      '------------------------------------------------------------------------',
      'YEDEKLEME VE VERİ ÖZETİ (KESİNTİSİZ TAM BOYUTLU DEPOLAMA):',
      `• Kayıtlı Öğrenci Sayısı   : ${pkg.summary.studentCount} Öğrenci`,
      `• Öğrenci Fotoğrafları     : ${photoFilesCount} Adet Bağımsız Yüksek Çözünürlüklü Fotoğraf`,
      `• Koro & Orkestra Kulüpleri: ${pkg.summary.ensembleCount} Topluluk`,
      `• Arşiv & Nota Eserleri    : ${pkg.summary.archiveCount} Eser (${docFilesCount} Adet Tam Belge)`,
      `• Ders Planları            : ${pkg.summary.lessonPlanCount} Müfredat Planı`,
      `• Slayt & Sunumlar         : ${pkg.summary.presentationCount} Sunum`,
      `• Zümre Tutanakları        : ${pkg.summary.minuteCount} Tutanak (${minuteAttachmentsCount} Ek Belge)`,
      `• Takvim & Randevular      : ${pkg.summary.calendarEventCount} Takvim Kaydı`,
      `• Haftalık Ders Programı   : ${pkg.summary.scheduleSlotCount} Ders Saati`,
      `• Etkinlik Planlamaları    : ${pkg.summary.eventPlanningCount} Etkinlik`,
      `• Sınıf Ders Yoklamaları   : ${pkg.summary.attendanceRecordCount} Ders Yoklama Kaydı`,
      `• Kurum Logosu             : ${pkg.summary.hasSchoolLogo ? 'Yüklendi ve Dosyalandı' : 'Yok'}`,
      '------------------------------------------------------------------------',
      'NASIL GERİ YÜKLENİR?',
      '1. Portaldaki "Google Drive & Yedekleme" penceresini açın.',
      '2. "Yerel Dosya Olarak İndir / Yükle" veya "ZIP Arşivinden Yükle" seçeneğini tıklayın.',
      '3. Bu ZIP dosyasını doğrudan seçin. Sistem tüm öğrenci, etkinlik, yoklama ve logolarınızı',
      '   hiçbir veri kaybı olmadan otomatik olarak portala aktaracaktır.',
      '========================================================================'
    ].join('\r\n');

    zip.file('README_YEDEK_BILGISI.txt', readmeContent);

    // Generate ZIP Blob
    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    // Trigger download in browser
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = zipFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return {
      success: true,
      filename: zipFileName,
      sizeBytes: zipBlob.size
    };
  } catch (err: any) {
    console.error('exportPortalAsZip error:', err);
    throw new Error(`ZIP yedek oluşturulamadı: ${err.message}`);
  }
}

/**
 * Restores portal data from an uploaded .zip backup file
 */
export async function importPortalFromZip(
  file: File,
  mode: 'merge' | 'overwrite' = 'merge'
): Promise<{ success: boolean; message: string; package?: PortalBackupPackage }> {
  try {
    const zip = await JSZip.loadAsync(file);

    // Find full system JSON backup file inside zip
    let jsonFile = zip.file('tam_sistem_yedegi.json');
    if (!jsonFile) {
      // Look for any .json or .armonibak in the root of the zip
      const candidateFiles = Object.keys(zip.files).filter(
        (fname) => !fname.includes('/') && (fname.endsWith('.json') || fname.endsWith('.armonibak'))
      );
      if (candidateFiles.length > 0) {
        jsonFile = zip.file(candidateFiles[0]);
      }
    }

    if (!jsonFile) {
      return {
        success: false,
        message: 'Seçilen ZIP dosyası içinde geçerli bir Armoni Müzik Portalı yedek manifesti (tam_sistem_yedegi.json) bulunamadı.'
      };
    }

    const jsonText = await jsonFile.async('string');
    const parsedPkg = JSON.parse(jsonText) as PortalBackupPackage;

    if (!parsedPkg || !Array.isArray(parsedPkg.students)) {
      return {
        success: false,
        message: 'ZIP içindeki yedek dosyası beklenen öğrenci veya portal yapısını içermiyor.'
      };
    }

    // Optional: Re-attach any external photo files if photoUrl was a relative path
    const photosFolder = zip.folder('ogrenci_fotograflari');
    if (photosFolder) {
      for (const std of parsedPkg.students) {
        if (!std.photoUrl || !std.photoUrl.startsWith('data:')) {
          const num = std.studentNumber ? std.studentNumber.trim() : std.id;
          const cleanName = sanitizeFileName(std.fullName || '');
          // Search for file matching num or name
          const matchedPhotoFile = Object.keys(zip.files).find(
            (p) => p.startsWith('ogrenci_fotograflari/foto_') && (p.includes(num) || (cleanName && p.includes(cleanName)))
          );
          if (matchedPhotoFile) {
            const photoData = await zip.file(matchedPhotoFile)?.async('base64');
            if (photoData) {
              const ext = matchedPhotoFile.endsWith('.png') ? 'png' : 'jpeg';
              std.photoUrl = `data:image/${ext};base64,${photoData}`;
            }
          }
        }
      }
    }

    // Execute restore
    const restoreResult = restoreFullPortalBackup(parsedPkg, mode);
    return {
      success: restoreResult.success,
      message: restoreResult.message,
      package: parsedPkg
    };
  } catch (err: any) {
    console.error('importPortalFromZip error:', err);
    return {
      success: false,
      message: `ZIP dosyası işlenirken hata oluştu: ${err.message || 'Bilinmeyen hata'}`
    };
  }
}
