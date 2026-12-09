import * as XLSX from 'xlsx';
import { Student, Ensemble, AttendanceStatus } from '../types';
import { extractImagesFromXlsx } from './excelImageExtractor';

export const IMPORT_SAMPLE_AVATARS = [
  'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80'
];

export interface ParsedImportStudent {
  tempId: string;
  selected: boolean;
  fullName: string;
  studentNumber: string;
  grade: string;
  photoUrl: string;
  originalPhotoRef?: string;
  studentPhone: string;
  studentEmail: string;
  // Enstrüman
  playsInstrument: boolean;
  instrumentName: string;
  instrumentLevel: 'Başlangıç' | 'Orta' | 'İleri' | 'Konservatuvar' | 'Akademik/Konservatuvar';
  instructorName: string;
  institution: string;
  experienceYears: number;
  lessonStatus: 'Devam Ediyor' | 'Ara Verdi' | 'Bıraktı';
  hasOwnInstrument: boolean;
  instrumentNotes: string;
  // Veli Bilgileri
  motherName: string;
  motherPhone: string;
  motherEmail: string;
  motherJob: string;
  fatherName: string;
  fatherPhone: string;
  fatherEmail: string;
  fatherJob: string;
  emergencyNote: string;
  // Kulüp / Topluluk & Genel
  ensembleName: string;
  generalNotes: string;
  // Doğrulama durumu
  isValid: boolean;
  validationMessages: string[];
  isDuplicateWithExisting?: boolean;
  matchedPhotoName?: string;
  photoMatchReason?: string;
}

/**
 * Generates and triggers download of a standardized Excel template for student bulk import.
 */
export function downloadStudentImportTemplate() {
  const sampleData = [
    {
      'Fotoğraf URL veya Dosya Adı': 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
      'Adı Soyadı (*)': 'Ahmet Yılmaz',
      'Okul No (*)': '101',
      'Sınıf / Şube (*)': '5-A',
      'Öğrenci Telefonu': '0532 100 20 30',
      'Öğrenci E-Posta': 'ahmet.yilmaz@okul.k12.tr',
      'Enstrüman Çalıyor mu?': 'Evet',
      'Çaldığı Enstrüman': 'Keman',
      'Enstrüman Seviyesi': 'Orta',
      'Eğitmeni / Hocası': 'Mehmet Hoca',
      'Kurumu / Kursu': 'Belediye Konservatuvarı',
      'Deneyim (Yıl)': 2,
      'Ders Durumu': 'Devam Ediyor',
      'Kendi Enstrümanı Var mı?': 'Evet',
      'Enstrüman & Metot Notları': 'Suzuki Metodu 2. Kitap, Re majör gamlar',
      'Anne Adı': 'Ayşe Yılmaz',
      'Anne Telefonu': '0533 111 22 33',
      'Anne E-Posta': 'ayse.yilmaz@example.com',
      'Anne Mesleği': 'Mimar',
      'Baba Adı': 'Murat Yılmaz',
      'Baba Telefonu': '0534 222 33 44',
      'Baba E-Posta': 'murat.yilmaz@example.com',
      'Baba Mesleği': 'Mühendis',
      'Acil Durum / Servis / Sağlık Notu': 'Okul servisi: 14 nolu hat. Polen alerjisi var.',
      'Topluluk / Kulüp Adı': 'Çoksesli Müzik Orkestrası',
      'Genel Gözlem Notları': 'Ritm duygusu çok yüksek, orkestrada 1. keman grubu.'
    },
    {
      'Fotoğraf URL veya Dosya Adı': 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
      'Adı Soyadı (*)': 'Zeynep Kaya',
      'Okul No (*)': '102',
      'Sınıf / Şube (*)': '6-B',
      'Öğrenci Telefonu': '0544 300 40 50',
      'Öğrenci E-Posta': 'zeynep.kaya@okul.k12.tr',
      'Enstrüman Çalıyor mu?': 'Evet',
      'Çaldığı Enstrüman': 'Piyano',
      'Enstrüman Seviyesi': 'İleri',
      'Eğitmeni / Hocası': 'Beste Öğretmen',
      'Kurumu / Kursu': 'Özel Piyano Atölyesi',
      'Deneyim (Yıl)': 4,
      'Ders Durumu': 'Devam Ediyor',
      'Kendi Enstrümanı Var mı?': 'Evet',
      'Enstrüman & Metot Notları': 'Czerny Op. 599, Bach Küçük Prelüdler',
      'Anne Adı': 'Fatma Kaya',
      'Anne Telefonu': '0535 555 66 77',
      'Anne E-Posta': 'fatma.kaya@example.com',
      'Anne Mesleği': 'Doktor',
      'Baba Adı': 'Ali Kaya',
      'Baba Telefonu': '0536 777 88 99',
      'Baba E-Posta': 'ali.kaya@example.com',
      'Baba Mesleği': 'Öğretmen',
      'Acil Durum / Servis / Sağlık Notu': 'Düzenli ilaç kullanımı yoktur.',
      'Topluluk / Kulüp Adı': 'Okul Korosu',
      'Genel Gözlem Notları': 'Koro çalışmalarında piyano eşliği yapabiliyor.'
    },
    {
      'Fotoğraf URL veya Dosya Adı': '',
      'Adı Soyadı (*)': 'Can Demir',
      'Okul No (*)': '103',
      'Sınıf / Şube (*)': 'Okul Öncesi - A',
      'Öğrenci Telefonu': '',
      'Öğrenci E-Posta': '',
      'Enstrüman Çalıyor mu?': 'Hayır',
      'Çaldığı Enstrüman': 'Genel Müzik & Ritm',
      'Enstrüman Seviyesi': 'Başlangıç',
      'Eğitmeni / Hocası': '',
      'Kurumu / Kursu': '',
      'Deneyim (Yıl)': 0,
      'Ders Durumu': 'Devam Ediyor',
      'Kendi Enstrümanı Var mı?': 'Hayır',
      'Enstrüman & Metot Notları': 'Orff çalgıları ile temel ritm çalışmaları',
      'Anne Adı': 'Elif Demir',
      'Anne Telefonu': '0538 888 99 00',
      'Anne E-Posta': 'elif.demir@example.com',
      'Anne Mesleği': 'Grafik Tasarımcı',
      'Baba Adı': 'Hasan Demir',
      'Baba Telefonu': '0539 999 00 11',
      'Baba E-Posta': 'hasan.demir@example.com',
      'Baba Mesleği': 'Finans Uzmanı',
      'Acil Durum / Servis / Sağlık Notu': 'Çıkışta annesi teslim alacaktır.',
      'Topluluk / Kulüp Adı': '',
      'Genel Gözlem Notları': 'Müziğe ve şarkı söylemeye oldukça hevesli.'
    }
  ];

  const guideData = [
    {
      'Sütun Adı': 'Fotoğraf URL veya Dosya Adı',
      'Zorunlu mu?': 'Hayır (İsteğe Bağlı)',
      'Kabul Edilen Değerler & Açıklama': 'İnternet görsel linki (https://...jpg) veya dosya adı (101.jpg). Boş bırakılırsa otomatik sevimli profil avatarı atanır. İçe aktarma ekranında bilgisayarınızdan toplu fotoğraf da seçebilirsiniz.'
    },
    {
      'Sütun Adı': 'Adı Soyadı (*)',
      'Zorunlu mu?': 'EVET',
      'Kabul Edilen Değerler & Açıklama': 'Öğrencinin tam adı soyadı (Örn: Ahmet Yılmaz)'
    },
    {
      'Sütun Adı': 'Okul No (*)',
      'Zorunlu mu?': 'EVET',
      'Kabul Edilen Değerler & Açıklama': 'Öğrenci okul numarası (Örn: 101, 245, A-12). Benzersiz olmalıdır.'
    },
    {
      'Sütun Adı': 'Sınıf / Şube (*)',
      'Zorunlu mu?': 'EVET',
      'Kabul Edilen Değerler & Açıklama': 'Örn: "5-A", "6-B", "Okul Öncesi - A", "Hazırlık - B", "9-C" vb.'
    },
    {
      'Sütun Adı': 'Öğrenci Telefonu & E-Posta',
      'Zorunlu mu?': 'Hayır',
      'Kabul Edilen Değerler & Açıklama': 'Öğrencinin kendi cep telefonu ve okul/özel e-postası'
    },
    {
      'Sütun Adı': 'Enstrüman Çalıyor mu?',
      'Zorunlu mu?': 'Hayır',
      'Kabul Edilen Değerler & Açıklama': '"Evet" veya "Hayır". Evet yazılırsa çaldığı enstrüman ve detayları sisteme kaydedilir.'
    },
    {
      'Sütun Adı': 'Çaldığı Enstrüman',
      'Zorunlu mu?': 'Hayır',
      'Kabul Edilen Değerler & Açıklama': 'Piyano, Keman, Gitar, Yan Flüt, Bateri, Viyolonsel, Bağlama, Klarnet, vb.'
    },
    {
      'Sütun Adı': 'Enstrüman Seviyesi',
      'Zorunlu mu?': 'Hayır',
      'Kabul Edilen Değerler & Açıklama': '"Başlangıç", "Orta" veya "İleri" (Varsayılan: Başlangıç)'
    },
    {
      'Sütun Adı': 'Ders Durumu',
      'Zorunlu mu?': 'Hayır',
      'Kabul Edilen Değerler & Açıklama': '"Devam Ediyor", "Ara Verdi" veya "Bıraktı" (Varsayılan: Devam Ediyor)'
    },
    {
      'Sütun Adı': 'Anne & Baba İletişim Bilgileri',
      'Zorunlu mu?': 'Hayır (Önerilir)',
      'Kabul Edilen Değerler & Açıklama': 'İsim, Telefon, E-Posta ve Meslek bilgileri. Toplu mesaj ve veli görüşmelerinde otomatik kullanılır.'
    },
    {
      'Sütun Adı': 'Topluluk / Kulüp Adı',
      'Zorunlu mu?': 'Hayır',
      'Kabul Edilen Değerler & Açıklama': 'Örn: "Okul Korosu", "Çoksesli Müzik Orkestrası", "Bando". Sistem otomatik olarak öğrenciyi bu kulübe kaydeder.'
    }
  ];

  const wb = XLSX.utils.book_new();

  const wsStudents = XLSX.utils.json_to_sheet(sampleData);
  wsStudents['!cols'] = [
    { wch: 32 }, // Fotoğraf
    { wch: 22 }, // Adı Soyadı
    { wch: 14 }, // Okul No
    { wch: 18 }, // Sınıf / Şube
    { wch: 18 }, // Öğrenci Tel
    { wch: 26 }, // Öğrenci E-Posta
    { wch: 22 }, // Enstrüman Çalıyor mu?
    { wch: 22 }, // Çaldığı Enstrüman
    { wch: 18 }, // Seviyesi
    { wch: 20 }, // Eğitmeni
    { wch: 24 }, // Kurumu
    { wch: 14 }, // Deneyim
    { wch: 16 }, // Ders Durumu
    { wch: 22 }, // Kendi Enstrümanı Var mı?
    { wch: 36 }, // Metot & Notlar
    { wch: 18 }, // Anne Adı
    { wch: 18 }, // Anne Tel
    { wch: 24 }, // Anne Mail
    { wch: 18 }, // Anne Meslek
    { wch: 18 }, // Baba Adı
    { wch: 18 }, // Baba Tel
    { wch: 24 }, // Baba Mail
    { wch: 18 }, // Baba Meslek
    { wch: 36 }, // Acil Durum Notu
    { wch: 26 }, // Topluluk / Kulüp Adı
    { wch: 36 }  // Genel Notlar
  ];

  const wsGuide = XLSX.utils.json_to_sheet(guideData);
  wsGuide['!cols'] = [
    { wch: 30 },
    { wch: 24 },
    { wch: 70 }
  ];

  XLSX.utils.book_append_sheet(wb, wsStudents, 'Öğrenci Bilgileri');
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Kılavuz & Açıklamalar');

  XLSX.writeFile(wb, 'Ogrenci_Toplu_Yukleme_Sablonu.xlsx');
}

/**
 * Normalizes an object key by removing whitespace, punctuation, and Turkish chars for fuzzy header matching.
 */
function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .replace(/[(*)_/\\.,:;-]/g, '')
    .replace(/\s+/g, '')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

/**
 * Parses uploaded Excel or CSV file into preview list with validation.
 */
export async function parseStudentImportFile(
  file: File,
  existingStudents: Student[]
): Promise<ParsedImportStudent[]> {
  const arrayBuffer = await file.arrayBuffer();

  // Asynchronously extract embedded images from the .xlsx ZIP archive
  const extractedImages = await extractImagesFromXlsx(arrayBuffer);

  const workbook = XLSX.read(arrayBuffer, { type: 'array' });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('Yüklenen Excel dosyasında sayfa bulunamadı.');
  }

  // Find sheet: Prefer 'Öğrenci Bilgileri' or first sheet
  const targetSheetName =
    workbook.SheetNames.find(
      (name) =>
        normalizeKey(name).includes('ogrenci') ||
        normalizeKey(name).includes('student') ||
        normalizeKey(name).includes('bilgi') ||
        normalizeKey(name).includes('enrollment') ||
        normalizeKey(name).includes('sube') ||
        normalizeKey(name).includes('k12')
    ) || workbook.SheetNames[0];

  const worksheet = workbook.Sheets[targetSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  if (!rawRows || rawRows.length === 0) {
    throw new Error('Dosyada okunabilir öğrenci satırı bulunamadı. Lütfen şablona veya K12NET formatına göre veri girdiğinizden emin olunuz.');
  }

  const existingNumberMap = new Set(
    existingStudents.map((s) => s.studentNumber?.trim().toLowerCase())
  );

  const parsedStudents: ParsedImportStudent[] = rawRows.map((rawRow, index) => {
    // Map raw headers flexibly
    const rowMap: Record<string, string> = {};
    Object.keys(rawRow).forEach((origKey) => {
      const norm = normalizeKey(origKey);
      rowMap[norm] = String(rawRow[origKey] ?? '').trim();
    });

    const getVal = (...keys: string[]): string => {
      for (const k of keys) {
        const norm = normalizeKey(k);
        if (rowMap[norm] !== undefined && rowMap[norm] !== '') {
          return rowMap[norm];
        }
      }
      return '';
    };

    // Full name handling (supports combined or separate Adı + Soyadı from K12NET)
    let fullName = getVal('Adı Soyadı', 'Ad Soyad', 'Öğrenci Adı Soyadı', 'İsim Soyisim', 'Tam Adı', 'Öğrenci');
    if (!fullName) {
      const fName = getVal('Adı', 'Ad', 'Öğrenci Adı', 'First Name', 'İsim');
      const lName = getVal('Soyadı', 'Soyad', 'Öğrenci Soyadı', 'Last Name', 'Soyisim');
      if (fName || lName) {
        fullName = `${fName} ${lName}`.trim();
      }
    }

    const studentNumber = getVal('Okul No', 'Numara', 'Öğrenci No', 'No', 'Student ID', 'Okul Numarası', 'TCKN', 'T.C. Kimlik No');

    // Grade handling (supports combined 5-A or separate Sınıf + Şube from K12NET)
    let grade = getVal('Sınıf / Şube', 'Sınıf/Şube', 'Sınıf-Şube', 'Sınıfı / Şubesi', 'Sınıfı', 'Sınıf', 'Şube', 'Şubesi', 'Kademe', 'Grade');
    if (!grade || (!grade.includes('-') && !grade.includes(' '))) {
      const sinif = getVal('Sınıfı', 'Sınıf');
      const sube = getVal('Şubesi', 'Şube');
      if (sinif && sube) {
        grade = `${sinif}-${sube.replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ]/g, '')}`;
      } else if (sinif) {
        grade = sinif;
      }
    }

    // Photo link / embedded Excel photo / local file name
    const photoVal = getVal('Fotoğraf URL veya Dosya Adı', 'Fotoğraf', 'Photo', 'Resim', 'Görsel', 'Foto', 'Profil Fotoğrafı');
    const defaultAvatar = IMPORT_SAMPLE_AVATARS[index % IMPORT_SAMPLE_AVATARS.length];
    let photoUrl = defaultAvatar;
    let originalPhotoRef = '';

    // 1. Check if Excel has an embedded image anchor for this row
    if (extractedImages.byRowIndex.has(index)) {
      photoUrl = extractedImages.byRowIndex.get(index)!;
      originalPhotoRef = `excel_embedded_${index + 1}.png`;
    }

    // 2. Check if a path or filename or URL was in the cell
    if (photoVal) {
      // Clean local paths like "C:\Users\Admin\Desktop\fotolar\101.jpg" -> "101.jpg"
      const cleanFileName = photoVal.replace(/^[a-zA-Z]:[\\/]/, '').split(/[\\/]/).pop()?.trim() || photoVal.trim();
      originalPhotoRef = cleanFileName;

      if (photoVal.startsWith('http') || photoVal.startsWith('data:image')) {
        photoUrl = photoVal;
      } else if (extractedImages.byFileName.has(cleanFileName.toLowerCase())) {
        photoUrl = extractedImages.byFileName.get(cleanFileName.toLowerCase())!;
      }
    }

    const studentPhone = getVal('Öğrenci Telefonu', 'Öğrenci Tel', 'Telefon', 'Cep Telefonu', 'Öğrenci İletişim', 'Öğrenci Cep');
    const studentEmail = getVal('Öğrenci E-Posta', 'Öğrenci Mail', 'E-Posta', 'Email', 'Mail');

    // Instrument
    const playsInstrumentStr = getVal('Enstrüman Çalıyor mu?', 'Enstrüman Var mı', 'Çalıyor mu', 'Enstrüman Durumu');
    const instrumentName = getVal('Çaldığı Enstrüman', 'Enstrüman', 'Enstrüman Adı', 'Çalgı');
    const playsInstrument =
      playsInstrumentStr.toLowerCase().startsWith('e') ||
      playsInstrumentStr.toLowerCase() === 'yes' ||
      playsInstrumentStr.toLowerCase() === '1' ||
      (instrumentName && !instrumentName.toLowerCase().includes('hayır') && !instrumentName.toLowerCase().includes('yok'));

    const rawLevel = getVal('Enstrüman Seviyesi', 'Seviye', 'Düzey', 'Level');
    let instrumentLevel: 'Başlangıç' | 'Orta' | 'İleri' = 'Başlangıç';
    if (rawLevel.toLowerCase().includes('orta')) instrumentLevel = 'Orta';
    else if (rawLevel.toLowerCase().includes('ileri')) instrumentLevel = 'İleri';

    const instructorName = getVal('Eğitmeni / Hocası', 'Eğitmen', 'Öğretmen', 'Hoca', 'Eğitmen Adı');
    const institution = getVal('Kurumu / Kursu', 'Kurum', 'Kurs', 'Konservatuvar', 'Müzik Okulu');

    const expStr = getVal('Deneyim (Yıl)', 'Deneyim', 'Kaç Yıl', 'Yıl');
    const experienceYears = parseInt(expStr, 10) || (playsInstrument ? 1 : 0);

    const rawLessonStatus = getVal('Ders Durumu', 'Devam Durumu', 'Durum');
    let lessonStatus: 'Devam Ediyor' | 'Ara Verdi' | 'Bıraktı' = 'Devam Ediyor';
    if (rawLessonStatus.toLowerCase().includes('ara')) lessonStatus = 'Ara Verdi';
    else if (rawLessonStatus.toLowerCase().includes('bırak') || rawLessonStatus.toLowerCase().includes('birak')) {
      lessonStatus = 'Bıraktı';
    }

    const ownInstStr = getVal('Kendi Enstrümanı Var mı?', 'Kendi Enstrümanı', 'Çalgısı Var mı');
    const hasOwnInstrument =
      ownInstStr.toLowerCase().startsWith('e') ||
      ownInstStr.toLowerCase() === 'yes' ||
      ownInstStr.toLowerCase() === '1';

    const instrumentNotes = getVal('Enstrüman & Metot Notları', 'Metot', 'Enstrüman Notu', 'Parçalar');

    // Parents (supports TED Kayseri K12NET formats)
    const motherName = getVal('Anne Adı', 'Anne', 'Anne İsim') || getVal('Veli Adı', 'Veli');
    const motherPhone = getVal('Anne Telefonu', 'Anne Tel', 'Anne Cep Telefonu', 'Anne Cep', 'Anne Telefon') || getVal('Veli Cep Telefonu', 'Veli Cep', 'Veli Telefon');
    const motherEmail = getVal('Anne E-Posta', 'Anne Mail', 'Anne E-Postası') || getVal('Veli E-Posta', 'Veli Mail');
    const motherJob = getVal('Anne Mesleği', 'Anne Meslek');

    const fatherName = getVal('Baba Adı', 'Baba', 'Baba İsim');
    const fatherPhone = getVal('Baba Telefonu', 'Baba Tel', 'Baba Cep Telefonu', 'Baba Cep', 'Baba Telefon');
    const fatherEmail = getVal('Baba E-Posta', 'Baba Mail', 'Baba E-Postası');
    const fatherJob = getVal('Baba Mesleği', 'Baba Meslek');

    const emergencyNote = getVal('Acil Durum / Servis / Sağlık Notu', 'Acil Durum Notu', 'Acil Not', 'Servis', 'Sağlık Notu', 'Açıklama', 'Not');

    // Ensembles & Notes
    const ensembleName = getVal('Topluluk / Kulüp Adı', 'Topluluk', 'Kulüp', 'Koro', 'Orkestra');
    const generalNotes = getVal('Genel Gözlem Notları', 'Genel Not', 'Gözlem', 'Notlar');

    // Validation
    const validationMessages: string[] = [];
    if (!fullName) {
      validationMessages.push('Adı Soyadı alanı boş.');
    }
    if (!studentNumber) {
      validationMessages.push('Okul numarası belirtilmemiş.');
    }
    if (!grade) {
      validationMessages.push('Sınıf / Şube bilgisi eksik.');
    }

    const isDuplicateWithExisting = studentNumber
      ? existingNumberMap.has(studentNumber.toLowerCase())
      : false;

    if (isDuplicateWithExisting) {
      validationMessages.push(`Okul No (${studentNumber}) sistemdeki mevcut bir öğrenciyle çakışıyor (İsteğe göre güncellenecektir).`);
    }

    const isValid = fullName.length > 0 && studentNumber.length > 0;

    return {
      tempId: `imp-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`,
      selected: isValid,
      fullName,
      studentNumber,
      grade: grade || '5-A',
      photoUrl,
      originalPhotoRef,
      studentPhone,
      studentEmail,
      playsInstrument,
      instrumentName: instrumentName || (playsInstrument ? 'Enstrüman' : 'Genel Müzik'),
      instrumentLevel,
      instructorName,
      institution,
      experienceYears,
      lessonStatus,
      hasOwnInstrument,
      instrumentNotes,
      motherName,
      motherPhone,
      motherEmail,
      motherJob,
      fatherName,
      fatherPhone,
      fatherEmail,
      fatherJob,
      emergencyNote,
      ensembleName,
      generalNotes,
      isValid,
      validationMessages,
      isDuplicateWithExisting
    };
  });

  return parsedStudents;
}

/**
 * Converts validated ParsedImportStudent array into domain Student entities and syncs ensembles.
 */
export function convertParsedToStudents(
  parsedList: ParsedImportStudent[],
  existingStudents: Student[],
  existingEnsembles: Ensemble[],
  options: {
    duplicateStrategy: 'update' | 'skip' | 'keepBoth';
    createMissingEnsembles: boolean;
  }
): {
  studentsToAddOrUpdate: Student[];
  updatedEnsembles: Ensemble[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
} {
  const existingMapByNumber = new Map<string, Student>();
  existingStudents.forEach((s) => {
    if (s.studentNumber) {
      existingMapByNumber.set(s.studentNumber.trim().toLowerCase(), s);
    }
  });

  const ensembleMapByName = new Map<string, Ensemble>();
  existingEnsembles.forEach((e) => {
    ensembleMapByName.set(e.name.trim().toLowerCase(), e);
  });

  const updatedEnsembles = [...existingEnsembles];
  const studentsToAddOrUpdate: Student[] = [];
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  parsedList.forEach((item) => {
    if (!item.selected) {
      skippedCount++;
      return;
    }

    const numKey = item.studentNumber.trim().toLowerCase();
    const numKeyNoZero = numKey.replace(/^0+/, '');
    let existing = existingMapByNumber.get(numKey);
    if (!existing && numKeyNoZero) {
      existing = existingStudents.find(
        (s) =>
          s.studentNumber &&
          s.studentNumber.trim().toLowerCase().replace(/^0+/, '') === numKeyNoZero
      );
    }
    if (!existing && item.tempId && item.tempId.startsWith('exist-')) {
      const origId = item.tempId.replace('exist-', '');
      existing = existingStudents.find((s) => s.id === origId);
    }

    if (existing) {
      if (options.duplicateStrategy === 'skip') {
        skippedCount++;
        return;
      }
      if (options.duplicateStrategy === 'update') {
        // Update existing student with non-empty incoming fields
        const updatedStudent: Student = {
          ...existing,
          fullName: item.fullName || existing.fullName,
          grade: item.grade || existing.grade,
          photoUrl: item.photoUrl || existing.photoUrl,
          studentPhone: item.studentPhone || existing.studentPhone,
          studentEmail: item.studentEmail || existing.studentEmail,
          instrumentInfo: {
            ...existing.instrumentInfo,
            playsInstrument: item.playsInstrument,
            instrumentName: item.instrumentName || existing.instrumentInfo.instrumentName,
            level: item.instrumentLevel || existing.instrumentInfo.level,
            instructorName: item.instructorName || existing.instrumentInfo.instructorName,
            institution: item.institution || existing.instrumentInfo.institution,
            experienceYears: item.experienceYears ?? existing.instrumentInfo.experienceYears,
            lessonStatus: item.lessonStatus || existing.instrumentInfo.lessonStatus,
            hasOwnInstrument: item.hasOwnInstrument ?? existing.instrumentInfo.hasOwnInstrument,
            notes: item.instrumentNotes || existing.instrumentInfo.notes
          },
          parentInfo: {
            ...existing.parentInfo,
            motherName: item.motherName || existing.parentInfo.motherName,
            motherPhone: item.motherPhone || existing.parentInfo.motherPhone,
            motherEmail: item.motherEmail || existing.parentInfo.motherEmail,
            motherJob: item.motherJob || existing.parentInfo.motherJob,
            fatherName: item.fatherName || existing.parentInfo.fatherName,
            fatherPhone: item.fatherPhone || existing.parentInfo.fatherPhone,
            fatherEmail: item.fatherEmail || existing.parentInfo.fatherEmail,
            fatherJob: item.fatherJob || existing.parentInfo.fatherJob,
            emergencyNote: item.emergencyNote || existing.parentInfo.emergencyNote
          },
          generalNotes: item.generalNotes || existing.generalNotes
        };

        // Handle ensemble assignment
        if (item.ensembleName) {
          const ensNameKey = item.ensembleName.trim().toLowerCase();
          let matchedEnsemble = updatedEnsembles.find(
            (e) => e.name.trim().toLowerCase() === ensNameKey
          );

          if (!matchedEnsemble && options.createMissingEnsembles) {
            matchedEnsemble = {
              id: `ens-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              name: item.ensembleName.trim(),
              type: 'muzik_kulubu',
              description: 'Excel aktarımı ile otomatik oluşturulan müzik topluluğu',
              rehearsalDay: 'Çarşamba',
              rehearsalTime: '15:30',
              location: 'Müzik Atölyesi',
              studentIds: [],
              studentRoles: {},
              repertoire: [],
              attendanceHistory: []
            };
            updatedEnsembles.push(matchedEnsemble);
          }

          if (matchedEnsemble) {
            if (!matchedEnsemble.studentIds.includes(updatedStudent.id)) {
              matchedEnsemble.studentIds.push(updatedStudent.id);
              matchedEnsemble.studentRoles = {
                ...matchedEnsemble.studentRoles,
                [updatedStudent.id]: item.instrumentName || 'Topluluk Üyesi'
              };
            }
            if (!updatedStudent.assignedEnsembleIds.includes(matchedEnsemble.id)) {
              updatedStudent.assignedEnsembleIds.push(matchedEnsemble.id);
            }
          }
        }

        studentsToAddOrUpdate.push(updatedStudent);
        updatedCount++;
        return;
      }
    }

    // New Student creation
    const newStudentId = `st-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const newStudent: Student = {
      id: newStudentId,
      fullName: item.fullName,
      studentNumber: item.studentNumber,
      grade: item.grade,
      photoUrl: item.photoUrl,
      studentPhone: item.studentPhone,
      studentEmail: item.studentEmail,
      lessonStatus: item.lessonStatus,
      instrumentInfo: {
        playsInstrument: item.playsInstrument,
        instrumentName: item.instrumentName,
        level: item.instrumentLevel,
        instructorName: item.instructorName,
        institution: item.institution,
        experienceYears: item.experienceYears,
        lessonStatus: item.lessonStatus,
        hasOwnInstrument: item.hasOwnInstrument,
        notes: item.instrumentNotes,
        repertoireSongs: []
      },
      parentInfo: {
        motherName: item.motherName,
        motherPhone: item.motherPhone,
        motherEmail: item.motherEmail,
        motherJob: item.motherJob,
        fatherName: item.fatherName,
        fatherPhone: item.fatherPhone,
        fatherEmail: item.fatherEmail,
        fatherJob: item.fatherJob,
        emergencyNote: item.emergencyNote
      },
      assignedEnsembleIds: [],
      generalNotes: item.generalNotes,
      progressAssessments: [],
      extraWorkSessions: [],
      parentMeetings: [],
      createdAt: new Date().toISOString()
    };

    // Handle ensemble assignment
    if (item.ensembleName) {
      const ensNameKey = item.ensembleName.trim().toLowerCase();
      let matchedEnsemble = updatedEnsembles.find(
        (e) => e.name.trim().toLowerCase() === ensNameKey
      );

      if (!matchedEnsemble && options.createMissingEnsembles) {
        matchedEnsemble = {
          id: `ens-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: item.ensembleName.trim(),
          type: 'muzik_kulubu',
          description: 'Excel aktarımı ile otomatik oluşturulan müzik topluluğu',
          rehearsalDay: 'Çarşamba',
          rehearsalTime: '15:30',
          location: 'Müzik Atölyesi',
          studentIds: [],
          studentRoles: {},
          repertoire: [],
          attendanceHistory: []
        };
        updatedEnsembles.push(matchedEnsemble);
      }

      if (matchedEnsemble) {
        if (!matchedEnsemble.studentIds.includes(newStudent.id)) {
          matchedEnsemble.studentIds.push(newStudent.id);
          matchedEnsemble.studentRoles = {
            ...matchedEnsemble.studentRoles,
            [newStudent.id]: item.instrumentName || 'Topluluk Üyesi'
          };
        }
        newStudent.assignedEnsembleIds.push(matchedEnsemble.id);
      }
    }

    studentsToAddOrUpdate.push(newStudent);
    addedCount++;
  });

  return {
    studentsToAddOrUpdate,
    updatedEnsembles,
    addedCount,
    updatedCount,
    skippedCount
  };
}

/**
 * Converts domain Student entities into ParsedImportStudent objects so that existing students
 * can be reviewed, edited, and matched with photos in the bulk import workflow.
 */
export function convertExistingStudentsToParsed(students: Student[]): ParsedImportStudent[] {
  return students.map((s, index) => ({
    tempId: `exist-${s.id}`,
    selected: true,
    fullName: s.fullName,
    studentNumber: s.studentNumber || '',
    grade: s.grade || '',
    photoUrl: s.photoUrl || '',
    originalPhotoRef: '',
    studentPhone: s.studentPhone || '',
    studentEmail: s.studentEmail || '',
    playsInstrument: s.instrumentInfo?.playsInstrument ?? false,
    instrumentName: s.instrumentInfo?.instrumentName || '',
    instrumentLevel: s.instrumentInfo?.level || 'Başlangıç',
    instructorName: s.instrumentInfo?.instructorName || '',
    institution: s.instrumentInfo?.institution || '',
    experienceYears: s.instrumentInfo?.experienceYears || 0,
    lessonStatus: s.instrumentInfo?.lessonStatus || 'Devam Ediyor',
    hasOwnInstrument: s.instrumentInfo?.hasOwnInstrument ?? false,
    instrumentNotes: s.instrumentInfo?.notes || '',
    motherName: s.parentInfo?.motherName || '',
    motherPhone: s.parentInfo?.motherPhone || '',
    motherEmail: s.parentInfo?.motherEmail || '',
    motherJob: s.parentInfo?.motherJob || '',
    fatherName: s.parentInfo?.fatherName || '',
    fatherPhone: s.parentInfo?.fatherPhone || '',
    fatherEmail: s.parentInfo?.fatherEmail || '',
    fatherJob: s.parentInfo?.fatherJob || '',
    emergencyNote: s.parentInfo?.emergencyNote || '',
    ensembleName: '',
    generalNotes: s.generalNotes || '',
    isValid: true,
    validationMessages: [],
    isDuplicateWithExisting: true
  }));
}

