import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  CheckCircle,
  FileText,
  Upload,
  Download,
  Send,
  Mail,
  Eye,
  Shirt,
  Sparkles,
  Printer,
  ChevronDown,
  Layers,
  FolderOpen,
  Archive,
  Bell,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Phone,
  PhoneCall,
  Music,
  Share2,
  User,
  Copy
} from 'lucide-react';
import { Student, Ensemble, EventPlanningItem, EventParticipant, ParticipantDocument, ArchiveItem, CalendarEvent } from '../types';
import { getActiveSchoolName, getActiveSchoolLogo, loadAppSettings, getSafePdfLogoData } from '../utils/storage';
import jsPDF from 'jspdf';

interface EventPlanningModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  ensembles?: Ensemble[];
  archiveItems: ArchiveItem[];
  eventList: EventPlanningItem[];
  onSaveEventList: (events: EventPlanningItem[]) => void;
  onUpdateStudent?: (student: Student) => void;
  onShowNotification?: (msg: string) => void;
  onSaveArchiveItem?: (item: ArchiveItem) => void;
  onSaveCalendarEvent?: (event: CalendarEvent) => void;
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

export const EventPlanningModal: React.FC<EventPlanningModalProps> = ({
  isOpen,
  onClose,
  students,
  ensembles = [],
  archiveItems,
  eventList,
  onSaveEventList,
  onUpdateStudent,
  onShowNotification,
  onSaveArchiveItem,
  onSaveCalendarEvent
}) => {
  const backdropMouseDownRef = useRef(false);

  // Selected or active event
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    return eventList.length > 0 ? eventList[0].id : 'new';
  });

  // Current event form states
  const activeEvent = useMemo(() => {
    return eventList.find((e) => e.id === selectedEventId) || null;
  }, [eventList, selectedEventId]);

  // Form Fields
  const [title, setTitle] = useState<string>(() => {
    return activeEvent ? activeEvent.title : '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı Müzik Gösterisi';
  });
  const [date, setDate] = useState<string>(() => {
    return activeEvent ? activeEvent.date : new Date().toISOString().split('T')[0];
  });
  const [time, setTime] = useState<string>(() => {
    return activeEvent ? activeEvent.time : '10:30 - 12:00';
  });
  const [location, setLocation] = useState<string>(() => {
    return activeEvent ? activeEvent.location : 'Okul Konferans Salonu';
  });
  const [description, setDescription] = useState<string>(() => {
    return activeEvent?.description || 'Tüm okul orkestrası, keman grubu ve koronun sahne alacağı bayram konseri.';
  });
  const [status, setStatus] = useState<'Devam Ediyor' | 'Tamamlandı' | 'Tamamlanmadı'>(() => {
    return activeEvent?.status || 'Devam Ediyor';
  });
  const [reminder, setReminder] = useState<boolean>(() => {
    return activeEvent?.reminder !== false;
  });
  const [isArchived, setIsArchived] = useState<boolean>(() => {
    return !!activeEvent?.isArchived;
  });

  const [participants, setParticipants] = useState<EventParticipant[]>(() => {
    if (activeEvent?.participants) return activeEvent.participants;
    return students.slice(0, 5).map((s, idx) => ({
      studentId: s.id,
      role: idx === 0 ? 'Solist / Vokal' : idx === 1 ? 'Baş Keman' : idx === 2 ? 'Koro Soprano' : 'Ritim / Perküsyon',
      uniformSize: s.uniformSize || 'M',
      notes: 'Prova notaları verildi',
      attachmentName: undefined,
      attachmentUrl: undefined,
      attachmentType: undefined
    }));
  });

  // Filter for sidebar list (All, Devam Ediyor, Tamamlandı, Tamamlanmadı)
  const [sidebarStatusFilter, setSidebarStatusFilter] = useState<'all' | 'Devam Ediyor' | 'Tamamlandı' | 'Tamamlanmadı'>('all');

  // Student search query and multi-selection for adding participants
  const [searchStudentQuery, setSearchStudentQuery] = useState<string>('');
  const [isAddStudentOpen, setIsAddStudentOpen] = useState<boolean>(false);
  const [addParticipantTab, setAddParticipantTab] = useState<'student' | 'ensemble'>('student');
  const [selectedEnsembleToAdd, setSelectedEnsembleToAdd] = useState<string>('');
  const [selectedStudentIdsToAdd, setSelectedStudentIdsToAdd] = useState<string[]>([]);

  // Contact directory modal state
  const [isContactDirectoryOpen, setIsContactDirectoryOpen] = useState<boolean>(false);

  // Student Repertoire & Parent Share Modal State
  const [repertoireModalData, setRepertoireModalData] = useState<{
    student: Student;
    participantIndex: number;
    songs: string[];
    teacherNote: string;
  } | null>(null);

  // Archive modal picker for assigning documents from Archive
  const [archivePickerForIndex, setArchivePickerForIndex] = useState<number | null>(null);
  const [archiveSearchQuery, setArchiveSearchQuery] = useState<string>('');

  // Hover preview state for documents
  const [hoveredDoc, setHoveredDoc] = useState<{
    name: string;
    url: string;
    type: 'pdf' | 'image';
    x: number;
    y: number;
  } | null>(null);

  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  // Sync state when activeEvent changes
  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    const ev = eventList.find((e) => e.id === id);
    if (ev) {
      setTitle(ev.title);
      setDate(ev.date);
      setTime(ev.time);
      setLocation(ev.location);
      setDescription(ev.description || '');
      setStatus(ev.status || 'Devam Ediyor');
      setReminder(ev.reminder !== false);
      setIsArchived(!!ev.isArchived);
      setParticipants(ev.participants || []);
    } else {
      // New empty event
      setTitle('Yeni Etkinlik Planlaması');
      setDate(new Date().toISOString().split('T')[0]);
      setTime('14:00');
      setLocation('Müzik Salonu');
      setDescription('');
      setStatus('Devam Ediyor');
      setReminder(true);
      setIsArchived(false);
      setParticipants([]);
    }
  };

  // Add participant to the current event
  const handleAddParticipant = (student: Student) => {
    if (participants.some((p) => p.studentId === student.id)) {
      if (onShowNotification) onShowNotification(`${student.fullName} zaten etkinliğe eklenmiş.`);
      return;
    }
    const autoSize = student.uniformSize || 'M';

    setParticipants((prev) => [
      ...prev,
      {
        studentId: student.id,
        role: student.instrumentInfo?.playsInstrument
          ? `${student.instrumentInfo.instrumentName || 'Müzisyen'}`
          : 'Koro Üyesi',
        uniformSize: autoSize,
        notes: '',
        repertoireSongs: [],
        attachments: [],
        attachmentName: undefined,
        attachmentUrl: undefined,
        attachmentType: undefined
      }
    ]);
    if (onShowNotification) onShowNotification(`${student.fullName} etkinliğe eklendi. (Dilerseniz başka öğrenci seçmeye devam edebilirsiniz)`);
  };

  // Add multiple selected students at once
  const handleAddSelectedStudents = () => {
    if (selectedStudentIdsToAdd.length === 0) return;
    const selectedList = students.filter((s) => selectedStudentIdsToAdd.includes(s.id));
    let addedCount = 0;
    setParticipants((prev) => {
      const existingIds = new Set(prev.map((p) => p.studentId));
      const newItems: EventParticipant[] = [];
      selectedList.forEach((student) => {
        if (!existingIds.has(student.id)) {
          addedCount++;
          newItems.push({
            studentId: student.id,
            role: student.instrumentInfo?.playsInstrument
              ? `${student.instrumentInfo.instrumentName || 'Müzisyen'}`
              : 'Koro Üyesi',
            uniformSize: student.uniformSize || 'M',
            notes: '',
            repertoireSongs: [],
            attachments: [],
            attachmentName: undefined,
            attachmentUrl: undefined,
            attachmentType: undefined
          });
        }
      });
      return [...prev, ...newItems];
    });
    setSelectedStudentIdsToAdd([]);
    setIsAddStudentOpen(false);
    setSearchStudentQuery('');
    if (onShowNotification) {
      onShowNotification(`${addedCount} öğrenci başarıyla etkinliğe eklendi.`);
    }
  };

  // Add entire Ensemble / Club members to event
  const handleAddEnsembleParticipants = (ens: Ensemble) => {
    const memberIds = ens.studentIds || [];
    const ensembleStudents = students.filter(
      (s) => memberIds.includes(s.id) || s.assignedEnsembleIds?.includes(ens.id)
    );

    if (ensembleStudents.length === 0) {
      if (onShowNotification) onShowNotification(`"${ens.name}" topluluğunda kayıtlı öğrenci bulunamadı.`);
      return;
    }

    let addedCount = 0;
    setParticipants((prev) => {
      const existingIds = new Set(prev.map((p) => p.studentId));
      const newItems: EventParticipant[] = [];

      ensembleStudents.forEach((student) => {
        if (!existingIds.has(student.id)) {
          addedCount++;
          newItems.push({
            studentId: student.id,
            role: `${ens.name} Üyesi`,
            uniformSize: student.uniformSize || 'M',
            notes: `${ens.name} kadrosu`,
            attachments: [],
            attachmentName: undefined,
            attachmentUrl: undefined,
            attachmentType: undefined
          });
        }
      });

      return [...prev, ...newItems];
    });

    setIsAddStudentOpen(false);
    if (onShowNotification) {
      onShowNotification(
        addedCount > 0
          ? `"${ens.name}" kulübünden ${addedCount} öğrenci etkinliğe eklendi!`
          : `"${ens.name}" üyelerinin tamamı zaten etkinlikte ekli.`
      );
    }
  };

  const handleRemoveParticipant = (index: number) => {
    setParticipants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateParticipant = (index: number, field: keyof EventParticipant, value: any) => {
    setParticipants((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, [field]: value } : p))
    );
    if (field === 'uniformSize' && onUpdateStudent) {
      const targetParticipant = participants[index];
      if (targetParticipant) {
        const student = students.find((s) => s.id === targetParticipant.studentId);
        if (student && student.uniformSize !== value) {
          onUpdateStudent({ ...student, uniformSize: value });
        }
      }
    }
  };

  // Handle direct file upload for participant assignment (Supports multiple documents)
  const handleFileUploadForParticipant = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (fileList.length === 0) return;

    let processedCount = 0;
    fileList.forEach((file: File) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImage =
        file.type.startsWith('image/') ||
        file.name.toLowerCase().endsWith('.png') ||
        file.name.toLowerCase().endsWith('.jpg') ||
        file.name.toLowerCase().endsWith('.jpeg');

      if (!isPdf && !isImage) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const newDoc: ParticipantDocument = {
          id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: file.name,
          url: dataUrl,
          type: isPdf ? 'pdf' : 'image',
          uploadedAt: new Date().toISOString()
        };

        setParticipants((prev) =>
          prev.map((p, idx) => {
            if (idx !== index) return p;
            const currentList = p.attachments || (p.attachmentName && p.attachmentUrl ? [{
              id: `doc-legacy-${p.studentId}`,
              name: p.attachmentName,
              url: p.attachmentUrl,
              type: p.attachmentType || 'image'
            }] : []);

            return {
              ...p,
              attachments: [...currentList, newDoc],
              attachmentName: file.name,
              attachmentUrl: dataUrl,
              attachmentType: isPdf ? 'pdf' : 'image'
            };
          })
        );
      };
      reader.readAsDataURL(file);
      processedCount++;
    });

    if (onShowNotification) {
      onShowNotification(`${fileList.length} belge başarıyla öğrenci görev belgelerine eklendi.`);
    }
    e.target.value = '';
  };

  // Assign document from Archive to participant (Supports multiple documents)
  const handleAssignFromArchive = (item: ArchiveItem) => {
    if (archivePickerForIndex === null) return;
    const isPdf = item.fileType === 'pdf';
    const newDoc: ParticipantDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: item.fileName || item.title,
      url: item.fileUrl || '',
      type: isPdf ? 'pdf' : 'image',
      songTitle: item.title,
      uploadedAt: new Date().toISOString()
    };

    setParticipants((prev) =>
      prev.map((p, idx) => {
        if (idx !== archivePickerForIndex) return p;
        const currentList = p.attachments || (p.attachmentName && p.attachmentUrl ? [{
          id: `doc-legacy-${p.studentId}`,
          name: p.attachmentName,
          url: p.attachmentUrl,
          type: p.attachmentType || 'image'
        }] : []);

        return {
          ...p,
          attachments: [...currentList, newDoc],
          attachmentName: item.fileName || item.title,
          attachmentUrl: item.fileUrl,
          attachmentType: isPdf ? 'pdf' : 'image'
        };
      })
    );
    setArchivePickerForIndex(null);
    setArchiveSearchQuery('');
    if (onShowNotification) {
      onShowNotification(`"${item.title}" arşivden başarıyla görev belgesi olarak atandı.`);
    }
  };

  // Remove specific document from participant
  const handleRemoveAttachment = (participantIdx: number, docId?: string) => {
    setParticipants((prev) =>
      prev.map((p, idx) => {
        if (idx !== participantIdx) return p;
        if (docId && p.attachments) {
          const filtered = p.attachments.filter((d) => d.id !== docId);
          return {
            ...p,
            attachments: filtered,
            attachmentName: filtered.length > 0 ? filtered[filtered.length - 1].name : undefined,
            attachmentUrl: filtered.length > 0 ? filtered[filtered.length - 1].url : undefined,
            attachmentType: filtered.length > 0 ? filtered[filtered.length - 1].type : undefined
          };
        }
        return {
          ...p,
          attachments: [],
          attachmentName: undefined,
          attachmentUrl: undefined,
          attachmentType: undefined
        };
      })
    );
  };

  // Save current event to list and calendar reminder
  const handleSaveCurrentEvent = () => {
    if (!title.trim()) {
      if (onShowNotification) onShowNotification('Lütfen etkinliğin adını giriniz.');
      return;
    }

    const currentId = selectedEventId === 'new' ? `ev-${Date.now()}` : selectedEventId;
    const updatedItem: EventPlanningItem = {
      id: currentId,
      title: title.trim(),
      date,
      time,
      location,
      description,
      status,
      reminder,
      isArchived,
      participants,
      createdAt: activeEvent?.createdAt || new Date().toISOString()
    };

    let nextList: EventPlanningItem[];
    if (eventList.some((e) => e.id === currentId)) {
      nextList = eventList.map((e) => (e.id === currentId ? updatedItem : e));
    } else {
      nextList = [updatedItem, ...eventList];
    }

    onSaveEventList(nextList);
    setSelectedEventId(currentId);

    // Sync to Calendar & Reminders if enabled
    if (reminder && onSaveCalendarEvent) {
      const calEvt: CalendarEvent = {
        id: `cal-${currentId}`,
        title: `[Etkinlik] ${title.trim()}`,
        date,
        time,
        location,
        type: 'konser',
        priority: 'yuksek',
        reminder: true,
        completed: status === 'Tamamlandı',
        isCompleted: status === 'Tamamlandı',
        description: `${title.trim()} (${location}). ${participants.length} öğrenci katılımcı. Durum: ${status}`,
        assignedStudentIds: participants.map((p) => p.studentId)
      };
      onSaveCalendarEvent(calEvt);
    }

    if (onShowNotification) {
      onShowNotification(
        `"${title}" etkinliği ve hatırlatıcı başarıyla kaydedildi! (${status})`
      );
    }
  };

  // Backup completed event into Archive
  const handleArchiveBackup = () => {
    if (!title.trim()) return;
    const currentId = selectedEventId === 'new' ? `ev-${Date.now()}` : selectedEventId;

    if (onSaveArchiveItem) {
      const newArchiveItem: ArchiveItem = {
        id: `arch-ev-${Date.now()}`,
        title: `[${status}] ${title.trim()}`,
        category: 'etkinlik',
        fileType: 'pdf',
        fileUrl: '',
        fileName: `${title.trim().replace(/\s+/g, '_')}_Etkinlik_Plani.pdf`,
        uploadedAt: new Date().toISOString(),
        tags: ['Etkinlik', status, date, location],
        description: `Tarih: ${date} ${time} | Yer: ${location} | Katılımcı: ${participants.length} öğrenci | Durum: ${status} | Açıklama: ${description}`
      };
      onSaveArchiveItem(newArchiveItem);
    }

    setIsArchived(true);
    setStatus('Tamamlandı');

    const updatedItem: EventPlanningItem = {
      id: currentId,
      title: title.trim(),
      date,
      time,
      location,
      description,
      status: 'Tamamlandı',
      reminder,
      isArchived: true,
      participants,
      createdAt: activeEvent?.createdAt || new Date().toISOString()
    };

    let nextList: EventPlanningItem[];
    if (eventList.some((e) => e.id === currentId)) {
      nextList = eventList.map((e) => (e.id === currentId ? updatedItem : e));
    } else {
      nextList = [updatedItem, ...eventList];
    }
    onSaveEventList(nextList);
    setSelectedEventId(currentId);

    if (onShowNotification) {
      onShowNotification(`"${title}" etkinliği başarıyla arşive yedeklendi ve tamamlandı olarak işaretlendi!`);
    }
  };

  // Export Event to PDF
  const handleExportPdf = async () => {
    try {
      setIsGeneratingPdf(true);
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const activeSchool = getActiveSchoolName();
      const safeLogo = await getSafePdfLogoData();

      let curY = 16;
      if (safeLogo) {
        try {
          doc.addImage(safeLogo.dataUrl, safeLogo.format, 14, 10, 18, 18);
        } catch (logoErr) {
          console.warn('PDF logo render warning:', logoErr);
        }
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(trToEn(activeSchool.toUpperCase()), safeLogo ? 36 : 14, curY);

      curY += 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70, 70, 70);
      doc.text(
        'MUZIK VE SAHNE SANATLARI ZUMRE BASKANLIGI - RESMI ETKINLIK PROGRAMI',
        safeLogo ? 36 : 14,
        curY
      );

      curY += 10;
      doc.setDrawColor(200, 200, 200);
      doc.line(14, curY, 196, curY);

      curY += 8;
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(trToEn(title), 14, curY);

      curY += 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      doc.text(
        `Tarih: ${date}   |   Saat: ${trToEn(time)}   |   Yer: ${trToEn(location)}   |   Durum: ${trToEn(status)}`,
        14,
        curY
      );

      if (description) {
        curY += 6;
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(100, 100, 100);
        doc.text(`Aciklama: ${trToEn(description)}`, 14, curY, { maxWidth: 180 });
        curY += 3;
      }

      curY += 8;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`KATILIMCI OGRENCI LISTESI (${participants.length} Ogrenci)`, 14, curY);

      curY += 4;
      // Table Header
      doc.setFillColor(241, 245, 249);
      doc.rect(14, curY, 182, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text('#', 16, curY + 5);
      doc.text('No', 22, curY + 5);
      doc.text('Ogrenci Adi Soyadi', 38, curY + 5);
      doc.text('Sinif', 90, curY + 5);
      doc.text('Etkinlik Gorevi', 108, curY + 5);
      doc.text('Beden', 148, curY + 5);
      doc.text('Not / Belge', 165, curY + 5);

      curY += 7;
      doc.setFont('helvetica', 'normal');
      participants.forEach((p, idx) => {
        if (curY > 265) {
          doc.addPage();
          curY = 20;
        }
        const st = students.find((s) => s.id === p.studentId);
        const isEven = idx % 2 === 1;
        if (isEven) {
          doc.setFillColor(248, 250, 252);
          doc.rect(14, curY, 182, 6.5, 'F');
        }
        doc.setTextColor(30, 41, 59);
        doc.text(String(idx + 1), 16, curY + 4.5);
        doc.text(st?.studentNumber || '-', 22, curY + 4.5);
        doc.text(trToEn(st?.fullName || 'Ogrenci'), 38, curY + 4.5);
        doc.text(trToEn(st?.grade || '-'), 90, curY + 4.5);
        doc.text(trToEn(p.role || '-'), 108, curY + 4.5);
        doc.text(trToEn(p.uniformSize || '-'), 148, curY + 4.5);

        const docsSummary = p.attachments && p.attachments.length > 0
          ? `${p.attachments.length} Belge: ${p.attachments.map(d => d.name).join(', ')}`
          : p.attachmentName || p.notes || '-';
        doc.text(trToEn(docsSummary), 165, curY + 4.5, { maxWidth: 30 });
        curY += 6.5;
      });

      // 4. NOTA KİTAPÇIĞI & ETKİNLİK REPERTUARI (SESLENDİRİLECEK ESERLER)
      const allRepertoireEntries: Array<{ song: string; studentName: string; role: string }> = [];
      participants.forEach((p) => {
        const st = students.find((s) => s.id === p.studentId);
        const stName = st ? st.fullName : 'Öğrenci';
        if (p.repertoireSongs && p.repertoireSongs.length > 0) {
          p.repertoireSongs.forEach((song) => {
            allRepertoireEntries.push({ song, studentName: stName, role: p.role });
          });
        } else if (p.attachmentName) {
          allRepertoireEntries.push({ song: p.attachmentName, studentName: stName, role: p.role });
        }
      });

      if (allRepertoireEntries.length > 0) {
        if (curY > 230) {
          doc.addPage();
          curY = 20;
        } else {
          curY += 8;
        }

        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(79, 70, 229);
        doc.text(`ETKINLIK REPERTUARI & NOTA KITAPCIGI (${allRepertoireEntries.length} Eser / Calisma)`, 14, curY);

        curY += 4;
        doc.setFillColor(238, 242, 255);
        doc.rect(14, curY, 182, 6.5, 'F');
        doc.setFontSize(7.5);
        doc.setTextColor(55, 48, 163);
        doc.text('#', 16, curY + 4.5);
        doc.text('Eser / Nota Adi', 24, curY + 4.5);
        doc.text('Seslendiren / Gorevli Ogrenci', 110, curY + 4.5);
        doc.text('Gorevi', 160, curY + 4.5);

        curY += 6.5;
        doc.setFont('helvetica', 'normal');
        allRepertoireEntries.forEach((entry, repIdx) => {
          if (curY > 265) {
            doc.addPage();
            curY = 20;
          }
          if (repIdx % 2 === 1) {
            doc.setFillColor(249, 250, 251);
            doc.rect(14, curY, 182, 6, 'F');
          }
          doc.setTextColor(30, 41, 59);
          doc.text(String(repIdx + 1), 16, curY + 4);
          doc.text(trToEn(entry.song), 24, curY + 4, { maxWidth: 84 });
          doc.text(trToEn(entry.studentName), 110, curY + 4, { maxWidth: 48 });
          doc.text(trToEn(entry.role), 160, curY + 4, { maxWidth: 34 });
          curY += 6;
        });
      }

      // 5. RESMİ KURUM ONAY VE İMZA BÖLÜMÜ (Antetli & Mühürlü Resmi Blok)
      const settings = loadAppSettings();
      if (curY > 215) {
        doc.addPage();
        curY = 22;
      } else {
        curY += 12;
      }
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.4);
      doc.line(14, curY, 196, curY);

      curY += 6;
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, curY, 182, 34, 2, 2, 'FD');

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(trToEn(`${activeSchool.toUpperCase()} - YONETIM & RESMI ZUMRE ONAYI`), 18, curY + 6);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(trToEn(`Duzenlenme Tarihi: ${new Date().toLocaleDateString('tr-TR')} | Belge No: ETK-${date.replace(/-/g, '')}`), 18, curY + 11);

      // 3 signature blocks
      const sigY = curY + 18;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);

      const teacherName = settings.teacherName || 'Muzik Zumre Baskani';
      const directorName = settings.principalName || 'Okul Muduru';

      doc.text(trToEn(teacherName), 22, sigY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('Muzik Zumre Baskani', 22, sigY + 4);
      doc.text('Imza: .................................', 22, sigY + 10);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text('Etkinlik Koordinatorlugu', 88, sigY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('Kultur & Sanat Birimi', 88, sigY + 4);
      doc.text('Onay: .................................', 88, sigY + 10);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(trToEn(directorName), 148, sigY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text('Okul Muduru (Kase/Muhur)', 148, sigY + 4);
      doc.text('Onay: .................................', 148, sigY + 10);

      doc.save(`${trToEn(title).replace(/\s+/g, '_')}_Etkinlik_Plani.pdf`);
      if (onShowNotification) {
        onShowNotification('Etkinlik resmi logolu PDF olarak indirildi.');
      }
    } catch (err) {
      console.error(err);
      if (onShowNotification) onShowNotification('PDF çıktısı alınırken bir hata oluştu.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Generate and share Student Repertoire & Performance Document for Parents
  const handleGenerateStudentRepertoirePdf = async (
    student: Student,
    songsList: string[],
    instructionNotes: string,
    action: 'download' | 'whatsapp' | 'email'
  ) => {
    try {
      const activeSchool = getActiveSchoolName();
      const safeLogo = await getSafePdfLogoData();
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = 210;
      const margin = 16;
      let curY = 16;

      if (safeLogo) {
        try {
          doc.addImage(safeLogo.dataUrl, safeLogo.format, margin, 12, 18, 18);
        } catch {}
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(trToEn(activeSchool.toUpperCase()), safeLogo ? 38 : margin, curY);
      curY += 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70, 70, 70);
      doc.text('MUZIK VE SAHNE SANATLARI ZUMRE BASKANLIGI', safeLogo ? 38 : margin, curY);

      curY += 10;
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(0.8);
      doc.line(margin, curY, pageWidth - margin, curY);

      curY += 9;
      doc.setFillColor(243, 244, 246);
      doc.rect(margin, curY, pageWidth - margin * 2, 12, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text(trToEn('OGRENCI ETKINLIK REPERTUARI & SAHNE CALISMA BELGESI'), margin + 4, curY + 7.5);

      curY += 18;
      // Student & Event Info Card
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, curY, pageWidth - margin * 2, 34, 'FD');

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Ogrenci: ${trToEn(student.fullName)}`, margin + 5, curY + 7);
      doc.text(`Sinif: ${trToEn(student.grade || '-')}`, margin + 5, curY + 14);
      doc.text(`Enstruman / Brans: ${trToEn(student.instrumentInfo?.instrumentName || 'Muzik')}`, margin + 5, curY + 21);
      doc.text(`Veli: ${trToEn(student.parentInfo?.motherName || student.parentInfo?.fatherName || 'Sayin Velimiz')}`, margin + 5, curY + 28);

      doc.text(`Etkinlik: ${trToEn(title)}`, margin + 95, curY + 7);
      doc.text(`Tarih: ${date} | Saat: ${trToEn(time)}`, margin + 95, curY + 14);
      doc.text(`Yer / Sahne: ${trToEn(location)}`, margin + 95, curY + 21);
      doc.text(`Etkinlik Durumu: ${trToEn(status)}`, margin + 95, curY + 28);

      curY += 42;
      // Repertoire Section
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(79, 70, 229);
      doc.text(trToEn('ETKINLIKTE CALACAGI / SESLENDIRECEGI ESERLER & NOTALAR:'), margin, curY);

      curY += 6;
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);

      if (songsList.length === 0) {
        doc.text('- Henuz ozel eser secilmedi (Genel topluluk sarkilari calinacaktir).', margin + 4, curY + 4);
        curY += 10;
      } else {
        songsList.forEach((song, idx) => {
          doc.setFillColor(249, 250, 251);
          doc.rect(margin, curY, pageWidth - margin * 2, 7.5, 'F');
          doc.setFont('helvetica', 'bold');
          doc.text(`${idx + 1}.`, margin + 3, curY + 5);
          doc.setFont('helvetica', 'normal');
          doc.text(trToEn(song), margin + 10, curY + 5);
          curY += 9;
        });
      }

      curY += 4;
      // Instructions / Notes
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('OGRETMEN NOTU & YONERGE:', margin, curY);

      curY += 5;
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const noteText = instructionNotes.trim() ||
        `${title} kapsaminda ogrencimizin seslendirecegi parcalarin provasi tamamlanmistir. Lutfen sonraki provamiza ve etkinlik saatine kadar eserleri calisiniz.`;
      const splitNotes = doc.splitTextToSize(trToEn(noteText), pageWidth - margin * 2);
      doc.text(splitNotes, margin, curY);

      curY += splitNotes.length * 5 + 16;
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, curY, pageWidth - margin, curY);
      curY += 7;
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(trToEn(activeSchool), margin, curY);
      doc.setFont('helvetica', 'normal');
      doc.text('Muzik Zumre Ogretmenligi', pageWidth - margin - 50, curY);

      const fileName = `${trToEn(student.fullName).replace(/\s+/g, '_')}_${trToEn(title).replace(/\s+/g, '_')}_Repertuvar.pdf`;
      doc.save(fileName);

      const phone = student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || student.studentPhone || '';
      const email = student.parentInfo?.motherEmail || student.parentInfo?.fatherEmail || student.studentEmail || '';

      if (action === 'whatsapp') {
        const lines = [
          `🎵 *${activeSchool.toUpperCase()} - ETKİNLİK REPERTUAR & ŞARKI BİLGİLENDİRMESİ*`,
          `━━━━━━━━━━━━━━━━━━━━`,
          `Sevgili *${student.fullName}* ve Sayın Velimiz,`,
          `"${title}" etkinliğinde öğrencimizin çalacağı / seslendireceği şarkılar ve sahne programı belirlenmiştir:`,
          `📅 *Tarih:* ${date}  ⏰ *Saat:* ${time}`,
          `📍 *Yer:* ${location}`,
          `📌 *Etkinlikte Çalacağı Parçalar:*`,
          ...songsList.map((s, idx) => `  ${idx + 1}. ${s}`),
          `💬 *Öğretmen Notu & Yönerge:*`,
          `${instructionNotes || 'Lütfen etkinlik gününe kadar partisyonları dikkatle çalışınız.'}`,
          `━━━━━━━━━━━━━━━━━━━━`,
          `📄 *Resmi Etkinlik Repertuvar Belgesi:* ${fileName} (Cihazınıza tam sayfa PDF olarak kaydedildi, sohbete dosya eki olarak gönderebilirsiniz.)`
        ];
        const text = encodeURIComponent(lines.join('\n'));
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        const phoneParam = cleanPhone ? `phone=${cleanPhone}&` : '';
        window.open(`https://api.whatsapp.com/send?${phoneParam}text=${text}`, '_blank');
        if (onShowNotification) {
          onShowNotification(`"${fileName}" indirildi ve WhatsApp açıldı!`);
        }
      } else if (action === 'email') {
        const subject = encodeURIComponent(`[${activeSchool}] ${title} - ${student.fullName} Sahne & Repertuvar Bilgisi`);
        const body = encodeURIComponent(
          `Sayın Velimiz,\n\n"${title}" etkinliğinde ${student.fullName} isimli öğrencimizin seslendireceği eserler ve sahne programı resmi antetli PDF olarak hazırlanmış ve indirilmiştir:\n\n• Tarih: ${date} ${time}\n• Yer: ${location}\n• Eserler:\n${songsList.map((s, i) => `  ${i + 1}. ${s}`).join('\n')}\n\nNot: ${instructionNotes}\n\nİyi çalışmalar dileriz.\n${activeSchool}`
        );
        window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
        if (onShowNotification) {
          onShowNotification(`"${fileName}" indirildi ve e-posta hazırlandı!`);
        }
      } else {
        if (onShowNotification) {
          onShowNotification(`"${fileName}" başarıyla PDF olarak indirildi.`);
        }
      }
    } catch (err) {
      console.error('Student Repertoire PDF error:', err);
    }
  };

  // Share Event via WhatsApp
  const handleShareWhatsApp = () => {
    const activeSchool = getActiveSchoolName();
    const text =
      `🎼 *${activeSchool.toUpperCase()}*\n` +
      `📅 *ETKİNLİK PLANI:* ${title.toUpperCase()}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `📍 *Yer / Salon:* ${location}\n` +
      `⏱️ *Tarih & Saat:* ${date} (${time})\n` +
      `📊 *Durum:* ${status}\n` +
      `👥 *Katılımcı Sayısı:* ${participants.length} Öğrenci\n` +
      (description ? `📝 *Açıklama:* ${description}\n` : '') +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `👥 *GÖREVLİ ÖĞRENCİ KADROSU:*\n` +
      participants
        .map((p, idx) => {
          const st = students.find((s) => s.id === p.studentId);
          return `${idx + 1}. ${st?.fullName || 'Öğrenci'} (${st?.grade || ''}) - ${p.role}${
            p.uniformSize ? ` [Beden: ${p.uniformSize}]` : ''
          }`;
        })
        .join('\n') +
      `\n━━━━━━━━━━━━━━━━━━━━\n` +
      `İyi çalışmalar ve başarılar dileriz.\nMüzik Zümre Başkanlığı`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Share Event via Email
  const handleShareEmail = () => {
    const activeSchool = getActiveSchoolName();
    const subject = `${activeSchool} - Etkinlik Planı: ${title} (${date})`;
    const body =
      `${activeSchool}\nMüzik Zümre Başkanlığı Etkinlik ve Görev Planı\n\n` +
      `Etkinlik Adı: ${title}\n` +
      `Tarih: ${date}\n` +
      `Saat: ${time}\n` +
      `Yer: ${location}\n` +
      `Durum: ${status}\n` +
      (description ? `Açıklama: ${description}\n\n` : '\n') +
      `Katılımcı Öğrenci Kadrosu (${participants.length} Kişi):\n` +
      participants
        .map((p, idx) => {
          const st = students.find((s) => s.id === p.studentId);
          return `${idx + 1}. ${st?.fullName || 'Öğrenci'} (${st?.grade || ''}) - Görev: ${p.role}${
            p.uniformSize ? ` | Beden: ${p.uniformSize}` : ''
          }${p.notes ? ` | Not: ${p.notes}` : ''}`;
        })
        .join('\n') +
      `\n\nMüzik Zümre Başkanlığı`;

    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // Delete event
  const handleDeleteEvent = (id: string) => {
    const nextList = eventList.filter((e) => e.id !== id);
    onSaveEventList(nextList);
    if (nextList.length > 0) {
      handleSelectEvent(nextList[0].id);
    } else {
      handleSelectEvent('new');
    }
    if (onShowNotification) onShowNotification('Etkinlik silindi.');
  };

  // Filter students for participant adding
  const availableStudentsForAdd = useMemo(() => {
    const existingIds = new Set(participants.map((p) => p.studentId));
    const q = searchStudentQuery.trim().toLowerCase();
    return students
      .filter((s) => !existingIds.has(s.id))
      .filter((s) => {
        if (!q) return true;
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.studentNumber.toLowerCase().includes(q) ||
          s.grade.toLowerCase().includes(q)
        );
      });
  }, [students, participants, searchStudentQuery]);

  // Filter archive items
  const filteredArchiveItems = useMemo(() => {
    const q = archiveSearchQuery.trim().toLowerCase();
    return archiveItems.filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.authorOrComposer && item.authorOrComposer.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [archiveItems, archiveSearchQuery]);

  // Filtered sidebar events
  const filteredEventList = useMemo(() => {
    if (sidebarStatusFilter === 'all') return eventList;
    return eventList.filter((e) => (e.status || 'Devam Ediyor') === sidebarStatusFilter);
  }, [eventList, sidebarStatusFilter]);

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
        className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in zoom-in-95"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-400/30 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white truncate">
                  Etkinlik & Konser Planlama Modülü
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                    status === 'Tamamlandı'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : status === 'Tamamlanmadı'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                      : 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30'
                  }`}
                >
                  {status === 'Tamamlandı' ? '✓ Tamamlandı' : status === 'Tamamlanmadı' ? '✕ Tamamlanmadı' : '⏳ Devam Ediyor'}
                </span>
                {isArchived && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                    📦 Arşivde Yedekli
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {getActiveSchoolName()} • Etkinlik planı, görev dağılımı, PDF, WhatsApp, Arşiv ve Hatırlatıcı
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Export PDF Button */}
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isGeneratingPdf}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
              title="Etkinliği Logolu Resmi PDF Çıktısına Çevir"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'PDF İndir'}</span>
            </button>

            {/* WhatsApp Button */}
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Etkinliği WhatsApp İle Paylaş"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>

            {/* Email Button */}
            <button
              type="button"
              onClick={handleShareEmail}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Etkinliği E-Posta İle Gönder"
            >
              <Mail className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">E-Posta</span>
            </button>

            {/* Archive Backup Button */}
            <button
              type="button"
              onClick={handleArchiveBackup}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isArchived
                  ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
              }`}
              title="Tamamlanan Etkinliği Arşive Yedekle"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{isArchived ? 'Arşivde Güncelle' : 'Arşive Yedekle'}</span>
            </button>

            {/* Save Button */}
            <button
              type="button"
              onClick={handleSaveCurrentEvent}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Kaydet</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub Header & Event Switcher */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap overflow-x-auto">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Filtre:</span>
            {(['all', 'Devam Ediyor', 'Tamamlandı', 'Tamamlanmadı'] as const).map((filterOpt) => (
              <button
                key={filterOpt}
                type="button"
                onClick={() => setSidebarStatusFilter(filterOpt)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  sidebarStatusFilter === filterOpt
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {filterOpt === 'all'
                  ? `Tümü (${eventList.length})`
                  : filterOpt === 'Devam Ediyor'
                  ? `Devam Edenler (${eventList.filter((e) => (e.status || 'Devam Ediyor') === 'Devam Ediyor').length})`
                  : filterOpt === 'Tamamlandı'
                  ? `Tamamlananlar (${eventList.filter((e) => e.status === 'Tamamlandı').length})`
                  : `Tamamlanmayanlar (${eventList.filter((e) => e.status === 'Tamamlanmadı').length})`}
              </button>
            ))}

            <div className="h-4 w-px bg-slate-300 mx-1" />

            {filteredEventList.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => handleSelectEvent(ev.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedEventId === ev.id
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{ev.title}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded-full font-black ${
                    ev.status === 'Tamamlandı'
                      ? 'bg-emerald-100 text-emerald-800'
                      : ev.status === 'Tamamlanmadı'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {ev.status || 'Devam Ediyor'}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleSelectEvent('new')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedEventId === 'new'
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Etkinlik Ekle</span>
            </button>
          </div>

          {selectedEventId !== 'new' && (
            <button
              type="button"
              onClick={() => handleDeleteEvent(selectedEventId)}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Bu Etkinliği Sil</span>
            </button>
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Top Form: Event Info (Etkinlik Adı, Tarih, Saat, Yer, Durum, Hatırlatıcı) */}
          <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Etkinlik Temel Bilgileri & Durumu</span>
              </h4>

              {/* Status Badge Indicator */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-600">Etkinlik Durumu:</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className={`px-3 py-1 rounded-xl text-xs font-extrabold border cursor-pointer focus:outline-none transition-all shadow-2xs ${
                    status === 'Tamamlandı'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : status === 'Tamamlanmadı'
                      ? 'bg-rose-50 text-rose-800 border-rose-300'
                      : 'bg-blue-50 text-blue-800 border-blue-300'
                  }`}
                >
                  <option value="Devam Ediyor">⏳ Devam Ediyor</option>
                  <option value="Tamamlandı">✅ Tamamlandı (Arşive Hazır)</option>
                  <option value="Tamamlanmadı">❌ Tamamlanmadı</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <span>Etkinliğin Adı *</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: 23 Nisan Çocuk Bayramı Konseri, Bahar Dinletisi..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-indigo-600" />
                  <span>Tarih *</span>
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-indigo-600" />
                  <span>Saat *</span>
                </label>
                <input
                  type="text"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  placeholder="Örn: 10:30 - 12:00 veya 14:00"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-indigo-600" />
                  <span>Yer / Salon *</span>
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Örn: Okul Konferans Salonu, Tiyatro Sahnesi, Açık Alan..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Etkinlik Açıklaması / Prova Notu</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Etkinlik hakkında ek bilgi veya kıyafet yönergesi..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:border-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Reminder & Notification Option */}
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminder}
                  onChange={(e) => setReminder(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-500" />
                  Tarihi Hatırlatıcıya & Ajandaya Kaydet (Yaklaştığında otomatik uyar)
                </span>
              </label>

              {status === 'Tamamlandı' && !isArchived && (
                <button
                  type="button"
                  onClick={handleArchiveBackup}
                  className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Bu Tamamlanan Etkinliği Arşive Yedekle</span>
                </button>
              )}
            </div>
          </div>

          {/* Section: Participants & Assignments Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Katılımcı Öğrenciler, Görevler, Belgeler ve Beden Ölçüleri
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Toplam {participants.length} öğrenci görevlendirildi. Belge üzerine fareyi tutarak canlı önizleyebilirsiniz.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsContactDirectoryOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 border border-emerald-300 shadow-2xs transition-colors cursor-pointer"
                  title="Katılımcı öğrencilerin ve velilerin telefon & iletişim rehberini görüntüle"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>İletişim Rehberi ({participants.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAddParticipantTab('ensemble');
                    setIsAddStudentOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold flex items-center gap-1.5 border border-blue-300 shadow-2xs transition-colors cursor-pointer"
                  title="Etkinliğe koro, orkestra veya enstrüman kulübü topluca ekle"
                >
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>Kulüp / Topluluk Ekle</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAddParticipantTab('student');
                    setIsAddStudentOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Öğrenci Ekle</span>
                </button>
              </div>
            </div>

            {/* Participants Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">#</th>
                      <th className="py-3 px-3">Öğrenci No & Ad Soyad</th>
                      <th className="py-3 px-3">Sınıf</th>
                      <th className="py-3 px-3">Etkinlikteki Görevi *</th>
                      <th className="py-3 px-3">Beden Ölçüsü</th>
                      <th className="py-3 px-3">Atanan Belge (PDF/PNG/JPEG)</th>
                      <th className="py-3 px-3">Ek Not</th>
                      <th className="py-3 px-3 w-12 text-center">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participants.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          Etkinliğe henüz öğrenci atanmadı. Yukarıdaki "Öğrenci Ekle" butonuna basarak kadronuzu oluşturun.
                        </td>
                      </tr>
                    ) : (
                      participants.map((p, idx) => {
                        const student = students.find((s) => s.id === p.studentId);
                        return (
                          <tr key={p.studentId} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2 min-w-[170px]">
                                <span className="font-mono text-xs font-bold text-blue-700">
                                  #{student?.studentNumber || '—'}
                                </span>
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-900 block truncate">
                                    {student?.fullName || 'Bilinmeyen Öğrenci'}
                                  </span>
                                  {student && (
                                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 truncate mt-0.5">
                                      <Phone className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                                      <span>
                                        {student.parentInfo?.motherPhone || student.parentInfo?.fatherPhone || student.studentPhone || 'Tel yok'}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-600">
                              {student?.grade || '—'}
                            </td>
                            <td className="py-2.5 px-3 min-w-[150px]">
                              <input
                                type="text"
                                value={p.role}
                                onChange={(e) => handleUpdateParticipant(idx, 'role', e.target.value)}
                                placeholder="Örn: Solist, Baş Keman..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:border-indigo-500 outline-none"
                              />
                            </td>
                            <td className="py-2.5 px-3 min-w-[110px]">
                              <select
                                value={p.uniformSize || ''}
                                onChange={(e) => handleUpdateParticipant(idx, 'uniformSize', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-amber-900 focus:border-indigo-500 outline-none"
                              >
                                <option value="">Seçiniz</option>
                                <option value="XXS">XXS (Ekstra Küçük)</option>
                                <option value="XS">XS</option>
                                <option value="S">S (Small)</option>
                                <option value="M">M (Medium)</option>
                                <option value="L">L (Large)</option>
                                <option value="XL">XL (Ekstra Büyük)</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3 min-w-[240px]">
                              <div className="space-y-1.5">
                                {/* Multiple Attachment Badges */}
                                {p.attachments && p.attachments.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {p.attachments.map((doc) => (
                                      <div
                                        key={doc.id}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[11px]"
                                      >
                                        <span
                                          onMouseEnter={(e) => {
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            setHoveredDoc({
                                              name: doc.name,
                                              url: doc.url,
                                              type: doc.type,
                                              x: rect.right + 10,
                                              y: rect.top
                                            });
                                          }}
                                          onMouseLeave={() => setHoveredDoc(null)}
                                          className="text-indigo-950 font-semibold truncate max-w-[110px] cursor-pointer hover:underline"
                                        >
                                          {doc.name}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveAttachment(idx, doc.id)}
                                          className="text-rose-500 hover:text-rose-700 cursor-pointer ml-0.5 font-bold"
                                          title="Belgeyi Kaldır"
                                        >
                                          ×
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                ) : p.attachmentName ? (
                                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[11px]">
                                    <span className="text-indigo-950 font-semibold truncate max-w-[110px]">
                                      {p.attachmentName}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveAttachment(idx)}
                                      className="text-rose-500 hover:text-rose-700 cursor-pointer font-bold"
                                      title="Belgeyi Kaldır"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ) : null}

                                {/* Actions: Upload, Archive, and Repertoire / Songs */}
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <label className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors border border-slate-200">
                                    <Upload className="w-2.5 h-2.5 text-slate-500" />
                                    <span>+ Belge Yükle</span>
                                    <input
                                      type="file"
                                      multiple
                                      accept="application/pdf,image/*"
                                      onChange={(e) => handleFileUploadForParticipant(idx, e)}
                                      className="hidden"
                                    />
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() => setArchivePickerForIndex(idx)}
                                    className="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors border border-indigo-200"
                                    title="Arşivden nota / çalışma belgesi ata"
                                  >
                                    <FolderOpen className="w-2.5 h-2.5 text-indigo-600" />
                                    <span>Arşiv</span>
                                  </button>

                                  {student && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRepertoireModalData({
                                          student,
                                          participantIndex: idx,
                                          songs: p.repertoireSongs || [],
                                          teacherNote: p.notes || ''
                                        });
                                      }}
                                      className="px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors border border-amber-300 shadow-2xs"
                                      title="Öğrencinin etkinlikte çalacağı şarkıları topla, PDF'e çevirip veliye WhatsApp / Mail ile ilet"
                                    >
                                      <Music className="w-2.5 h-2.5 text-amber-700" />
                                      <span>🎵 Şarkılar & Veli Paylaşımı ({(p.repertoireSongs?.length || 0)})</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 min-w-[130px]">
                              <input
                                type="text"
                                value={p.notes || ''}
                                onChange={(e) => handleUpdateParticipant(idx, 'notes', e.target.value)}
                                placeholder="Ek not..."
                                className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:border-indigo-500 outline-none"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveParticipant(idx)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Öğrenciyi Etkinlikten Çıkar"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Live Hover Document Preview */}
        {hoveredDoc && (
          <div
            style={{
              position: 'fixed',
              top: Math.min(hoveredDoc.y, window.innerHeight - 340),
              left: Math.min(hoveredDoc.x, window.innerWidth - 300),
              zIndex: 9999
            }}
            className="w-72 bg-white rounded-2xl shadow-2xl border border-slate-300 p-2 pointer-events-none animate-in fade-in zoom-in-95"
          >
            <div className="p-1.5 bg-slate-900 text-white rounded-xl mb-1.5 text-center text-[11px] font-bold truncate">
              {hoveredDoc.name}
            </div>
            {hoveredDoc.type === 'pdf' ? (
              <iframe
                src={hoveredDoc.url}
                className="w-full h-56 rounded-lg border border-slate-200 pointer-events-none"
                title="Önizleme"
              />
            ) : (
              <img
                src={hoveredDoc.url}
                alt="Önizleme"
                className="w-full h-56 object-contain rounded-lg bg-slate-50 border border-slate-200"
              />
            )}
          </div>
        )}

        {/* Modal: Add Student Picker (Multi-student & Ensemble Support) */}
        {isAddStudentOpen && (
          <div className="fixed inset-0 z-60 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-3 animate-in fade-in">
            <div className="bg-white rounded-2xl p-5 shadow-2xl max-w-xl w-full space-y-4 border border-slate-200 flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Etkinliğe Kadro & Öğrenci Ekle
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Öğrencileri tek tek, topluca veya tüm kulüp kadrosunu ekleyebilirsiniz
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddStudentOpen(false);
                    setSelectedStudentIdsToAdd([]);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Tabs: Öğrenci Seçimi vs Kulüp / Topluluk Ekleme */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl shrink-0">
                <button
                  type="button"
                  onClick={() => setAddParticipantTab('student')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    addParticipantTab === 'student'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Öğrenciler (Tekli / Çoklu Seçim)</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-100 text-indigo-700">
                    {availableStudentsForAdd.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setAddParticipantTab('ensemble')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    addParticipantTab === 'ensemble'
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Kulüp & Müzik Topluluğu</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-700">
                    {ensembles.length}
                  </span>
                </button>
              </div>

              {addParticipantTab === 'student' ? (
                <>
                  {/* Search bar and bulk select controls */}
                  <div className="space-y-2 shrink-0">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Öğrenci adı, numarası, sınıfı veya çalgısı ara..."
                        value={searchStudentQuery}
                        onChange={(e) => setSearchStudentQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 outline-none"
                        autoFocus
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs px-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedStudentIdsToAdd.length === availableStudentsForAdd.length) {
                              setSelectedStudentIdsToAdd([]);
                            } else {
                              setSelectedStudentIdsToAdd(availableStudentsForAdd.map((s) => s.id));
                            }
                          }}
                          className="font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {selectedStudentIdsToAdd.length === availableStudentsForAdd.length && availableStudentsForAdd.length > 0
                              ? 'Seçimi Kaldır'
                              : `Tümünü Seç (${availableStudentsForAdd.length})`}
                          </span>
                        </button>
                        {selectedStudentIdsToAdd.length > 0 && (
                          <span className="text-slate-400 text-[11px]">
                            • {selectedStudentIdsToAdd.length} öğrenci işaretlendi
                          </span>
                        )}
                      </div>

                      {selectedStudentIdsToAdd.length > 0 && (
                        <button
                          type="button"
                          onClick={handleAddSelectedStudents}
                          className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Seçilen {selectedStudentIdsToAdd.length} Öğrenciyi Ekle</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Student list with checkboxes */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl min-h-[220px]">
                    {availableStudentsForAdd.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        Eklenebilecek uygun öğrenci bulunamadı.
                      </div>
                    ) : (
                      availableStudentsForAdd.map((student) => {
                        const isSelected = selectedStudentIdsToAdd.includes(student.id);
                        return (
                          <div
                            key={student.id}
                            className={`p-2.5 flex items-center justify-between transition-colors text-xs cursor-pointer ${
                              isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                            }`}
                            onClick={() => {
                              setSelectedStudentIdsToAdd((prev) =>
                                isSelected ? prev.filter((id) => id !== student.id) : [...prev, student.id]
                              );
                            }}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}} // handled by parent onClick
                                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                              />
                              <img
                                src={student.photoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100&auto=format&fit=crop&q=80'}
                                alt={student.fullName}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono text-xs font-bold text-blue-700">
                                    #{student.studentNumber}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 font-semibold text-slate-600">
                                    {student.grade}
                                  </span>
                                  {student.instrumentInfo?.playsInstrument && (
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 font-bold">
                                      {student.instrumentInfo.instrumentName}
                                    </span>
                                  )}
                                </div>
                                <p className="font-bold text-slate-900 mt-0.5 truncate">{student.fullName}</p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddParticipant(student);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold hover:bg-indigo-700 transition-colors shrink-0 ml-2"
                            >
                              + Tek Ekle
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                /* Tab 2: Kulüp & Topluluk Kadrosu Ekleme */
                <div className="flex-1 overflow-y-auto space-y-2.5 border border-slate-200 rounded-xl p-3 min-h-[240px]">
                  {ensembles.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Sistemde tanımlı müzik kulübü veya topluluk bulunamadı.
                    </div>
                  ) : (
                    ensembles.map((ens) => {
                      const memberIds = ens.studentIds || [];
                      const ensembleStudents = students.filter(
                        (s) => memberIds.includes(s.id) || s.assignedEnsembleIds?.includes(ens.id)
                      );
                      const existingIds = new Set(participants.map((p) => p.studentId));
                      const unaddedCount = ensembleStudents.filter((s) => !existingIds.has(s.id)).length;

                      return (
                        <div
                          key={ens.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all flex items-center justify-between gap-3 shadow-2xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900 truncate">
                                {ens.name}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-bold border border-blue-200">
                                {ens.category || 'Müzik Topluluğu'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Toplam {ensembleStudents.length} kayıtlı üye • {unaddedCount} öğrenci henüz eklenmedi
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddEnsembleParticipants(ens)}
                            disabled={unaddedCount === 0}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1 transition-colors ${
                              unaddedCount > 0
                                ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-2xs'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>
                              {unaddedCount > 0 ? `Kulüp Kadrosunu Ekle (${unaddedCount})` : 'Tüm Üyeler Ekli'}
                            </span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal: İletişim Rehberi & Veli Bilgileri Konsolu */}
        {isContactDirectoryOpen && (
          <div className="fixed inset-0 z-60 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-3 animate-in fade-in">
            <div className="bg-white rounded-3xl p-5 shadow-2xl max-w-4xl w-full space-y-4 border border-slate-200 flex flex-col max-h-[92vh]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                      <span>Etkinlik Kadrosu İletişim Rehberi</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        {participants.length} Öğrenci
                      </span>
                    </h4>
                    <p className="text-xs text-slate-500">
                      Öğrenci ve velilerin telefon ve e-posta bilgilerine her an buradan erişip tek tıkla WhatsApp mesajı açabilirsiniz
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsContactDirectoryOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Roster Table */}
              <div className="flex-1 overflow-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 text-[10px] font-bold uppercase tracking-wider sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Öğrenci</th>
                      <th className="py-2.5 px-3">Sınıf</th>
                      <th className="py-2.5 px-3">Görevi</th>
                      <th className="py-2.5 px-3">Anne / Tel</th>
                      <th className="py-2.5 px-3">Baba / Tel</th>
                      <th className="py-2.5 px-3">Öğrenci Tel / E-Posta</th>
                      <th className="py-2.5 px-3 text-center">Hızlı WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participants.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400">
                          Etkinliğe henüz öğrenci atanmadı.
                        </td>
                      </tr>
                    ) : (
                      participants.map((p, idx) => {
                        const st = students.find((s) => s.id === p.studentId);
                        const momPhone = st?.parentInfo?.motherPhone || '';
                        const dadPhone = st?.parentInfo?.fatherPhone || '';
                        const targetPhone = momPhone || dadPhone || st?.studentPhone || '';

                        return (
                          <tr key={p.studentId} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="py-2.5 px-3">
                              <span className="font-bold text-slate-900 block truncate">
                                #{st?.studentNumber || '-'} {st?.fullName || 'Öğrenci'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-600">{st?.grade || '-'}</td>
                            <td className="py-2.5 px-3 font-semibold text-indigo-700">{p.role}</td>
                            <td className="py-2.5 px-3">
                              <span className="block font-medium text-slate-800">{st?.parentInfo?.motherName || 'Anne'}</span>
                              <span className="text-[11px] font-mono text-slate-500">{momPhone || 'Tel yok'}</span>
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="block font-medium text-slate-800">{st?.parentInfo?.fatherName || 'Baba'}</span>
                              <span className="text-[11px] font-mono text-slate-500">{dadPhone || 'Tel yok'}</span>
                            </td>
                            <td className="py-2.5 px-3 text-[11px] text-slate-600">
                              <span className="block font-mono">{st?.studentPhone || '-'}</span>
                              <span className="text-slate-400 truncate block max-w-[130px]">{st?.studentEmail || '-'}</span>
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              {targetPhone ? (
                                <a
                                  href={`https://api.whatsapp.com/send?phone=${targetPhone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-2xs transition-colors"
                                  title="WhatsApp Sohbeti Başlat"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>Mesaj</span>
                                </a>
                              ) : (
                                <span className="text-slate-300 text-[10px]">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Directory Actions Footer */}
              <div className="flex items-center justify-between gap-3 pt-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const lines = participants.map((p, idx) => {
                      const st = students.find((s) => s.id === p.studentId);
                      const mom = st?.parentInfo?.motherPhone ? `Anne (${st.parentInfo.motherName || 'Veli'}): ${st.parentInfo.motherPhone}` : '';
                      const dad = st?.parentInfo?.fatherPhone ? `Baba (${st.parentInfo.fatherName || 'Veli'}): ${st.parentInfo.fatherPhone}` : '';
                      const stu = st?.studentPhone ? `Öğrenci Tel: ${st.studentPhone}` : '';
                      return `[${idx + 1}] ${st?.fullName || 'Öğrenci'} (#${st?.studentNumber || '-'}) - Görev: ${p.role}\n${[mom, dad, stu].filter(Boolean).join(' | ')}`;
                    });
                    try {
                      navigator.clipboard.writeText(lines.join('\n\n'));
                      if (onShowNotification) onShowNotification('Tüm etkinlik kadrosunun iletişim rehberi panoya kopyalandı.');
                    } catch {}
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Tüm İletişim Rehberini Kopyala</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsContactDirectoryOpen(false)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Student Repertoire Songs & Parent Share Console */}
        {repertoireModalData && (
          <div className="fixed inset-0 z-60 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-3 animate-in fade-in">
            <div className="bg-white rounded-3xl p-5 shadow-2xl max-w-xl w-full space-y-4 border border-slate-200 flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                    <Music className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {repertoireModalData.student.fullName} - Repertuvar & Şarkı Ödevi
                    </h4>
                    <p className="text-xs text-slate-500">
                      Etkinlikte çalacağı şarkıları belirleyin, PDF'e çevirip veliye WhatsApp / Mail ile iletin
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRepertoireModalData(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Add Song Input */}
              <div className="space-y-2 shrink-0">
                <label className="text-xs font-bold text-slate-700">Etkinlikte Çalacağı / Seslendireceği Şarkılar</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    id="new-repertoire-song-input"
                    placeholder="Örn: Lightly Row, Çaykovski Kuğu Gölü, Mozart Türk Marşı..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = e.currentTarget.value.trim();
                        if (val) {
                          const updatedSongs = [...repertoireModalData.songs, val];
                          setRepertoireModalData({ ...repertoireModalData, songs: updatedSongs });
                          handleUpdateParticipant(repertoireModalData.participantIndex, 'repertoireSongs', updatedSongs);
                          e.currentTarget.value = '';
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById('new-repertoire-song-input') as HTMLInputElement;
                      if (input && input.value.trim()) {
                        const updatedSongs = [...repertoireModalData.songs, input.value.trim()];
                        setRepertoireModalData({ ...repertoireModalData, songs: updatedSongs });
                        handleUpdateParticipant(repertoireModalData.participantIndex, 'repertoireSongs', updatedSongs);
                        input.value = '';
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ekle</span>
                  </button>
                </div>
              </div>

              {/* Song list */}
              <div className="flex-1 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-3 min-h-[140px]">
                {repertoireModalData.songs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Henüz özel parça atanmadı. Yukarıdaki kutudan şarkı adı yazıp ekleyebilirsiniz.
                  </div>
                ) : (
                  repertoireModalData.songs.map((song, sIdx) => (
                    <div
                      key={sIdx}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                          {sIdx + 1}
                        </span>
                        <span className="font-semibold text-slate-900">{song}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedSongs = repertoireModalData.songs.filter((_, idx) => idx !== sIdx);
                          setRepertoireModalData({ ...repertoireModalData, songs: updatedSongs });
                          handleUpdateParticipant(repertoireModalData.participantIndex, 'repertoireSongs', updatedSongs);
                        }}
                        className="text-rose-500 hover:text-rose-700 p-1 font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Teacher Note & Directive */}
              <div className="space-y-1 shrink-0">
                <label className="text-xs font-bold text-slate-700">Öğretmen Notu & Yönerge (Veliye İletilecek)</label>
                <textarea
                  value={repertoireModalData.teacherNote}
                  onChange={(e) => {
                    const note = e.target.value;
                    setRepertoireModalData({ ...repertoireModalData, teacherNote: note });
                    handleUpdateParticipant(repertoireModalData.participantIndex, 'notes', note);
                  }}
                  rows={2}
                  placeholder="Prova saatine kadar ilgili partisyonları dikkatle çalışınız..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-indigo-500 outline-none resize-none"
                />
              </div>

              {/* Action buttons: PDF, WhatsApp, Email */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateStudentRepertoirePdf(
                      repertoireModalData.student,
                      repertoireModalData.songs,
                      repertoireModalData.teacherNote,
                      'download'
                    );
                  }}
                  className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Resmi A4 PDF İndir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleGenerateStudentRepertoirePdf(
                      repertoireModalData.student,
                      repertoireModalData.songs,
                      repertoireModalData.teacherNote,
                      'whatsapp'
                    );
                  }}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>WhatsApp ile Gönder</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleGenerateStudentRepertoirePdf(
                      repertoireModalData.student,
                      repertoireModalData.songs,
                      repertoireModalData.teacherNote,
                      'email'
                    );
                  }}
                  className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>E-Posta Gönder</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Pick Document From Archive */}
        {archivePickerForIndex !== null && (
          <div className="fixed inset-0 z-60 bg-slate-950/60 backdrop-blur-2xs flex items-center justify-center p-3 animate-in fade-in">
            <div className="bg-white rounded-2xl p-5 shadow-2xl max-w-lg w-full space-y-4 border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-indigo-600" />
                  <span>Arşivden Belge & Nota Ata</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setArchivePickerForIndex(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search bar */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Arşivde eser, nota, metod veya besteci ara..."
                  value={archiveSearchQuery}
                  onChange={(e) => setArchiveSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 outline-none"
                  autoFocus
                />
              </div>

              {/* Archive list */}
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {filteredArchiveItems.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Arşivde aramanıza uygun belge bulunamadı.
                  </div>
                ) : (
                  filteredArchiveItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleAssignFromArchive(item)}
                      className="p-2.5 flex items-center justify-between hover:bg-indigo-50/60 transition-colors cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700 shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 block truncate">
                            {item.title}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {item.category} {item.authorOrComposer ? `• ${item.authorOrComposer}` : ''}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-bold hover:bg-indigo-700 transition-colors shrink-0"
                      >
                        Ata
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
