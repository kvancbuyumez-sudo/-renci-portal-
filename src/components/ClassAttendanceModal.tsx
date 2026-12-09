import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Calendar,
  CheckCircle,
  Upload,
  FileText,
  Eye,
  Trash2,
  Users,
  Search,
  Sparkles,
  Music,
  Download,
  AlertCircle,
  Printer,
  Share2,
  Send,
  History,
  Copy,
  Check,
  Filter,
  Clock,
  Edit3
} from 'lucide-react';
import { Student, ClassAttendanceRecord, AttendanceStatus, WeeklyScheduleSlot } from '../types';
import { getActiveSchoolName, getActiveSchoolLogo } from '../utils/storage';

interface ClassAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  weeklySlots: WeeklyScheduleSlot[];
  attendanceRecords: ClassAttendanceRecord[];
  onSaveAttendanceRecords: (records: ClassAttendanceRecord[]) => void;
  initialGrade?: string;
  onShowNotification?: (msg: string) => void;
}

export const ClassAttendanceModal: React.FC<ClassAttendanceModalProps> = ({
  isOpen,
  onClose,
  students,
  weeklySlots,
  attendanceRecords,
  onSaveAttendanceRecords,
  initialGrade,
  onShowNotification
}) => {
  // Extract all available classes / grades
  const allAvailableClasses = useMemo(() => {
    const set = new Set<string>();
    // From students
    students.forEach((s) => {
      if (s.grade && s.grade.trim()) set.add(s.grade.trim());
    });
    // From weekly schedule slots
    weeklySlots.forEach((slot) => {
      if (slot.classNameOrGrade && slot.classNameOrGrade.trim()) {
        set.add(slot.classNameOrGrade.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students, weeklySlots]);

  // Selected Class / Grade
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    if (initialGrade && allAvailableClasses.includes(initialGrade)) {
      return initialGrade;
    }
    return allAvailableClasses[0] || '5-A';
  });

  // Selected Date (defaults to today)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Filter students enrolled in the selected class / grade (Bıraktı / Katılmıyor olanlar yoklamada listelenmez)
  const classStudents = useMemo(() => {
    return students
      .filter((s) => {
        const matchesGrade = (s.grade || '').trim().toLowerCase() === selectedClass.trim().toLowerCase();
        const notDropped = s.lessonStatus !== 'Bıraktı';
        return matchesGrade && notDropped;
      })
      .sort((a, b) => {
        const noA = parseInt(a.studentNumber, 10);
        const noB = parseInt(b.studentNumber, 10);
        if (!isNaN(noA) && !isNaN(noB)) return noA - noB;
        return a.fullName.localeCompare(b.fullName, 'tr');
      });
  }, [students, selectedClass]);

  // Find existing record for this class & date
  const existingRecord = useMemo(() => {
    return attendanceRecords.find(
      (r) => r.classNameOrGrade === selectedClass && r.date === selectedDate
    );
  }, [attendanceRecords, selectedClass, selectedDate]);

  // Attendance status mapping (studentId -> status)
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() => {
    if (existingRecord?.records) return existingRecord.records;
    return {}; // Start unselected so teacher can select accurately
  });

  // Topic & Song Taught this week
  const [songTitle, setSongTitle] = useState<string>(
    existingRecord?.songTitle || existingRecord?.topic || ''
  );
  const [generalNote, setGeneralNote] = useState<string>(existingRecord?.generalNote || '');

  // Attachment (PNG, JPEG, PDF)
  const [attachmentName, setAttachmentName] = useState<string | undefined>(
    existingRecord?.attachmentName
  );
  const [attachmentUrl, setAttachmentUrl] = useState<string | undefined>(
    existingRecord?.attachmentUrl
  );
  const [attachmentType, setAttachmentType] = useState<'pdf' | 'image' | undefined>(
    existingRecord?.attachmentType
  );

  // Student Search Query during attendance taking (Name and Student Number)
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');

  const normalizeTr = (text: string) => {
    return (text || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i')
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .trim();
  };

  const searchedClassStudents = useMemo(() => {
    if (!studentSearchQuery.trim()) return classStudents;
    const q = normalizeTr(studentSearchQuery);
    const cleanNumQuery = q.replace(/#/g, '').trim();
    return classStudents.filter((s) => {
      const matchName = normalizeTr(s.fullName).includes(q);
      const matchNo = s.studentNumber
        ? s.studentNumber.toLowerCase().includes(cleanNumQuery)
        : false;
      return matchName || matchNo;
    });
  }, [classStudents, studentSearchQuery]);

  // Sync when class or date changes
  const handleClassOrDateChange = (newClass: string, newDate: string) => {
    setSelectedClass(newClass);
    setSelectedDate(newDate);
    setStudentSearchQuery('');

    const rec = attendanceRecords.find(
      (r) => r.classNameOrGrade === newClass && r.date === newDate
    );

    if (rec) {
      setStatuses(rec.records || {});
      setSongTitle(rec.songTitle || rec.topic || '');
      setGeneralNote(rec.generalNote || '');
      setAttachmentName(rec.attachmentName);
      setAttachmentUrl(rec.attachmentUrl);
      setAttachmentType(rec.attachmentType);
    } else {
      setStatuses({});
      setSongTitle('');
      setGeneralNote('');
      setAttachmentName(undefined);
      setAttachmentUrl(undefined);
      setAttachmentType(undefined);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const targetClass =
        initialGrade && allAvailableClasses.some((c) => c.toLowerCase() === initialGrade.toLowerCase())
          ? initialGrade
          : (selectedClass || allAvailableClasses[0] || '5-A');
      handleClassOrDateChange(targetClass, selectedDate);
    }
  }, [isOpen, initialGrade]);

  // Mark all present (Tümünü Geldi Yap)
  const handleMarkAllPresent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    classStudents.forEach((s) => {
      updated[s.id] = 'geldi';
    });
    setStatuses(updated);
  };

  // Mark all absent (Tümünü Gelmedi Yap)
  const handleMarkAllAbsent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    classStudents.forEach((s) => {
      updated[s.id] = 'gelmedi';
    });
    setStatuses(updated);
  };

  // Reset all statuses (Seçimleri Sıfırla)
  const handleResetAllStatuses = () => {
    setStatuses({});
  };

  // Toggle single student status (kliklendiğinde aktif olur, tekrar basılırsa temizlenir)
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setStatuses((prev) => {
      const next = { ...prev };
      if (next[studentId] === status) {
        delete next[studentId];
      } else {
        next[studentId] = status;
      }
      return next;
    });
  };

  // Handle Sheet Music Attachment File Upload (PNG, JPEG, PDF)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name;
    const isPdf = file.type === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(fileName);

    const reader = new FileReader();
    reader.onload = (loadEv) => {
      const dataUrl = loadEv.target?.result as string;
      setAttachmentName(fileName);
      setAttachmentUrl(dataUrl);
      setAttachmentType(isPdf ? 'pdf' : isImage ? 'image' : 'pdf');

      if (onShowNotification) {
        onShowNotification(`"${fileName}" nota / ödev belgesi eklendi.`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Save Attendance Record
  const handleSaveAttendance = () => {
    const currentId = existingRecord ? existingRecord.id : `cls-att-${Date.now()}`;
    const newRecord: ClassAttendanceRecord = {
      id: currentId,
      classNameOrGrade: selectedClass,
      date: selectedDate,
      topic: songTitle.trim() || undefined,
      songTitle: songTitle.trim() || undefined,
      records: statuses,
      generalNote: generalNote.trim() || undefined,
      attachmentName,
      attachmentUrl,
      attachmentType,
      createdAt: existingRecord?.createdAt || new Date().toISOString()
    };

    let updatedList: ClassAttendanceRecord[];
    if (existingRecord) {
      updatedList = attendanceRecords.map((r) => (r.id === currentId ? newRecord : r));
    } else {
      updatedList = [newRecord, ...attendanceRecords];
    }

    onSaveAttendanceRecords(updatedList);
    if (onShowNotification) {
      onShowNotification(`${selectedClass} sınıfı yoklaması ve ders notası başarıyla kaydedildi!`);
    }
  };

  // Tab mode: 'take' (active attendance) vs 'history' (tarihsel arşiv)
  const [activeTab, setActiveTab] = useState<'take' | 'history'>('take');
  const [historyFilterClass, setHistoryFilterClass] = useState<string>('all');
  const [historySearchQuery, setHistorySearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Helper to generate formatted text for WhatsApp / Clipboard
  const generateAttendanceShareText = (
    rec: ClassAttendanceRecord,
    mode: 'parent' | 'full' = 'parent'
  ): string => {
    const formattedDate = new Date(rec.date).toLocaleDateString('tr-TR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Parent Message Mode: Sadece Ders Tarihi, İşlenen Konu ve Öğretmen Değerlendirmesi / Yorumu
    if (mode === 'parent') {
      const parentLines = [
        `🎵 *MÜZİK DERSİ BİLGİLENDİRMESİ*`,
        `📅 *Ders Tarihi:* ${formattedDate}`,
        `📌 *İşlenen Konu:* ${rec.songTitle || rec.topic || 'Müzik Dersi ve Ritmik Çalışmalar'}`,
        rec.attachmentName ? `📎 *Nota / Eser:* ${rec.attachmentName}` : null,
        rec.generalNote ? `📝 *Öğretmen Değerlendirmesi / Yorumu:*\n${rec.generalNote}` : null,
        `\nİyi çalışmalar dileriz.`
      ].filter(Boolean);

      return parentLines.join('\n');
    }

    const classStudentsList = students
      .filter((s) => (s.grade || '').trim().toLowerCase() === rec.classNameOrGrade.trim().toLowerCase())
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));

    const stats = {
      geldi: [] as string[],
      gelmedi: [] as string[],
      izinli: [] as string[],
      raporlu: [] as string[],
      gec: [] as string[],
      unmarked: [] as string[]
    };

    classStudentsList.forEach((s) => {
      const st = (rec.records || {})[s.id];
      const label = `${s.fullName}${s.studentNumber ? ` (#${s.studentNumber})` : ''}`;
      if (st === 'geldi') stats.geldi.push(label);
      else if (st === 'gelmedi') stats.gelmedi.push(label);
      else if (st === 'izinli') stats.izinli.push(label);
      else if (st === 'raporlu') stats.raporlu.push(label);
      else if (st === 'gec') stats.gec.push(label);
      else stats.unmarked.push(label);
    });

    const lines = [
      `📋 DERS YOKLAMASI VE ŞARKI RAPORU`,
      `🏫 ${getActiveSchoolName()}`,
      `📌 Sınıf: ${rec.classNameOrGrade} Sınıfı`,
      `🗓 Tarih: ${formattedDate}`,
      rec.songTitle ? `🎵 Öğretilen Şarkı: ${rec.songTitle}` : null,
      rec.attachmentName ? `📎 Nota Eki: ${rec.attachmentName}` : null,
      rec.generalNote ? `📝 Not: ${rec.generalNote}` : null,
      ``,
      `👥 KATILIM ÖZETİ (${classStudentsList.length} Öğrenci):`,
      stats.geldi.length > 0 ? `✅ Geldi (${stats.geldi.length}): ${stats.geldi.join(', ')}` : `✅ Geldi: Yok`,
      stats.gelmedi.length > 0 ? `❌ Gelmedi (${stats.gelmedi.length}): ${stats.gelmedi.join(', ')}` : `❌ Gelmedi: Yok`,
      stats.izinli.length > 0 ? `⚠️ İzinli (${stats.izinli.length}): ${stats.izinli.join(', ')}` : null,
      stats.raporlu.length > 0 ? `🏥 Raporlu (${stats.raporlu.length}): ${stats.raporlu.join(', ')}` : null,
      stats.gec.length > 0 ? `⏰ Geç Kaldı (${stats.gec.length}): ${stats.gec.join(', ')}` : null,
      stats.unmarked.length > 0 ? `⚪ Belirtilmemiş (${stats.unmarked.length}): ${stats.unmarked.join(', ')}` : null,
      ``,
      `Müzik Öğretmenliği`
    ].filter(Boolean);

    return lines.join('\n');
  };

  // Preview attachment modal state
  const [previewAttachment, setPreviewAttachment] = useState<{
    name?: string;
    url?: string;
    type?: 'pdf' | 'image';
  } | null>(null);

  // Helper to open printable report window using hidden iframe for 100% iframe compatibility
  const printAttendanceReport = (rec: ClassAttendanceRecord) => {
    const classStudentsList = students
      .filter((s) => (s.grade || '').trim().toLowerCase() === rec.classNameOrGrade.trim().toLowerCase() && s.lessonStatus !== 'Bıraktı')
      .sort((a, b) => {
        const noA = parseInt(a.studentNumber, 10);
        const noB = parseInt(b.studentNumber, 10);
        if (!isNaN(noA) && !isNaN(noB)) return noA - noB;
        return a.fullName.localeCompare(b.fullName, 'tr');
      });

    const formattedDate = new Date(rec.date).toLocaleDateString('tr-TR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const schoolName = getActiveSchoolName();
    const schoolLogo = getActiveSchoolLogo();

    const rowsHtml = classStudentsList
      .map((s, idx) => {
        const st = (rec.records || {})[s.id];
        let stLabel = 'BELİRTİLMEDİ';
        let stColor = '#64748b';
        let stBg = '#f1f5f9';
        if (st === 'geldi') {
          stLabel = 'GELDİ';
          stColor = '#15803d';
          stBg = '#f0fdf4';
        } else if (st === 'gelmedi') {
          stLabel = 'GELMEDİ';
          stColor = '#b91c1c';
          stBg = '#fef2f2';
        } else if (st === 'izinli') {
          stLabel = 'İZİNLİ';
          stColor = '#b45309';
          stBg = '#fffbeb';
        } else if (st === 'raporlu') {
          stLabel = 'RAPORLU';
          stColor = '#1d4ed8';
          stBg = '#eff6ff';
        } else if (st === 'gec') {
          stLabel = 'GEÇ KALDI';
          stColor = '#7e22ce';
          stBg = '#faf5ff';
        }

        return `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 8px 12px; text-align: center; font-weight: bold; color: #64748b;">${idx + 1}</td>
            <td style="padding: 8px 12px; font-weight: bold; color: #1e293b;">${s.studentNumber || '-'}</td>
            <td style="padding: 8px 12px; font-weight: 600; color: #0f172a;">${s.fullName}</td>
            <td style="padding: 8px 12px; color: #64748b;">${s.instrumentInfo?.playsInstrument ? s.instrumentInfo.instrumentName : 'Genel Müzik'}</td>
            <td style="padding: 8px 12px; text-align: center;">
              <span style="display: inline-block; padding: 3px 10px; border-radius: 6px; font-size: 11px; font-weight: bold; color: ${stColor}; background-color: ${stBg};">
                ${stLabel}
              </span>
            </td>
          </tr>
        `;
      })
      .join('');

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <title>${rec.classNameOrGrade} Sınıfı Ders Yoklaması - ${rec.date}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #0f172a; }
          @media print {
            body { padding: 10mm; }
            button { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div style="border: 2px solid #cbd5e1; border-radius: 12px; padding: 24px;">
          <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 16px;">
            <div style="display: flex; align-items: center; gap: 16px;">
              ${schoolLogo ? `<img src="${schoolLogo}" style="width: 55px; height: 55px; object-fit: contain;" />` : ''}
              <div>
                <h2 style="margin: 0; font-size: 18px; text-transform: uppercase; color: #0f172a;">${schoolName}</h2>
                <h3 style="margin: 4px 0 0 0; font-size: 14px; color: #4338ca;">MÜZİK DERSİ YOKLAMA & HAFTALIK KAZANIM RAPORU</h3>
              </div>
            </div>
            <div style="text-align: right; font-size: 13px; color: #475569;">
              <div><strong>Sınıf:</strong> ${rec.classNameOrGrade}</div>
              <div><strong>Tarih:</strong> ${formattedDate}</div>
            </div>
          </div>

          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; font-size: 13px;">
            <div><strong>Öğretilen Şarkı / Eser:</strong> ${rec.songTitle || 'Ders Konusu & Solfej'}</div>
            ${rec.attachmentName ? `<div><strong>Nota Materyali:</strong> ${rec.attachmentName}</div>` : ''}
            ${rec.generalNote ? `<div><strong>Açıklama:</strong> ${rec.generalNote}</div>` : ''}
          </div>

          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 24px;">
            <thead>
              <tr style="background-color: #f1f5f9; border-bottom: 2px solid #cbd5e1; text-align: left;">
                <th style="padding: 8px 12px; width: 40px; text-align: center;">#</th>
                <th style="padding: 8px 12px; width: 80px;">Öğr. No</th>
                <th style="padding: 8px 12px;">Adı Soyadı</th>
                <th style="padding: 8px 12px;">Enstrüman</th>
                <th style="padding: 8px 12px; text-align: center; width: 120px;">Durum</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 36px; padding-top: 16px; border-top: 1px dashed #cbd5e1;">
            <div style="font-size: 11px; color: #94a3b8;">
              Armoni Müzik Portalı tarafından otomatik oluşturulmuştur.
            </div>
            <div style="text-align: center; min-width: 180px;">
              <div style="font-size: 13px; font-weight: bold; color: #0f172a;">Müzik Öğretmeni</div>
              <div style="height: 45px;"></div>
              <div style="font-size: 12px; color: #64748b; border-top: 1px solid #94a3b8; padding-top: 4px;">İmza</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const idoc = iframe.contentWindow?.document;
      if (idoc) {
        idoc.open();
        idoc.write(htmlContent);
        idoc.close();
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => {
            if (iframe.parentNode) {
              document.body.removeChild(iframe);
            }
          }, 3000);
        }, 350);
      }
    } catch (err) {
      console.warn('Iframe print fallback:', err);
      window.print();
    }
  };

  // Share via WhatsApp (Parent message by default: only date, topic, teacher evaluation)
  const handleShareRecordViaWhatsApp = (rec: ClassAttendanceRecord, mode: 'parent' | 'full' = 'parent') => {
    const text = generateAttendanceShareText(rec, mode);
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  // Copy text to clipboard
  const handleCopyRecordSummary = (rec: ClassAttendanceRecord, mode: 'parent' | 'full' = 'parent') => {
    const text = generateAttendanceShareText(rec, mode);
    navigator.clipboard.writeText(text);
    setCopiedId(rec.id);
    setTimeout(() => setCopiedId(null), 2500);
    if (onShowNotification) {
      onShowNotification(mode === 'parent' ? 'Velilere gönderilecek ders tarihi, konu ve öğretmen yorumu panoya kopyalandı.' : 'Yoklama ve şarkı raporu panoya kopyalandı.');
    }
  };

  // Delete historical record
  const handleDeleteRecord = (recId: string) => {
    if (confirm('Bu yoklama kaydını silmek istediğinizden emin misiniz?')) {
      const updated = attendanceRecords.filter((r) => r.id !== recId);
      onSaveAttendanceRecords(updated);
      if (onShowNotification) {
        onShowNotification('Yoklama kaydı silindi.');
      }
    }
  };

  // Filtered historical attendance records sorted by date descending
  const filteredHistoryRecords = useMemo(() => {
    return attendanceRecords
      .filter((rec) => {
        if (historyFilterClass !== 'all' && rec.classNameOrGrade !== historyFilterClass) {
          return false;
        }
        if (!historySearchQuery.trim()) return true;
        const q = historySearchQuery.toLowerCase();
        return (
          rec.classNameOrGrade.toLowerCase().includes(q) ||
          (rec.songTitle && rec.songTitle.toLowerCase().includes(q)) ||
          (rec.topic && rec.topic.toLowerCase().includes(q)) ||
          (rec.generalNote && rec.generalNote.toLowerCase().includes(q)) ||
          rec.date.includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [attendanceRecords, historyFilterClass, historySearchQuery]);

  // Group filtered history records by date (tarihlere göre arşivleme)
  const groupedHistoryByDate = useMemo(() => {
    const map: Record<string, ClassAttendanceRecord[]> = {};
    filteredHistoryRecords.forEach((rec) => {
      if (!map[rec.date]) {
        map[rec.date] = [];
      }
      map[rec.date].push(rec);
    });
    const dates = Object.keys(map).sort((a, b) => b.localeCompare(a));
    return dates.map((date) => ({
      date,
      records: map[date]
    }));
  }, [filteredHistoryRecords]);

  // Current active record for instant print/share from Tab 1
  const currentActiveRecord: ClassAttendanceRecord = useMemo(() => ({
    id: existingRecord ? existingRecord.id : `cls-att-${Date.now()}`,
    classNameOrGrade: selectedClass,
    date: selectedDate,
    topic: songTitle.trim() || undefined,
    songTitle: songTitle.trim() || undefined,
    records: statuses,
    generalNote: generalNote.trim() || undefined,
    attachmentName,
    attachmentUrl,
    attachmentType,
    createdAt: existingRecord?.createdAt || new Date().toISOString()
  }), [
    existingRecord,
    selectedClass,
    selectedDate,
    songTitle,
    statuses,
    generalNote,
    attachmentName,
    attachmentUrl,
    attachmentType
  ]);

  // Summary counts & Katılanlar / Katılmayanlar gruplaması
  const [attendanceFilterMode, setAttendanceFilterMode] = useState<
    'all' | 'geldi' | 'gelmedi' | 'izinli' | 'raporlu' | 'gec' | 'unmarked'
  >('all');

  const summaryCounts = useMemo(() => {
    let geldi = 0;
    let gelmedi = 0;
    let izinli = 0;
    let raporlu = 0;
    let gec = 0;
    let unmarked = 0;

    classStudents.forEach((s) => {
      const st = statuses[s.id];
      if (st === 'geldi') geldi++;
      else if (st === 'gelmedi') gelmedi++;
      else if (st === 'izinli') izinli++;
      else if (st === 'raporlu') raporlu++;
      else if (st === 'gec') gec++;
      else unmarked++;
    });

    return { geldi, gelmedi, izinli, raporlu, gec, unmarked, total: classStudents.length };
  }, [classStudents, statuses]);

  const displayedClassStudents = useMemo(() => {
    let list = classStudents;
    if (attendanceFilterMode !== 'all') {
      list = list.filter((s) => {
        const st = statuses[s.id];
        if (attendanceFilterMode === 'unmarked') return !st;
        return st === attendanceFilterMode;
      });
    }

    if (!studentSearchQuery.trim()) return list;
    const q = normalizeTr(studentSearchQuery);
    const cleanNumQuery = q.replace(/#/g, '').trim();
    return list.filter((s) => {
      const matchName = normalizeTr(s.fullName).includes(q);
      const matchNo = s.studentNumber
        ? s.studentNumber.toLowerCase().includes(cleanNumQuery)
        : false;
      return matchName || matchNo;
    });
  }, [classStudents, attendanceFilterMode, studentSearchQuery, statuses]);

  const backdropMouseDownRef = useRef(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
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
        className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in zoom-in-95"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">
                  Ders Yoklaması & Haftalık Şarkı / Nota Paylaşımı
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {selectedClass} Sınıfı
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                Yoklama alın, öğretilen şarkıyı ve nota belgesini ekleyin, tarihlere göre arşivleyin, yazdırın ve velilere paylaşın
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Tab Switcher */}
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => setActiveTab('take')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'take'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Yoklama Al</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'history'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Tarihsel Arşiv ({attendanceRecords.length})</span>
              </button>
            </div>

            {/* Quick Actions in Take mode */}
            {activeTab === 'take' && (
              <>
                <button
                  type="button"
                  onClick={() => printAttendanceReport(currentActiveRecord)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
                  title="Bu sınıf ve tarihin yoklama raporunu yazdır"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-400" />
                  <span className="hidden sm:inline">Yazdır</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareRecordViaWhatsApp(currentActiveRecord, 'parent')}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-emerald-900/60 text-slate-200 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
                  title="Velilere ders tarihi, işlenen konu ve öğretmen değerlendirmesini WhatsApp ile gönder"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Velilere WhatsApp Gönder</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Yoklamayı Kaydet</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab 1: YOKLAMA AL MODU */}
        {activeTab === 'take' && (
          <>
            {/* Filter bar: Sınıf & Tarih seçimi */}
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-700">Ders Sınıfı:</span>
                  <select
                    value={selectedClass}
                    onChange={(e) => handleClassOrDateChange(e.target.value, selectedDate)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-emerald-500 outline-none shadow-2xs"
                  >
                    {allAvailableClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls} Sınıfı ({students.filter((s) => s.grade === cls).length} Öğrenci)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-700">Ders Tarihi:</span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleClassOrDateChange(selectedClass, e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-emerald-500 outline-none shadow-2xs"
                  />
                </div>

                {existingRecord && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    Kayıtlı Yoklama Açıldı
                  </span>
                )}
              </div>

              {/* Quick Mark All Present & Clipboard */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyRecordSummary(currentActiveRecord, 'parent')}
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                  title="Velilere gönderilecek metni (Tarih, Konu, Öğretmen Yorumu) panoya kopyala"
                >
                  {copiedId === currentActiveRecord.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Veli Mesajını Kopyala</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Body content */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* Top Panel: Öğretilen Şarkı ve Nota Eki */}
              <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                    <Music className="w-4 h-4 text-emerald-600" />
                    <span>Bu Hafta Öğretilen Şarkı / Konu ve Nota Belgesi</span>
                  </h4>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    PNG, JPEG veya PDF formatında nota partisyonu yükleyebilirsiniz
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Öğretilen Şarkı / Eser Adı</label>
                    <input
                      type="text"
                      value={songTitle}
                      onChange={(e) => setSongTitle(e.target.value)}
                      placeholder="Örn: Caddelerde Rüzgar, Samanyolu, Arkadaşım Eşek..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Ders Notu / Çalışma Yönergesi</label>
                    <input
                      type="text"
                      value={generalNote}
                      onChange={(e) => setGeneralNote(e.target.value)}
                      placeholder="Örn: 1. ve 2. porte solfej ve söz eşliği çalışılacak..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                {/* Document Upload Area */}
                <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between gap-3 flex-wrap">
                  {attachmentUrl ? (
                    <div className="flex items-center gap-2.5 bg-white p-2 rounded-xl border border-emerald-300 shadow-2xs max-w-full">
                      <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-800 truncate max-w-xs">
                        {attachmentName}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                        {attachmentType}
                      </span>

                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewAttachment({
                              name: attachmentName,
                              url: attachmentUrl,
                              type: attachmentType
                            });
                          }}
                          className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                          title="Nota Belgesini Önizle"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Önizle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAttachmentName(undefined);
                            setAttachmentUrl(undefined);
                            setAttachmentType(undefined);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                          title="Belgeyi Kaldır"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-2xs transition-colors">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Şarkının Nota Belgesini Ekle (PNG / JPEG / PDF)</span>
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/jpg"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  )}

                  <span className="text-[11px] text-slate-500">
                    Sınıfta <strong>{classStudents.length}</strong> öğrenci kayıtlı
                  </span>
                </div>
              </div>

              {/* Yoklama İstatistik Rozetleri & Filtreleme Sekmeleri */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  <button
                    type="button"
                    onClick={() => setAttendanceFilterMode('all')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      attendanceFilterMode === 'all'
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">Tüm Sınıf</span>
                    <span className="text-base font-black">{summaryCounts.total}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttendanceFilterMode('geldi')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      attendanceFilterMode === 'geldi'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs ring-2 ring-emerald-300'
                        : 'bg-emerald-50/70 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider">✓ Geldi</span>
                    <span className="text-base font-black">{summaryCounts.geldi}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttendanceFilterMode('gelmedi')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      attendanceFilterMode === 'gelmedi'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs ring-2 ring-rose-300'
                        : 'bg-rose-50/70 border-rose-200 text-rose-800 hover:bg-rose-100'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider">✗ Gelmedi</span>
                    <span className="text-base font-black">{summaryCounts.gelmedi}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttendanceFilterMode('izinli')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      attendanceFilterMode === 'izinli'
                        ? 'bg-amber-500 text-white border-amber-500 shadow-xs ring-2 ring-amber-300'
                        : 'bg-amber-50/70 border-amber-200 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider">İzinli</span>
                    <span className="text-base font-black">{summaryCounts.izinli}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttendanceFilterMode('raporlu')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      attendanceFilterMode === 'raporlu'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-2 ring-blue-300'
                        : 'bg-blue-50/70 border-blue-200 text-blue-800 hover:bg-blue-100'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider">Raporlu</span>
                    <span className="text-base font-black">{summaryCounts.raporlu}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAttendanceFilterMode('unmarked')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      attendanceFilterMode === 'unmarked'
                        ? 'bg-slate-700 text-white border-slate-700 shadow-xs ring-2 ring-slate-300'
                        : 'bg-slate-100/80 border-slate-200 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider">Seçilmeyen</span>
                    <span className="text-base font-black">{summaryCounts.unmarked}</span>
                  </button>
                </div>

                {/* Toplu İşaretleme & Hızlı Butonlar */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-100/80 rounded-xl border border-slate-200 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-600 mr-1">Hızlı İşlem:</span>
                    <button
                      type="button"
                      onClick={handleMarkAllPresent}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                    >
                      <Check className="w-3 h-3" /> Tümünü Geldi Yap
                    </button>
                    <button
                      type="button"
                      onClick={handleMarkAllAbsent}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>✗</span> Tümünü Gelmedi Yap
                    </button>
                    <button
                      type="button"
                      onClick={handleResetAllStatuses}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-200 text-slate-600 border border-slate-300 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>↺</span> Seçimleri Temizle
                    </button>
                  </div>

                  {attendanceFilterMode !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setAttendanceFilterMode('all')}
                      className="text-[11px] text-blue-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Filtreyi Temizle (Tümünü Göster)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Student Attendance List */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs bg-white">
                <div className="p-3 sm:px-4 sm:py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-500" />
                      <span>{selectedClass} Sınıfı Öğrenci Listesi ({displayedClassStudents.length} / {classStudents.length})</span>
                    </h5>
                    {attendanceFilterMode !== 'all' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                        Filtre: {attendanceFilterMode === 'geldi' ? 'Sadece Gelenler' : attendanceFilterMode === 'gelmedi' ? 'Sadece Gelmeyenler' : attendanceFilterMode === 'izinli' ? 'Sadece İzinliler' : attendanceFilterMode === 'raporlu' ? 'Sadece Raporlular' : 'Henüz Seçilmeyenler'}
                      </span>
                    )}
                    {studentSearchQuery.trim() && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {displayedClassStudents.length} arama sonucu
                      </span>
                    )}
                  </div>

                  {/* Arama Alanı (İsim ve Öğrenci Numarası) */}
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentSearchQuery}
                      onChange={(e) => setStudentSearchQuery(e.target.value)}
                      placeholder="İsim veya numara ile ara (#102, Zeynep)..."
                      className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 outline-none transition-all"
                    />
                    {studentSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setStudentSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 text-xs font-bold"
                        title="Aramayı Temizle"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                  {displayedClassStudents.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                      <p>
                        {studentSearchQuery.trim()
                          ? `"${studentSearchQuery}" aramasına uygun öğrenci bulunamadı.`
                          : attendanceFilterMode !== 'all'
                          ? `Bu filtre kriterine (${attendanceFilterMode}) uygun öğrenci yok.`
                          : `${selectedClass} sınıfında kayıtlı öğrenci bulunamadı.`}
                      </p>
                      {(studentSearchQuery.trim() || attendanceFilterMode !== 'all') && (
                        <div className="flex items-center justify-center gap-2 pt-1">
                          {studentSearchQuery.trim() && (
                            <button
                              type="button"
                              onClick={() => setStudentSearchQuery('')}
                              className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer text-xs"
                            >
                              Aramayı Temizle
                            </button>
                          )}
                          {attendanceFilterMode !== 'all' && (
                            <button
                              type="button"
                              onClick={() => setAttendanceFilterMode('all')}
                              className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer text-xs"
                            >
                              Tüm Sınıfı Göster
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    displayedClassStudents.map((student, idx) => {
                      const currentStatus = statuses[student.id];

                      return (
                        <div
                          key={student.id}
                          className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            currentStatus === 'geldi'
                              ? 'bg-emerald-50/20'
                              : currentStatus === 'gelmedi'
                              ? 'bg-rose-50/30'
                              : currentStatus === 'izinli'
                              ? 'bg-amber-50/20'
                              : currentStatus === 'raporlu'
                              ? 'bg-blue-50/20'
                              : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs font-bold text-slate-400 w-5 text-center">
                              {idx + 1}
                            </span>
                            <img
                              src={student.photoUrl}
                              alt={student.fullName}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate text-xs">
                                {student.fullName}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                No: #{student.studentNumber} {student.instrumentInfo?.playsInstrument ? `• ${student.instrumentInfo.instrumentName}` : ''}
                              </span>
                            </div>
                          </div>

                          {/* Status Buttons */}
                          <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                            {!currentStatus && (
                              <span className="text-[10px] text-slate-400 font-semibold px-2 py-0.5 rounded-md bg-slate-100 mr-1 hidden sm:inline">
                                Henüz Seçilmedi
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'geldi')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                currentStatus === 'geldi'
                                  ? 'bg-emerald-600 text-white shadow-2xs font-extrabold ring-1 ring-emerald-700'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title="Katıldı (Tekrar tıklandığında seçimi kaldırır)"
                            >
                              ✓ Geldi
                            </button>

                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'gelmedi')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                currentStatus === 'gelmedi'
                                  ? 'bg-rose-600 text-white shadow-2xs font-extrabold ring-1 ring-rose-700'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title="Katılmadı (Tekrar tıklandığında seçimi kaldırır)"
                            >
                              ✗ Gelmedi
                            </button>

                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'izinli')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                currentStatus === 'izinli'
                                  ? 'bg-amber-500 text-white shadow-2xs font-extrabold ring-1 ring-amber-600'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title="İzinli (Tekrar tıklandığında seçimi kaldırır)"
                            >
                              İzinli
                            </button>

                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'raporlu')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                currentStatus === 'raporlu'
                                  ? 'bg-blue-600 text-white shadow-2xs font-extrabold ring-1 ring-blue-700'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title="Raporlu (Tekrar tıklandığında seçimi kaldırır)"
                            >
                              Raporlu
                            </button>

                            <button
                              type="button"
                              onClick={() => handleStatusChange(student.id, 'gec')}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                currentStatus === 'gec'
                                  ? 'bg-purple-600 text-white shadow-2xs font-extrabold ring-1 ring-purple-700'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                              title="Geç Kaldı (Tekrar tıklandığında seçimi kaldırır)"
                            >
                              Geç
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Tab 2: TARİHSEL YOKLAMA ARŞİVİ (TARİHLERE GÖRE ARŞİVLE) */}
        {activeTab === 'history' && (
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-slate-50/60">
            {/* History Filter and Search Bar */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3 flex-wrap shadow-2xs">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearchQuery}
                    onChange={(e) => setHistorySearchQuery(e.target.value)}
                    placeholder="Tarih, sınıf, şarkı veya not ara..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-emerald-500 outline-none w-56 sm:w-64 bg-slate-50 focus:bg-white"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={historyFilterClass}
                    onChange={(e) => setHistoryFilterClass(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white outline-none"
                  >
                    <option value="all">Tüm Sınıflar</option>
                    {allAvailableClasses.map((c) => (
                      <option key={c} value={c}>
                        {c} Sınıfı
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                Toplam <strong>{filteredHistoryRecords.length}</strong> yoklama kaydı ({groupedHistoryByDate.length} farklı tarih)
              </div>
            </div>

            {/* List Grouped by Dates */}
            {groupedHistoryByDate.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
                <h4 className="font-bold text-sm text-slate-700">Arşivde Yoklama Kaydı Bulunamadı</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Arama kriterlerinizi değiştirebilir veya "Yoklama Al" sekmesinden yeni bir ders yoklaması kaydedebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('take')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Yoklama Almaya Başla
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {groupedHistoryByDate.map((group) => {
                  const formattedGroupDate = new Date(group.date).toLocaleDateString('tr-TR', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  });

                  return (
                    <div key={group.date} className="space-y-3">
                      {/* Tarih Ayracı / Grup Başlığı */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xs">
                          <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{formattedGroupDate}</span>
                        </div>
                        <span className="text-[11px] font-bold text-slate-500">
                          {group.records.length} Sınıf Yoklaması
                        </span>
                        <div className="flex-1 h-px bg-slate-200"></div>
                      </div>

                      {/* O Tarihteki Kayıt Kartları */}
                      <div className="grid grid-cols-1 gap-3">
                        {group.records.map((rec) => {
                          const classStudentsList = students.filter(
                            (s) => (s.grade || '').trim().toLowerCase() === rec.classNameOrGrade.trim().toLowerCase() && s.lessonStatus !== 'Bıraktı'
                          );

                          let gCount = 0;
                          let gmCount = 0;
                          let izCount = 0;
                          let rapCount = 0;
                          let gecCount = 0;
                          const presentList: string[] = [];
                          const absentList: string[] = [];
                          const excusedList: string[] = [];
                          const unmarkedList: string[] = [];

                          classStudentsList.forEach((s) => {
                            const st = (rec.records || {})[s.id];
                            const label = `${s.fullName}${s.studentNumber ? ` (#${s.studentNumber})` : ''}`;
                            if (st === 'geldi') {
                              gCount++;
                              presentList.push(label);
                            } else if (st === 'gelmedi') {
                              gmCount++;
                              absentList.push(label);
                            } else if (st === 'izinli') {
                              izCount++;
                              excusedList.push(`${label} (İzinli)`);
                            } else if (st === 'raporlu') {
                              rapCount++;
                              excusedList.push(`${label} (Raporlu)`);
                            } else if (st === 'gec') {
                              gecCount++;
                              presentList.push(`${label} (Geç)`);
                            } else {
                              unmarkedList.push(label);
                            }
                          });

                          return (
                            <div
                              key={rec.id}
                              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:border-slate-300 transition-all space-y-3"
                            >
                              <div className="flex items-center justify-between gap-3 flex-wrap">
                                <div className="flex items-center gap-2.5">
                                  <span className="px-3 py-1 rounded-xl text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    {rec.classNameOrGrade} Sınıfı
                                  </span>
                                  {rec.songTitle && (
                                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                      <Music className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>{rec.songTitle}</span>
                                    </span>
                                  )}
                                  {rec.attachmentName && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPreviewAttachment({
                                          name: rec.attachmentName,
                                          url: rec.attachmentUrl,
                                          type: rec.attachmentType
                                        });
                                      }}
                                      className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Ekli Notayı / Belgeyi Önizle"
                                    >
                                      <FileText className="w-3 h-3 text-emerald-600" />
                                      <span className="truncate max-w-[140px]">{rec.attachmentName}</span>
                                      <Eye className="w-3 h-3 ml-0.5" />
                                    </button>
                                  )}
                                </div>

                                {/* Actions for this record */}
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleClassOrDateChange(rec.classNameOrGrade, rec.date);
                                      setActiveTab('take');
                                    }}
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors border border-emerald-200 shadow-2xs"
                                    title="Bu yoklamayı düzenle veya detayını aç"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Aç / Düzenle</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => printAttendanceReport(rec)}
                                    className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Yazdır / Resmi Yoklama Çıktısı Al"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Yazdır</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleShareRecordViaWhatsApp(rec, 'parent')}
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Velilere ders tarihi, işlenen konu ve öğretmen değerlendirmesini WhatsApp ile gönder"
                                  >
                                    <Send className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Velilere WhatsApp</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyRecordSummary(rec)}
                                    className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
                                    title="Rapor Metnini Kopyala"
                                  >
                                    {copiedId === rec.id ? (
                                      <Check className="w-4 h-4 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-4 h-4" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRecord(rec.id)}
                                    className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors ml-1"
                                    title="Yoklama Kaydını Sil"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {/* Katılım İstatistikleri ve Not */}
                              <div className="flex items-center gap-2 flex-wrap text-xs">
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                                  ✓ Geldi: {gCount + gecCount}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 font-bold border border-rose-200">
                                  ✗ Gelmedi: {gmCount}
                                </span>
                                {(izCount > 0 || rapCount > 0) && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold border border-amber-200">
                                    İzinli / Raporlu: {izCount + rapCount}
                                  </span>
                                )}
                                {unmarkedList.length > 0 && (
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold border border-slate-200">
                                    Seçilmeyen: {unmarkedList.length}
                                  </span>
                                )}
                                <span className="text-slate-400">|</span>
                                <span className="text-slate-500 font-medium">
                                  Toplam {classStudentsList.length} Öğrenci
                                </span>
                              </div>

                              {/* Gelen, Gelmeyen ve İzinli Öğrenciler Detay Bölümü */}
                              <div className="space-y-1.5 text-xs">
                                {presentList.length > 0 && (
                                  <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200/80">
                                    <p className="text-emerald-900 font-semibold leading-relaxed">
                                      <span className="font-bold text-emerald-800">✅ Derse Gelen Öğrenciler ({presentList.length}):</span>{' '}
                                      <span className="font-medium text-emerald-950">{presentList.join(', ')}</span>
                                    </p>
                                  </div>
                                )}

                                {absentList.length > 0 && (
                                  <div className="bg-rose-50/70 p-2.5 rounded-xl border border-rose-200/80">
                                    <p className="text-rose-900 font-semibold leading-relaxed">
                                      <span className="font-bold text-rose-800">❌ Derse Gelmeyen Öğrenciler ({absentList.length}):</span>{' '}
                                      <span className="font-medium text-rose-950">{absentList.join(', ')}</span>
                                    </p>
                                  </div>
                                )}

                                {excusedList.length > 0 && (
                                  <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/80">
                                    <p className="text-amber-900 font-semibold leading-relaxed">
                                      <span className="font-bold text-amber-800">⚠️ İzinli / Raporlu Olanlar ({excusedList.length}):</span>{' '}
                                      <span className="font-medium text-amber-950">{excusedList.join(', ')}</span>
                                    </p>
                                  </div>
                                )}

                                {rec.generalNote && (
                                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                                    <p className="text-slate-700">
                                      <span className="font-bold text-slate-800">Ders Notu / Açıklama:</span> {rec.generalNote}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MODAL: EK NOTA / ÖDEV BELGESİ ÖNİZLEME (PNG, JPEG, PDF) */}
        {previewAttachment && (
          <div
            className="fixed inset-0 z-60 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
            onClick={() => setPreviewAttachment(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-bold text-sm text-white truncate">
                    {previewAttachment.name || 'Nota Belgesi Önizlemesi'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {previewAttachment.url && (
                    <a
                      href={previewAttachment.url}
                      download={previewAttachment.name || 'nota_belgesi'}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>İndir</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewAttachment(null)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center min-h-[350px]">
                {previewAttachment.url ? (
                  previewAttachment.type === 'pdf' || previewAttachment.url.startsWith('data:application/pdf') || previewAttachment.url.endsWith('.pdf') ? (
                    <iframe
                      src={previewAttachment.url}
                      title={previewAttachment.name}
                      className="w-full h-[65vh] border-0 rounded-lg shadow-sm bg-white"
                    />
                  ) : (
                    <img
                      src={previewAttachment.url}
                      alt={previewAttachment.name || 'Nota Belgesi'}
                      className="max-h-[65vh] max-w-full object-contain rounded-lg shadow-md bg-white border border-slate-200"
                    />
                  )
                ) : (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    Önizlenecek belge bulunamadı.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
