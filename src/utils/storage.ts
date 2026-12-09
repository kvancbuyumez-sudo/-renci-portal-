import {
  Student,
  Ensemble,
  SchedulePeriod,
  WeeklyScheduleSlot,
  LessonPlan,
  LessonPresentation,
  DepartmentMinutes,
  ArchiveItem,
  CalendarEvent,
  AppSettings,
  EventPlanningItem,
  ClassAttendanceRecord
} from '../types';
import {
  INITIAL_STUDENTS,
  INITIAL_ENSEMBLES,
  INITIAL_SCHEDULE,
  INITIAL_LESSON_PLANS,
  INITIAL_PRESENTATIONS,
  INITIAL_DEPARTMENT_MINUTES,
  INITIAL_ARCHIVE,
  INITIAL_CALENDAR_EVENTS
} from '../data/initialData';
import { compressImage } from './imageCompressor';

export const KEYS = {
  STUDENTS: 'armoni_music_students_v1',
  ENSEMBLES: 'armoni_music_ensembles_v1',
  SCHEDULE: 'armoni_music_schedule_v1',
  WEEKLY_SLOTS: 'armoni_music_weekly_slots_v1',
  PLANS: 'armoni_music_plans_v1',
  PRESENTATIONS: 'armoni_music_presentations_v1',
  MINUTES: 'armoni_music_minutes_v1',
  ARCHIVE: 'armoni_music_archive_v1',
  CALENDAR: 'armoni_music_calendar_v1',
  TEACHER_PROFILE: 'armoni_teacher_profile_v1',
  SETTINGS: 'armoni_app_settings_v1',
  CLASS_ATTENDANCE: 'armoni_class_attendance_v1',
  EVENT_PLANNING: 'armoni_event_planning_v1',
  SCHOOL_LOGO: 'armoni_custom_school_logo_v1'
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  teacherName: 'Müzik Öğretmeni',
  teacherTitle: 'Müzik Zümre Öğretmeni',
  teacherEmail: 'muzik.ogretmeni@kolej.k12.tr',
  teacherPhone: '0530 000 00 00',
  principalName: 'Okul Müdürü',
  principalTitle: 'Okul Müdürü',
  vicePrincipalName: 'Müdür Yardımcısı',
  vicePrincipalTitle: 'Müdür Yardımcısı',
  schoolName: 'Özel Bilim & Sanat Koleji',
  academicYear: '2024 - 2025 Eğitim & Öğretim Yılı',
  schoolCity: 'İstanbul / Türkiye',
  departmentName: 'Müzik Bölümü ve Zümre Başkanlığı',
  musicRoom: 'Müzik ve Orkestra Atölyesi',
  officialStampText: 'T.C. MİLLİ EĞİTİM BAKANLIĞI ONAYLI',
  defaultLessonMinutes: 40,
  defaultBreakMinutes: 15,
  headerNotice: ''
};

export interface TeacherProfile {
  name: string;
  title: string;
  school: string;
  phone: string;
  email: string;
  musicRoom: string;
}

export const DEFAULT_TEACHER_PROFILE: TeacherProfile = {
  name: 'Müzik Öğretmeni',
  title: 'Özel Okul Müzik Zümre Başkanı & Orkestra Şefi',
  school: 'Özel Bilim & Sanat Koleji',
  phone: '0530 000 00 00',
  email: 'muzik.ogretmeni@kolej.k12.tr',
  musicRoom: 'Müzik ve Orkestra Atölyesi (Kat 2, No: 204)'
};

const DEFAULT_WEEKLY_SLOTS: WeeklyScheduleSlot[] = [
  {
    id: 'ws-1',
    day: 'Pazartesi',
    startTime: '09:00',
    endTime: '09:40',
    classNameOrGrade: '5-A',
    subject: 'Müziksel İşitme & Ritm Kalıpları',
    classroom: 'Müzik Atölyesi 1',
    color: '#d97706'
  },
  {
    id: 'ws-2',
    day: 'Pazartesi',
    startTime: '10:30',
    endTime: '11:10',
    classNameOrGrade: '6-A',
    subject: 'Solfej & Şarkı Dağarcığı',
    classroom: 'Müzik Atölyesi 1',
    color: '#d97706'
  },
  {
    id: 'ws-3',
    day: 'Salı',
    startTime: '13:30',
    endTime: '14:10',
    classNameOrGrade: '7-A',
    subject: 'Dünya Müzik Türleri & Çalgı Bilgisi',
    classroom: 'Müzik Atölyesi 1',
    color: '#d97706'
  },
  {
    id: 'ws-4',
    day: 'Çarşamba',
    startTime: '15:30',
    endTime: '17:00',
    classNameOrGrade: 'Okul Çoksesli Gençlik Korosu',
    subject: 'Koro Partisyon Çalışması & Nefes Egzersizi',
    classroom: 'Müzik Salonu & Sahne',
    color: '#4f46e5'
  },
  {
    id: 'ws-5',
    day: 'Perşembe',
    startTime: '15:30',
    endTime: '16:45',
    classNameOrGrade: 'Genç Keman Topluluğu',
    subject: 'Yay Teknikleri & Suzuki Repertoire',
    classroom: 'Müzik Odası 2',
    color: '#4f46e5'
  },
  {
    id: 'ws-6',
    day: 'Cuma',
    startTime: '15:30',
    endTime: '16:45',
    classNameOrGrade: 'Bateri & Perküsyon Ritm Grubu',
    subject: '4/4 Rock Beat & Trampet Eşlik',
    classroom: 'Ritm ve Davul Stüdyosu',
    color: '#4f46e5'
  }
];

// ==========================================
// IndexedDB Engine for Unlimited & Durable Storage
// ==========================================
const DB_NAME = 'ArmoniMusicDB_v1';
const STORE_NAME = 'app_store';
const DB_VERSION = 1;

let idbPromise: Promise<IDBDatabase | null> | null = null;

function getIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (!idbPromise) {
    idbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('IndexedDB failed to open:', req.error);
          resolve(null);
        };
      } catch (err) {
        console.warn('IndexedDB open error:', err);
        resolve(null);
      }
    });
  }
  return idbPromise;
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await getIndexedDB();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result !== undefined ? (req.result as T) : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await getIndexedDB();
    if (!db) return false;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

export async function idbDelete(key: string): Promise<boolean> {
  try {
    const db = await getIndexedDB();
    if (!db) return false;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

// Runtime in-memory caching to eliminate any LocalStorage quota truncations
let runtimeStudentsCache: Student[] | null = null;
let runtimeEnsemblesCache: Ensemble[] | null = null;
let runtimeArchiveCache: ArchiveItem[] | null = null;
let runtimePlansCache: LessonPlan[] | null = null;
let runtimePresentationsCache: LessonPresentation[] | null = null;
let runtimeMinutesCache: DepartmentMinutes[] | null = null;
let runtimeCalendarCache: CalendarEvent[] | null = null;
let runtimeWeeklySlotsCache: WeeklyScheduleSlot[] | null = null;
let runtimeEventPlanningCache: EventPlanningItem[] | null = null;
let runtimeClassAttendanceCache: ClassAttendanceRecord[] | null = null;
let runtimeSchoolLogoCache: string | null = null;

export function setRuntimeCache(data: {
  students?: Student[];
  ensembles?: Ensemble[];
  archive?: ArchiveItem[];
  plans?: LessonPlan[];
  presentations?: LessonPresentation[];
  minutes?: DepartmentMinutes[];
  calendar?: CalendarEvent[];
  weeklySlots?: WeeklyScheduleSlot[];
  eventPlanning?: EventPlanningItem[];
  classAttendance?: ClassAttendanceRecord[];
  schoolLogo?: string | null;
}) {
  if (data.students) runtimeStudentsCache = data.students;
  if (data.ensembles) runtimeEnsemblesCache = data.ensembles;
  if (data.archive) runtimeArchiveCache = data.archive;
  if (data.plans) runtimePlansCache = data.plans;
  if (data.presentations) runtimePresentationsCache = data.presentations;
  if (data.minutes) runtimeMinutesCache = data.minutes;
  if (data.calendar) runtimeCalendarCache = data.calendar;
  if (data.weeklySlots) runtimeWeeklySlotsCache = data.weeklySlots;
  if (data.eventPlanning) runtimeEventPlanningCache = data.eventPlanning;
  if (data.classAttendance) runtimeClassAttendanceCache = data.classAttendance;
  if (data.schoolLogo !== undefined) runtimeSchoolLogoCache = data.schoolLogo;
}

export interface AutoBackupSettings {
  enabled: boolean;
  scheduledTime: string; // e.g. "18:00"
  lastBackupDate: string; // e.g. "2026-09-29"
  lastBackupTime?: string;
  lastBackupStatus?: 'success' | 'failed';
  lastBackupMessage?: string;
}

export const DEFAULT_AUTO_BACKUP_SETTINGS: AutoBackupSettings = {
  enabled: true,
  scheduledTime: '18:00',
  lastBackupDate: '',
  lastBackupTime: '',
  lastBackupStatus: undefined,
  lastBackupMessage: ''
};

export const AUTO_BACKUP_STORAGE_KEY = 'armoni_auto_backup_config_v1';

export function loadAutoBackupSettings(): AutoBackupSettings {
  return loadStoredData<AutoBackupSettings>(AUTO_BACKUP_STORAGE_KEY, DEFAULT_AUTO_BACKUP_SETTINGS);
}

export function saveAutoBackupSettings(settings: AutoBackupSettings): void {
  saveStoredData(AUTO_BACKUP_STORAGE_KEY, settings);
}

export function loadStoredData<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error loading key ${key}`, err);
    return defaultValue;
  }
}

export function saveStoredData<T>(key: string, value: T): void {
  // 1. Asynchronously persist full-fidelity data to IndexedDB (virtually unlimited quota)
  idbSet(key, value).catch((err) => {
    console.warn(`IndexedDB save failure for key ${key}:`, err);
  });

  // 2. Synchronously persist to LocalStorage for zero-latency reboot
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`LocalStorage quota/write warning for key ${key}, keeping in IndexedDB and memory cache:`, err);
    try {
      // If student list exceeds 5MB localStorage limit, keep all students with a compact placeholder in localStorage
      // while IndexedDB and runtime memory keep the 100% full-resolution photos and documents untouched!
      if (Array.isArray(value) && key === KEYS.STUDENTS) {
        const compact = (value as Student[]).map((std) => {
          if (typeof std.photoUrl === 'string' && std.photoUrl.startsWith('data:') && std.photoUrl.length > 30000) {
            return {
              ...std,
              photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80'
            };
          }
          return std;
        });
        localStorage.setItem(key, JSON.stringify(compact));
      } else if (Array.isArray(value) && key === KEYS.PLANS) {
        // Safe compact fallback for lesson plans with large embedded attachments
        const compact = (value as LessonPlan[]).map((p) => {
          if (p.attachments && p.attachments.length > 0) {
            return {
              ...p,
              attachments: p.attachments.map((att) => ({
                ...att,
                fileUrl: att.fileUrl && att.fileUrl.startsWith('data:') && att.fileUrl.length > 10000 ? '#' : att.fileUrl
              }))
            };
          }
          return p;
        });
        localStorage.setItem(key, JSON.stringify(compact));
      }
    } catch (fallbackErr) {
      console.warn('LocalStorage compact fallback exceeded, full data remains secure in IndexedDB and memory:', fallbackErr);
    }
  }
}

/**
 * Hydrates datasets from IndexedDB on application startup.
 * Restores any students or records that were saved previously.
 */
export async function hydrateAllDataFromIndexedDB() {
  try {
    const [
      rawStudents,
      ensembles,
      weeklySlots,
      plans,
      presentations,
      minutes,
      archive,
      calendar,
      teacherProfile,
      eventPlanning,
      classAttendance,
      storedLogo
    ] = await Promise.all([
      idbGet<Student[]>(KEYS.STUDENTS),
      idbGet<Ensemble[]>(KEYS.ENSEMBLES),
      idbGet<WeeklyScheduleSlot[]>(KEYS.WEEKLY_SLOTS),
      idbGet<LessonPlan[]>(KEYS.PLANS),
      idbGet<LessonPresentation[]>(KEYS.PRESENTATIONS),
      idbGet<DepartmentMinutes[]>(KEYS.MINUTES),
      idbGet<ArchiveItem[]>(KEYS.ARCHIVE),
      idbGet<CalendarEvent[]>(KEYS.CALENDAR),
      idbGet<TeacherProfile>(KEYS.TEACHER_PROFILE),
      idbGet<EventPlanningItem[]>(KEYS.EVENT_PLANNING),
      idbGet<ClassAttendanceRecord[]>(KEYS.CLASS_ATTENDANCE),
      idbGet<string>(KEYS.SCHOOL_LOGO)
    ]);

    const students = rawStudents
      ? rawStudents.map((std) => {
          if (std.instrumentInfo?.playsInstrument) {
            const match = INITIAL_STUDENTS.find((i) => i.id === std.id);
            const status =
              std.instrumentInfo.lessonStatus ||
              std.lessonStatus ||
              match?.instrumentInfo?.lessonStatus ||
              'Devam Ediyor';
            return {
              ...std,
              lessonStatus: status,
              instrumentInfo: {
                ...std.instrumentInfo,
                lessonStatus: status
              }
            };
          }
          return std;
        })
      : null;

    if (students && students.length > 0) runtimeStudentsCache = students;
    if (ensembles && ensembles.length > 0) runtimeEnsemblesCache = ensembles;
    if (weeklySlots && weeklySlots.length > 0) runtimeWeeklySlotsCache = weeklySlots;
    if (plans && plans.length > 0) {
      runtimePlansCache = plans;
      try {
        localStorage.setItem(KEYS.PLANS, JSON.stringify(plans));
      } catch {}
    }
    if (presentations && presentations.length > 0) runtimePresentationsCache = presentations;
    if (minutes && minutes.length > 0) runtimeMinutesCache = minutes;
    if (archive && archive.length > 0) runtimeArchiveCache = archive;
    if (calendar && calendar.length > 0) runtimeCalendarCache = calendar;
    if (eventPlanning && eventPlanning.length > 0) runtimeEventPlanningCache = eventPlanning;
    if (classAttendance && classAttendance.length > 0) runtimeClassAttendanceCache = classAttendance;

    // Restore logo into memory and localStorage if present in IndexedDB
    if (storedLogo && storedLogo.trim()) {
      runtimeSchoolLogoCache = storedLogo.trim();
      try {
        localStorage.setItem('custom_school_logo', storedLogo.trim());
        localStorage.setItem('parent_letter_logo', storedLogo.trim());
        localStorage.setItem('portal_institution_logo', storedLogo.trim());
      } catch {}
    }

    return {
      students,
      ensembles,
      weeklySlots,
      plans,
      presentations,
      minutes,
      archive,
      calendar,
      teacherProfile,
      eventPlanning,
      classAttendance,
      schoolLogo: runtimeSchoolLogoCache
    };
  } catch (err) {
    console.warn('Failed to hydrate from IndexedDB:', err);
    return {
      students: null,
      ensembles: null,
      weeklySlots: null,
      plans: null,
      presentations: null,
      minutes: null,
      archive: null,
      calendar: null,
      teacherProfile: null,
      eventPlanning: null,
      classAttendance: null,
      schoolLogo: null
    };
  }
}

// Named Loaders and Savers for App Component
export function loadStudents(): Student[] {
  if (runtimeStudentsCache && runtimeStudentsCache.length > 0) {
    return runtimeStudentsCache;
  }
  const list = loadStoredData<Student[]>(KEYS.STUDENTS, INITIAL_STUDENTS);
  const processed = list.map((std) => {
    if (std.instrumentInfo?.playsInstrument) {
      const match = INITIAL_STUDENTS.find((i) => i.id === std.id);
      const status =
        std.instrumentInfo.lessonStatus ||
        std.lessonStatus ||
        match?.instrumentInfo?.lessonStatus ||
        'Devam Ediyor';
      return {
        ...std,
        lessonStatus: status,
        instrumentInfo: {
          ...std.instrumentInfo,
          lessonStatus: status
        }
      };
    }
    return std;
  });
  runtimeStudentsCache = processed;
  return processed;
}

export function saveStudents(students: Student[]): void {
  runtimeStudentsCache = students;
  saveStoredData(KEYS.STUDENTS, students);
}

export function loadEnsembles(): Ensemble[] {
  if (runtimeEnsemblesCache && runtimeEnsemblesCache.length > 0) {
    return runtimeEnsemblesCache;
  }
  const loaded = loadStoredData<Ensemble[]>(KEYS.ENSEMBLES, INITIAL_ENSEMBLES);
  runtimeEnsemblesCache = loaded;
  return loaded;
}

export function saveEnsembles(ensembles: Ensemble[]): void {
  runtimeEnsemblesCache = ensembles;
  saveStoredData(KEYS.ENSEMBLES, ensembles);
}

export function loadArchiveItems(): ArchiveItem[] {
  if (runtimeArchiveCache && runtimeArchiveCache.length > 0) {
    return runtimeArchiveCache;
  }
  const loaded = loadStoredData<ArchiveItem[]>(KEYS.ARCHIVE, INITIAL_ARCHIVE);
  runtimeArchiveCache = loaded;
  return loaded;
}

export function saveArchiveItems(archive: ArchiveItem[]): void {
  runtimeArchiveCache = archive;
  saveStoredData(KEYS.ARCHIVE, archive);
}

export function loadLessonPlans(): LessonPlan[] {
  if (runtimePlansCache && runtimePlansCache.length > 0) {
    return runtimePlansCache;
  }
  const loaded = loadStoredData<LessonPlan[]>(KEYS.PLANS, []);
  if (Array.isArray(loaded) && loaded.length > 0) {
    runtimePlansCache = loaded;
    return loaded;
  }
  runtimePlansCache = INITIAL_LESSON_PLANS;
  saveStoredData(KEYS.PLANS, INITIAL_LESSON_PLANS);
  return INITIAL_LESSON_PLANS;
}

export function saveLessonPlans(plans: LessonPlan[]): void {
  runtimePlansCache = plans;
  saveStoredData(KEYS.PLANS, plans);
}

export function loadPresentations(): LessonPresentation[] {
  if (runtimePresentationsCache && runtimePresentationsCache.length > 0) {
    return runtimePresentationsCache;
  }
  const loaded = loadStoredData<LessonPresentation[]>(KEYS.PRESENTATIONS, INITIAL_PRESENTATIONS);
  runtimePresentationsCache = loaded;
  return loaded;
}

export function savePresentations(presentations: LessonPresentation[]): void {
  runtimePresentationsCache = presentations;
  saveStoredData(KEYS.PRESENTATIONS, presentations);
}

export function loadDepartmentMinutes(): DepartmentMinutes[] {
  if (runtimeMinutesCache && runtimeMinutesCache.length > 0) {
    return runtimeMinutesCache;
  }
  const loaded = loadStoredData<DepartmentMinutes[]>(KEYS.MINUTES, INITIAL_DEPARTMENT_MINUTES);
  if (Array.isArray(loaded) && loaded.length > 0 && !loaded.some((m) => m.attachments && m.attachments.length > 0)) {
    const merged = loaded.map((m) => {
      const match = INITIAL_DEPARTMENT_MINUTES.find((im) => im.id === m.id);
      if (match && match.attachments && (!m.attachments || m.attachments.length === 0)) {
        return { ...m, attachments: match.attachments };
      }
      return m;
    });
    runtimeMinutesCache = merged;
    saveDepartmentMinutes(merged);
    return merged;
  }
  runtimeMinutesCache = loaded;
  return loaded;
}

export function saveDepartmentMinutes(minutes: DepartmentMinutes[]): void {
  runtimeMinutesCache = minutes;
  saveStoredData(KEYS.MINUTES, minutes);
}

export function loadCalendarEvents(): CalendarEvent[] {
  if (runtimeCalendarCache && runtimeCalendarCache.length > 0) {
    return runtimeCalendarCache;
  }
  const loaded = loadStoredData<CalendarEvent[]>(KEYS.CALENDAR, INITIAL_CALENDAR_EVENTS);
  runtimeCalendarCache = loaded;
  return loaded;
}

export function saveCalendarEvents(calendar: CalendarEvent[]): void {
  runtimeCalendarCache = calendar;
  saveStoredData(KEYS.CALENDAR, calendar);
}

export function loadWeeklySchedule(): WeeklyScheduleSlot[] {
  if (runtimeWeeklySlotsCache && runtimeWeeklySlotsCache.length > 0) {
    return runtimeWeeklySlotsCache;
  }
  const loaded = loadStoredData<WeeklyScheduleSlot[]>(KEYS.WEEKLY_SLOTS, DEFAULT_WEEKLY_SLOTS);
  runtimeWeeklySlotsCache = loaded;
  return loaded;
}

export function saveWeeklySchedule(slots: WeeklyScheduleSlot[]): void {
  runtimeWeeklySlotsCache = slots;
  saveStoredData(KEYS.WEEKLY_SLOTS, slots);
}

export function getActiveSchoolName(fallback?: string): string {
  try {
    const portalSchool = localStorage.getItem('portal_school_name');
    if (portalSchool && portalSchool.trim()) {
      return portalSchool.trim();
    }
    const settings = loadAppSettings();
    if (settings && settings.schoolName && settings.schoolName.trim()) {
      return settings.schoolName.trim();
    }
  } catch {}
  return fallback?.trim() || 'Özel Bilim & Sanat Koleji';
}

export function saveActiveSchoolName(name: string): void {
  try {
    if (name && name.trim()) {
      localStorage.setItem('portal_school_name', name.trim());
      const settings = loadAppSettings();
      settings.schoolName = name.trim();
      saveAppSettings(settings);
    }
  } catch {}
}

export function sanitizeLogoString(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let val = raw.trim();
  while ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1).trim();
  }
  if (val.startsWith('\\"') && val.endsWith('\\"')) {
    val = val.slice(2, -2).trim();
  }
  if (!val || val === 'null' || val === 'undefined') return null;
  return val;
}

export function getActiveSchoolLogo(): string | null {
  try {
    if (runtimeSchoolLogoCache && runtimeSchoolLogoCache.trim()) {
      const clean = sanitizeLogoString(runtimeSchoolLogoCache);
      if (clean) return clean;
    }
    const custom = sanitizeLogoString(localStorage.getItem('custom_school_logo'));
    if (custom) {
      runtimeSchoolLogoCache = custom;
      return custom;
    }
    const portalLogo = sanitizeLogoString(localStorage.getItem('portal_institution_logo'));
    if (portalLogo) {
      runtimeSchoolLogoCache = portalLogo;
      return portalLogo;
    }
    const parentLetterLogo = sanitizeLogoString(localStorage.getItem('parent_letter_logo'));
    if (parentLetterLogo) {
      runtimeSchoolLogoCache = parentLetterLogo;
      return parentLetterLogo;
    }
    const storedLogo = sanitizeLogoString(loadStoredData<string | null>(KEYS.SCHOOL_LOGO, null));
    if (storedLogo) {
      runtimeSchoolLogoCache = storedLogo;
      return storedLogo;
    }
    const rawStored = sanitizeLogoString(localStorage.getItem(KEYS.SCHOOL_LOGO));
    if (rawStored) {
      runtimeSchoolLogoCache = rawStored;
      return rawStored;
    }
    const settings = loadAppSettings();
    if (settings && (settings as any).schoolLogo) {
      const cleanSetting = sanitizeLogoString((settings as any).schoolLogo);
      if (cleanSetting) {
        runtimeSchoolLogoCache = cleanSetting;
        return cleanSetting;
      }
    }
  } catch {}
  return sanitizeLogoString(runtimeSchoolLogoCache);
}

export async function getSafePdfLogoData(rawLogo?: string | null): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  const logo = rawLogo || getActiveSchoolLogo();
  if (!logo) return null;
  const clean = sanitizeLogoString(logo);
  if (!clean) return null;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      if (!clean.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 200;
          canvas.height = img.naturalHeight || 200;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const png = canvas.toDataURL('image/png');
            resolve({ dataUrl: png, format: 'PNG' });
            return;
          }
        } catch {}
        const format = clean.includes('image/jpeg') || clean.includes('image/jpg') ? 'JPEG' : 'PNG';
        resolve({ dataUrl: clean, format });
      };
      img.onerror = () => {
        const format = clean.includes('image/jpeg') || clean.includes('image/jpg') ? 'JPEG' : 'PNG';
        resolve({ dataUrl: clean, format });
      };
      img.src = clean;
    } catch {
      resolve(null);
    }
  });
}

export function saveActiveSchoolLogo(logoDataUrl: string): void {
  try {
    const cleanUrl = sanitizeLogoString(logoDataUrl);
    if (!cleanUrl) return;
    runtimeSchoolLogoCache = cleanUrl;

    // Asynchronously write full-resolution to IndexedDB (virtually unlimited quota)
    idbSet(KEYS.SCHOOL_LOGO, cleanUrl).catch((err) => {
      console.warn('idbSet logo error:', err);
    });

    // Helper to safely write to localStorage without exceeding quota
    const writeToLocalStorage = (dataToSave: string) => {
      try {
        localStorage.setItem('custom_school_logo', dataToSave);
        localStorage.setItem('parent_letter_logo', dataToSave);
        localStorage.setItem('portal_institution_logo', dataToSave);
        localStorage.setItem(KEYS.SCHOOL_LOGO, dataToSave);
      } catch (e) {
        console.warn('localStorage logo write error:', e);
      }
    };

    if (cleanUrl.length > 50000) {
      // Compress large logo immediately for localStorage to guarantee zero quota issues
      compressImage(cleanUrl, 320, 320, 0.85).then((compressed) => {
        const cleanCompressed = sanitizeLogoString(compressed) || compressed;
        writeToLocalStorage(cleanCompressed);
        try {
          const settings = loadAppSettings();
          (settings as any).schoolLogo = cleanCompressed;
          saveAppSettings(settings);
        } catch {}
      }).catch(() => {
        writeToLocalStorage(cleanUrl.substring(0, 10000));
      });
    } else {
      writeToLocalStorage(cleanUrl);
      try {
        const settings = loadAppSettings();
        (settings as any).schoolLogo = cleanUrl;
        saveAppSettings(settings);
      } catch {}
    }
  } catch (err) {
    console.warn('saveActiveSchoolLogo error:', err);
  }
}

export function removeActiveSchoolLogo(): void {
  try {
    runtimeSchoolLogoCache = null;
    localStorage.removeItem('custom_school_logo');
    localStorage.removeItem('parent_letter_logo');
    localStorage.removeItem('portal_institution_logo');
    localStorage.removeItem(KEYS.SCHOOL_LOGO);
    idbDelete(KEYS.SCHOOL_LOGO).catch(() => {});
    const settings = loadAppSettings();
    delete (settings as any).schoolLogo;
    saveAppSettings(settings);
  } catch {}
}

export function loadAppSettings(): AppSettings {
  const settings = loadStoredData<AppSettings>(KEYS.SETTINGS, DEFAULT_APP_SETTINGS);
  try {
    const portalSchool = localStorage.getItem('portal_school_name');
    if (portalSchool && portalSchool.trim() && portalSchool.trim() !== settings.schoolName) {
      settings.schoolName = portalSchool.trim();
    }
  } catch {}
  return settings;
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    if (settings.schoolName && settings.schoolName.trim()) {
      localStorage.setItem('portal_school_name', settings.schoolName.trim());
    }
  } catch {}
  saveStoredData(KEYS.SETTINGS, settings);
}

// Class Attendance Records (Haftalık Ders Yoklaması & Öğretilen Şarkı Notaları)
export function loadClassAttendanceRecords(): ClassAttendanceRecord[] {
  if (runtimeClassAttendanceCache && runtimeClassAttendanceCache.length > 0) {
    return runtimeClassAttendanceCache;
  }
  return loadStoredData<ClassAttendanceRecord[]>(KEYS.CLASS_ATTENDANCE, []);
}

export function saveClassAttendanceRecords(records: ClassAttendanceRecord[]): void {
  runtimeClassAttendanceCache = records;
  saveStoredData(KEYS.CLASS_ATTENDANCE, records);
}

// Event Planning (Etkinlik Planlama)
export function loadEventPlanningList(): EventPlanningItem[] {
  if (runtimeEventPlanningCache && runtimeEventPlanningCache.length > 0) {
    return runtimeEventPlanningCache;
  }
  return loadStoredData<EventPlanningItem[]>(KEYS.EVENT_PLANNING, []);
}

export function saveEventPlanningList(events: EventPlanningItem[]): void {
  runtimeEventPlanningCache = events;
  saveStoredData(KEYS.EVENT_PLANNING, events);
}

export function loadAllData() {
  return {
    students: loadStudents(),
    ensembles: loadEnsembles(),
    schedule: loadStoredData<SchedulePeriod[]>(KEYS.SCHEDULE, INITIAL_SCHEDULE),
    weeklySlots: loadWeeklySchedule(),
    plans: loadLessonPlans(),
    minutes: loadDepartmentMinutes(),
    archive: loadArchiveItems(),
    calendar: loadCalendarEvents(),
    teacherProfile: loadStoredData<TeacherProfile>(KEYS.TEACHER_PROFILE, DEFAULT_TEACHER_PROFILE)
  };
}

export interface PortalBackupPackage {
  version: string;
  exportedAt: string;
  appTitle: string;
  schoolName: string;
  schoolLogo?: string | null;
  customSchoolLogo?: string | null;
  parentLetterLogo?: string | null;
  portalSchoolName?: string | null;
  summary: {
    studentCount: number;
    ensembleCount: number;
    archiveCount: number;
    lessonPlanCount: number;
    presentationCount: number;
    minuteCount: number;
    calendarEventCount: number;
    scheduleSlotCount: number;
    eventPlanningCount: number;
    attendanceRecordCount: number;
    hasSchoolLogo: boolean;
  };
  students: Student[];
  ensembles: Ensemble[];
  archiveItems: ArchiveItem[];
  lessonPlans: LessonPlan[];
  presentations: LessonPresentation[];
  departmentMinutes: DepartmentMinutes[];
  calendarEvents: CalendarEvent[];
  weeklySlots: WeeklyScheduleSlot[];
  eventPlanningList: EventPlanningItem[];
  classAttendanceRecords: ClassAttendanceRecord[];
  appSettings?: AppSettings;
  teacherProfile?: TeacherProfile;
  autoBackupSettings?: AutoBackupSettings;
}

export interface BackupDataOverrides {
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
  appSettings?: AppSettings;
  teacherProfile?: TeacherProfile;
}

export function buildFullPortalBackupPackage(overrides?: BackupDataOverrides): PortalBackupPackage {
  const students = overrides?.students || (runtimeStudentsCache && runtimeStudentsCache.length > 0 ? runtimeStudentsCache : loadStudents());
  const ensembles = overrides?.ensembles || (runtimeEnsemblesCache && runtimeEnsemblesCache.length > 0 ? runtimeEnsemblesCache : loadEnsembles());
  const archiveItems = overrides?.archiveItems || (runtimeArchiveCache && runtimeArchiveCache.length > 0 ? runtimeArchiveCache : loadArchiveItems());
  const lessonPlans = overrides?.lessonPlans || (runtimePlansCache && runtimePlansCache.length > 0 ? runtimePlansCache : loadLessonPlans());
  const presentations = overrides?.presentations || (runtimePresentationsCache && runtimePresentationsCache.length > 0 ? runtimePresentationsCache : loadPresentations());
  const departmentMinutes = overrides?.departmentMinutes || (runtimeMinutesCache && runtimeMinutesCache.length > 0 ? runtimeMinutesCache : loadDepartmentMinutes());
  const calendarEvents = overrides?.calendarEvents || (runtimeCalendarCache && runtimeCalendarCache.length > 0 ? runtimeCalendarCache : loadCalendarEvents());
  const weeklySlots = overrides?.weeklySlots || (runtimeWeeklySlotsCache && runtimeWeeklySlotsCache.length > 0 ? runtimeWeeklySlotsCache : loadWeeklySchedule());
  const eventPlanningList = overrides?.eventPlanningList || (runtimeEventPlanningCache && runtimeEventPlanningCache.length > 0 ? runtimeEventPlanningCache : loadEventPlanningList());
  const classAttendanceRecords = overrides?.classAttendanceRecords || (runtimeClassAttendanceCache && runtimeClassAttendanceCache.length > 0 ? runtimeClassAttendanceCache : loadClassAttendanceRecords());
  const appSettings = overrides?.appSettings || loadAppSettings();
  const teacherProfile = overrides?.teacherProfile || loadStoredData<TeacherProfile>(KEYS.TEACHER_PROFILE, DEFAULT_TEACHER_PROFILE);
  const portalTitle = typeof window !== 'undefined' ? localStorage.getItem('portal_title') || 'Müzik Asistan' : 'Müzik Asistan';
  const schoolName = getActiveSchoolName();

  // 100% Comprehensive Logo Extraction across all stores
  let customLogo: string | null = null;
  let letterLogo: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      customLogo = localStorage.getItem('custom_school_logo');
      letterLogo = localStorage.getItem('parent_letter_logo');
    } catch {}
  }
  const effectiveLogo =
    (overrides?.schoolLogo !== undefined ? overrides.schoolLogo : null) ||
    getActiveSchoolLogo() ||
    customLogo ||
    letterLogo ||
    (appSettings as any)?.schoolLogo ||
    null;

  const autoBackupSettings = loadAutoBackupSettings();

  return {
    version: '2.1.0',
    exportedAt: new Date().toISOString(),
    appTitle: portalTitle,
    schoolName: schoolName,
    schoolLogo: effectiveLogo,
    customSchoolLogo: customLogo || effectiveLogo,
    parentLetterLogo: letterLogo || effectiveLogo,
    portalSchoolName: schoolName,
    summary: {
      studentCount: students.length,
      ensembleCount: ensembles.length,
      archiveCount: archiveItems.length,
      lessonPlanCount: lessonPlans.length,
      presentationCount: presentations.length,
      minuteCount: departmentMinutes.length,
      calendarEventCount: calendarEvents.length,
      scheduleSlotCount: weeklySlots.length,
      eventPlanningCount: eventPlanningList.length,
      attendanceRecordCount: classAttendanceRecords.length,
      hasSchoolLogo: !!effectiveLogo
    },
    students,
    ensembles,
    archiveItems,
    lessonPlans,
    presentations,
    departmentMinutes,
    calendarEvents,
    weeklySlots,
    eventPlanningList,
    classAttendanceRecords,
    appSettings,
    teacherProfile,
    autoBackupSettings
  };
}

export function restoreFullPortalBackup(
  pkg: PortalBackupPackage,
  mode: 'merge' | 'overwrite' = 'merge'
): {
  success: boolean;
  message: string;
} {
  try {
    if (!pkg || typeof pkg !== 'object') {
      return { success: false, message: 'Geçersiz yedek dosyası yapısı.' };
    }

    if (mode === 'overwrite') {
      if (Array.isArray(pkg.students)) saveStudents(pkg.students);
      if (Array.isArray(pkg.ensembles)) saveEnsembles(pkg.ensembles);
      if (Array.isArray(pkg.archiveItems)) saveArchiveItems(pkg.archiveItems);
      if (Array.isArray(pkg.lessonPlans)) saveLessonPlans(pkg.lessonPlans);
      if (Array.isArray(pkg.presentations)) savePresentations(pkg.presentations);
      if (Array.isArray(pkg.departmentMinutes)) saveDepartmentMinutes(pkg.departmentMinutes);
      if (Array.isArray(pkg.calendarEvents)) saveCalendarEvents(pkg.calendarEvents);
      if (Array.isArray(pkg.weeklySlots)) saveWeeklySchedule(pkg.weeklySlots);

      // Restore Event Planning
      const incomingEvents = pkg.eventPlanningList || (pkg as any).eventList || [];
      if (Array.isArray(incomingEvents)) {
        saveEventPlanningList(incomingEvents);
      }

      // Restore Class Attendance
      const incomingAttendance = pkg.classAttendanceRecords || (pkg as any).attendanceRecords || [];
      if (Array.isArray(incomingAttendance)) {
        saveClassAttendanceRecords(incomingAttendance);
      }

      // Restore Logos
      const logoToRestore = pkg.schoolLogo || pkg.customSchoolLogo || pkg.parentLetterLogo || (pkg.appSettings as any)?.schoolLogo;
      if (logoToRestore && typeof logoToRestore === 'string' && logoToRestore.trim()) {
        saveActiveSchoolLogo(logoToRestore);
      }

      // Restore School Name & Title
      if (pkg.schoolName || pkg.portalSchoolName) {
        saveActiveSchoolName(pkg.schoolName || pkg.portalSchoolName!);
      }
      if (pkg.appTitle && typeof window !== 'undefined') {
        localStorage.setItem('portal_title', pkg.appTitle);
      }

      if (pkg.appSettings) saveAppSettings(pkg.appSettings);
      if (pkg.teacherProfile) saveStoredData(KEYS.TEACHER_PROFILE, pkg.teacherProfile);
      if (pkg.autoBackupSettings) saveAutoBackupSettings(pkg.autoBackupSettings);

      return { success: true, message: 'Tüm portal (öğrenciler, etkinlikler, yoklamalar, logolar ve arşiv) yedekten başarıyla geri yüklendi (üzerine yazıldı).' };
    }

    // Merge mode (deduplicate and keep best data)
    // 1. Students merge
    const currentStudents = loadStudents();
    const incomingStudents = Array.isArray(pkg.students) ? pkg.students : [];
    const studentMap = new Map<string, Student>();
    currentStudents.forEach((s) => {
      const key = s.studentNumber ? `num_${s.studentNumber.trim().toLowerCase()}` : `name_${s.fullName.trim().toLowerCase()}_${s.grade.trim().toLowerCase()}`;
      studentMap.set(key, s);
    });

    incomingStudents.forEach((incoming) => {
      const key = incoming.studentNumber
        ? `num_${incoming.studentNumber.trim().toLowerCase()}`
        : `name_${incoming.fullName.trim().toLowerCase()}_${incoming.grade.trim().toLowerCase()}`;

      if (studentMap.has(key)) {
        const existing = studentMap.get(key)!;
        const merged = {
          ...existing,
          photoUrl: (existing.photoUrl && !existing.photoUrl.includes('unsplash')) ? existing.photoUrl : (incoming.photoUrl || existing.photoUrl),
          gender: existing.gender || incoming.gender,
          studentPhone: existing.studentPhone || incoming.studentPhone,
          studentEmail: existing.studentEmail || incoming.studentEmail,
          parentInfo: {
            ...incoming.parentInfo,
            ...existing.parentInfo
          },
          instrumentInfo: {
            ...existing.instrumentInfo,
            playsInstrument: existing.instrumentInfo.playsInstrument || incoming.instrumentInfo?.playsInstrument || false,
            instrumentName: existing.instrumentInfo.instrumentName || incoming.instrumentInfo?.instrumentName || '',
            repertoireSongs: [
              ...(existing.instrumentInfo?.repertoireSongs || []),
              ...(incoming.instrumentInfo?.repertoireSongs || []).filter(
                (is) => !(existing.instrumentInfo?.repertoireSongs || []).some((es) => es.title.trim().toLowerCase() === is.title.trim().toLowerCase())
              )
            ]
          },
          extraWorkSessions: [
            ...(existing.extraWorkSessions || []),
            ...(incoming.extraWorkSessions || []).filter(
              (iew) => !(existing.extraWorkSessions || []).some((eew) => eew.date === iew.date && eew.time === iew.time)
            )
          ],
          parentMeetings: [
            ...(existing.parentMeetings || []),
            ...(incoming.parentMeetings || []).filter(
              (ipm) => !(existing.parentMeetings || []).some((epm) => epm.date === ipm.date && epm.topic === ipm.topic)
            )
          ]
        };
        studentMap.set(key, merged);
      } else {
        studentMap.set(key, incoming);
      }
    });

    const finalStudents = Array.from(studentMap.values());
    saveStudents(finalStudents);

    // 2. Ensembles merge
    const currentEnsembles = loadEnsembles();
    const incomingEnsembles = Array.isArray(pkg.ensembles) ? pkg.ensembles : [];
    const ensembleMap = new Map<string, Ensemble>();
    currentEnsembles.forEach((e) => ensembleMap.set(e.name.trim().toLowerCase(), e));
    incomingEnsembles.forEach((ie) => {
      const key = ie.name.trim().toLowerCase();
      if (ensembleMap.has(key)) {
        const cur = ensembleMap.get(key)!;
        ensembleMap.set(key, {
          ...cur,
          studentIds: Array.from(new Set([...cur.studentIds, ...(ie.studentIds || [])])),
          repertoire: Array.from(new Set([...cur.repertoire, ...(ie.repertoire || [])]))
        });
      } else {
        ensembleMap.set(key, ie);
      }
    });
    saveEnsembles(Array.from(ensembleMap.values()));

    // 3. Archive items merge
    const currentArchive = loadArchiveItems();
    const incomingArchive = Array.isArray(pkg.archiveItems) ? pkg.archiveItems : [];
    const archiveMap = new Map<string, ArchiveItem>();
    currentArchive.forEach((a) => archiveMap.set(`${a.title}_${a.authorOrComposer || ''}`, a));
    incomingArchive.forEach((ia) => {
      const key = `${ia.title}_${ia.authorOrComposer || ''}`;
      if (!archiveMap.has(key)) {
        archiveMap.set(key, ia);
      }
    });
    saveArchiveItems(Array.from(archiveMap.values()));

    // 4. Lesson Plans merge
    const currentPlans = loadLessonPlans();
    const incomingPlans = Array.isArray(pkg.lessonPlans) ? pkg.lessonPlans : [];
    const planMap = new Map<string, LessonPlan>();
    currentPlans.forEach((p) => planMap.set(`${p.type}_${p.grade}_${p.weekNumber || ''}`, p));
    incomingPlans.forEach((ip) => {
      const key = `${ip.type}_${ip.grade}_${ip.weekNumber || ''}`;
      if (!planMap.has(key)) {
        planMap.set(key, ip);
      }
    });
    saveLessonPlans(Array.from(planMap.values()));

    // 5. Presentations merge
    const currentPres = loadPresentations();
    const incomingPres = Array.isArray(pkg.presentations) ? pkg.presentations : [];
    const presMap = new Map<string, LessonPresentation>();
    currentPres.forEach((p) => presMap.set(p.title.trim().toLowerCase(), p));
    incomingPres.forEach((ip) => {
      const key = ip.title.trim().toLowerCase();
      if (!presMap.has(key)) presMap.set(key, ip);
    });
    savePresentations(Array.from(presMap.values()));

    // 6. Department Minutes merge
    const currentMin = loadDepartmentMinutes();
    const incomingMin = Array.isArray(pkg.departmentMinutes) ? pkg.departmentMinutes : [];
    const minMap = new Map<string, DepartmentMinutes>();
    currentMin.forEach((m) => minMap.set(m.title.trim().toLowerCase(), m));
    incomingMin.forEach((im) => {
      const key = im.title.trim().toLowerCase();
      if (!minMap.has(key)) minMap.set(key, im);
    });
    saveDepartmentMinutes(Array.from(minMap.values()));

    // 7. Calendar Events merge
    const currentCal = loadCalendarEvents();
    const incomingCal = Array.isArray(pkg.calendarEvents) ? pkg.calendarEvents : [];
    const calMap = new Map<string, CalendarEvent>();
    currentCal.forEach((c) => calMap.set(`${c.date}_${c.time}_${c.title}`, c));
    incomingCal.forEach((ic) => {
      const key = `${ic.date}_${ic.time}_${ic.title}`;
      if (!calMap.has(key)) calMap.set(key, ic);
    });
    saveCalendarEvents(Array.from(calMap.values()));

    // 8. Weekly slots merge
    const currentSlots = loadWeeklySchedule();
    const incomingSlots = Array.isArray(pkg.weeklySlots) ? pkg.weeklySlots : [];
    const slotMap = new Map<string, WeeklyScheduleSlot>();
    currentSlots.forEach((s) => slotMap.set(`${s.day}_${s.startTime}_${s.classNameOrGrade}`, s));
    incomingSlots.forEach((is) => {
      const key = `${is.day}_${is.startTime}_${is.classNameOrGrade}`;
      if (!slotMap.has(key)) slotMap.set(key, is);
    });
    saveWeeklySchedule(Array.from(slotMap.values()));

    // 9. Event Planning List merge
    const currentEvents = loadEventPlanningList();
    const incomingEvents = Array.isArray(pkg.eventPlanningList)
      ? pkg.eventPlanningList
      : Array.isArray((pkg as any).eventList)
      ? (pkg as any).eventList
      : [];
    const eventMap = new Map<string, EventPlanningItem>();
    currentEvents.forEach((ev) => {
      const key = ev.id || `${ev.title}_${ev.date}`;
      eventMap.set(key, ev);
    });
    incomingEvents.forEach((iev: EventPlanningItem) => {
      const key = iev.id || `${iev.title}_${iev.date}`;
      if (eventMap.has(key)) {
        const cur = eventMap.get(key)!;
        eventMap.set(key, {
          ...cur,
          status: iev.status || cur.status,
          reminder: iev.reminder !== undefined ? iev.reminder : cur.reminder,
          isArchived: iev.isArchived !== undefined ? iev.isArchived : cur.isArchived,
          participants: [
            ...cur.participants,
            ...iev.participants.filter(
              (ip) => !cur.participants.some((cp) => cp.studentId === ip.studentId)
            )
          ]
        });
      } else {
        eventMap.set(key, iev);
      }
    });
    saveEventPlanningList(Array.from(eventMap.values()));

    // 10. Class Attendance Records merge
    const currentAttendance = loadClassAttendanceRecords();
    const incomingAttendance = Array.isArray(pkg.classAttendanceRecords)
      ? pkg.classAttendanceRecords
      : Array.isArray((pkg as any).attendanceRecords)
      ? (pkg as any).attendanceRecords
      : [];
    const attMap = new Map<string, ClassAttendanceRecord>();
    currentAttendance.forEach((att) => {
      const key = `${att.classNameOrGrade}_${att.date}`;
      attMap.set(key, att);
    });
    incomingAttendance.forEach((iAtt: ClassAttendanceRecord) => {
      const key = `${iAtt.classNameOrGrade}_${iAtt.date}`;
      if (attMap.has(key)) {
        const cur = attMap.get(key)!;
        attMap.set(key, {
          ...cur,
          songTitle: iAtt.songTitle || cur.songTitle,
          topic: iAtt.topic || cur.topic,
          records: { ...cur.records, ...iAtt.records },
          attachmentName: iAtt.attachmentName || cur.attachmentName,
          attachmentUrl: iAtt.attachmentUrl || cur.attachmentUrl,
          attachmentType: iAtt.attachmentType || cur.attachmentType
        });
      } else {
        attMap.set(key, iAtt);
      }
    });
    saveClassAttendanceRecords(Array.from(attMap.values()));

    // 11. Logos & Brand Restore
    const incomingLogo = pkg.schoolLogo || pkg.customSchoolLogo || pkg.parentLetterLogo || (pkg.appSettings as any)?.schoolLogo;
    if (incomingLogo && typeof incomingLogo === 'string' && incomingLogo.trim()) {
      saveActiveSchoolLogo(incomingLogo);
    }
    if (pkg.schoolName || pkg.portalSchoolName) {
      saveActiveSchoolName(pkg.schoolName || pkg.portalSchoolName!);
    }
    if (pkg.appTitle && typeof window !== 'undefined') {
      localStorage.setItem('portal_title', pkg.appTitle);
    }

    return {
      success: true,
      message: 'Yedek başarıyla birleştirildi! Öğrenciler, etkinlikler, yoklamalar ve logolar korundu ve güncellendi.'
    };
  } catch (err: any) {
    console.error('restoreFullPortalBackup error:', err);
    return { success: false, message: `Geri yükleme sırasında hata: ${err.message}` };
  }
}

export function exportAllDataAsJSON(overrides?: BackupDataOverrides): void {
  const pkg = buildFullPortalBackupPackage(overrides);
  const jsonStr = JSON.stringify(pkg, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
  a.download = `armoni_tam_portal_yedek_${dateStr}_${timeStr}.armonibak`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAllDataAsJson(): string {
  return JSON.stringify(loadAllData(), null, 2);
}

export function importAllDataFromJSON(jsonString: string, mode: 'merge' | 'overwrite' = 'merge'): boolean {
  try {
    const data = JSON.parse(jsonString);
    if (data.version && data.summary) {
      // It is a PortalBackupPackage
      const res = restoreFullPortalBackup(data as PortalBackupPackage, mode);
      return res.success;
    }
    // Legacy format fallback
    if (data.students) saveStudents(data.students);
    if (data.ensembles) saveEnsembles(data.ensembles);
    if (data.plans || data.lessonPlans) saveLessonPlans(data.plans || data.lessonPlans);
    if (data.presentations) savePresentations(data.presentations);
    if (data.minutes || data.departmentMinutes) saveDepartmentMinutes(data.minutes || data.departmentMinutes);
    if (data.archive || data.archiveItems) saveArchiveItems(data.archive || data.archiveItems);
    if (data.calendar || data.calendarEvents) saveCalendarEvents(data.calendar || data.calendarEvents);
    if (data.weeklySlots) saveWeeklySchedule(data.weeklySlots);
    if (data.eventPlanningList || data.eventList) saveEventPlanningList(data.eventPlanningList || data.eventList);
    if (data.classAttendanceRecords || data.attendanceRecords) saveClassAttendanceRecords(data.classAttendanceRecords || data.attendanceRecords);
    if (data.schoolLogo || data.customSchoolLogo || data.parentLetterLogo) {
      saveActiveSchoolLogo(data.schoolLogo || data.customSchoolLogo || data.parentLetterLogo);
    }
    if (data.schoolName || data.portalSchoolName) {
      saveActiveSchoolName(data.schoolName || data.portalSchoolName);
    }
    if (data.teacherProfile) saveStoredData(KEYS.TEACHER_PROFILE, data.teacherProfile);
    if (data.appSettings) saveAppSettings(data.appSettings);
    return true;
  } catch (err) {
    console.error('importAllDataFromJSON error:', err);
    return false;
  }
}

export function importAllDataFromJson(jsonString: string): boolean {
  return importAllDataFromJSON(jsonString);
}

export function resetToInitialData(): void {
  saveStudents(INITIAL_STUDENTS);
  saveEnsembles(INITIAL_ENSEMBLES);
  saveLessonPlans(INITIAL_LESSON_PLANS);
  saveDepartmentMinutes(INITIAL_DEPARTMENT_MINUTES);
  saveArchiveItems(INITIAL_ARCHIVE);
  saveCalendarEvents(INITIAL_CALENDAR_EVENTS);
  saveWeeklySchedule(DEFAULT_WEEKLY_SLOTS);
  saveStoredData(KEYS.TEACHER_PROFILE, DEFAULT_TEACHER_PROFILE);
}

export function resetAllDataToDefault(): void {
  resetToInitialData();
}
