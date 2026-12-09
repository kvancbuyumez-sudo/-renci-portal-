import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  Mail,
  Send,
  Download,
  Printer,
  Copy,
  Users,
  User,
  Search,
  CheckCircle,
  Sparkles,
  Upload,
  Image as ImageIcon,
  Building,
  GraduationCap,
  Calendar,
  FileText,
  Trash2,
  Check,
  ChevronDown,
  Save,
  Bookmark,
  Plus,
  Phone,
  ExternalLink,
  ArrowRight,
  CheckCheck,
  AlertCircle,
  RefreshCw,
  Eye
} from 'lucide-react';
import { Student, Ensemble, AppSettings } from '../types';
import { getActiveSchoolName, getActiveSchoolLogo, saveActiveSchoolLogo } from '../utils/storage';
import jsPDF from 'jspdf';

export interface SavedParentLetter {
  id: string;
  title: string;
  body: string;
  targetParent?: 'both' | 'mother' | 'father' | 'student';
  createdAt: string;
}

interface ParentLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  ensembles: Ensemble[];
  appSettings?: AppSettings;
  initialStudentId?: string;
  onShowNotification?: (msg: string) => void;
}

const trToEn = (text: string = ''): string => {
  return text
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C');
};

const DEFAULT_SCHOOL_LOGO = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80';

const PRESET_TEMPLATES = [
  {
    key: 'genel',
    title: 'Müzik ve Enstrüman Eğitimi Dönem Bilgilendirme Mektubu',
    body: `Sayın Velimiz,

2026-2027 Eğitim Öğretim Yılı müzik ve sahne sanatları derslerimiz, enstrüman etütlerimiz ve topluluk çalışmalarımız büyük bir heyecan ve verimle devam etmektedir.

Öğrencilerimizin sanatsal duyarlılıklarını, ritim ve işitme becerilerini geliştirirken disiplinli bir enstrüman çalışma alışkanlığı kazanmalarını hedefliyoruz. Bu süreçte haftalık ders notalarının düzenli tekrar edilmesi ve evde yapılacak günlük 15-20 dakikalık çalışmalar öğrencinin gelişiminde kilit rol oynamaktadır.

Göstermiş olduğunuz ilgi ve değerli desteğiniz için teşekkür eder, başarılı ve müzik dolu bir dönem dileriz.`
  },
  {
    key: 'konser',
    title: 'Okul Müzik Topluluğu Konser & Gösteri Davetiyesi',
    body: `Değerli Velimiz,

Öğrencilerimizin dönem boyunca koro, keman, piyano, gitar ve orkestra çalışmalarında sergiledikleri büyük emek ve özveriyi taçlandırmak üzere hazırladığımız Müzik Dinletisi ve Yıl Sonu Konserimize sizleri davet etmekten mutluluk duyarız.

Öğrencimizin sahnede arkadaşlarıyla birlikte paylaşacağı bu özel anda sizleri de aramızda görmekten onur duyacağız.

Tarih ve yer detayları portal takvimimizde ve duyuru panomuzda güncel olarak paylaşılmaktadır.`
  },
  {
    key: 'etut',
    title: 'Bireysel Enstrüman & Etüt Çalışması Bilgilendirmesi',
    body: `Sayın Velimiz,

Öğrencimiz ile gerçekleştirdiğimiz enstrüman ve kulüp derslerindeki teknik gelişimi desteklemek amacıyla haftalık çalışma partisyonları ve etüt programı güncellenmiştir.

Öğrencimizin ders günlerinde enstrümanını ve nota fasikülünü eksiksiz getirmesi, sonraki provamıza kadar belirlenen parçaları dikkatle çalışması önem arz etmektedir.

Destek ve iş birliğiniz için teşekkür ederiz.`
  }
];

export const ParentLetterModal: React.FC<ParentLetterModalProps> = ({
  isOpen,
  onClose,
  students,
  ensembles,
  appSettings,
  initialStudentId,
  onShowNotification
}) => {
  const backdropMouseDownRef = useRef(false);

  const [sendMode, setSendMode] = useState<'bireysel' | 'toplu'>('bireysel');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || (students[0]?.id ?? '')
  );

  // Bulk filters
  const [bulkGradeFilter, setBulkGradeFilter] = useState<string>('all');
  const [bulkEnsembleFilter, setBulkEnsembleFilter] = useState<string>('all');
  const [selectedBulkStudentIds, setSelectedBulkStudentIds] = useState<string[]>(() =>
    students.map((s) => s.id)
  );

  // Form Fields
  const [letterTitle, setLetterTitle] = useState<string>(
    '2026-2027 Eğitim Öğretim Yılı Müzik & Enstrüman Çalışmaları Bilgilendirme Mektubu'
  );
  const [letterBody, setLetterBody] = useState<string>(PRESET_TEMPLATES[0].body);
  const [teacherName, setTeacherName] = useState<string>(() => {
    return localStorage.getItem('parent_letter_teacher_name') || appSettings?.teacherName || 'Müzik Zümre Öğretmenliği';
  });
  const [teacherTitle, setTeacherTitle] = useState<string>(() => {
    return localStorage.getItem('parent_letter_teacher_title') || appSettings?.teacherTitle || 'Müzik ve Sahne Sanatları Eğitmeni';
  });
  const [schoolName, setSchoolName] = useState<string>(() => {
    return localStorage.getItem('parent_letter_school_name') || getActiveSchoolName(appSettings?.schoolName);
  });
  const [departmentName, setDepartmentName] = useState<string>(() => {
    return localStorage.getItem('parent_letter_department_name') || 'Müzik ve Sahne Sanatları Zümre Başkanlığı';
  });
  const [letterDate, setLetterDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [logoUrl, setLogoUrl] = useState<string>(() => {
    return getActiveSchoolLogo() || DEFAULT_SCHOOL_LOGO;
  });

  // Auto-sync central logo and school name from home page / storage whenever modal opens
  React.useEffect(() => {
    if (isOpen) {
      const centralLogo = getActiveSchoolLogo();
      if (centralLogo && centralLogo.trim()) {
        setLogoUrl(centralLogo.trim());
      }
      const centralSchool = getActiveSchoolName();
      if (centralSchool && centralSchool.trim()) {
        setSchoolName(centralSchool.trim());
      }
    }
  }, [isOpen]);

  const [targetParent, setTargetParent] = useState<'both' | 'mother' | 'father' | 'student'>('both');
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [preparedPdfStudentId, setPreparedPdfStudentId] = useState<string | null>(null);
  const [searchStudentQuery, setSearchStudentQuery] = useState<string>('');

  // Bulk Student Search by Name, Surname, Number (Görseldeki arama alanı)
  const [bulkStudentSearchQuery, setBulkStudentSearchQuery] = useState<string>('');
  const [searchAcrossAllStudents, setSearchAcrossAllStudents] = useState<boolean>(true);

  // Bulk WhatsApp Dispatcher state (Tek tuşla PDF hazırlayıp WhatsApp gönderme masası)
  const [showBulkWhatsAppModal, setShowBulkWhatsAppModal] = useState<boolean>(false);
  const [bulkDispatchIndex, setBulkDispatchIndex] = useState<number>(0);
  const [sentStudentIds, setSentStudentIds] = useState<string[]>([]);

  // Real-Time PDF Preview Modal State (Resmi A4 Antetli Belgeyi Gönderimden Önce İnceleme Masası)
  const [pdfPreviewModal, setPdfPreviewModal] = useState<{
    isOpen: boolean;
    blobUrl: string | null;
    doc: jsPDF | null;
    fileName: string;
    student: Student | null;
    isBulk?: boolean;
    bulkStudents?: Student[];
  }>({
    isOpen: false,
    blobUrl: null,
    doc: null,
    fileName: '',
    student: null,
    isBulk: false,
    bulkStudents: []
  });

  // Saved Letter Templates / Drafts (Mektubu kaydedip daha sonra yeniden gönderebilme)
  const [savedLetters, setSavedLetters] = useState<SavedParentLetter[]>(() => {
    try {
      const raw = localStorage.getItem('armoni_saved_parent_letters_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });
  const [activeTemplateTab, setActiveTemplateTab] = useState<'presets' | 'saved'>('presets');
  const [isSavingLetter, setIsSavingLetter] = useState<boolean>(false);
  const [customSaveTitle, setCustomSaveTitle] = useState<string>('');

  // Save current letter to drafts
  const handleSaveLetterDraft = (customTitle?: string) => {
    const titleToUse = (customTitle || letterTitle).trim();
    if (!titleToUse) {
      if (onShowNotification) onShowNotification('Lütfen mektup başlığı giriniz.');
      return;
    }
    if (!letterBody.trim()) {
      if (onShowNotification) onShowNotification('Lütfen mektup metnini doldurunuz.');
      return;
    }

    const newLetter: SavedParentLetter = {
      id: `letter-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: titleToUse,
      body: letterBody.trim(),
      targetParent,
      createdAt: new Date().toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };

    const updated = [newLetter, ...savedLetters];
    setSavedLetters(updated);
    try {
      localStorage.setItem('armoni_saved_parent_letters_v1', JSON.stringify(updated));
    } catch {}

    setActiveTemplateTab('saved');
    setIsSavingLetter(false);
    setCustomSaveTitle('');

    if (onShowNotification) {
      onShowNotification(`"${newLetter.title}" mektubu başarıyla kaydedildi!`);
    }
  };

  // Load a saved letter into the editor
  const handleLoadSavedLetter = (letter: SavedParentLetter) => {
    setLetterTitle(letter.title);
    setLetterBody(letter.body);
    if (letter.targetParent) {
      setTargetParent(letter.targetParent);
    }
    if (onShowNotification) {
      onShowNotification(`"${letter.title}" mektubu yüklendi.`);
    }
  };

  // Delete a saved letter
  const handleDeleteSavedLetter = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedLetters.filter((l) => l.id !== id);
    setSavedLetters(updated);
    try {
      localStorage.setItem('armoni_saved_parent_letters_v1', JSON.stringify(updated));
    } catch {}
    if (onShowNotification) {
      onShowNotification('Kayıtlı mektup şablonu silindi.');
    }
  };

  // Selected Student
  const currentStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) || students[0];
  }, [students, selectedStudentId]);

  // Filtered Students for Bireysel Search
  const filteredStudentsForSearch = useMemo(() => {
    if (!searchStudentQuery.trim()) return students;
    const q = searchStudentQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        (s.fullName || '').toLowerCase().includes(q) ||
        (s.studentNumber || '').toLowerCase().includes(q) ||
        (s.grade || '').toLowerCase().includes(q) ||
        (s.instrumentInfo?.instrumentName || '').toLowerCase().includes(q)
    );
  }, [students, searchStudentQuery]);

  // Selected Bulk Students list
  const selectedBulkStudents = useMemo(() => {
    return students.filter((s) => selectedBulkStudentIds.includes(s.id));
  }, [students, selectedBulkStudentIds]);

  // Filtered Students for Toplu (Ad, Soyad, Okul Numarası ve Sınıf Arama Destekli)
  const filteredStudentsForBulk = useMemo(() => {
    const q = bulkStudentSearchQuery.trim().toLowerCase();
    return students.filter((s) => {
      // Arama yapılıyorsa ve Tüm Okulda Ara aktifse sınıf/kulüp kısıtını kaldır
      if (!q || !searchAcrossAllStudents) {
        if (bulkGradeFilter !== 'all' && s.grade !== bulkGradeFilter) return false;
        if (bulkEnsembleFilter !== 'all' && !s.assignedEnsembleIds?.includes(bulkEnsembleFilter)) {
          return false;
        }
      }
      if (q) {
        const matchName = (s.fullName || '').toLowerCase().includes(q);
        const matchNumber = (s.studentNumber || '').toLowerCase().includes(q);
        const matchGrade = (s.grade || '').toLowerCase().includes(q);
        const matchInstrument = (s.instrumentInfo?.instrumentName || '').toLowerCase().includes(q);
        if (!matchName && !matchNumber && !matchGrade && !matchInstrument) return false;
      }
      return true;
    });
  }, [students, bulkGradeFilter, bulkEnsembleFilter, bulkStudentSearchQuery, searchAcrossAllStudents]);

  // Handle select/deselect all matched students
  const handleSelectAllMatched = () => {
    const idsToAdd = filteredStudentsForBulk.map((s) => s.id);
    setSelectedBulkStudentIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
    if (onShowNotification) {
      onShowNotification(`${idsToAdd.length} öğrenci toplu gönderim listesine eklendi.`);
    }
  };

  const handleDeselectAllMatched = () => {
    const idsToRemove = new Set(filteredStudentsForBulk.map((s) => s.id));
    setSelectedBulkStudentIds((prev) => prev.filter((id) => !idsToRemove.has(id)));
    if (onShowNotification) {
      onShowNotification('Aramadaki öğrenciler gönderim listesinden çıkarıldı.');
    }
  };

  // Handle filter changes and update selection automatically
  const handleBulkGradeFilterChange = (grade: string) => {
    setBulkGradeFilter(grade);
    const nextList = students.filter((s) => {
      if (grade !== 'all' && s.grade !== grade) return false;
      if (bulkEnsembleFilter !== 'all' && !s.assignedEnsembleIds?.includes(bulkEnsembleFilter)) {
        return false;
      }
      return true;
    });
    setSelectedBulkStudentIds(nextList.map((s) => s.id));
  };

  const handleBulkEnsembleFilterChange = (ensembleId: string) => {
    setBulkEnsembleFilter(ensembleId);
    const nextList = students.filter((s) => {
      if (bulkGradeFilter !== 'all' && s.grade !== bulkGradeFilter) return false;
      if (ensembleId !== 'all' && !s.assignedEnsembleIds?.includes(ensembleId)) {
        return false;
      }
      return true;
    });
    setSelectedBulkStudentIds(nextList.map((s) => s.id));
  };

  const handleToggleBulkStudent = (studentId: string) => {
    setSelectedBulkStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  // Logo upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        const dataUrl = uploadEvent.target.result as string;
        setLogoUrl(dataUrl);
        saveActiveSchoolLogo(dataUrl);
        if (onShowNotification) onShowNotification('Okul logosu güncellendi ve tüm çıktılara kaydedildi.');
      }
    };
    reader.readAsDataURL(file);
  };

  // Build Personalized Text
  const buildPersonalizedBody = (student?: Student) => {
    const s = student || currentStudent;
    if (!s) return letterBody;

    let parentGreeting = 'Sayın Velimiz';
    if (targetParent === 'mother' && s.parentInfo?.motherName) {
      parentGreeting = `Sayın ${s.parentInfo.motherName}`;
    } else if (targetParent === 'father' && s.parentInfo?.fatherName) {
      parentGreeting = `Sayın ${s.parentInfo.fatherName}`;
    } else if (s.parentInfo?.motherName && s.parentInfo?.fatherName) {
      parentGreeting = `Sayın ${s.parentInfo.motherName} ve ${s.parentInfo.fatherName}`;
    }

    const safeReplace = (src: string, target: string, val: string) => {
      if (!src) return '';
      return src.split(target).join(val ?? '');
    };

    let text = letterBody;
    text = safeReplace(text, '{ogrenci_adi}', s.fullName || '');
    text = safeReplace(text, '{veli_adi}', parentGreeting);
    text = safeReplace(text, '{sinif}', s.grade || '');
    text = safeReplace(text, '{enstruman}', s.instrumentInfo?.instrumentName || 'Müzik');
    text = safeReplace(text, '{ogretmen_adi}', teacherName || '');
    text = safeReplace(text, '{okul_adi}', schoolName || '');
    text = safeReplace(text, '{zumre_adi}', departmentName || '');
    text = safeReplace(text, '{tarih}', letterDate || '');

    return text;
  };

  // Build Complete WhatsApp Message
  const buildWhatsAppMessage = (student?: Student) => {
    const s = student || currentStudent;
    const studentName = s ? s.fullName : 'Öğrencimiz';

    const pBody = buildPersonalizedBody(s);

    const lines = [
      `📜 *${schoolName.toUpperCase()}*`,
      departmentName ? `🏛️ *${departmentName}*` : null,
      `━━━━━━━━━━━━━━━━━━━━`,
      `📌 *${letterTitle.toUpperCase()}*`,
      `📅 *Tarih:* ${letterDate}`,
      `👤 *Öğrenci:* ${studentName} (${s?.grade || ''})`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `Sevgili ${studentName},`,
      ``,
      pBody,
      ``,
      `━━━━━━━━━━━━━━━━━━━━`,
      `📎 *Resmi Belge:* Öğrencimiz için hazırlanan A4 resmi antetli bilgilendirme mektubu PDF olarak düzenlenmiştir.`,
      `✍️ *İlgili Öğretmen:* ${teacherName}`,
      `🎵 *Unvan:* ${teacherTitle}`,
      `🏫 *Kurum:* ${schoolName}`
    ].filter(Boolean);

    return lines.join('\n');
  };

  // Load school logo asynchronously once
  const loadLogoAsync = async (): Promise<HTMLImageElement | null> => {
    if (!logoUrl) return null;
    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        if (!logoUrl.startsWith('data:')) {
          image.crossOrigin = 'anonymous';
        }
        image.onload = () => resolve(image);
        image.onerror = (e) => reject(e);
        image.src = logoUrl;
      });
    } catch {
      return null;
    }
  };

  // Draw Single Page Official Letterhead on doc
  const drawLetterPageOnDoc = (
    doc: jsPDF,
    s: Student | undefined,
    loadedLogoImg: HTMLImageElement | null,
    pageNum: number = 1,
    totalPages: number = 1
  ) => {
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 18;
    const printableWidth = pageWidth - margin * 2;

    // 1. Official Border
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.2);
    doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

    // 2. Header Box & Logo
    const headerY = 18;

    if (loadedLogoImg) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = loadedLogoImg.naturalWidth || 200;
        canvas.height = loadedLogoImg.naturalHeight || 200;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(loadedLogoImg, 0, 0);
          const pngUrl = canvas.toDataURL('image/png');
          doc.addImage(pngUrl, 'PNG', margin, headerY, 20, 20);
        } else {
          doc.addImage(loadedLogoImg, 'PNG', margin, headerY, 20, 20);
        }
      } catch {
        doc.setFillColor(79, 70, 229);
        doc.circle(margin + 10, headerY + 10, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.text('MEB', margin + 6, headerY + 12);
      }
    } else {
      doc.setFillColor(79, 70, 229);
      doc.circle(margin + 10, headerY + 10, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.text('MEB', margin + 6, headerY + 12);
    }

    // School & Department Text
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(trToEn(schoolName.toUpperCase()), margin + 26, headerY + 6);

    if (departmentName) {
      doc.setFontSize(9.5);
      doc.setTextColor(79, 70, 229);
      doc.text(trToEn(departmentName), margin + 26, headerY + 12);
    }

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(trToEn(`Tarih: ${letterDate}  |  Sayi / Ref: MZ-${new Date().getFullYear()}`), margin + 26, headerY + 18);

    // Decorative divider
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.8);
    doc.line(margin, headerY + 24, pageWidth - margin, headerY + 24);

    // 3. Subject Banner
    let contentY = headerY + 32;
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, contentY, printableWidth, 12, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, contentY, printableWidth, 12, 'S');

    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(trToEn(`KONU: ${letterTitle}`), margin + 4, contentY + 7.5);

    // 4. Recipient Line
    contentY += 20;
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    const recipientHeading = `Sevgili ${s ? s.fullName : 'Ogrencimiz'},`;
    doc.text(trToEn(recipientHeading), margin, contentY);

    // 5. Letter Body
    contentY += 10;
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);

    const pBody = buildPersonalizedBody(s);
    const splitText = doc.splitTextToSize(trToEn(pBody), printableWidth);
    doc.text(splitText, margin, contentY, {
      lineHeightFactor: 1.4
    });

    // 6. Signature Area (Resmi İmza & Onay Bölümü)
    const signY = pageHeight - 48;

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(trToEn(teacherName), margin + 6, signY);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(trToEn(teacherTitle || 'Muzik Zumre Ogretmeni'), margin + 6, signY + 5);
    doc.text('Imza: .......................................', margin + 6, signY + 11);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(trToEn(schoolName), pageWidth - margin - 65, signY);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Okul Mudurlugu / Zumre Onayi', pageWidth - margin - 65, signY + 5);
    doc.text('Kase / Muhur: ......................', pageWidth - margin - 65, signY + 11);

    // Footer line
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(trToEn(schoolName), margin, pageHeight - 12);
    doc.text(trToEn(`Sayfa ${pageNum} / ${totalPages}`), pageWidth - margin - 18, pageHeight - 12);
  };

  // Generate Official PDF Letterhead (Individual)
  const handleGeneratePdf = async (student?: Student, autoSave: boolean = true) => {
    setIsGeneratingPdf(true);
    try {
      const s = student || currentStudent;
      const studentName = s ? s.fullName : 'Ogrenci';
      const safeStudentName = trToEn(studentName).replace(/[^a-z0-9]/gi, '_');
      const fileName = `Veli_Bilgilendirme_Mektubu_${safeStudentName}.pdf`;

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const loadedLogoImg = await loadLogoAsync();
      drawLetterPageOnDoc(doc, s, loadedLogoImg, 1, 1);
      if (s) setPreparedPdfStudentId(s.id);

      if (autoSave) {
        doc.save(fileName);
        if (onShowNotification) {
          onShowNotification(`"${fileName}" resmi PDF mektubu indirildi.`);
        }
      }
      return { fileName, doc };
    } catch (err) {
      console.warn('PDF export error:', err);
      return null;
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Generate Bulk Official PDF (All Selected Students, Multi-Page Booklet)
  const handleGenerateBulkPdf = async () => {
    const targetStudents = students.filter((s) => selectedBulkStudentIds.includes(s.id));
    if (targetStudents.length === 0) {
      if (onShowNotification) onShowNotification('Lütfen en az bir öğrenci seçiniz.');
      return null;
    }

    setIsGeneratingPdf(true);
    try {
      const loadedLogoImg = await loadLogoAsync();
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      targetStudents.forEach((student, index) => {
        if (index > 0) doc.addPage();
        drawLetterPageOnDoc(doc, student, loadedLogoImg, index + 1, targetStudents.length);
      });

      const fileName = `Toplu_Resmi_Veli_Mektuplari_${targetStudents.length}_Ogrenci.pdf`;
      doc.save(fileName);
      if (onShowNotification) {
        onShowNotification(`${targetStudents.length} öğrencinin resmi antetli mektup PDF'i başarıyla indirildi.`);
      }
      return { fileName, doc };
    } catch (err) {
      console.warn('Bulk PDF export error:', err);
      return null;
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Open Real-Time PDF Preview Modal (Resmi Antetli A4 Belgeyi Ekranda İnceleme Masası)
  const handleOpenPdfPreview = async (student?: Student, isBulk: boolean = false) => {
    setIsGeneratingPdf(true);
    try {
      const loadedLogoImg = await loadLogoAsync();
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      let fileName = '';
      let targetStudent: Student | null = null;
      let targetBulkStudents: Student[] = [];

      if (isBulk) {
        targetBulkStudents = students.filter((s) => selectedBulkStudentIds.includes(s.id));
        if (targetBulkStudents.length === 0) {
          if (onShowNotification) onShowNotification('Lütfen en az bir öğrenci seçiniz.');
          return;
        }
        targetBulkStudents.forEach((st, idx) => {
          if (idx > 0) doc.addPage();
          drawLetterPageOnDoc(doc, st, loadedLogoImg, idx + 1, targetBulkStudents.length);
        });
        fileName = `Toplu_Resmi_Veli_Mektuplari_${targetBulkStudents.length}_Ogrenci.pdf`;
      } else {
        const s = student || currentStudent;
        if (!s) return;
        targetStudent = s;
        drawLetterPageOnDoc(doc, s, loadedLogoImg, 1, 1);
        const safeStudentName = trToEn(s.fullName).replace(/[^a-z0-9]/gi, '_');
        fileName = `Veli_Bilgilendirme_Mektubu_${safeStudentName}.pdf`;
        setPreparedPdfStudentId(s.id);
      }

      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);

      setPdfPreviewModal({
        isOpen: true,
        blobUrl,
        doc,
        fileName,
        student: targetStudent,
        isBulk,
        bulkStudents: targetBulkStudents
      });

      if (onShowNotification) {
        onShowNotification('Resmi antetli PDF önizlemesi hazırlandı. Belgeyi inceleyip tek tıkla veliye iletebilirsiniz.');
      }
    } catch (err) {
      console.warn('PDF Preview generation error:', err);
      if (onShowNotification) onShowNotification('PDF önizlemesi hazırlanırken bir hata oluştu.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Helper to extract student's target parent phone
  const getStudentTargetPhone = (s: Student) => {
    let phone = '';
    if (targetParent === 'mother') phone = s.parentInfo?.motherPhone || '';
    else if (targetParent === 'father') phone = s.parentInfo?.fatherPhone || '';
    else if (targetParent === 'student') phone = s.studentPhone || '';
    else phone = s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone || s.studentPhone || '';
    return phone;
  };

  // Helper to build WhatsApp URL compatible with mobile & desktop
  const buildWhatsAppUrl = (phone: string, messageText: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const formattedPhone = cleanPhone.startsWith('90')
      ? cleanPhone
      : cleanPhone.startsWith('0')
      ? `9${cleanPhone}`
      : cleanPhone.length === 10
      ? `90${cleanPhone}`
      : cleanPhone;

    return formattedPhone
      ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(messageText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;
  };

  // Send WhatsApp (Individual): First converts to official PDF and opens preview with send action
  const handleSendWhatsApp = async (student?: Student) => {
    const s = student || currentStudent;
    if (!s) return;
    await handleOpenPdfPreview(s);
  };

  // Single dispatch from bulk queue
  const handleDispatchSingleWhatsApp = (student: Student) => {
    const phone = getStudentTargetPhone(student);
    const messageText = buildWhatsAppMessage(student);
    try {
      navigator.clipboard.writeText(messageText);
    } catch {}

    const waUrl = buildWhatsAppUrl(phone, messageText);
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    // Mark as sent
    setSentStudentIds((prev) => Array.from(new Set([...prev, student.id])));
  };

  // Start Bulk WhatsApp Flow: First converts & downloads official PDF, then opens WhatsApp Dispatcher Console
  const handleStartBulkWhatsAppFlow = async () => {
    const targetStudents = students.filter((s) => selectedBulkStudentIds.includes(s.id));
    if (targetStudents.length === 0) {
      if (onShowNotification) onShowNotification('Lütfen toplu mektup göndermek için en az bir öğrenci seçiniz.');
      return;
    }

    if (onShowNotification) {
      onShowNotification(`${targetStudents.length} veli mektubu için resmi antetli PDF oluşturuluyor...`);
    }

    // 1. Önce Resmi PDF'e çevir ve hazırla
    await handleGenerateBulkPdf();

    // 2. WhatsApp Konsolunu aç ve ilk öğrenciye konumlan
    setBulkDispatchIndex(0);
    setShowBulkWhatsAppModal(true);
  };

  // Dispatch next student in bulk queue
  const handleOpenNextInQueue = () => {
    const targetStudents = students.filter((s) => selectedBulkStudentIds.includes(s.id));
    if (bulkDispatchIndex >= targetStudents.length) return;
    const currentStudentInQueue = targetStudents[bulkDispatchIndex];
    handleDispatchSingleWhatsApp(currentStudentInQueue);
    if (bulkDispatchIndex + 1 < targetStudents.length) {
      setBulkDispatchIndex((prev) => prev + 1);
    }
  };

  // Copy all bulk WhatsApp messages and numbers
  const handleCopyAllBulkMessages = () => {
    const targetStudents = students.filter((s) => selectedBulkStudentIds.includes(s.id));
    if (targetStudents.length === 0) return;
    const lines = targetStudents.map((s, idx) => {
      const phone = getStudentTargetPhone(s);
      return `[${idx + 1}] ${s.fullName} (${s.grade} - No: ${s.studentNumber})\nVeli: ${s.parentInfo?.motherName || s.parentInfo?.fatherName || '-'} | Tel: ${phone || 'Yok'}\n${buildWhatsAppMessage(s)}\n────────────────────────────────────────\n`;
    });
    try {
      navigator.clipboard.writeText(lines.join('\n'));
      if (onShowNotification) {
        onShowNotification(`${targetStudents.length} velinin WhatsApp mesaj ve telefon listesi panoya kopyalandı.`);
      }
    } catch {}
  };

  // Send Email (Individual) with PDF auto-download
  const handleSendEmail = async (student?: Student) => {
    const s = student || currentStudent;
    if (!s) return;

    // Convert & download the official PDF first so it can be attached to the email
    const pdfRes = await handleGeneratePdf(s);

    let email = '';
    if (targetParent === 'mother') email = s.parentInfo?.motherEmail || '';
    else if (targetParent === 'father') email = s.parentInfo?.fatherEmail || '';
    else if (targetParent === 'student') email = s.studentEmail || '';
    else email = s.parentInfo?.motherEmail || s.parentInfo?.fatherEmail || s.studentEmail || '';

    const subject = encodeURIComponent(`[${schoolName}] ${letterTitle}`);
    const body = encodeURIComponent(
      `Sevgili ${s.fullName},\n\n` +
      buildPersonalizedBody(s) +
      `\n\n📌 Ekte resmi antetli PDF bilgilendirme mektubu yer almaktadır (${pdfRes?.fileName || 'Mektup.pdf'}).\n\nSaygılarımızla,\n${teacherName}\n${teacherTitle}\n${schoolName} - ${departmentName}`
    );

    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;

    if (onShowNotification && pdfRes?.fileName) {
      onShowNotification(`"${pdfRes.fileName}" mektubu indirildi. Mail programınızda bu dosyayı ek olarak ekleyebilirsiniz.`);
    }
  };

  // Bulk Email Send
  const handleBulkEmailSend = () => {
    const selected = students.filter((s) => selectedBulkStudentIds.includes(s.id));
    const emails: string[] = [];

    selected.forEach((s) => {
      if (s.parentInfo?.motherEmail) emails.push(s.parentInfo.motherEmail);
      if (s.parentInfo?.fatherEmail) emails.push(s.parentInfo.fatherEmail);
      if (s.studentEmail) emails.push(s.studentEmail);
    });

    const uniqueEmails = Array.from(new Set(emails));
    const subject = encodeURIComponent(`[${schoolName}] ${letterTitle}`);
    const body = encodeURIComponent(
      `Değerli Öğrencilerimiz ve Sayın Velilerimiz,\n\n` +
      letterBody +
      `\n\nSaygılarımızla,\n${teacherName}\n${teacherTitle}\n${schoolName} - ${departmentName}`
    );

    const bccQuery = uniqueEmails.length > 0 ? `?bcc=${encodeURIComponent(uniqueEmails.join(','))}&` : '?';
    window.location.href = `mailto:${bccQuery}subject=${subject}&body=${body}`;
  };

  // Copy Text
  const handleCopyText = () => {
    const msg = buildWhatsAppMessage();
    navigator.clipboard.writeText(msg);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && backdropMouseDownRef.current) {
          onClose();
        }
      }}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-400/30 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">
                  Velilere Bilgilendirme Mektubu & Resmi Duyuru Hub'ı
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  Antetli & Logolu PDF Destekli
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                Başlık, öğretmen ismi ve logo ekleyerek velilere WhatsApp ve Mail ile bireysel veya toplu gönderin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector: Bireysel vs Toplu */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="inline-flex p-1 bg-slate-200/80 rounded-2xl">
            <button
              type="button"
              onClick={() => setSendMode('bireysel')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                sendMode === 'bireysel'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Bireysel Veli Mektubu</span>
            </button>
            <button
              type="button"
              onClick={() => setSendMode('toplu')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                sendMode === 'toplu'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Toplu Mektup Gönderimi ({students.length} Öğrenci)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleGeneratePdf()}
              disabled={isGeneratingPdf}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'PDF Üretiliyor...' : 'Resmi Antetli PDF İndir'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedSuccess ? '✓ Kopyalandı' : 'Metni Kopyala'}</span>
            </button>
          </div>
        </div>

        {/* Modal Main Grid */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Editor & Options (7 cols) */}
          <div className="lg:col-span-7 border-r border-slate-200 overflow-y-auto p-5 sm:p-6 space-y-4">
            {/* Mektup Şablonları & Kayıtlı Mektuplarım */}
            <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 bg-slate-200/80 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveTemplateTab('presets')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTemplateTab === 'presets'
                        ? 'bg-white text-indigo-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Hazır Şablonlar ({PRESET_TEMPLATES.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTemplateTab('saved')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTemplateTab === 'saved'
                        ? 'bg-white text-indigo-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Kayıtlı Mektuplarım ({savedLetters.length})</span>
                  </button>
                </div>

                {/* Mektubu Kaydet Butonu */}
                <button
                  type="button"
                  onClick={() => {
                    setCustomSaveTitle(letterTitle);
                    setIsSavingLetter(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  title="Yazdığınız bu mektubu daha sonra yeniden göndermek üzere kaydedin"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Mektubu Kaydet</span>
                </button>
              </div>

              {/* Inline Save Form */}
              {isSavingLetter && (
                <div className="bg-white p-3 rounded-xl border border-emerald-300 shadow-xs space-y-2 mt-2 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Save className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Bu Mektubu Şablon Olarak Kaydet:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSavingLetter(false)}
                      className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={customSaveTitle}
                      onChange={(e) => setCustomSaveTitle(e.target.value)}
                      placeholder="Mektup başlığı / şablon adı..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveLetterDraft(customSaveTitle)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors shadow-2xs shrink-0"
                    >
                      Kaydet
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSavingLetter(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Vazgeç
                    </button>
                  </div>
                </div>
              )}

              {/* Tab İçeriği: Hazır Şablonlar vs Kayıtlı Mektuplar */}
              {activeTemplateTab === 'presets' ? (
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {PRESET_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.key}
                      type="button"
                      onClick={() => {
                        setLetterTitle(tmpl.title);
                        setLetterBody(tmpl.body);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                        letterTitle === tmpl.title
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {tmpl.key === 'genel'
                        ? 'Dönem Başı Bilgilendirmesi'
                        : tmpl.key === 'konser'
                        ? 'Konser & Gösteri Daveti'
                        : 'Bireysel Etüt & Çalışma'}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  {savedLetters.length === 0 ? (
                    <div className="text-center py-4 text-xs text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                      Henüz kayıtlı bir mektup şablonunuz yok. Mektup yazıp yukarıdaki <strong>"Mektubu Kaydet"</strong> butonuna basarak kaydedebilir ve istediğiniz zaman tekrar gönderebilirsiniz.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                      {savedLetters.map((saved) => (
                        <div
                          key={saved.id}
                          onClick={() => handleLoadSavedLetter(saved)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            letterTitle === saved.title
                              ? 'bg-indigo-50/80 border-indigo-300 shadow-2xs'
                              : 'bg-white border-slate-200 hover:border-indigo-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-xs text-slate-900 truncate block">
                              {saved.title}
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5 block">
                              Kayıt Tarihi: {saved.createdAt}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLoadSavedLetter(saved);
                              }}
                              className="px-2 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[10px] font-bold cursor-pointer transition-colors"
                              title="Bu mektubu düzenleyiciye yükle"
                            >
                              Yükle
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSavedLetter(saved.id, e)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer transition-colors"
                              title="Kayıtlı Mektubu Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mektup Başlığı */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                <span>Mektup Başlığı *</span>
              </label>
              <input
                type="text"
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="Örn: 2026-2027 Müzik Eğitimi & Etüt Bilgilendirme Mektubu"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
              />
            </div>

            {/* Öğretmen İsmi, Unvan & Logo Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">İlgili Öğretmen İsmi *</label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTeacherName(val);
                    try { localStorage.setItem('parent_letter_teacher_name', val); } catch {}
                  }}
                  placeholder="Örn: Deniz Yılmaz"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Öğretmen Unvanı / Branş</label>
                <input
                  type="text"
                  value={teacherTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTeacherTitle(val);
                    try { localStorage.setItem('parent_letter_teacher_title', val); } catch {}
                  }}
                  placeholder="Örn: Müzik Eğitmeni & Keman Zümresi"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Okul Adı *</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSchoolName(val);
                    try { localStorage.setItem('parent_letter_school_name', val); } catch {}
                  }}
                  placeholder="Örn: Özel Ortaokulu"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Zümre / Bölüm Adı *</label>
                <input
                  type="text"
                  value={departmentName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDepartmentName(val);
                    try { localStorage.setItem('parent_letter_department_name', val); } catch {}
                  }}
                  placeholder="Örn: Müzik ve Sahne Sanatları Zümre Başkanlığı"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] font-bold text-slate-700">Mektup Tarihi</label>
                <input
                  type="date"
                  value={letterDate}
                  onChange={(e) => setLetterDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Logo Upload & Preview */}
              <div className="sm:col-span-2 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <img
                    src={logoUrl}
                    alt="Kurum Logosu"
                    className="w-9 h-9 rounded-xl object-contain border border-slate-200 bg-white p-1"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Okul / Kurum Logosu</span>
                    <span className="text-[10px] text-slate-400">PDF antetinde ve resmi evrakta yer alır</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-indigo-700 border border-indigo-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Logo Yükle</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {logoUrl !== DEFAULT_SCHOOL_LOGO && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl(DEFAULT_SCHOOL_LOGO)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                      title="Varsayılan Logoya Dön"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Mektup Metni */}
            <div className="space-y-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold text-slate-700">Mektup Metni (İçerik) *</label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 hidden sm:inline">
                    Dinamik: &#123;ogrenci_adi&#125;, &#123;veli_adi&#125;, &#123;sinif&#125;, &#123;enstruman&#125;
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomSaveTitle(letterTitle);
                      setIsSavingLetter(true);
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded-lg border border-emerald-200 transition-colors shadow-2xs"
                    title="Bu mektubu daha sonra yeniden kullanmak için kaydet"
                  >
                    <Save className="w-3 h-3 text-emerald-600" />
                    <span>Mektubu Kaydet</span>
                  </button>
                </div>
              </div>
              <textarea
                rows={7}
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                placeholder="Velilere iletmek istediğiniz metni buraya yazınız..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 leading-relaxed focus:border-indigo-500 outline-none"
              />
            </div>

            {/* Recipient Selector (Bireysel vs Toplu) */}
            {sendMode === 'bireysel' ? (
              <div className="space-y-3 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Mektup Gönderilecek Öğrenci & Velisi:</span>
                  </label>
                  <span className="text-[11px] text-indigo-600 font-semibold">
                    {filteredStudentsForSearch.length} öğrenci listeleniyor
                  </span>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Öğrenci adı, soyadı, okul numarası veya sınıf ara..."
                    value={searchStudentQuery}
                    onChange={(e) => setSearchStudentQuery(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none shadow-2xs"
                  />
                  {searchStudentQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchStudentQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
                      title="Aramayı Temizle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Interactive Clickable Student List (Üstüne Tıklayarak Doğrudan Seçim) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-bold">Öğrenciyi Listeden Seçin (Üzerine Tıklayınız):</span>
                    {searchStudentQuery && (
                      <span className="text-indigo-700 font-bold">"{searchStudentQuery}" için {filteredStudentsForSearch.length} sonuç</span>
                    )}
                  </div>

                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-indigo-200 bg-white shadow-2xs">
                    {filteredStudentsForSearch.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 space-y-1">
                        <p>"{searchStudentQuery}" aramasına uygun öğrenci bulunamadı.</p>
                        <button
                          type="button"
                          onClick={() => setSearchStudentQuery('')}
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Aramayı Temizle ve Tüm Öğrencileri Göster
                        </button>
                      </div>
                    ) : (
                      filteredStudentsForSearch.map((s) => {
                        const isSelected = s.id === selectedStudentId;
                        const parentPhone = s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone || s.studentPhone;

                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              setSelectedStudentId(s.id);
                              if (onShowNotification) {
                                onShowNotification(`${s.fullName} seçildi.`);
                              }
                            }}
                            className={`px-3 py-2 flex items-center justify-between gap-2.5 text-xs transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-100/90 border-l-4 border-indigo-600 font-medium'
                                : 'hover:bg-slate-50 opacity-80 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={s.photoUrl}
                                alt={s.fullName}
                                className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`truncate ${isSelected ? 'font-black text-indigo-950 text-xs' : 'text-slate-800'}`}>
                                    {s.fullName}
                                  </span>
                                  <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-[10px] font-bold text-indigo-900">
                                    No: {s.studentNumber || '-'}
                                  </span>
                                  <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                                    {s.grade}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-500 truncate flex items-center gap-2 mt-0.5">
                                  {s.instrumentInfo?.instrumentName && (
                                    <span className="text-purple-700 font-semibold">🎻 {s.instrumentInfo.instrumentName}</span>
                                  )}
                                  <span>Veli: {s.parentInfo?.motherName || s.parentInfo?.fatherName || '-'}</span>
                                  {parentPhone && <span>• Tel: {parentPhone}</span>}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center gap-1.5">
                              {isSelected ? (
                                <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10.5px] font-bold flex items-center gap-1 shadow-2xs">
                                  <Check className="w-3 h-3" />
                                  <span>Seçildi</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedStudentId(s.id);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 text-[10px] font-bold transition-colors cursor-pointer border border-slate-200"
                                >
                                  Seç
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Parent Contact Info Banner & PDF-First Workflow */}
                {currentStudent && (
                  <div className="pt-2.5 border-t border-indigo-200/60 space-y-2">
                    {/* Adım 1: PDF Hazırlama & Önizleme */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-indigo-200 shadow-2xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                          1
                        </span>
                        <div>
                          <span className="font-bold text-slate-900 text-xs block">
                            Resmi Antetli PDF Belgesi
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {preparedPdfStudentId === currentStudent.id
                              ? '✅ Resmi antetli PDF hazırlandı ve onaylandı'
                              : 'Veliye göndermeden önce mektubu resmi antetli PDF olarak oluşturup inceleyin'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenPdfPreview(currentStudent, false)}
                        disabled={isGeneratingPdf}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>
                          {preparedPdfStudentId === currentStudent.id
                            ? 'Resmi PDF Önizle & İndir'
                            : 'Önce Resmi PDF Önizle & Onayla'}
                        </span>
                      </button>
                    </div>

                    {/* Adım 2: Velilere İletişim & Gönderim */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                          2
                        </span>
                        <img
                          src={currentStudent.photoUrl}
                          alt={currentStudent.fullName}
                          className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 block truncate">
                            {currentStudent.fullName} ({currentStudent.grade})
                          </span>
                          <span className="text-[11px] text-slate-500 truncate block">
                            Veli: {currentStudent.parentInfo?.motherName || currentStudent.parentInfo?.fatherName || 'Kayıtlı Veli'} •{' '}
                            {currentStudent.parentInfo?.motherPhone || currentStudent.parentInfo?.fatherPhone || 'Tel yok'}
                          </span>
                        </div>
                      </div>

                      {/* Channel Buttons */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSendWhatsApp(currentStudent)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                          title="Önce resmi PDF belgesini indirir ve WhatsApp sohbetine eklemenizi sağlar"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>PDF ile WhatsApp Gönder</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendEmail(currentStudent)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Mail</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* TOPLU GÖNDERİM SEÇENEKLERİ */
              <div className="space-y-3 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold text-indigo-950">
                    Toplu Gönderim Kapsamı ({selectedBulkStudentIds.length} / {students.length} Seçili)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBulkStudentIds(students.map((s) => s.id))}
                      className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                    >
                      Tümünü Seç
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedBulkStudentIds([])}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      Kaldır
                    </button>
                  </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Sınıf Filtresi</label>
                    <select
                      value={bulkGradeFilter}
                      onChange={(e) => handleBulkGradeFilterChange(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-indigo-500 outline-none"
                    >
                      <option value="all">Tüm Sınıflar</option>
                      {Array.from(new Set(students.map((s) => s.grade))).sort().map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Kulüp / Topluluk</label>
                    <select
                      value={bulkEnsembleFilter}
                      onChange={(e) => handleBulkEnsembleFilterChange(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-indigo-500 outline-none"
                    >
                      <option value="all">Tüm Kulüpler</option>
                      {ensembles.map((ens) => (
                        <option key={ens.id} value={ens.id}>{ens.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Öğrenci Arama (Ad, Soyad veya Okul Numarası ile Arama ve Seçim) */}
                <div className="space-y-1.5 pt-1 border-t border-indigo-200/50">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Öğrenci Adı, Soyadı veya Okul No ile Ara & Seç:</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={searchAcrossAllStudents}
                          onChange={(e) => setSearchAcrossAllStudents(e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-0 cursor-pointer"
                        />
                        <span>Tüm Okulda Ara</span>
                      </label>
                      {bulkStudentSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setBulkStudentSearchQuery('')}
                          className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Örn: 1042 veya Deniz Yılmaz veya 5-A..."
                      value={bulkStudentSearchQuery}
                      onChange={(e) => setBulkStudentSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-9 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none shadow-2xs"
                    />
                    {bulkStudentSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setBulkStudentSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
                        title="Aramayı Temizle"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {bulkStudentSearchQuery.trim() && (
                    <div className="flex items-center justify-between text-[11px] bg-indigo-100/70 px-2.5 py-1.5 rounded-lg border border-indigo-200 gap-2 flex-wrap">
                      <span className="font-bold text-indigo-950">
                        "{bulkStudentSearchQuery}" için <strong>{filteredStudentsForBulk.length}</strong> öğrenci bulundu
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleSelectAllMatched}
                          className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition-colors cursor-pointer shadow-2xs"
                        >
                          + Bulunanları Listeye Ekle
                        </button>
                        <button
                          type="button"
                          onClick={handleDeselectAllMatched}
                          className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-semibold transition-colors cursor-pointer border border-slate-200"
                        >
                          Listeden Kaldır
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Filtered Students List - See who is receiving */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Filtrelenen Gönderim Listesi ({filteredStudentsForBulk.length} Öğrenci)</span>
                    </span>
                    <span className="text-[10px] text-indigo-700 font-semibold">
                      {filteredStudentsForBulk.filter((s) => selectedBulkStudentIds.includes(s.id)).length} seçili
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-2xs">
                    {filteredStudentsForBulk.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        Seçilen filtrelere uygun öğrenci bulunamadı.
                      </div>
                    ) : (
                      filteredStudentsForBulk.map((student) => {
                        const isSelected = selectedBulkStudentIds.includes(student.id);
                        const parentPhone = student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || student.studentPhone;
                        const parentEmail = student.parentInfo?.motherEmail || student.parentInfo?.fatherEmail || student.studentEmail;

                        return (
                          <div
                            key={student.id}
                            onClick={() => handleToggleBulkStudent(student.id)}
                            className={`px-3 py-2 flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer hover:bg-slate-50 ${
                              isSelected ? 'bg-indigo-50/80 font-medium' : 'opacity-70 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}} // handled by parent onClick
                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer pointer-events-none"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-slate-900 truncate">
                                    {student.fullName}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-[10px] font-bold text-indigo-900">
                                    No: {student.studentNumber || '-'}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                                    {student.grade}
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-500 truncate flex items-center gap-2 mt-0.5">
                                  {student.instrumentInfo?.instrumentName && (
                                    <span className="text-purple-700 font-semibold">🎻 {student.instrumentInfo.instrumentName}</span>
                                  )}
                                  <span>Veli: {student.parentInfo?.motherName || student.parentInfo?.fatherName || '-'}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                              {parentPhone ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSendWhatsApp(student);
                                  }}
                                  title={`${student.fullName} velisine WhatsApp aç`}
                                  className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 font-bold transition-colors flex items-center gap-1 cursor-pointer border border-emerald-200 shadow-2xs"
                                >
                                  <Send className="w-2.5 h-2.5" />
                                  <span>WhatsApp</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded text-[9.5px]">
                                  Tel Yok
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleGeneratePdf(student);
                                }}
                                title="Bu öğrencinin A4 antetli PDF mektubunu indir"
                                className="p-1 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-600 transition-colors cursor-pointer border border-slate-200"
                              >
                                <Download className="w-3 h-3" />
                              </button>

                              {isSelected ? (
                                <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-bold flex items-center gap-1 shadow-2xs">
                                  <Check className="w-3 h-3" />
                                  <span>Seçildi</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleBulkStudent(student.id);
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-800 font-bold border border-slate-200 cursor-pointer"
                                >
                                  + Ekle
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="pt-3 border-t border-indigo-200/60 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-700 flex-wrap gap-2">
                    <span className="font-semibold">
                      Seçilen <strong className="text-indigo-900 text-sm font-black">{selectedBulkStudentIds.length}</strong> veliye resmi mektup gönderin:
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Önce A4 antetli PDF oluşturulur, ardından WhatsApp'a iletilir.
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={selectedBulkStudentIds.length === 0 || isGeneratingPdf}
                      onClick={() => handleOpenPdfPreview(undefined, true)}
                      className="py-2.5 px-3.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      title="Seçili tüm öğrencilerin antetli mektuplarını ekranda önizleyin ve onaylayın"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Önce Toplu PDF Önizle</span>
                    </button>

                    <button
                      type="button"
                      disabled={selectedBulkStudentIds.length === 0 || isGeneratingPdf}
                      onClick={handleStartBulkWhatsAppFlow}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm hover:shadow-md"
                    >
                      <Send className="w-4 h-4" />
                      <span>Tek Tuşla Toplu WhatsApp Gönder (PDF'e Çevirerek)</span>
                    </button>

                    <button
                      type="button"
                      disabled={selectedBulkStudentIds.length === 0 || isGeneratingPdf}
                      onClick={handleGenerateBulkPdf}
                      className="py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      title="Seçili öğrencilerin antetli mektuplarını tek bir PDF dosyası olarak indir"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Toplu PDF İndir</span>
                    </button>

                    <button
                      type="button"
                      disabled={selectedBulkStudentIds.length === 0}
                      onClick={handleBulkEmailSend}
                      className="py-2.5 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Toplu Mail (BCC)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Official Letterhead Preview (5 cols) */}
          <div className="lg:col-span-5 bg-slate-100/80 p-5 sm:p-6 overflow-y-auto flex flex-col items-center justify-start">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 self-start flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Canlı Resmi Antetli Mektup Önizlemesi (A4)</span>
            </span>

            {/* Paper Container */}
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4 text-xs font-serif leading-relaxed text-slate-800">
              {/* Top Banner with Logo */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-indigo-900 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={logoUrl}
                    alt="Logo"
                    className="w-10 h-10 object-contain rounded-lg border border-slate-100 bg-white"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-black uppercase text-slate-900 tracking-tight leading-tight truncate">
                      {schoolName}
                    </h4>
                    <p className="text-[10px] text-indigo-700 font-sans font-bold truncate">
                      {departmentName}
                    </p>
                  </div>
                </div>

                <div className="text-right text-[10px] text-slate-500 font-sans shrink-0">
                  <p>Tarih: {letterDate}</p>
                </div>
              </div>

              {/* Subject Title */}
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 font-sans">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">Konu:</span>
                <span className="font-extrabold text-xs text-slate-900 block leading-snug">
                  {letterTitle}
                </span>
              </div>

              {/* Salutation: Only student's name as requested */}
              <div className="font-sans font-bold text-xs text-slate-900">
                Sevgili {currentStudent?.fullName || 'Öğrencimiz'},
              </div>

              {/* Body */}
              <div className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-wrap">
                {buildPersonalizedBody(currentStudent)}
              </div>

              {/* Signature Area: Clean official styling without stamp circle */}
              <div className="pt-4 border-t border-slate-200 font-sans flex items-end justify-end text-[11px]">
                <div className="text-right space-y-0.5">
                  <p className="font-bold text-slate-900">{teacherName}</p>
                  <p className="text-[10px] text-slate-500">{teacherTitle}</p>
                  <p className="text-[9.5px] text-indigo-700 font-semibold">{schoolName}</p>
                </div>
              </div>
            </div>

            {/* Quick Action Button below paper */}
            <div className="w-full max-w-md mt-4 flex items-center justify-between gap-2">
              {sendMode === 'bireysel' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleGeneratePdf()}
                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>PDF Olarak İndir</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSendWhatsApp()}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>WhatsApp Gönder (PDF İle)</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={selectedBulkStudentIds.length === 0 || isGeneratingPdf}
                    onClick={handleGenerateBulkPdf}
                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Toplu PDF İndir ({selectedBulkStudentIds.length})</span>
                  </button>

                  <button
                    type="button"
                    disabled={selectedBulkStudentIds.length === 0 || isGeneratingPdf}
                    onClick={handleStartBulkWhatsAppFlow}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Toplu WhatsApp Başlat ({selectedBulkStudentIds.length})</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toplu Veli WhatsApp Gönderim Masası (PDF Hazırlandıktan Sonra Açılan Sıralı Konsol) */}
      {showBulkWhatsAppModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="px-6 py-4 bg-linear-to-r from-emerald-700 via-emerald-800 to-teal-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-xs border border-white/20">
                  <Send className="w-5 h-5 text-emerald-200" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold flex items-center gap-2">
                    <span>Toplu Veli WhatsApp Gönderim Masası</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-100 text-[10px] font-bold border border-emerald-400/30">
                      PDF Hazırlandı
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-100/90 mt-0.5">
                    Seçilen {selectedBulkStudents.length} veli için antetli resmi mektup PDF'i oluşturuldu. Tek tıkla sırayla WhatsApp mesajlarını gönderebilirsiniz.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkWhatsAppModal(false)}
                className="p-2 rounded-xl text-emerald-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress Bar & Summary */}
            <div className="px-6 py-3 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-950">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Gönderim İlerlemesi: {sentStudentIds.length} / {selectedBulkStudents.length} Veli</span>
              </div>
              <div className="flex-1 max-w-xs h-2.5 rounded-full bg-emerald-200/60 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{
                    width: `${selectedBulkStudents.length > 0 ? (sentStudentIds.length / selectedBulkStudents.length) * 100 : 0}%`
                  }}
                />
              </div>
              <span className="text-[11px] font-bold text-emerald-700">
                %{selectedBulkStudents.length > 0 ? Math.round((sentStudentIds.length / selectedBulkStudents.length) * 100) : 0}
              </span>
            </div>

            {/* Next Student In Queue Action Box */}
            <div className="p-6 overflow-y-auto space-y-4">
              {bulkDispatchIndex < selectedBulkStudents.length ? (
                (() => {
                  const student = selectedBulkStudents[bulkDispatchIndex];
                  const phone = getStudentTargetPhone(student);
                  const isAlreadySent = sentStudentIds.includes(student.id);

                  return (
                    <div className="bg-linear-to-br from-indigo-50/80 via-white to-emerald-50/80 rounded-2xl border-2 border-emerald-500/30 p-5 shadow-xs space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white font-black text-[11px] shadow-2xs">
                          Sıradaki Veli: {bulkDispatchIndex + 1} / {selectedBulkStudents.length}
                        </span>
                        {isAlreadySent && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center gap-1">
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Daha önce açıldı</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <img
                          src={student.photoUrl}
                          alt={student.fullName}
                          className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-black text-slate-900 truncate">
                            {student.fullName}
                          </h4>
                          <div className="flex items-center gap-2 text-xs text-slate-600 mt-0.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 font-bold text-[10px]">
                              No: {student.studentNumber || '-'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                              {student.grade}
                            </span>
                            <span>Veli: <strong>{student.parentInfo?.motherName || student.parentInfo?.fatherName || '-'}</strong></span>
                            {phone ? (
                              <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                                <Phone className="w-3 h-3" />
                                {phone}
                              </span>
                            ) : (
                              <span className="text-rose-600 font-bold text-[10px] flex items-center gap-0.5">
                                <AlertCircle className="w-3 h-3" />
                                Telefon Kayıtlı Değil
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Primary One-Click Action Button */}
                      <div className="pt-2 flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={handleOpenNextInQueue}
                          className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-98"
                        >
                          <Send className="w-4 h-4" />
                          <span>Bu Velinin WhatsApp'ını Aç & Sıradakine Geç ➡️</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (bulkDispatchIndex + 1 < selectedBulkStudents.length) {
                              setBulkDispatchIndex((prev) => prev + 1);
                            }
                          }}
                          className="py-3 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer border border-slate-200"
                        >
                          Sonrakine Atla
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-6 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                    <CheckCheck className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-black text-emerald-950">
                    Tüm Seçili Velilerin WhatsApp Gönderimi Tamamlandı!
                  </h4>
                  <p className="text-xs text-emerald-800">
                    Seçtiğiniz {selectedBulkStudents.length} veli mektubunun tamamı için WhatsApp pencereleri yönlendirildi ve resmi PDF indirildi.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBulkDispatchIndex(0)}
                    className="mt-2 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Başa Dön ve Yeniden Kontrol Et</span>
                  </button>
                </div>
              )}

              {/* Complete Selected Students List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span>Gönderim Listesi ({selectedBulkStudents.length} Veli):</span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    İstediğiniz velinin WhatsApp butonuna doğrudan tıklayabilirsiniz
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  {selectedBulkStudents.map((st, idx) => {
                    const isSent = sentStudentIds.includes(st.id);
                    const isCurrent = idx === bulkDispatchIndex;
                    const phone = getStudentTargetPhone(st);

                    return (
                      <div
                        key={st.id}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs transition-colors ${
                          isCurrent
                            ? 'bg-indigo-50/90 font-medium border-l-4 border-emerald-600'
                            : isSent
                            ? 'bg-emerald-50/30'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 text-[11px] font-bold text-slate-400 text-center shrink-0">
                            {idx + 1}
                          </span>
                          <img
                            src={st.photoUrl}
                            alt={st.fullName}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900 truncate">
                                {st.fullName}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                                {st.grade} - No: {st.studentNumber || '-'}
                              </span>
                              {isSent ? (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9.5px] font-bold flex items-center gap-0.5">
                                  <Check className="w-2.5 h-2.5" />
                                  <span>Gönderildi</span>
                                </span>
                              ) : isCurrent ? (
                                <span className="px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-900 text-[9.5px] font-bold">
                                  Sıradaki
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 text-[9.5px]">
                                  Bekliyor
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-slate-500 truncate flex items-center gap-2 mt-0.5">
                              <span>Veli: {st.parentInfo?.motherName || st.parentInfo?.fatherName || '-'}</span>
                              {phone ? (
                                <span className="text-emerald-700 font-semibold">{phone}</span>
                              ) : (
                                <span className="text-rose-500 font-semibold">Tel Yok</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleGeneratePdf(st)}
                            title="Bu öğrencinin A4 antetli PDF mektubunu indir"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-800 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBulkDispatchIndex(idx);
                              handleDispatchSingleWhatsApp(st);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                              isSent
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-600 hover:text-white'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs'
                            }`}
                          >
                            <Send className="w-3 h-3" />
                            <span>{isSent ? 'Tekrar Aç' : 'WhatsApp'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer with Utilities */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerateBulkPdf}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Toplu PDF'i İndir</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyAllBulkMessages}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 shadow-2xs"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mesajları & Numaraları Kopyala</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowBulkWhatsAppModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REAL-TIME PDF PREVIEW & DIRECT SEND DESK */}
      {pdfPreviewModal.isOpen && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[95vh]">
            {/* Header */}
            <div className="bg-slate-900 text-white p-4.5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                    <span>Resmi Antetli A4 PDF Belge Önizlemesi</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
                      {pdfPreviewModal.isBulk ? `${pdfPreviewModal.bulkStudents?.length} Öğrenci` : 'Bireysel'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300">
                    Belgeyi inceleyin; indirin veya tek tıkla veliye WhatsApp / E-Posta ile iletin
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPdfPreviewModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Recipient Details Bar (if single student) */}
            {pdfPreviewModal.student && (
              <div className="px-5 py-2.5 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between gap-3 text-xs flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">
                    Öğrenci: {pdfPreviewModal.student.fullName} ({pdfPreviewModal.student.grade})
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-700">
                    Veli: {pdfPreviewModal.student.parentInfo?.motherName || pdfPreviewModal.student.parentInfo?.fatherName || 'Kayıtlı Veli'}
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="font-mono text-indigo-900 font-bold">
                    {getStudentTargetPhone(pdfPreviewModal.student) || 'Telefon Yok'}
                  </span>
                </div>

                <span className="text-[11px] text-indigo-700 font-semibold bg-white px-2.5 py-1 rounded-lg border border-indigo-200 shadow-2xs">
                  Dosya: {pdfPreviewModal.fileName}
                </span>
              </div>
            )}

            {/* PDF Viewport */}
            <div className="flex-1 p-4 bg-slate-900 overflow-auto flex items-center justify-center min-h-[420px]">
              {pdfPreviewModal.blobUrl ? (
                <iframe
                  src={pdfPreviewModal.blobUrl}
                  title="Resmi Antetli PDF Belgesi"
                  className="w-full h-[58vh] rounded-2xl bg-white shadow-2xl border border-slate-700"
                />
              ) : (
                <div className="text-slate-400 text-xs">PDF önizlemesi yükleniyor...</div>
              )}
            </div>

            {/* Footer with One-Click Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2.5 flex-wrap">
              <div className="flex items-center gap-2">
                {pdfPreviewModal.student && (
                  <button
                    type="button"
                    onClick={() => {
                      if (pdfPreviewModal.doc) {
                        pdfPreviewModal.doc.save(pdfPreviewModal.fileName);
                      }
                      if (pdfPreviewModal.student) {
                        handleDispatchSingleWhatsApp(pdfPreviewModal.student);
                      }
                      if (onShowNotification) {
                        onShowNotification(`"${pdfPreviewModal.fileName}" indirildi ve WhatsApp açıldı!`);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-600/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>WhatsApp ile Gönder (PDF İndir + Mesaj)</span>
                  </button>
                )}

                {pdfPreviewModal.isBulk && (
                  <button
                    type="button"
                    onClick={() => {
                      if (pdfPreviewModal.doc) {
                        pdfPreviewModal.doc.save(pdfPreviewModal.fileName);
                      }
                      setPdfPreviewModal((prev) => ({ ...prev, isOpen: false }));
                      setShowBulkWhatsAppModal(true);
                      setBulkDispatchIndex(0);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-600/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Toplu WhatsApp Gönderim Konsolunu Başlat</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (pdfPreviewModal.doc) {
                      pdfPreviewModal.doc.save(pdfPreviewModal.fileName);
                      if (onShowNotification) {
                        onShowNotification(`"${pdfPreviewModal.fileName}" başarıyla indirildi.`);
                      }
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF'i İndir</span>
                </button>

                {pdfPreviewModal.student && (
                  <button
                    type="button"
                    onClick={() => {
                      if (pdfPreviewModal.doc) {
                        pdfPreviewModal.doc.save(pdfPreviewModal.fileName);
                      }
                      if (pdfPreviewModal.student) {
                        handleSendEmail(pdfPreviewModal.student);
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>E-Posta</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPdfPreviewModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
