import React, { useState, useMemo, useEffect } from 'react';
import { CalendarEvent, WeeklyScheduleSlot, Student, Ensemble, EventAttachment } from '../types';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Bell,
  MapPin,
  Music,
  CheckCircle2,
  Trash2,
  Users,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  AlertCircle,
  CalendarCheck,
  Check,
  Edit3,
  FileText,
  Upload,
  Download,
  Eye,
  Filter,
  Globe,
  Radio,
  Sun,
  BellRing,
  MessageSquare,
  ArrowRight,
  CornerDownRight,
  PlayCircle
} from 'lucide-react';
import { turkishIncludes } from '../utils/turkishSearch';

interface CalendarScheduleViewProps {
  events: CalendarEvent[];
  weeklySlots: WeeklyScheduleSlot[];
  students?: Student[];
  ensembles?: Ensemble[];
  onSaveEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onSaveScheduleSlot: (slot: WeeklyScheduleSlot) => void;
  onDeleteScheduleSlot: (slotId: string) => void;
}

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'] as const;

// Helper to get Turkish day name from Date
const getDayNameInTurkish = (date: Date): typeof DAYS[number] | 'Cumartesi' | 'Pazar' => {
  const dayIndex = date.getDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday
  switch (dayIndex) {
    case 1:
      return 'Pazartesi';
    case 2:
      return 'Salı';
    case 3:
      return 'Çarşamba';
    case 4:
      return 'Perşembe';
    case 5:
      return 'Cuma';
    case 6:
      return 'Cumartesi';
    case 0:
      return 'Pazar';
    default:
      return 'Pazartesi';
  }
};

export const CalendarScheduleView: React.FC<CalendarScheduleViewProps> = ({
  events,
  weeklySlots,
  students = [],
  ensembles = [],
  onSaveEvent,
  onDeleteEvent,
  onSaveScheduleSlot,
  onDeleteScheduleSlot
}) => {
  // Tabs: 'daily' (Bugünün Akışı), 'weekly' (Haftalık Tablo), 'calendar' (Aylık Takvim & Hatırlatıcılar)
  const [activeTab, setActiveTab] = useState<'daily' | 'weekly' | 'calendar'>('daily');

  // Real-time synchronization state
  const [currentDateObj, setCurrentDateObj] = useState<Date>(new Date());
  const [currentTime, setCurrentTime] = useState<string>(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentDateObj(now);
      setCurrentTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const todayTurkishDay = useMemo(() => getDayNameInTurkish(currentDateObj), [currentDateObj]);

  // Which day is currently viewed in the daily tab
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    if (todayTurkishDay === 'Cumartesi' || todayTurkishDay === 'Pazar') {
      return 'Pazartesi';
    }
    return todayTurkishDay;
  });

  // Calendar monthly view state
  const [currentCalendarDate, setCurrentCalendarDate] = useState<Date>(new Date());
  const [selectedCalendarDateStr, setSelectedCalendarDateStr] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Filter for non-class events in calendar
  const [filterNonClassOnly, setFilterNonClassOnly] = useState<boolean>(false);

  // Modals state
  const [showAddEventModal, setShowAddEventModal] = useState<boolean>(false);
  const [showAddSlotModal, setShowAddSlotModal] = useState<boolean>(false);
  const [showMorningEtutBanner, setShowMorningEtutBanner] = useState<boolean>(true);

  // File Preview Modal for sheet music
  const [previewAttachment, setPreviewAttachment] = useState<EventAttachment | null>(null);

  // New Event Form State
  const [newEvent, setNewEvent] = useState<Partial<CalendarEvent>>({
    title: '',
    date: new Date().toISOString().split('T')[0],
    time: '15:30',
    type: 'konser',
    location: 'Okul Konferans Salonu',
    description: '',
    reminder: true,
    completed: false,
    isNonClassEvent: true,
    assignedStudentIds: [],
    repertoireSongs: [],
    sheetMusicAttachments: []
  });

  // Temporary inputs for modal
  const [tempSongInput, setTempSongInput] = useState('');
  const [studentSearchTerm, setStudentSearchTerm] = useState('');

  // Quick note state for selected calendar date
  const [quickNoteText, setQuickNoteText] = useState('');
  const [quickNoteType, setQuickNoteType] = useState<CalendarEvent['type']>('hatirlatici');
  const [quickNoteIsNonClass, setQuickNoteIsNonClass] = useState(true);

  // Dedicated Quick Reminder Modal for clicking on calendar date
  const [showQuickReminderModal, setShowQuickReminderModal] = useState(false);
  const [quickReminderDate, setQuickReminderDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [quickReminderTitle, setQuickReminderTitle] = useState('');
  const [quickReminderTime, setQuickReminderTime] = useState('09:00');
  const [quickReminderType, setQuickReminderType] = useState<CalendarEvent['type']>('hatirlatici');
  const [quickReminderLocation, setQuickReminderLocation] = useState('Müzik Bölümü');
  const [quickReminderDesc, setQuickReminderDesc] = useState('');
  const [quickReminderIsNonClass, setQuickReminderIsNonClass] = useState(true);

  // New Schedule Slot State
  const [newSlot, setNewSlot] = useState<Partial<WeeklyScheduleSlot>>({
    day: selectedDay as WeeklyScheduleSlot['day'],
    startTime: '09:00',
    endTime: '09:40',
    classNameOrGrade: '5-A',
    subject: 'Müzik & Solfej',
    classroom: 'Müzik Atölyesi',
    color: '#3b82f6'
  });

  // Registered classes and ensembles combobox list
  const registeredClassesList = useMemo(() => {
    const set = new Set<string>();
    ['5-A', '5-B', '5-C', '6-A', '6-B', '6-C', '7-A', '7-B', '8-A', '8-B', 'Hazırlık', 'Okul Öncesi - A', 'Okul Öncesi - B', 'Okul Korosu', 'Orkestra Topluluğu'].forEach((g) => set.add(g));
    (students || []).forEach((s) => {
      if (s.grade && s.grade.trim()) set.add(s.grade.trim());
    });
    (ensembles || []).forEach((e) => {
      if (e.name && e.name.trim()) set.add(e.name.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr', { numeric: true }));
  }, [students, ensembles]);

  // Helper to convert 'HH:mm' to minutes from midnight
  const timeToMinutes = (timeStr: string | undefined): number => {
    if (!timeStr || !timeStr.includes(':')) return -1;
    const [h, m] = timeStr.trim().split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return -1;
    return h * 60 + m;
  };

  // Filter slots for selected day in Daily flow
  const dailySlots = useMemo(() => {
    return weeklySlots
      .filter((slot) => slot.day === selectedDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [weeklySlots, selectedDay]);

  // 1. Current Active Lesson (Right now at this exact moment in real-time)
  const activeLessonRightNow = useMemo(() => {
    const curMin = timeToMinutes(currentTime);
    if (curMin < 0) return null;

    const todaySlots = weeklySlots
      .filter((s) => s.day === todayTurkishDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const active = todaySlots.find((s) => {
      const startMin = timeToMinutes(s.startTime);
      const endMin = timeToMinutes(s.endTime);
      return curMin >= startMin && curMin < endMin;
    });

    if (!active) return null;

    const endMin = timeToMinutes(active.endTime);
    const remainingMins = Math.max(0, endMin - curMin);

    return {
      slot: active,
      remainingMins
    };
  }, [weeklySlots, todayTurkishDay, currentTime]);

  // 2. Next Scheduled Lesson across the entire weekly timetable
  const nextScheduledLesson = useMemo(() => {
    const curMin = timeToMinutes(currentTime);
    if (curMin < 0) return null;

    // First check remaining slots of today
    const todaySlots = weeklySlots
      .filter((s) => s.day === todayTurkishDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const upcomingToday = todaySlots.find((s) => {
      const startMin = timeToMinutes(s.startTime);
      return startMin > curMin;
    });

    if (upcomingToday) {
      const startMin = timeToMinutes(upcomingToday.startTime);
      const diffMins = Math.max(0, startMin - curMin);
      return {
        slot: upcomingToday,
        day: todayTurkishDay,
        isToday: true,
        diffMins,
        label: `Bugün saat ${upcomingToday.startTime}`
      };
    }

    // If today has no more upcoming lessons (or today is weekend), search subsequent days in cyclic order
    const dayCycle = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
    const curIdx = dayCycle.indexOf(todayTurkishDay);

    for (let offset = 1; offset <= 5; offset++) {
      const targetIdx = (curIdx >= 0 ? (curIdx + offset) : (offset - 1)) % 5;
      const targetDay = dayCycle[targetIdx];
      const targetSlots = weeklySlots
        .filter((s) => s.day === targetDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      if (targetSlots.length > 0) {
        const nextSlot = targetSlots[0];
        return {
          slot: nextSlot,
          day: targetDay,
          isToday: false,
          diffMins: null,
          label: `${targetDay} saat ${nextSlot.startTime}`
        };
      }
    }

    return null;
  }, [weeklySlots, todayTurkishDay, currentTime]);

  // Determine next upcoming lesson or active lesson for currently selected day view
  const { activeOrNextSlotId, hasActiveLesson } = useMemo(() => {
    const curMin = timeToMinutes(currentTime);

    // If viewed day is TODAY
    if (selectedDay === todayTurkishDay) {
      if (activeLessonRightNow) {
        return { activeOrNextSlotId: activeLessonRightNow.slot.id, hasActiveLesson: true };
      }
      if (nextScheduledLesson && nextScheduledLesson.isToday) {
        return { activeOrNextSlotId: nextScheduledLesson.slot.id, hasActiveLesson: false };
      }
      return { activeOrNextSlotId: null, hasActiveLesson: false };
    }

    // If viewing another day, highlight its first slot if it matches next scheduled lesson day
    if (nextScheduledLesson && nextScheduledLesson.day === selectedDay) {
      return { activeOrNextSlotId: nextScheduledLesson.slot.id, hasActiveLesson: false };
    }

    return { activeOrNextSlotId: null, hasActiveLesson: false };
  }, [dailySlots, currentTime, selectedDay, todayTurkishDay, activeLessonRightNow, nextScheduledLesson]);

  // Today's ISO Date String
  const todayDateStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  // Morning Etüt & Ek Çalışma Reminders list for TODAY
  const todayMorningEtuts = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      time?: string;
      studentName?: string;
      studentGrade?: string;
      studentPhone?: string;
      location?: string;
      description?: string;
      isCompleted?: boolean;
    }> = [];

    // 1. From Calendar Events
    events.forEach((evt) => {
      if (evt.date === todayDateStr) {
        const isEtut =
          evt.type === 'ek_calisma' ||
          evt.type === 'hatirlatici' ||
          turkishIncludes(evt.title, 'etüt') ||
          turkishIncludes(evt.title, 'etut') ||
          turkishIncludes(evt.description, 'etüt');

        if (isEtut) {
          const student = (students || []).find((s) => s.id === evt.relatedStudentId);
          list.push({
            id: evt.id,
            title: evt.title,
            time: evt.time || '15:30',
            studentName: student?.fullName,
            studentGrade: student?.grade,
            studentPhone: student?.parentInfo?.motherPhone || student?.parentInfo?.fatherPhone,
            location: evt.location || 'Müzik Atölyesi',
            description: evt.description,
            isCompleted: Boolean(evt.isCompleted || evt.completed)
          });
        }
      }
    });

    // 2. From Students' Extra Work Sessions (Etütler)
    (students || []).forEach((s) => {
      (s.extraWorkSessions || []).forEach((ew) => {
        if (ew.date === todayDateStr) {
          if (!list.some((item) => item.studentName === s.fullName && item.time === ew.time)) {
            list.push({
              id: `ew-${ew.id}`,
              title: ew.topic || 'Bireysel Enstrüman Etüdü',
              time: ew.time || '16:00',
              studentName: s.fullName,
              studentGrade: s.grade,
              studentPhone: s.parentInfo?.motherPhone || s.parentInfo?.fatherPhone,
              location: 'Müzik Atölyesi',
              description: ew.contentNotes || ew.outcome,
              isCompleted: false
            });
          }
        }
      });
    });

    return list.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [events, students, todayDateStr]);

  // Handle Sheet Music File Upload in Event
  const handleSheetMusicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);

    if (!isPdf && !isImage) {
      alert('Lütfen geçerli bir PDF veya Resim (JPEG, PNG) nota dosyası seçiniz.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const attachment: EventAttachment = {
        id: `att-${Date.now()}`,
        name: file.name,
        type: isPdf ? 'pdf' : 'image',
        url: dataUrl
      };

      setNewEvent((prev) => ({
        ...prev,
        sheetMusicAttachments: [...(prev.sheetMusicAttachments || []), attachment]
      }));
    };
    reader.readAsDataURL(file);
  };

  // Add song to event repertoire
  const handleAddSongToEvent = () => {
    if (!tempSongInput.trim()) return;
    setNewEvent((prev) => ({
      ...prev,
      repertoireSongs: Array.from(new Set([...(prev.repertoireSongs || []), tempSongInput.trim()]))
    }));
    setTempSongInput('');
  };

  // Quick-add ensemble students to event
  const handleAssignEnsembleStudents = (ens: Ensemble) => {
    const ensStudentIds = new Set(ens.studentIds || []);
    students.forEach((s) => {
      if (s.assignedEnsembleIds?.includes(ens.id)) ensStudentIds.add(s.id);
    });

    setNewEvent((prev) => ({
      ...prev,
      assignedStudentIds: Array.from(new Set([...(prev.assignedStudentIds || []), ...Array.from(ensStudentIds)]))
    }));
  };

  // Handle Event submission
  const handleSaveEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title?.trim()) return;
    const item: CalendarEvent = {
      id: newEvent.id || `evt-${Date.now()}`,
      title: newEvent.title.trim(),
      date: newEvent.date || new Date().toISOString().split('T')[0],
      time: newEvent.time,
      type: (newEvent.type as CalendarEvent['type']) || 'konser',
      location: newEvent.location || 'Müzik Odası',
      description: newEvent.description || '',
      reminder: newEvent.reminder !== false,
      completed: false,
      isNonClassEvent: newEvent.isNonClassEvent ?? true,
      assignedStudentIds: newEvent.assignedStudentIds || [],
      assignedEnsembleIds: newEvent.assignedEnsembleIds || [],
      repertoireSongs: newEvent.repertoireSongs || [],
      sheetMusicAttachments: newEvent.sheetMusicAttachments || []
    };
    onSaveEvent(item);
    setShowAddEventModal(false);
    setNewEvent({
      title: '',
      date: selectedCalendarDateStr,
      time: '15:30',
      type: 'konser',
      location: 'Okul Konferans Salonu',
      description: '',
      reminder: true,
      isNonClassEvent: true,
      assignedStudentIds: [],
      repertoireSongs: [],
      sheetMusicAttachments: []
    });
  };

  // Quick note add directly from calendar
  const handleQuickNoteAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteText.trim()) return;
    const item: CalendarEvent = {
      id: `evt-${Date.now()}`,
      title: quickNoteText.trim(),
      date: selectedCalendarDateStr,
      time: currentTime,
      type: quickNoteType,
      location: 'Müzik Bölümü',
      description: 'Takvimden hızlı eklenen ders harici not / etkinlik',
      reminder: true,
      completed: false,
      isNonClassEvent: quickNoteIsNonClass
    };
    onSaveEvent(item);
    setQuickNoteText('');
  };

  // Handle Quick Reminder modal submission
  const handleSaveQuickReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickReminderTitle.trim()) return;
    const item: CalendarEvent = {
      id: `rem-${Date.now()}`,
      title: quickReminderTitle.trim(),
      date: quickReminderDate,
      time: quickReminderTime || '09:00',
      type: quickReminderType,
      location: quickReminderLocation || 'Müzik Bölümü',
      description: quickReminderDesc || 'Takvim üzerinden tarihe tıklanarak eklenen hatırlatıcı not',
      reminder: true,
      completed: false,
      isNonClassEvent: quickReminderIsNonClass
    };
    onSaveEvent(item);
    setShowQuickReminderModal(false);
    setQuickReminderTitle('');
    setQuickReminderDesc('');
  };

  // Handle Slot submission
  const handleSaveSlotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlot.classNameOrGrade?.trim()) return;
    const item: WeeklyScheduleSlot = {
      id: `slot-${Date.now()}`,
      day: (newSlot.day as WeeklyScheduleSlot['day']) || 'Pazartesi',
      startTime: newSlot.startTime || '09:00',
      endTime: newSlot.endTime || '09:40',
      classNameOrGrade: newSlot.classNameOrGrade.trim(),
      subject: newSlot.subject?.trim() || 'Müzik Dersi',
      classroom: newSlot.classroom?.trim() || 'Müzik Salonu',
      color: newSlot.color || '#3b82f6'
    };
    onSaveScheduleSlot(item);
    setShowAddSlotModal(false);
    setNewSlot({
      day: selectedDay as WeeklyScheduleSlot['day'],
      startTime: '09:00',
      endTime: '09:40',
      classNameOrGrade: '',
      subject: 'Müzik Dersi',
      classroom: 'Müzik Atölyesi',
      color: '#3b82f6'
    });
  };

  // Jump to today's date
  const handleJumpToToday = () => {
    const today = new Date();
    setCurrentCalendarDate(today);
    setSelectedCalendarDateStr(today.toISOString().split('T')[0]);
    if (todayTurkishDay !== 'Cumartesi' && todayTurkishDay !== 'Pazar') {
      setSelectedDay(todayTurkishDay);
    }
  };

  // Calendar Monthly Logic
  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon ...
  const startingCol = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1; // Mon=0 ... Sun=6

  const monthNames = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  // Group events by date string
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach((ev) => {
      if (filterNonClassOnly && !ev.isNonClassEvent && ev.type !== 'konser' && ev.type !== 'toren') {
        return;
      }
      if (!map[ev.date]) {
        map[ev.date] = [];
      }
      map[ev.date].push(ev);
    });
    return map;
  }, [events, filterNonClassOnly]);

  const eventsForSelectedDate = eventsByDate[selectedCalendarDateStr] || [];

  const getEventBadge = (type: CalendarEvent['type']) => {
    switch (type) {
      case 'konser':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'prova':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'toren':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'ek_calisma':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'veli_gorusmesi':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'sinav':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Real-time Clock and Day Indicator */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <CalendarCheck className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">
              Müzik Ders Programı & Takvim
            </h1>

            {/* Live Internet Sync Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>İnternet Saat & Tarih Senkronize (Canlı)</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-700">
              Bugün: {currentDateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}
            </span>
            <span>•</span>
            <span className="font-mono font-bold text-blue-700">Saat: {currentTime}</span>
            <span>•</span>
            <span>Hangi gündeyse o günün ders akışını ve ders harici etkinlikleri gösterir</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleJumpToToday}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            title="Bugünün tarihine ve akışına git"
          >
            Bugüne Git
          </button>

          <button
            onClick={() => {
              setNewEvent({
                title: '',
                date: selectedCalendarDateStr,
                time: '15:30',
                type: 'konser',
                location: 'Okul Konferans Salonu',
                description: '',
                reminder: true,
                isNonClassEvent: true,
                assignedStudentIds: [],
                repertoireSongs: [],
                sheetMusicAttachments: []
              });
              setShowAddEventModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Yeni Etkinlik / Hatırlatıcı Ekle
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CANLI DERS DURUMU & SIRADAKİ DERS BİLDİRİMİ (Canlı Saat & Gün Takibi) */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-lg border border-slate-800 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {activeLessonRightNow ? (
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0">
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/40 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-blue-400" />
              </div>
            )}

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Canlı Takvim Durumu ({todayTurkishDay} • {currentTime})
                </span>
                {activeLessonRightNow ? (
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-500 text-white flex items-center gap-1 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    ŞU ANDA DERSTESİNİZ
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                    Ders Arası / Boş Zaman
                  </span>
                )}
              </div>

              {activeLessonRightNow ? (
                <div className="mt-1 flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {activeLessonRightNow.slot.classNameOrGrade} • {activeLessonRightNow.slot.subject}
                  </h3>
                  <span className="text-xs text-emerald-400 font-mono font-bold">
                    ({activeLessonRightNow.slot.startTime} - {activeLessonRightNow.slot.endTime})
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Bitişe {activeLessonRightNow.remainingMins} dakika kaldı
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {activeLessonRightNow.slot.classroom}
                  </span>
                </div>
              ) : nextScheduledLesson ? (
                <div className="mt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-blue-400">Sıradaki Ders:</span>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {nextScheduledLesson.label} • {nextScheduledLesson.slot.classNameOrGrade} ({nextScheduledLesson.slot.subject})
                  </h3>
                  {nextScheduledLesson.diffMins !== null && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {nextScheduledLesson.diffMins} dk sonra başlıyor
                    </span>
                  )}
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {nextScheduledLesson.slot.classroom}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-400 mt-1">
                  Haftalık programda tanımlanmış sıradaki ders bulunmuyor.
                </p>
              )}
            </div>
          </div>

          {/* Quick Action Button to Jump to That Lesson */}
          {nextScheduledLesson && (
            <button
              type="button"
              onClick={() => {
                setSelectedDay(nextScheduledLesson.day);
                setActiveTab('daily');
              }}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/30 flex items-center gap-1.5 self-start md:self-center cursor-pointer shrink-0"
              title={`${nextScheduledLesson.day} gününün ders akışına git`}
            >
              <span>{nextScheduledLesson.isToday ? 'Bugünkü Akışı Göster' : `${nextScheduledLesson.day} Dersi Göster`}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SABAH ETÜT & HATIRLATICI BİLDİRİMİ (O Günün Sabahında Göster) */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-400/40 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/60 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-white shadow-md shadow-amber-500/20 shrink-0">
              <Sun className="w-5 h-5 animate-spin" style={{ animationDuration: '20s' }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-amber-950 flex items-center gap-1.5">
                  <BellRing className="w-4 h-4 text-amber-600" />
                  <span>Sabah Etüt & Ek Çalışma Bildirimi</span>
                </h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-black bg-amber-200 text-amber-900 font-mono">
                  {todayMorningEtuts.length} Etüt
                </span>
              </div>
              <p className="text-xs text-amber-800/80 mt-0.5">
                O günün sabahında öğretmen için özel hatırlatma: Bugün planlanan bireysel enstrüman ve koro etütleriniz.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setShowMorningEtutBanner((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
            >
              {showMorningEtutBanner ? 'Gizle' : 'Göster'}
            </button>

            <button
              type="button"
              onClick={() => {
                setNewEvent({
                  title: 'Bireysel Keman/Piyano Etüdü',
                  date: todayDateStr,
                  time: '15:30',
                  type: 'ek_calisma',
                  location: 'Müzik Atölyesi',
                  description: 'Bugün için planlanan ekstra çalışma ve teknik etüt.',
                  reminder: true,
                  isNonClassEvent: true
                });
                setShowAddEventModal(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Etüt Ekle</span>
            </button>
          </div>
        </div>

        {showMorningEtutBanner && (
          <div>
            {todayMorningEtuts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {todayMorningEtuts.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 bg-white rounded-2xl border border-amber-200 shadow-2xs space-y-2 hover:border-amber-400 transition-all"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono font-bold text-xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        Saat: {item.time}
                      </span>
                      {item.studentGrade && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-900 text-white">
                          {item.studentGrade}
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <h4 className="text-xs font-black text-slate-900">
                        {item.title}
                      </h4>
                      {item.studentName && (
                        <p className="text-xs font-bold text-blue-700">
                          Öğrenci: {item.studentName}
                        </p>
                      )}
                      {item.description && (
                        <p className="text-[11px] text-slate-600 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> {item.location}
                      </span>

                      {item.studentPhone && (
                        <a
                          href={`https://api.whatsapp.com/send?phone=${item.studentPhone.replace(/\s+/g, '')}&text=${encodeURIComponent(
                            `Merhaba, bugün saat ${item.time}'de ${item.studentName || 'öğrencimizin'} müzik etüdü bulunmaktadır. Hatırlatır, iyi günler dileriz.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200"
                          title="Velisine WhatsApp Hatırlatması Gönder"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Veliye Hatırlat</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 px-4 bg-white/70 rounded-2xl border border-dashed border-amber-200 text-center space-y-1">
                <p className="text-xs font-bold text-amber-900">
                  Bugün ({todayDateStr}) için kayıtlı sabah etüt hatırlatıcısı bulunmuyor.
                </p>
                <p className="text-[11px] text-amber-800">
                  Öğrencilerle yapacağınız bireysel veya grup etütlerini takvimden eklediğinizde her günün sabahında burada otomatik listelenir.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Tab Switcher */}
      <div className="flex items-center gap-2 bg-slate-200/70 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('daily')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'daily'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4 text-blue-600" />
          <span>Günün Ders Akışı ({selectedDay})</span>
        </button>

        <button
          onClick={() => setActiveTab('weekly')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'weekly'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarIcon className="w-4 h-4 text-purple-600" />
          <span>Haftalık Ders Çizelgesi</span>
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'calendar'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bell className="w-4 h-4 text-amber-600" />
          <span>Aylık Takvim & Ders Harici Etkinlikler</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DAILY FLOW (Hangi Gündeysem O Günü Göster) */}
      {/* ========================================================================= */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          {/* Day selection tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {DAYS.map((day) => {
              const isToday = day === todayTurkishDay;
              const isSelected = day === selectedDay;

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{day}</span>
                  {isToday && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      Bugün
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Timeline of lessons for the day */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                  <span>{selectedDay} Günü Ders ve Prova Akışı</span>
                  {selectedDay === todayTurkishDay && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                      Canlı Akış
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {dailySlots.length} Ders Planlandı • Başlangıç Saatlerine Göre Sıralı
                </p>
              </div>

              <button
                onClick={() => {
                  setNewSlot((prev) => ({ ...prev, day: selectedDay as WeeklyScheduleSlot['day'] }));
                  setShowAddSlotModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs self-start sm:self-auto cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {selectedDay} Gününe Ders Ekle
              </button>
            </div>

            {dailySlots.length > 0 ? (
              <div className="relative pl-6 border-l-2 border-slate-200 space-y-6 pt-2">
                {dailySlots.map((slot) => {
                  const isCurrent = slot.id === activeOrNextSlotId && hasActiveLesson;
                  const isNext = slot.id === activeOrNextSlotId && !hasActiveLesson;

                  return (
                    <div key={slot.id} className="relative group">
                      {/* Timeline dot */}
                      <div
                        className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 bg-white transition-all ${
                          isCurrent
                            ? 'border-emerald-600 ring-4 ring-emerald-100 scale-125'
                            : isNext
                            ? 'border-blue-600 ring-4 ring-blue-100'
                            : 'border-slate-300'
                        }`}
                      />

                      <div
                        className={`p-4 rounded-xl border transition-all ${
                          isCurrent
                            ? 'bg-emerald-50/60 border-emerald-300 shadow-xs ring-1 ring-emerald-300'
                            : isNext
                            ? 'bg-blue-50/50 border-blue-200'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                              {slot.startTime} - {slot.endTime}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-slate-900 text-white">
                              {slot.classNameOrGrade}
                            </span>
                            {isCurrent && (
                              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />
                                Şu Anda Derstesiniz
                              </span>
                            )}
                            {isNext && (
                              <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                                Sıradaki Ders
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => onDeleteScheduleSlot(slot.id)}
                              className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-80 group-hover:opacity-100 cursor-pointer"
                              title="Bu dersi sil"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                          <p className="font-bold text-slate-800">{slot.subject}</p>
                          <span className="text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" /> {slot.classroom}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-400 text-xs space-y-2">
                <Clock className="w-8 h-8 mx-auto text-slate-300" />
                <p className="font-semibold text-slate-600">{selectedDay} günü için henüz ders programı girilmedi.</p>
                <p className="text-[11px] text-slate-400">
                  Yukarıdaki "Gününe Ders Ekle" butonunu kullanarak bu günün saatlerini ve sınıflarını ekleyebilirsiniz.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: WEEKLY SCHEDULE TABLE */}
      {/* ========================================================================= */}
      {activeTab === 'weekly' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-800">Haftalık Müzik Zümre Ders Tablosu</h3>
                <p className="text-xs text-slate-400">
                  Pazartesi - Cuma günleri tüm sınıflarınızın haftalık toplu ders programı
                </p>
              </div>

              <button
                onClick={() => setShowAddSlotModal(true)}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs self-start sm:self-auto cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Yeni Ders Saati Ekle
              </button>
            </div>

            {/* 5-Column Grid for Monday to Friday */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 pt-2">
              {DAYS.map((day) => {
                const slotsForDay = weeklySlots
                  .filter((s) => s.day === day)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));

                const isToday = day === todayTurkishDay;

                return (
                  <div
                    key={day}
                    className={`rounded-2xl border flex flex-col min-h-[380px] ${
                      isToday
                        ? 'bg-blue-50/50 border-blue-300 shadow-xs'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div
                      className={`p-3 text-center border-b font-bold text-xs rounded-t-2xl flex items-center justify-between ${
                        isToday
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>{day}</span>
                      {isToday && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/20 text-white font-extrabold">
                          Bugün
                        </span>
                      )}
                    </div>

                    <div className="p-2 space-y-2 flex-1 overflow-y-auto">
                      {slotsForDay.map((slot) => (
                        <div
                          key={slot.id}
                          className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs space-y-1 relative group hover:border-blue-300 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-bold text-blue-700">
                              {slot.startTime}-{slot.endTime}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-slate-900 text-white">
                              {slot.classNameOrGrade}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-800 leading-snug">{slot.subject}</p>
                          <p className="text-[10px] text-slate-400">{slot.classroom}</p>

                          <button
                            type="button"
                            onClick={() => onDeleteScheduleSlot(slot.id)}
                            className="absolute bottom-2 right-2 p-1 text-slate-300 hover:text-rose-600 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {slotsForDay.length === 0 && (
                        <div className="h-full flex items-center justify-center p-4 text-center text-slate-300 text-[11px]">
                          Ders yok
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MONTHLY CALENDAR & DERS HARİCİ ETKİNLİKLER */}
      {/* ========================================================================= */}
      {activeTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Monthly Calendar Grid (8 Cols) */}
          <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-indigo-600" />
                  {monthNames[month]} {year} Takvimi
                </h3>
                <p className="text-xs text-slate-400">
                  Konserler, törenler, koro provaları ve ders harici etkinlikler
                </p>
              </div>

              {/* Month Navigation & Filter */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterNonClassOnly(!filterNonClassOnly)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    filterNonClassOnly
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Ders Harici Etkinlikler</span>
                </button>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setCurrentCalendarDate(new Date(year, month - 1, 1))}
                    className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-700 px-2 min-w-[100px] text-center">
                    {monthNames[month]} {year}
                  </span>
                  <button
                    onClick={() => setCurrentCalendarDate(new Date(year, month + 1, 1))}
                    className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-500 py-1">
              <span>Pzt</span>
              <span>Sal</span>
              <span>Çar</span>
              <span>Per</span>
              <span>Cum</span>
              <span className="text-rose-500">Cmt</span>
              <span className="text-rose-500">Paz</span>
            </div>

            {/* Calendar Days Matrix */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: startingCol }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[70px] bg-slate-50/50 rounded-xl" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(
                  dayNum
                ).padStart(2, '0')}`;

                const dayEvents = eventsByDate[dateStr] || [];
                const isSelected = dateStr === selectedCalendarDateStr;
                const isToday = dateStr === new Date().toISOString().split('T')[0];

                return (
                  <div
                    key={dateStr}
                    onClick={() => setSelectedCalendarDateStr(dateStr)}
                    onDoubleClick={() => {
                      setSelectedCalendarDateStr(dateStr);
                      setQuickReminderDate(dateStr);
                      setShowQuickReminderModal(true);
                    }}
                    className={`min-h-[78px] p-1.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                        : isToday
                        ? 'bg-emerald-50/50 border-emerald-400'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                    title={`${dateStr} - Tıklayın: Seç, Çift Tıklayın: Hatırlatıcı Ekle`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-emerald-600 text-white'
                            : isSelected
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-700'
                        }`}
                      >
                        {dayNum}
                      </span>

                      <div className="flex items-center gap-1">
                        {dayEvents.length > 0 && (
                          <span className="text-[10px] font-bold text-slate-400">
                            {dayEvents.length}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCalendarDateStr(dateStr);
                            setQuickReminderDate(dateStr);
                            setShowQuickReminderModal(true);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 rounded-md hover:bg-purple-100 text-purple-700 transition-opacity cursor-pointer"
                          title={`${dateStr} tarihine tıklayarak hatırlatıcı bilgi ekle`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Mini event tags */}
                    <div className="space-y-1 overflow-hidden mt-1">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded truncate ${
                            ev.isNonClassEvent
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                          title={ev.title}
                        >
                          {ev.isNonClassEvent ? '★ ' : ''}{ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[9px] text-slate-400 block text-right font-medium">
                          +{dayEvents.length - 2} daha
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Date Details & Events (4 Cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Quick Add Note / Non-class Event for selected day */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {selectedCalendarDateStr} İçin Hızlı Not / Hatırlatıcı
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setQuickReminderDate(selectedCalendarDateStr);
                    setShowQuickReminderModal(true);
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Detaylı Ekle
                </button>
              </div>

              {/* Preset Quick Chips */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setQuickNoteText('🔔 Genel Hatırlatıcı: ');
                    setQuickNoteType('hatirlatici');
                    setQuickNoteIsNonClass(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-200 cursor-pointer"
                >
                  🔔 Hatırlatıcı
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickNoteText('🎹 Piyano ve Enstrüman Bakımı');
                    setQuickNoteType('hatirlatici');
                    setQuickNoteIsNonClass(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-[10px] font-bold border border-purple-200 cursor-pointer"
                >
                  🎹 Enstrüman
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickNoteText('👗 Kostüm ve Sahne Provası');
                    setQuickNoteType('prova');
                    setQuickNoteIsNonClass(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-[10px] font-bold border border-blue-200 cursor-pointer"
                >
                  👗 Kostüm & Sahne
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickNoteText('📝 Veli Bilgilendirme Notu');
                    setQuickNoteType('veli_gorusmesi');
                    setQuickNoteIsNonClass(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200 cursor-pointer"
                >
                  📝 Veli Notu
                </button>
              </div>

              <form onSubmit={handleQuickNoteAdd} className="space-y-3">
                <input
                  type="text"
                  placeholder="Örn: 23 Nisan Sahne Provası veya Veli Görüşmesi..."
                  value={quickNoteText}
                  onChange={(e) => setQuickNoteText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />

                <div className="flex items-center gap-2">
                  <select
                    value={quickNoteType}
                    onChange={(e) => setQuickNoteType(e.target.value as CalendarEvent['type'])}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="konser">Konser / Gösteri</option>
                    <option value="prova">Topluluk Provası</option>
                    <option value="toren">Okul Töreni</option>
                    <option value="hatirlatici">Hatırlatıcı Not</option>
                    <option value="veli_gorusmesi">Veli Görüşmesi</option>
                  </select>

                  <label className="flex items-center gap-1.5 text-xs text-purple-900 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={quickNoteIsNonClass}
                      onChange={(e) => setQuickNoteIsNonClass(e.target.checked)}
                      className="rounded text-purple-600"
                    />
                    <span>Ders Harici</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Etkinliği Kaydet
                </button>
              </form>
            </div>

            {/* List of events for selected date */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                <span>{selectedCalendarDateStr} Etkinlikleri ({eventsForSelectedDate.length})</span>
              </h4>

              {eventsForSelectedDate.length > 0 ? (
                eventsForSelectedDate.map((event) => (
                  <div
                    key={event.id}
                    className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                      event.completed
                        ? 'bg-slate-50 border-slate-200 opacity-70'
                        : 'bg-white border-slate-200 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${getEventBadge(
                              event.type
                            )}`}
                          >
                            {event.type.replace('_', ' ')}
                          </span>
                          {event.isNonClassEvent && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              ★ Ders Harici
                            </span>
                          )}
                          {event.time && (
                            <span className="text-[11px] font-mono font-bold text-slate-500">
                              ⏰ {event.time}
                            </span>
                          )}
                        </div>

                        <h5 className="text-sm font-bold text-slate-800 leading-snug">
                          {event.title}
                        </h5>

                        {event.description && (
                          <p className="text-xs text-slate-500 leading-relaxed">
                            {event.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSaveEvent({ ...event, completed: !event.completed })}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            event.completed
                              ? 'text-emerald-600 bg-emerald-50'
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-slate-100'
                          }`}
                          title={event.completed ? 'Tamamlandı' : 'Tamamla'}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(event.id)}
                          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Assigned Students */}
                    {event.assignedStudentIds && event.assignedStudentIds.length > 0 && (
                      <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-100 text-xs">
                        <span className="font-bold text-blue-900 block mb-1">
                          👥 Görevli Öğrenciler ({event.assignedStudentIds.length}):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {event.assignedStudentIds.slice(0, 5).map((id) => {
                            const std = students.find((s) => s.id === id);
                            return (
                              <span key={id} className="px-2 py-0.5 rounded bg-white text-blue-800 font-bold border border-blue-200 text-[11px]">
                                {std?.fullName || 'Öğrenci'}
                              </span>
                            );
                          })}
                          {event.assignedStudentIds.length > 5 && (
                            <span className="text-[11px] text-blue-600 self-center font-bold">
                              +{event.assignedStudentIds.length - 5} diğer öğrenci
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Repertoire Songs */}
                    {event.repertoireSongs && event.repertoireSongs.length > 0 && (
                      <div className="p-2.5 bg-indigo-50/70 rounded-xl border border-indigo-100 text-xs">
                        <span className="font-bold text-indigo-900 block mb-1">
                          🎼 Çalınacak Şarkılar:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {event.repertoireSongs.map((song, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-white text-indigo-800 font-semibold border border-indigo-200 text-[11px]">
                              {song}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sheet Music Attachments */}
                    {event.sheetMusicAttachments && event.sheetMusicAttachments.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{event.sheetMusicAttachments.length} Nota Dosyası</span>
                        </span>

                        <div className="flex items-center gap-1">
                          {event.sheetMusicAttachments.map((att) => (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() => setPreviewAttachment(att)}
                              className="px-2 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              title={att.name}
                            >
                              <Eye className="w-3 h-3" />
                              <span className="max-w-[100px] truncate">{att.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-6 text-center bg-white rounded-2xl border border-dashed border-slate-300 text-slate-400 text-xs">
                  Bu tarih için kayıtlı etkinlik bulunmuyor.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT CALENDAR EVENT WITH STUDENTS & SHEET MUSIC NOTAS */}
      {/* ========================================================================= */}
      {showAddEventModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Bell className="w-5 h-5 text-blue-400" /> Yeni Etkinlik / Konser & Şarkı Notaları
              </h3>
              <button
                onClick={() => setShowAddEventModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEventSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Etkinlik / Konser Başlığı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 23 Nisan Ulusal Egemenlik Konseri & Bando Gösterisi"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tarih</label>
                  <input
                    type="date"
                    required
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Saat</label>
                  <input
                    type="time"
                    value={newEvent.time}
                    onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Etkinlik Türü</label>
                  <select
                    value={newEvent.type}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, type: e.target.value as CalendarEvent['type'] })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="konser">Konser / Sahne Gösterisi</option>
                    <option value="prova">Özel Topluluk Provası</option>
                    <option value="toren">Okul Resmi Töreni</option>
                    <option value="ek_calisma">Bireysel Ek Çalışma</option>
                    <option value="veli_gorusmesi">Veli Görüşmesi</option>
                    <option value="sinav">Ölçme / Değerlendirme</option>
                    <option value="hatirlatici">Özel Hatırlatıcı</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mekan / Salon</label>
                  <input
                    type="text"
                    placeholder="Örn: Okul Ana Konferans Salonu"
                    value={newEvent.location}
                    onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Is Non-class Event Toggle */}
              <div className="p-3 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-purple-900 block">
                    Ders Harici Etkinlik Kaydı
                  </span>
                  <span className="text-[11px] text-purple-700">
                    Normal müfredat dersi dışında kalan konser, gösteri veya özel çalışmaları kaydeder
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={newEvent.isNonClassEvent ?? true}
                  onChange={(e) => setNewEvent({ ...newEvent, isNonClassEvent: e.target.checked })}
                  className="w-4 h-4 text-purple-600 rounded"
                />
              </div>

              {/* 1. STUDENT ASSIGNMENT SECTION */}
              <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-blue-600" />
                    Etkinliğe Öğrenci Ataması ({newEvent.assignedStudentIds?.length || 0})
                  </label>
                  <span className="text-[11px] text-slate-400">Konserde görevli öğrenciler</span>
                </div>

                {/* Quick Add from Ensembles */}
                {ensembles.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-slate-500 font-semibold">Hızlı Ekle:</span>
                    {ensembles.map((ens) => (
                      <button
                        key={ens.id}
                        type="button"
                        onClick={() => handleAssignEnsembleStudents(ens)}
                        className="px-2 py-0.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        +{ens.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Search & Select Individual Students */}
                <input
                  type="text"
                  placeholder="Öğrenci ara (İsim veya Sınıf)..."
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
                />

                {studentSearchTerm.trim() && (
                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 bg-white rounded-xl border border-slate-200 p-1">
                    {students
                      .filter((s) => s.fullName.toLowerCase().includes(studentSearchTerm.toLowerCase()) || s.grade.toLowerCase().includes(studentSearchTerm.toLowerCase()))
                      .map((s) => {
                        const isAssigned = newEvent.assignedStudentIds?.includes(s.id);
                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              const current = newEvent.assignedStudentIds || [];
                              const updated = isAssigned ? current.filter((id) => id !== s.id) : [...current, s.id];
                              setNewEvent({ ...newEvent, assignedStudentIds: updated });
                            }}
                            className={`p-2 rounded-lg flex items-center justify-between text-xs cursor-pointer ${
                              isAssigned ? 'bg-blue-50 font-bold text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span>{s.fullName} ({s.grade})</span>
                            <span>{isAssigned ? '✓ Eklendi' : '+ Seç'}</span>
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Selected Students Chips */}
                {newEvent.assignedStudentIds && newEvent.assignedStudentIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {newEvent.assignedStudentIds.map((id) => {
                      const std = students.find((s) => s.id === id);
                      return (
                        <span
                          key={id}
                          className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 text-xs font-bold flex items-center gap-1.5"
                        >
                          <span>{std?.fullName || 'Öğrenci'}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setNewEvent({
                                ...newEvent,
                                assignedStudentIds: newEvent.assignedStudentIds?.filter((x) => x !== id)
                              })
                            }
                            className="text-blue-500 hover:text-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. REPERTOIRE SONGS SECTION */}
              <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-indigo-600" />
                  Etkinlikte Çalınacak Şarkılar & Eserler
                </label>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Şarkı / Eser adı girin..."
                    value={tempSongInput}
                    onChange={(e) => setTempSongInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSongToEvent();
                      }
                    }}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddSongToEvent}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>

                {newEvent.repertoireSongs && newEvent.repertoireSongs.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {newEvent.repertoireSongs.map((song, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-900 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <span>{song}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setNewEvent({
                              ...newEvent,
                              repertoireSongs: newEvent.repertoireSongs?.filter((_, i) => i !== idx)
                            })
                          }
                          className="text-indigo-500 hover:text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. SHEET MUSIC ATTACHMENTS (PDF, JPEG, PNG) */}
              <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-purple-600" />
                  Şarkı Notaları Ekle (PDF, JPEG, PNG)
                </label>

                <div className="border-2 border-dashed border-slate-200 rounded-xl p-3 text-center bg-white hover:bg-slate-50 transition-colors relative cursor-pointer">
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/jpg"
                    onChange={handleSheetMusicUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-purple-700">
                    <Upload className="w-4 h-4" />
                    <span>Nota Dosyası Seç veya Sürükle (PDF / Görsel)</span>
                  </div>
                </div>

                {newEvent.sheetMusicAttachments && newEvent.sheetMusicAttachments.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {newEvent.sheetMusicAttachments.map((att) => (
                      <div
                        key={att.id}
                        className="p-2 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                          <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span className="truncate">{att.name}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setNewEvent({
                              ...newEvent,
                              sheetMusicAttachments: newEvent.sheetMusicAttachments?.filter((x) => x.id !== att.id)
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Açıklama & Notlar</label>
                <textarea
                  rows={2}
                  placeholder="Etkinlik ayrıntıları, prova düzeni, velilere yapılacak duyuru..."
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-200 transition-all active:scale-95"
                >
                  Etkinliği Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: FILE PREVIEW (PDF OR IMAGE SHEET MUSIC) */}
      {/* ========================================================================= */}
      {previewAttachment && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400" /> {previewAttachment.name}
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={previewAttachment.url}
                  download={previewAttachment.name}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> İndir
                </a>
                <button
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-100 min-h-[400px]">
              {previewAttachment.type === 'image' ? (
                <img
                  src={previewAttachment.url}
                  alt={previewAttachment.name}
                  className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-lg border border-slate-200"
                />
              ) : (
                <iframe
                  src={previewAttachment.url}
                  title={previewAttachment.name}
                  className="w-full h-[75vh] rounded-xl border border-slate-300 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD WEEKLY SCHEDULE SLOT */}
      {/* ========================================================================= */}
      {showAddSlotModal && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" /> Yeni Ders Saati Ekle
              </h3>
              <button
                onClick={() => setShowAddSlotModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlotSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gün</label>
                  <select
                    value={newSlot.day}
                    onChange={(e) =>
                      setNewSlot({ ...newSlot, day: e.target.value as WeeklyScheduleSlot['day'] })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Sınıf / Şube (Combobox) *</span>
                    <span className="text-[10px] text-blue-600 font-bold">Listeden Seç veya Yaz</span>
                  </label>
                  <input
                    type="text"
                    required
                    list="registered-classes-list"
                    placeholder="Örn: 5-A, 6-B veya Koro..."
                    value={newSlot.classNameOrGrade || ''}
                    onChange={(e) => setNewSlot({ ...newSlot, classNameOrGrade: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
                  />
                  <datalist id="registered-classes-list">
                    {registeredClassesList.map((cls) => (
                      <option key={cls} value={cls} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Quick Class Selector Chips */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Kayıtlı Sınıflardan Hızlı Seç:
                </span>
                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-100">
                  {registeredClassesList.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setNewSlot((prev) => ({ ...prev, classNameOrGrade: cls }))}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                        newSlot.classNameOrGrade === cls
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-white hover:bg-blue-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Presets */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Hızlı Ders Saatleri & Etüt Aralıkları:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '15:10', endTime: '15:50' }))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                      newSlot.startTime === '15:10' && newSlot.endTime === '15:50'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    ⭐ 15:10 - 15:50
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '09:00', endTime: '09:40' }))}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 cursor-pointer"
                  >
                    09:00 - 09:40
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '09:55', endTime: '10:35' }))}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 cursor-pointer"
                  >
                    09:55 - 10:35
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '10:50', endTime: '11:30' }))}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 cursor-pointer"
                  >
                    10:50 - 11:30
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '13:30', endTime: '14:10' }))}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 cursor-pointer"
                  >
                    13:30 - 14:10
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '14:25', endTime: '15:05' }))}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold border border-slate-200 cursor-pointer"
                  >
                    14:25 - 15:05
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSlot((prev) => ({ ...prev, startTime: '15:30', endTime: '17:00' }))}
                    className="px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] font-semibold border border-purple-200 cursor-pointer"
                  >
                    Koro / Kulüp (15:30 - 17:00)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Başlangıç Saati</label>
                  <input
                    type="text"
                    placeholder="09:00"
                    value={newSlot.startTime}
                    onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bitiş Saati</label>
                  <input
                    type="text"
                    placeholder="09:40"
                    value={newSlot.endTime}
                    onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ders Konusu / İçerik
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Solfej & Koro Provası"
                    value={newSlot.subject}
                    onChange={(e) => setNewSlot({ ...newSlot, subject: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Derslik</label>
                  <input
                    type="text"
                    placeholder="Örn: Müzik Atölyesi 1"
                    value={newSlot.classroom}
                    onChange={(e) => setNewSlot({ ...newSlot, classroom: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSlotModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Ders Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Date Quick Reminder Modal */}
      {showQuickReminderModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-purple-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Tarihe Hatırlatıcı / Not Ekle</h3>
                  <p className="text-xs text-purple-700 font-semibold flex items-center gap-1.5 mt-0.5">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    <span>{quickReminderDate}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickReminderModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/80 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickReminder} className="p-6 space-y-4">
              {/* Quick Preset Buttons */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Hızlı Şablonlar
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickReminderTitle('🔔 Kostüm & Sahne Düzeni Kontrolü');
                      setQuickReminderType('prova');
                      setQuickReminderDesc('Konser öncesi öğrenci kostümleri ve sahne oturma planı teyit edilecek.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold border border-purple-200 cursor-pointer"
                  >
                    👗 Kostüm & Sahne
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickReminderTitle('🎹 Piyano ve Çalgı Akort/Bakım');
                      setQuickReminderType('hatirlatici');
                      setQuickReminderDesc('Müzik atölyesindeki piyanoların akordu ve enstrümanların tel/köprü kontrolleri.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold border border-amber-200 cursor-pointer"
                  >
                    🎹 Enstrüman Bakımı
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickReminderTitle('📋 Veli Bilgilendirme ve İletişim');
                      setQuickReminderType('veli_gorusmesi');
                      setQuickReminderDesc('Etkinlik katılım izin belgeleri ve prova saatleri velilere iletilecek.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 cursor-pointer"
                  >
                    📋 Veli Bilgilendirme
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickReminderTitle('⭐ Solfej ve Kulak Testi Değerlendirme');
                      setQuickReminderType('hatirlatici');
                      setQuickReminderDesc('Öğrencilerin dönem içi duyum, ezgi ve ritm testlerinin sisteme girilmesi.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold border border-blue-200 cursor-pointer"
                  >
                    ⭐ Kulak Testi
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hatırlatıcı / Not Başlığı <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 23 Nisan Sahne Provası veya Veli Görüşmesi..."
                  value={quickReminderTitle}
                  onChange={(e) => setQuickReminderTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tarih</label>
                  <input
                    type="date"
                    value={quickReminderDate}
                    onChange={(e) => setQuickReminderDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Saat</label>
                  <input
                    type="time"
                    value={quickReminderTime}
                    onChange={(e) => setQuickReminderTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori / Tür</label>
                  <select
                    value={quickReminderType}
                    onChange={(e) => setQuickReminderType(e.target.value as CalendarEvent['type'])}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
                  >
                    <option value="hatirlatici">🔔 Hatırlatıcı Not</option>
                    <option value="konser">🎵 Konser / Dinleti</option>
                    <option value="prova">🎻 Topluluk Provası</option>
                    <option value="toren">🏛️ Okul Töreni</option>
                    <option value="veli_gorusmesi">👥 Veli Görüşmesi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mekan / Konum</label>
                  <input
                    type="text"
                    placeholder="Örn: Konferans Salonu, Atölye"
                    value={quickReminderLocation}
                    onChange={(e) => setQuickReminderLocation(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Detaylı Açıklama / Not</label>
                <textarea
                  rows={2}
                  placeholder="İlgili tarihle ilgili unutmamanız gereken notlar..."
                  value={quickReminderDesc}
                  onChange={(e) => setQuickReminderDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs resize-none"
                />
              </div>

              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold text-purple-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quickReminderIsNonClass}
                    onChange={(e) => setQuickReminderIsNonClass(e.target.checked)}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                  />
                  <span>Ders Harici Etkinlik / Faaliyet Olarak İşaretle</span>
                </label>
                <span className="text-[10px] text-purple-600 font-semibold bg-white px-2 py-0.5 rounded-full border border-purple-200">
                  Aylık Takvimde Vurgulanır
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowQuickReminderModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span>Hatırlatıcıyı Kaydet</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
