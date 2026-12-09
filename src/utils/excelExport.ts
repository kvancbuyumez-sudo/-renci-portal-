import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import {
  Student,
  Ensemble,
  CalendarEvent,
  WeeklyScheduleSlot,
  LessonPlan
} from '../types';
import { getEnsembleMembers } from './ensembleRosterExport';

export function exportComprehensiveMusicReport(
  students: Student[],
  ensembles: Ensemble[],
  options?: {
    selectedStudentIds?: string[];
    fileName?: string;
    calendarEvents?: CalendarEvent[];
    weeklySlots?: WeeklyScheduleSlot[];
    lessonPlans?: LessonPlan[];
  }
) {
  const targetStudents =
    options?.selectedStudentIds && options.selectedStudentIds.length > 0
      ? students.filter((s) => options.selectedStudentIds!.includes(s.id))
      : students;

  const ensembleMap = new Map<string, string>();
  ensembles.forEach((e) => ensembleMap.set(e.id, e.name));

  // --- SHEET 1: ÖĞRENCİ LİSTESİ & MÜZİKSEL YETENEK PUANLARI (KULAK TESTİ DAHİL) ---
  const studentRows = targetStudents.map((s, index) => {
    const singlePitch = s.musicSkills?.singlePitchScore ?? s.musicSkills?.rhythmScore ?? 85;
    const twoPitch = s.musicSkills?.twoPitchScore ?? s.musicSkills?.pitchDiscriminationScore ?? 80;
    const rhythmRepetition = s.musicSkills?.rhythmRepetitionScore ?? s.musicSkills?.solfegeScore ?? 85;
    const melodyRepetition = s.musicSkills?.melodyRepetitionScore ?? s.musicSkills?.vocalAccuracyScore ?? 85;
    const instrumentScore = s.musicSkills?.instrumentScore ?? (s.instrumentInfo.playsInstrument ? 85 : 75);
    const average = Math.round((singlePitch + twoPitch + rhythmRepetition + melodyRepetition + instrumentScore) / 5);

    const ensembleNames = (s.assignedEnsembleIds || [])
      .map((id) => ensembleMap.get(id) || id)
      .join(', ');

    return {
      'Sıra No': index + 1,
      'Okul No': s.studentNumber,
      'Adı Soyadı': s.fullName,
      'Sınıfı': s.grade,
      'Enstrüman': s.instrumentInfo.playsInstrument ? s.instrumentInfo.instrumentName || 'Enstrüman' : 'Genel Müzik',
      'Enstrüman Seviyesi': s.instrumentInfo.level || 'Başlangıç',
      'Eğitmeni / Kursu': s.instrumentInfo.instructorName || s.instrumentInfo.institution || '-',
      'Ders Durumu': s.instrumentInfo.lessonStatus || 'Devam Ediyor',
      'Kulüp / Topluluklar': ensembleNames || 'Atanmamış',
      '1. Tek Ses Duyum (0-100)': singlePitch,
      '2. 2 Ses Duyum (0-100)': twoPitch,
      '3. Ritm Tekrarı (0-100)': rhythmRepetition,
      '4. Ezgi Tekrarı (0-100)': melodyRepetition,
      '5. Çalma Yetkinliği (0-100)': instrumentScore,
      'Genel Puan Ortalaması': average,
      'Puanlama Tarihi': s.musicSkills?.evaluationDate || s.createdAt || '-',
      'Kulak Testi Notları': s.musicSkills?.notes || s.generalNotes || '',
      'Anne Adı': s.parentInfo.motherName || '',
      'Anne Telefonu': s.parentInfo.motherPhone || '',
      'Anne E-Posta': s.parentInfo.motherEmail || '',
      'Baba Adı': s.parentInfo.fatherName || '',
      'Baba Telefonu': s.parentInfo.fatherPhone || '',
      'Baba E-Posta': s.parentInfo.fatherEmail || '',
      'Acil Durum / Servis Notu': s.parentInfo.emergencyNote || ''
    };
  });

  const wsStudents = XLSX.utils.json_to_sheet(studentRows);
  wsStudents['!cols'] = [
    { wch: 8 },  // Sıra No
    { wch: 10 }, // Okul No
    { wch: 22 }, // Adı Soyadı
    { wch: 14 }, // Sınıfı
    { wch: 20 }, // Enstrüman
    { wch: 16 }, // Seviyesi
    { wch: 22 }, // Eğitmeni
    { wch: 16 }, // Ders durumu
    { wch: 28 }, // Kulüp
    { wch: 22 }, // Tek Ses
    { wch: 20 }, // 2 Ses
    { wch: 20 }, // Ritm
    { wch: 20 }, // Ezgi
    { wch: 22 }, // Çalma Yetkinliği
    { wch: 18 }, // Ortalama
    { wch: 16 }, // Puan Tarihi
    { wch: 30 }, // Puan Notları
    { wch: 18 }, // Anne Adı
    { wch: 16 }, // Anne Tel
    { wch: 24 }, // Anne Mail
    { wch: 18 }, // Baba Adı
    { wch: 16 }, // Baba Tel
    { wch: 24 }, // Baba Mail
    { wch: 30 }  // Acil Not
  ];

  // --- SHEET 2: VELİ GÖRÜŞMELERİ (TARİH & SAAT DETAYLI) ---
  const meetingRows: any[] = [];
  targetStudents.forEach((student) => {
    (student.parentMeetings || []).forEach((m) => {
      meetingRows.push({
        'Kayıt No': meetingRows.length + 1,
        'Görüşme Tarihi': m.date,
        'Görüşme Saati': m.time || '14:30',
        'Öğrenci No': student.studentNumber,
        'Öğrenci Adı Soyadı': student.fullName,
        'Sınıfı': student.grade,
        'Görüşülen Veli': m.person,
        'Görüşme Konusu': m.topic,
        'Görüşme Özeti & Değerlendirme': m.discussionSummary,
        'Alınan Kararlar & Tavsiyeler': m.actionDecisions,
        'Takip Tarihi': m.followUpDate || '-',
        'Veliyle Paylaşıldı mı?': m.sharedWithParent ? 'Evet' : 'Hayır'
      });
    });
  });

  const wsMeetings = XLSX.utils.json_to_sheet(
    meetingRows.length > 0
      ? meetingRows
      : [
          {
            'Kayıt No': '-',
            'Görüşme Tarihi': '-',
            'Görüşme Saati': '-',
            'Öğrenci No': '-',
            'Öğrenci Adı Soyadı': '-',
            'Sınıfı': '-',
            'Görüşülen Veli': '-',
            'Görüşme Konusu': 'Henüz kayıtlı görüşme yok',
            'Görüşme Özeti & Değerlendirme': '-',
            'Alınan Kararlar & Tavsiyeler': '-',
            'Takip Tarihi': '-',
            'Veliyle Paylaşıldı mı?': '-'
          }
        ]
  );
  wsMeetings['!cols'] = [
    { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 22 },
    { wch: 12 }, { wch: 16 }, { wch: 28 }, { wch: 38 }, { wch: 36 },
    { wch: 14 }, { wch: 16 }
  ];

  // --- SHEET 3: KULÜPLER & TOPLULUKLAR (PROVA VE YOKLAMA ÖZETİ DAHİL) ---
  const ensembleRows = ensembles.map((ens, idx) => {
    const realMembers = getEnsembleMembers(ens, students);
    const members = realMembers
      .map((st) => {
        const role = ens.studentRoles?.[st.id] || 'Üye';
        return `${st.fullName} (${st.grade} - ${role})`;
      })
      .join(';\n');

    return {
      'Sıra': idx + 1,
      'Topluluk / Kulüp Adı': ens.name,
      'Türü': ens.type.toUpperCase(),
      'Prova Günü': ens.rehearsalDay,
      'Prova Saati': ens.rehearsalTime,
      'Prova Yeri / Salon': ens.location,
      'Kayıtlı Üye Sayısı': realMembers.length,
      'Repertuvar': (ens.repertoire || []).join(', '),
      'Öğrenciler ve Rolleri': members,
      'Yapılan Prova Sayısı': (ens.attendanceHistory || []).length,
      'Açıklama': ens.description || ''
    };
  });

  const wsEnsembles = XLSX.utils.json_to_sheet(ensembleRows);
  wsEnsembles['!cols'] = [
    { wch: 6 }, { wch: 28 }, { wch: 16 }, { wch: 14 }, { wch: 16 },
    { wch: 20 }, { wch: 16 }, { wch: 30 }, { wch: 45 }, { wch: 18 }, { wch: 30 }
  ];

  // --- SHEET 4: HAFTALIK DERS AKIŞI (PROGRAM) ---
  const slotsToExport = options?.weeklySlots || [];
  const scheduleRows = slotsToExport.map((slot, idx) => ({
    'Sıra': idx + 1,
    'Gün': slot.day,
    'Başlangıç Saati': slot.startTime,
    'Bitiş Saati': slot.endTime,
    'Sınıf / Şube': slot.classNameOrGrade,
    'Ders / Etkinlik Konusu': slot.subject,
    'Derslik / Salon': slot.classroom
  }));

  const wsSchedule = XLSX.utils.json_to_sheet(
    scheduleRows.length > 0
      ? scheduleRows
      : [{ 'Bilgi': 'Kayıtlı haftalık ders programı bulunamadı' }]
  );
  wsSchedule['!cols'] = [
    { wch: 8 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 20 }, { wch: 32 }, { wch: 24 }
  ];

  // --- SHEET 5: ETKİNLİKLER VE HATIRLATICILAR ---
  const eventsToExport = options?.calendarEvents || [];
  const eventRows = eventsToExport.map((ev, idx) => ({
    'Sıra': idx + 1,
    'Tarih': ev.date,
    'Saat': ev.time || '-',
    'Etkinlik / Hatırlatıcı Başlığı': ev.title,
    'Tür': ev.type,
    'Ders Harici mi?': ev.isNonClassEvent ? 'Evet' : 'Hayır',
    'Mekan': ev.location || '-',
    'Açıklama': ev.description || '',
    'Repertuvar': (ev.repertoireSongs || []).join(', ')
  }));

  const wsEvents = XLSX.utils.json_to_sheet(
    eventRows.length > 0
      ? eventRows
      : [{ 'Bilgi': 'Kayıtlı etkinlik bulunamadı' }]
  );
  wsEvents['!cols'] = [
    { wch: 8 }, { wch: 14 }, { wch: 12 }, { wch: 30 }, { wch: 16 }, { wch: 14 }, { wch: 22 }, { wch: 35 }, { wch: 28 }
  ];

  // --- SHEET 6: EK ÇALIŞMALAR & ETÜTLER ---
  const extraWorkRows: any[] = [];
  targetStudents.forEach((student) => {
    (student.extraWorkSessions || []).forEach((ws) => {
      extraWorkRows.push({
        'Kayıt No': extraWorkRows.length + 1,
        'Tarih': ws.date,
        'Saat': ws.time || '-',
        'Öğrenci No': student.studentNumber,
        'Öğrenci Adı': student.fullName,
        'Sınıf': student.grade,
        'Çalışma Konusu': ws.topic,
        'Süre (Dk)': ws.durationMinutes,
        'İçerik & Notlar': ws.contentNotes,
        'Kazanım / Sonuç': ws.outcome,
        'Sonraki Hedef': ws.nextGoals || '-'
      });
    });
  });

  const wsExtraWork = XLSX.utils.json_to_sheet(
    extraWorkRows.length > 0
      ? extraWorkRows
      : [{ 'Bilgi': 'Kayıtlı ek çalışma bulunamadı' }]
  );
  wsExtraWork['!cols'] = [
    { wch: 10 }, { wch: 14 }, { wch: 10 }, { wch: 12 }, { wch: 22 },
    { wch: 10 }, { wch: 30 }, { wch: 12 }, { wch: 35 }, { wch: 25 }, { wch: 25 }
  ];

  // Build Complete Multi-Sheet Workbook
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsStudents, 'Öğrenciler & Puanlama');
  XLSX.utils.book_append_sheet(wb, wsMeetings, 'Veli Görüşmeleri');
  XLSX.utils.book_append_sheet(wb, wsEnsembles, 'Kulüpler & Korolar');
  XLSX.utils.book_append_sheet(wb, wsSchedule, 'Haftalık Ders Akışı');
  XLSX.utils.book_append_sheet(wb, wsEvents, 'Etkinlikler & Hatırlatıcılar');
  XLSX.utils.book_append_sheet(wb, wsExtraWork, 'Ek Çalışmalar & Etütler');

  const finalFileName =
    options?.fileName ||
    `Armoni_Muzik_Tum_Bilgiler_Tam_Yedek_${new Date().toISOString().split('T')[0]}.xlsx`;

  XLSX.writeFile(wb, finalFileName);
  return finalFileName;
}

/**
 * Generates an Excel workbook for a SINGLE student with detailed sheets:
 * 1. Öğrenci & Veli Dosyası
 * 2. Müziksel Yetenek & Kulak Testi
 * 3. Veli Görüşmeleri
 * 4. Ek Çalışmalar & Etütler
 */
export function createSingleStudentWorkbook(student: Student, ensembles: Ensemble[]): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const ensembleMap = new Map<string, string>();
  ensembles.forEach((e) => ensembleMap.set(e.id, e.name));

  const ensembleNames = (student.assignedEnsembleIds || [])
    .map((id) => ensembleMap.get(id) || id)
    .join(', ');

  // Sheet 1: Genel & Veli Bilgileri
  const generalData = [
    { 'Alan': 'Öğrenci Adı Soyadı', 'Bilgi': student.fullName },
    { 'Alan': 'Okul Numarası', 'Bilgi': student.studentNumber },
    { 'Alan': 'Sınıf / Şube', 'Bilgi': student.grade },
    { 'Alan': 'Öğrenci Telefonu', 'Bilgi': student.studentPhone || '-' },
    { 'Alan': 'Öğrenci E-Postası', 'Bilgi': student.studentEmail || '-' },
    { 'Alan': 'Enstrüman Çalıyor mu?', 'Bilgi': student.instrumentInfo.playsInstrument ? 'Evet' : 'Hayır' },
    { 'Alan': 'Çaldığı Enstrüman', 'Bilgi': student.instrumentInfo.playsInstrument ? student.instrumentInfo.instrumentName : 'Genel Müzik' },
    { 'Alan': 'Enstrüman Seviyesi', 'Bilgi': student.instrumentInfo.level || 'Başlangıç' },
    { 'Alan': 'Eğitmeni', 'Bilgi': student.instrumentInfo.instructorName || '-' },
    { 'Alan': 'Eğitim Kurumu', 'Bilgi': student.instrumentInfo.institution || '-' },
    { 'Alan': 'Ders Durumu', 'Bilgi': student.instrumentInfo.lessonStatus || 'Devam Ediyor' },
    { 'Alan': 'Kendi Enstrümanı Var mı?', 'Bilgi': student.instrumentInfo.hasOwnInstrument ? 'Evet' : 'Hayır' },
    { 'Alan': 'Kayıtlı Kulüp / Topluluk', 'Bilgi': ensembleNames || 'Yok' },
    { 'Alan': 'Anne Adı Soyadı', 'Bilgi': student.parentInfo.motherName || '-' },
    { 'Alan': 'Anne Telefonu', 'Bilgi': student.parentInfo.motherPhone || '-' },
    { 'Alan': 'Anne E-Postası', 'Bilgi': student.parentInfo.motherEmail || '-' },
    { 'Alan': 'Anne Mesleği', 'Bilgi': student.parentInfo.motherJob || '-' },
    { 'Alan': 'Baba Adı Soyadı', 'Bilgi': student.parentInfo.fatherName || '-' },
    { 'Alan': 'Baba Telefonu', 'Bilgi': student.parentInfo.fatherPhone || '-' },
    { 'Alan': 'Baba E-Postası', 'Bilgi': student.parentInfo.fatherEmail || '-' },
    { 'Alan': 'Baba Mesleği', 'Bilgi': student.parentInfo.fatherJob || '-' },
    { 'Alan': 'Acil Durum / Sağlık Notu', 'Bilgi': student.parentInfo.emergencyNote || '-' },
    { 'Alan': 'Genel Notlar', 'Bilgi': student.generalNotes || '-' }
  ];

  const wsGeneral = XLSX.utils.json_to_sheet(generalData);
  wsGeneral['!cols'] = [{ wch: 28 }, { wch: 45 }];
  XLSX.utils.book_append_sheet(wb, wsGeneral, 'Öğrenci & Veli Bilgisi');

  // Sheet 2: Kulak Testi & Müziksel Beceriler
  const singlePitch = student.musicSkills?.singlePitchScore ?? 85;
  const twoPitch = student.musicSkills?.twoPitchScore ?? 80;
  const rhythmRepetition = student.musicSkills?.rhythmRepetitionScore ?? 85;
  const melodyRepetition = student.musicSkills?.melodyRepetitionScore ?? 85;
  const instrumentScore = student.musicSkills?.instrumentScore ?? (student.instrumentInfo.playsInstrument ? 85 : 75);
  const avg = Math.round((singlePitch + twoPitch + rhythmRepetition + melodyRepetition + instrumentScore) / 5);

  const skillsData = [
    { 'Kriter / Test Alanı': '1. Tek Ses Duyum Puanı (0-100)', 'Puan': singlePitch, 'Açıklama': 'Piyanodan verilen tek sesleri doğru seslendirme' },
    { 'Kriter / Test Alanı': '2. Çift Ses (2 Ses) Duyum (0-100)', 'Puan': twoPitch, 'Açıklama': 'Aynı anda basılan 2 sesi ayırt edip seslendirme' },
    { 'Kriter / Test Alanı': '3. Ritm Tekrarı & Hafıza (0-100)', 'Puan': rhythmRepetition, 'Açıklama': 'Verilen ritmik kalıbı kusursuz tekrar etme' },
    { 'Kriter / Test Alanı': '4. Ezgi / Melodi Tekrarı (0-100)', 'Puan': melodyRepetition, 'Açıklama': 'Kısa müzikal cümleleri doğru entonasyonla aktarma' },
    { 'Kriter / Test Alanı': '5. Enstrüman Çalma Yetkinliği (0-100)', 'Puan': instrumentScore, 'Açıklama': 'Çalgı tutuşu, ton temizliği ve ritmik disiplin' },
    { 'Kriter / Test Alanı': 'GENEL YETENEK ORTALAMASI', 'Puan': avg, 'Açıklama': avg >= 85 ? 'Yüksek Müzikal Yetenek / Koroya/Orkestraya Uygun' : 'Geliştirilebilir / Etüt Önerilir' },
    { 'Kriter / Test Alanı': 'Değerlendirme Notları', 'Puan': '-', 'Açıklama': student.musicSkills?.notes || 'Standart dönem değerlendirmesi' }
  ];

  const wsSkills = XLSX.utils.json_to_sheet(skillsData);
  wsSkills['!cols'] = [{ wch: 36 }, { wch: 12 }, { wch: 45 }];
  XLSX.utils.book_append_sheet(wb, wsSkills, 'Kulak Testi & Puanlama');

  // Sheet 3: Veli Görüşmeleri
  const meetings = (student.parentMeetings || []).map((m, idx) => ({
    'No': idx + 1,
    'Tarih': m.date,
    'Saat': m.time || '-',
    'Görüşülen Kişi': m.person,
    'Görüşme Konusu': m.topic,
    'Değerlendirme Özeti': m.discussionSummary,
    'Alınan Kararlar': m.actionDecisions,
    'Takip Tarihi': m.followUpDate || '-'
  }));

  const wsMeetings = XLSX.utils.json_to_sheet(
    meetings.length > 0 ? meetings : [{ 'Bilgi': 'Bu öğrenci için kayıtlı veli görüşmesi bulunmamaktadır.' }]
  );
  wsMeetings['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 10 }, { wch: 18 }, { wch: 25 }, { wch: 35 }, { wch: 30 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, wsMeetings, 'Veli Görüşmeleri');

  // Sheet 4: Ek Çalışmalar
  const extraWork = (student.extraWorkSessions || []).map((ws, idx) => ({
    'No': idx + 1,
    'Tarih': ws.date,
    'Saat': ws.time || '-',
    'Çalışma Konusu': ws.topic,
    'Süre (Dk)': ws.durationMinutes,
    'İçerik & Notlar': ws.contentNotes,
    'Kazanım / Sonuç': ws.outcome,
    'Sonraki Hedef': ws.nextGoals || '-'
  }));

  const wsExtra = XLSX.utils.json_to_sheet(
    extraWork.length > 0 ? extraWork : [{ 'Bilgi': 'Kayıtlı bireysel ek çalışma bulunmamaktadır.' }]
  );
  wsExtra['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 10 }, { wch: 25 }, { wch: 12 }, { wch: 35 }, { wch: 25 }, { wch: 25 }];
  XLSX.utils.book_append_sheet(wb, wsExtra, 'Ek Çalışmalar');

  return wb;
}

/**
 * Downloads a single student's complete individual report as .xlsx
 */
export function exportSingleStudentReport(student: Student, ensembles: Ensemble[]) {
  const wb = createSingleStudentWorkbook(student, ensembles);
  const cleanName = student.fullName.replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ]/g, '_');
  const fileName = `Ogrenci_${student.studentNumber}_${cleanName}_Tam_Muzik_Raporu.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

/**
 * Exports multiple selected students as separate individual .xlsx files inside a single ZIP archive!
 */
export async function exportIndividualStudentsZip(students: Student[], ensembles: Ensemble[]) {
  const zip = new JSZip();

  students.forEach((student) => {
    const wb = createSingleStudentWorkbook(student, ensembles);
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const cleanName = student.fullName.replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ]/g, '_');
    const fileName = `${student.studentNumber}_${cleanName}_Muzik_Raporu.xlsx`;
    zip.file(fileName, excelBuffer);
  });

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Ogrenci_Ayri_Ayri_Excel_Raporlari_${new Date().toISOString().split('T')[0]}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates an individualized scannable text report card for a single student,
 * ideal for sending via WhatsApp or Email to parent or school administration.
 */
export function generateSingleStudentTextReport(student: Student, ensembles: Ensemble[]): string {
  const ensembleMap = new Map<string, string>();
  ensembles.forEach((e) => ensembleMap.set(e.id, e.name));

  const ensembleNames = (student.assignedEnsembleIds || [])
    .map((id) => ensembleMap.get(id) || id)
    .join(', ');

  const singlePitch = student.musicSkills?.singlePitchScore ?? 85;
  const twoPitch = student.musicSkills?.twoPitchScore ?? 80;
  const rhythmRepetition = student.musicSkills?.rhythmRepetitionScore ?? 85;
  const melodyRepetition = student.musicSkills?.melodyRepetitionScore ?? 85;
  const instrumentScore = student.musicSkills?.instrumentScore ?? (student.instrumentInfo.playsInstrument ? 85 : 75);
  const avg = Math.round((singlePitch + twoPitch + rhythmRepetition + melodyRepetition + instrumentScore) / 5);

  let text = `🎵 TED KAYSERİ KOLEJİ - MÜZİK BÖLÜMÜ ÖĞRENCİ GELİŞİM VE RAPOR KARTI\n`;
  text += `Tarih: ${new Date().toLocaleDateString('tr-TR')}\n`;
  text += `────────────────────────────\n`;
  text += `👤 ÖĞRENCİ BİLGİLERİ:\n`;
  text += `• Adı Soyadı: ${student.fullName}\n`;
  text += `• Okul Numarası: ${student.studentNumber}\n`;
  text += `• Sınıf / Şube: ${student.grade}\n`;
  text += `• Çalgı / Enstrüman: ${student.instrumentInfo.playsInstrument ? student.instrumentInfo.instrumentName : 'Genel Müzik'}\n`;
  if (student.instrumentInfo.playsInstrument) {
    text += `• Enstrüman Seviyesi: ${student.instrumentInfo.level || 'Başlangıç'}\n`;
    text += `• Durum: ${student.instrumentInfo.lessonStatus || 'Devam Ediyor'}\n`;
  }
  if (ensembleNames) {
    text += `• Kulüp / Topluluk: ${ensembleNames}\n`;
  }

  text += `\n🎼 KULAK TESTİ VE YETENEK DEĞERLENDİRMESİ:\n`;
  text += `• Tek Ses Duyumu: ${singlePitch} / 100\n`;
  text += `• 2 Ses Duyumu: ${twoPitch} / 100\n`;
  text += `• Ritm Tekrarı & Hafıza: ${rhythmRepetition} / 100\n`;
  text += `• Ezgi / Melodi Tekrarı: ${melodyRepetition} / 100\n`;
  text += `• Çalgı Yetkinliği: ${instrumentScore} / 100\n`;
  text += `⭐ GENEL PUAN ORTALAMASI: ${avg} / 100\n`;

  if (student.musicSkills?.notes) {
    text += `📝 Öğretmen Değerlendirme Notu: ${student.musicSkills.notes}\n`;
  }

  if (student.parentInfo.motherName || student.parentInfo.fatherName) {
    text += `\n👨‍👩‍👧 VELİ İLETİŞİM:\n`;
    if (student.parentInfo.motherName) {
      text += `• Anne: ${student.parentInfo.motherName} (${student.parentInfo.motherPhone || 'Tel yok'})\n`;
    }
    if (student.parentInfo.fatherName) {
      text += `• Baba: ${student.parentInfo.fatherName} (${student.parentInfo.fatherPhone || 'Tel yok'})\n`;
    }
  }

  if (student.parentMeetings && student.parentMeetings.length > 0) {
    text += `\n📅 SON VELİ GÖRÜŞMESİ:\n`;
    const lastM = student.parentMeetings[student.parentMeetings.length - 1];
    text += `• Tarih: ${lastM.date} ${lastM.time ? `(${lastM.time})` : ''} - Veli: ${lastM.person}\n`;
    text += `• Konu: ${lastM.topic}\n`;
    text += `• Kararlar: ${lastM.actionDecisions || lastM.discussionSummary}\n`;
  }

  text += `\nSaygılarımızla,\nMüzik Zümre Başkanlığı`;
  return text;
}

