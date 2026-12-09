import {
  Student,
  Ensemble,
  SchedulePeriod,
  LessonPlan,
  LessonPresentation,
  DepartmentMinutes,
  ArchiveItem,
  CalendarEvent
} from '../types';

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'std-preschool-1',
    fullName: 'Mina Ela Kaya',
    studentNumber: '104',
    grade: 'Okul Öncesi - A',
    photoUrl: 'https://images.unsplash.com/photo-1544717302-de2939b7ef71?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Orff Perküsyon & Ksilofon',
      instructorName: 'Müzik Zümresi',
      institution: 'Okul Öncesi Müzik Atölyesi',
      experienceYears: 1,
      level: 'Başlangıç',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: false,
      notes: 'Ritim çubukları, marakas ve ksilofonda ritm duygusu çok parlak.'
    },
    parentInfo: {
      motherName: 'Berna Kaya',
      motherPhone: '0532 111 44 77',
      motherEmail: 'berna.kaya@example.com',
      motherJob: 'Peyzaj Mimarı',
      fatherName: 'Serdar Kaya',
      fatherPhone: '0533 222 55 88',
      fatherEmail: 'serdar.kaya@example.com',
      fatherJob: 'Yazılım Mühendisi',
      emergencyNote: 'Okul servisi: 15:30 A Grubu'
    },
    progressAssessments: [
      {
        id: 'pa-pre-1',
        date: '2026-03-10',
        earAccuracy: 5,
        rhythmAccuracy: 5,
        vocalPitch: 4,
        notationReading: 4,
        classEngagement: 5,
        teacherComment: 'Orff ritm oyunlarına çok istekli katılıyor, ses taklitlerini harika yapıyor.'
      }
    ],
    extraWorkSessions: [],
    parentMeetings: [
      {
        id: 'pm-pre-1',
        date: '2026-03-02',
        person: 'Anne',
        topic: 'Okul Öncesi Müziksel İşitme Gelişimi',
        discussionSummary: 'Mina’nın koro ve piyano başlangıç grubu için çok hazır olduğu paylaşıldı.',
        actionDecisions: 'Evde müzik dinleme listesi önerildi.',
        sharedWithParent: true
      }
    ],
    assignedEnsembleIds: ['ens-koro'],
    generalNotes: 'Okul öncesi mini koro ve ritm atölyesi üyesi.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-preschool-2',
    fullName: 'Aras Poyraz Çetin',
    studentNumber: '109',
    grade: 'Okul Öncesi - B',
    photoUrl: 'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Piyano (Mini Başlangıç)',
      instructorName: 'Selin Hoca',
      institution: 'Özel Piyano Kursu',
      experienceYears: 1,
      level: 'Başlangıç',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'Tuşeli çalgılara ilgisi yüksek.'
    },
    parentInfo: {
      motherName: 'Derya Çetin',
      motherPhone: '0543 888 12 34',
      motherEmail: 'derya.cetin@example.com',
      motherJob: 'Diş Hekimi',
      fatherName: 'Cem Çetin',
      fatherPhone: '0535 777 90 12',
      fatherEmail: 'cem.cetin@example.com',
      fatherJob: 'Finans Uzmanı',
      emergencyNote: ''
    },
    progressAssessments: [],
    extraWorkSessions: [],
    parentMeetings: [],
    assignedEnsembleIds: [],
    generalNotes: 'Piyano ve ritm kulağı iyi.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-1',
    fullName: 'Defne Yılmaz',
    studentNumber: '412',
    grade: '6-A',
    photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Keman',
      instructorName: 'Prof. Gülşen Şen',
      institution: 'Devlet Konservatuvarı Yarı Zamanlı',
      experienceYears: 4,
      level: 'İleri',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'Suzuki 4. kitapta. Çok iyi entonasyon ve arşe (yay) tutuşu var. Okul orkestrasında başkemancı adayı.'
    },
    parentInfo: {
      motherName: 'Ebru Yılmaz',
      motherPhone: '0532 555 12 34',
      motherEmail: 'ebru.yilmaz@example.com',
      motherJob: 'Mimar',
      fatherName: 'Murat Yılmaz',
      fatherPhone: '0533 555 56 78',
      fatherEmail: 'murat.yilmaz@example.com',
      fatherJob: 'Mühendis',
      emergencyNote: 'Anneye ulaşılamazsa babayı arayınız. Keman provası günleri okuldan 17:00 servisiyle döner.'
    },
    progressAssessments: [
      {
        id: 'pa-1',
        date: '2026-03-12',
        earAccuracy: 5,
        rhythmAccuracy: 5,
        vocalPitch: 4,
        notationReading: 5,
        classEngagement: 5,
        teacherComment: 'Ders içi solfej ve bona çalışmalarında çok aktif. 1. keman partisyonunu kusursuz çaldı.'
      },
      {
        id: 'pa-2',
        date: '2026-02-10',
        earAccuracy: 5,
        rhythmAccuracy: 4,
        vocalPitch: 4,
        notationReading: 5,
        classEngagement: 5,
        teacherComment: 'Vivaldi La Minör Keman Konçertosu 1. bölüm çalışmalarına başlandı.'
      }
    ],
    extraWorkSessions: [
      {
        id: 'ews-1',
        date: '2026-03-18',
        time: '16:00',
        topic: '23 Nisan Töreni Keman Solosu & Pozisyon Geçişleri',
        durationMinutes: 45,
        contentNotes: '3. pozisyondan 1. pozisyona inişlerdeki intonasyon temizliği çalışıldı. Vibrato esnekliği pekiştirildi.',
        outcome: 'Çok başarılı, partisyon ezberlendi.',
        nextGoals: 'Yay dağılımını metronom 108 eşliğinde hızlandırmak.'
      }
    ],
    parentMeetings: [
      {
        id: 'pm-1',
        date: '2026-03-05',
        person: 'Anne',
        topic: 'Konservatuvar Seviye Sınavı ve 23 Nisan Konser Rolü',
        discussionSummary: 'Ebru Hanım ile Defne’nin yıl sonu konserindeki solo performansı ve kemanının tel değişimi üzerine görüşüldü.',
        actionDecisions: 'Yeni yay reçinesi ve kaliteli tel takımı temin edilecek. Haftada 1 gün ekstra etüt yapılacak.',
        sharedWithParent: true
      }
    ],
    assignedEnsembleIds: ['ens-keman', 'ens-koro'],
    generalNotes: 'Müzik kulağı üst düzey, okul törenlerinde İstiklal Marşı eşliğinde yer alıyor.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-2',
    fullName: 'Kaan Demir',
    studentNumber: '588',
    grade: '7-B',
    photoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Bateri / Davul',
      instructorName: 'Emre Tunç',
      institution: 'Kadıköy Drum Studio Özel Ders',
      experienceYears: 3,
      level: 'Orta',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'Rock ve funk ritm kalıplarında çok yetenekli. Baget kontrolü ve senkoplu vuruşları kuvvetli.'
    },
    parentInfo: {
      motherName: 'Selin Demir',
      motherPhone: '0542 444 88 11',
      motherEmail: 'selin.demir@example.com',
      motherJob: 'Avukat',
      fatherName: 'Hakan Demir',
      fatherPhone: '0535 222 33 44',
      fatherEmail: 'hakan.demir@example.com',
      fatherJob: 'Doktor',
      emergencyNote: 'Ritm atölyesi provalarından sonra babası özel araçla alacak.'
    },
    progressAssessments: [
      {
        id: 'pa-3',
        date: '2026-03-15',
        earAccuracy: 4,
        rhythmAccuracy: 5,
        vocalPitch: 3,
        notationReading: 4,
        classEngagement: 5,
        teacherComment: 'Bateri ritm grubunda metronomu çok sağlam tutuyor, gruba harika liderlik ediyor.'
      }
    ],
    extraWorkSessions: [
      {
        id: 'ews-2',
        date: '2026-03-20',
        time: '15:30',
        topic: 'Gençlik Marşı Ritm Düzenlemesi ve Aksak Ritm Kalıpları',
        durationMinutes: 40,
        contentNotes: '9/8’lik aksak ritm vuruşları bateri trampet ve hi-hat koordinasyonuyla çalışıldı.',
        outcome: 'Senkopları tam oturtarak çaldı.',
        nextGoals: 'Bando trampet yürüyüş ritmi eklenecek.'
      }
    ],
    parentMeetings: [
      {
        id: 'pm-2',
        date: '2026-02-28',
        person: 'Baba',
        topic: 'Evde Elektronik Davul Çalışma Saatleri',
        discussionSummary: 'Hakan Bey ile Kaan’ın günlük 30 dk kulaklıkla metronom eşliğinde çalışma rutini belirlendi.',
        actionDecisions: 'Evde günlük çalışma çizelgesi takip edilecek.',
        sharedWithParent: true
      }
    ],
    assignedEnsembleIds: ['ens-davul', 'ens-orkestra'],
    generalNotes: 'Okul törenlerinde trampet ve davul ritmleri yönetiyor.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-3',
    fullName: 'Zeynep Aksoy',
    studentNumber: '315',
    grade: '5-A',
    photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Akustik & Klasik Gitar',
      instructorName: 'Can Ozan Yurt',
      institution: 'Maya Sanat Akademisi',
      experienceYears: 2,
      level: 'Orta',
      lessonStatus: 'Ara Verdi',
      hasOwnInstrument: true,
      notes: 'Akor geçişleri (Am, Dm, E, C, G) çok seri. Arpej tekniklerinde gelişiyor.'
    },
    parentInfo: {
      motherName: 'Ayşe Aksoy',
      motherPhone: '0530 111 22 33',
      motherEmail: 'ayse.aksoy@example.com',
      motherJob: 'Öğretmen',
      fatherName: 'Bülent Aksoy',
      fatherPhone: '0544 999 88 77',
      fatherEmail: 'bulent.aksoy@example.com',
      fatherJob: 'Yönetici',
      emergencyNote: ''
    },
    progressAssessments: [
      {
        id: 'pa-4',
        date: '2026-03-10',
        earAccuracy: 4,
        rhythmAccuracy: 4,
        vocalPitch: 5,
        notationReading: 4,
        classEngagement: 5,
        teacherComment: 'Hem gitar çalıyor hem şarkı söylüyor. Koro solistliği için çok temiz bir tınısı var.'
      }
    ],
    extraWorkSessions: [
      {
        id: 'ews-3',
        date: '2026-03-14',
        time: '16:15',
        topic: 'Gitarla Şarkı Eşliği ve Bareli Akorlar (F majör)',
        durationMinutes: 30,
        contentNotes: 'Bare basarken sol el başparmak konumu ve parmak gücü çalışmaları yapıldı.',
        outcome: 'Bare temiz ses vermeye başladı.',
        nextGoals: 'Ritmik kalıplarla şarkı vokal eşliği senkronizasyonu.'
      }
    ],
    parentMeetings: [
      {
        id: 'pm-3',
        date: '2026-03-01',
        person: 'Anne',
        topic: 'Koro Solistliği Seçimi Tebriği ve Prova Takvimi',
        discussionSummary: 'Ayşe Hanım’a Zeynep’in okul korosu solisti olarak seçildiği bilgisi ve prova takvimi iletildi.',
        actionDecisions: 'Çarşamba prova günleri katılımı teyit edildi.',
        sharedWithParent: true
      }
    ],
    assignedEnsembleIds: ['ens-gitar', 'ens-koro'],
    generalNotes: 'Gitar topluluğu ve koro üyesi.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-4',
    fullName: 'Ali Kerem Öztürk',
    studentNumber: '204',
    grade: '6-A',
    photoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: false,
      notes: 'Enstrüman çalmıyor fakat ritm perküsyon ve koro vokal çalışmalarına çok istekli. Gelecek dönem gitara başlamak istiyor.'
    },
    parentInfo: {
      motherName: 'Nurhan Öztürk',
      motherPhone: '0555 777 66 55',
      motherEmail: 'nurhan.ozturk@example.com',
      motherJob: 'Eczacı',
      fatherName: 'Kemal Öztürk',
      fatherPhone: '0532 888 99 00',
      fatherEmail: 'kemal.ozturk@example.com',
      fatherJob: 'Mali Müşavir',
      emergencyNote: ''
    },
    progressAssessments: [
      {
        id: 'pa-5',
        date: '2026-03-08',
        earAccuracy: 4,
        rhythmAccuracy: 4,
        vocalPitch: 4,
        notationReading: 3,
        classEngagement: 5,
        teacherComment: 'Müzik derslerine yüksek ilgi gösteriyor. Koro tenor grubunda çok disiplinli.'
      }
    ],
    extraWorkSessions: [
      {
        id: 'ews-4',
        date: '2026-03-16',
        time: '12:45',
        topic: 'Temel Solfej, Dizek Üzerinde Notalar ve Ritm Kalıpları',
        durationMinutes: 25,
        contentNotes: 'Sol anahtarı notaları (Do-Re-Mi-Fa-Sol) ve dörtlük/sekizlik vuruşlar çalışıldı.',
        outcome: 'Hepsini doğru okudu.',
        nextGoals: 'Gitara başlangıç için parmak egzersizleri verilecek.'
      }
    ],
    parentMeetings: [],
    assignedEnsembleIds: ['ens-koro', 'ens-davul'],
    generalNotes: 'Gitar çalmaya başlaması için ailesiyle enstrüman seçimi konuşuldu.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-5',
    fullName: 'Melis Aydın',
    studentNumber: '620',
    grade: '8-A',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Piyano & Koro Solisti',
      instructorName: 'Aylin Çetin',
      institution: 'Royal Academy of Music ABRSM Grade 5',
      experienceYears: 5,
      level: 'İleri',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'ABRSM Grade 5 sınavını dereceyle geçti. Şan ve piyano eşliği konusunda olağanüstü kabiliyetli.'
    },
    parentInfo: {
      motherName: 'Gülbin Aydın',
      motherPhone: '0533 123 45 67',
      motherEmail: 'gulbin.aydin@example.com',
      motherJob: 'Öğretim Görevlisi',
      fatherName: 'Cem Aydın',
      fatherPhone: '0532 987 65 43',
      fatherEmail: 'cem.aydin@example.com',
      fatherJob: 'Bankacı',
      emergencyNote: ''
    },
    progressAssessments: [
      {
        id: 'pa-6',
        date: '2026-03-02',
        earAccuracy: 5,
        rhythmAccuracy: 5,
        vocalPitch: 5,
        notationReading: 5,
        classEngagement: 5,
        teacherComment: 'Müzik kulağı mükemmele yakın (mutlak kulak eğilimli). Koro ve orkestra piyano eşliklerini üstleniyor.'
      }
    ],
    extraWorkSessions: [
      {
        id: 'ews-5',
        date: '2026-03-17',
        time: '16:30',
        topic: '19 Mayıs Gençlik Konseri Piyano Eşliği & Şan Repertuvarı',
        durationMinutes: 50,
        contentNotes: 'Chopin Vals La Minör ve okul marşlarının piyano eşlik partisyonları çalışıldı.',
        outcome: 'Tam performans sergilendi.',
        nextGoals: 'Koro ile birleşik prova yapılacak.'
      }
    ],
    parentMeetings: [
      {
        id: 'pm-4',
        date: '2026-02-15',
        person: 'Her İkisi',
        topic: 'Güzel Sanatlar Lisesi / Konservatuvar Yönlendirmesi',
        discussionSummary: 'Melis’in üstün müzik yeteneği sebebiyle lise döneminde yarı zamanlı veya tam zamanlı konservatuvar planlaması görüşüldü.',
        actionDecisions: 'Seviye sınavları ve portfolyo hazırlığı desteklenecek.',
        sharedWithParent: true
      }
    ],
    assignedEnsembleIds: ['ens-koro', 'ens-orkestra'],
    generalNotes: 'Okulun baş piyanisti ve koro soprano solisti.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-6',
    fullName: 'Eren Canpolat',
    studentNumber: '178',
    grade: '5-B',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Davul & Perküsyon (Kahon / Djembe)',
      instructorName: 'Melih Kaya',
      institution: 'Okul Müzik Kulübü',
      experienceYears: 1,
      level: 'Başlangıç',
      lessonStatus: 'Ara Verdi',
      hasOwnInstrument: false,
      notes: 'Kahon ve bongo çalmaya bayılıyor. Tempolu şarkılarda ritmik eşlik becerisi çok yüksek.'
    },
    parentInfo: {
      motherName: 'Filiz Canpolat',
      motherPhone: '0543 666 77 88',
      motherEmail: 'filiz.canpolat@example.com',
      motherJob: 'Pazarlama Uzmanı',
      fatherName: 'Levent Canpolat',
      fatherPhone: '0536 333 22 11',
      fatherEmail: 'levent.canpolat@example.com',
      fatherJob: 'Tasarımcı',
      emergencyNote: ''
    },
    progressAssessments: [
      {
        id: 'pa-7',
        date: '2026-03-05',
        earAccuracy: 4,
        rhythmAccuracy: 5,
        vocalPitch: 3,
        notationReading: 3,
        classEngagement: 5,
        teacherComment: 'Ritm atölyesinde kahon çalarken çok enerjik ve ritm kaçırmıyor.'
      }
    ],
    extraWorkSessions: [],
    parentMeetings: [],
    assignedEnsembleIds: ['ens-davul'],
    generalNotes: 'Ritm grubunun en hevesli öğrencilerinden biri.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-7',
    fullName: 'Beren Su Çakır',
    studentNumber: '445',
    grade: '7-A',
    photoUrl: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Keman',
      instructorName: 'Sevda Koç',
      institution: 'Belediye Konservatuvarı',
      experienceYears: 3,
      level: 'Orta',
      lessonStatus: 'Bıraktı',
      hasOwnInstrument: true,
      notes: '2. keman grubunda armoni ve eşlik partisyonlarını çok temiz seslendiriyor.'
    },
    parentInfo: {
      motherName: 'Handan Çakır',
      motherPhone: '0537 888 11 22',
      motherEmail: 'handan.cakir@example.com',
      motherJob: 'Hemşire',
      fatherName: 'Onur Çakır',
      fatherPhone: '0545 444 33 22',
      fatherEmail: 'onur.cakir@example.com',
      fatherJob: 'Kaptan',
      emergencyNote: ''
    },
    progressAssessments: [
      {
        id: 'pa-8',
        date: '2026-03-11',
        earAccuracy: 4,
        rhythmAccuracy: 4,
        vocalPitch: 4,
        notationReading: 5,
        classEngagement: 5,
        teacherComment: 'Dizek okuma hızı ve orkestra disiplini çok yüksek.'
      }
    ],
    extraWorkSessions: [
      {
        id: 'ews-6',
        date: '2026-03-19',
        time: '15:45',
        topic: '2. Keman Partisyonu Armonik Eşlik Çalışması',
        durationMinutes: 35,
        contentNotes: 'Staccato ve legato yay teknikleri geçişi çalışıldı.',
        outcome: 'Çok iyi kavrandı.',
        nextGoals: '1. keman grubu ile birleşik prova.'
      }
    ],
    parentMeetings: [],
    assignedEnsembleIds: ['ens-keman', 'ens-koro'],
    generalNotes: 'Keman grubu grup şefi yardımcısı.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-8',
    fullName: 'Kerem Arda Şahin',
    studentNumber: '502',
    grade: '6-B',
    photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Klasik Gitar & Bas Gitar',
      instructorName: 'Serdar Güven',
      institution: 'Özel Müzik Atölyesi',
      experienceYears: 2,
      level: 'Orta',
      lessonStatus: 'Bıraktı',
      hasOwnInstrument: true,
      notes: 'Bas partisyonlarında ve ritmik bas yürüyüşlerinde (walking bass) çok istekli.'
    },
    parentInfo: {
      motherName: 'Derya Şahin',
      motherPhone: '0531 234 56 78',
      motherEmail: 'derya.sahin@example.com',
      motherJob: 'Diş Hekimi',
      fatherName: 'Burak Şahin',
      fatherPhone: '0539 876 54 32',
      fatherEmail: 'burak.sahin@example.com',
      fatherJob: 'Mimar',
      emergencyNote: ''
    },
    progressAssessments: [
      {
        id: 'pa-9',
        date: '2026-03-09',
        earAccuracy: 4,
        rhythmAccuracy: 5,
        vocalPitch: 4,
        notationReading: 4,
        classEngagement: 5,
        teacherComment: 'Gitar orkestrasında bas partisyonunu mükemmel taşıyor.'
      }
    ],
    extraWorkSessions: [],
    parentMeetings: [
      {
        id: 'pm-5',
        date: '2026-02-20',
        person: 'Anne',
        topic: 'Kulüp Seçimi ve Gitar Bakımı',
        discussionSummary: 'Derya Hanım ile Kerem’in okul orkestrası bas gitaristliği rolü ve gitar teli değişimi konuşuldu.',
        actionDecisions: 'Gitar bakımı yapıldı, orkestra çalışmalarına düzenli devam kararı alındı.',
        sharedWithParent: true
      }
    ],
    assignedEnsembleIds: ['ens-gitar', 'ens-orkestra'],
    generalNotes: 'Orkestranın bas gitar ihtiyacını karşılıyor.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-9',
    fullName: 'Can Berk Yıldız',
    studentNumber: '320',
    grade: '5-A',
    photoUrl: 'https://images.unsplash.com/photo-1544717297-fa95b6ee9643?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Piyano (Klasik & Eşlik)',
      instructorName: 'Selin Doğan',
      institution: 'Pera Güzel Sanatlar Kursu',
      experienceYears: 3,
      level: 'Orta',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'Czerny etütlerini ve Bach 2 sesli envanterleri başarıyla çalıyor. Çok iyi parmak disiplini var.'
    },
    parentInfo: {
      motherName: 'Gülşah Yıldız',
      motherPhone: '0533 222 33 44',
      motherEmail: 'gulsah.yildiz@example.com',
      fatherName: 'Murat Yıldız',
      fatherPhone: '0535 333 44 55',
      fatherEmail: 'murat.yildiz@example.com'
    },
    progressAssessments: [],
    extraWorkSessions: [],
    parentMeetings: [],
    assignedEnsembleIds: ['ens-koro'],
    generalNotes: 'Piyano eşliklerinde yetenekli.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-10',
    fullName: 'Elif Naz Barış',
    studentNumber: '325',
    grade: '5-A',
    photoUrl: 'https://images.unsplash.com/photo-1543610892-0b1f7e6d8ac1?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Yan Flüt',
      instructorName: 'Hande Erdem',
      institution: 'Belediye Gençlik Orkestrası Kursu',
      experienceYears: 2,
      level: 'Başlangıç',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'Doğru diyafram nefesi ve embuşür üfleme tekniğiyle oktav geçişlerini başarıyla uyguluyor.'
    },
    parentInfo: {
      motherName: 'Sevgi Barış',
      motherPhone: '0542 444 55 66',
      motherEmail: 'sevgi.baris@example.com',
      fatherName: 'Erhan Barış',
      fatherPhone: '0543 555 66 77',
      fatherEmail: 'erhan.baris@example.com'
    },
    progressAssessments: [],
    extraWorkSessions: [],
    parentMeetings: [],
    assignedEnsembleIds: ['ens-koro'],
    generalNotes: 'Nefesli çalgı kulübü üyesi.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-11',
    fullName: 'Batuhan Kurt',
    studentNumber: '330',
    grade: '5-A',
    photoUrl: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Klasik Gitar',
      instructorName: 'Kemal Gül',
      institution: 'Özel Kurs',
      experienceYears: 1,
      level: 'Başlangıç',
      lessonStatus: 'Ara Verdi',
      hasOwnInstrument: true,
      notes: 'Sınav dönemi nedeniyle gitar kursuna 2 ay ara verdi.'
    },
    parentInfo: {
      motherName: 'Nuran Kurt',
      motherPhone: '0536 777 88 99',
      motherEmail: 'nuran.kurt@example.com',
      fatherName: 'Zafer Kurt',
      fatherPhone: '0537 888 99 00',
      fatherEmail: 'zafer.kurt@example.com'
    },
    progressAssessments: [],
    extraWorkSessions: [],
    parentMeetings: [],
    assignedEnsembleIds: [],
    generalNotes: 'Derse ara verdi.',
    createdAt: '2025-09-01'
  },
  {
    id: 'std-12',
    fullName: 'Mert Erdem',
    studentNumber: '418',
    grade: '6-A',
    photoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
    instrumentInfo: {
      playsInstrument: true,
      instrumentName: 'Viyolonsel / Çello',
      instructorName: 'Oğuzhan Kaya',
      institution: 'Devlet Konservatuvarı',
      experienceYears: 3,
      level: 'Orta',
      lessonStatus: 'Devam Ediyor',
      hasOwnInstrument: true,
      notes: 'Fa anahtarında entonasyon ve arşe çekişleri çok temiz. Yaylı grubu için güçlü bir çellist.'
    },
    parentInfo: {
      motherName: 'Bahar Erdem',
      motherPhone: '0538 999 00 11',
      motherEmail: 'bahar.erdem@example.com',
      fatherName: 'Tolga Erdem',
      fatherPhone: '0539 000 11 22',
      fatherEmail: 'tolga.erdem@example.com'
    },
    progressAssessments: [],
    extraWorkSessions: [],
    parentMeetings: [],
    assignedEnsembleIds: ['ens-keman', 'ens-orkestra'],
    generalNotes: 'Çello grup şefi.',
    createdAt: '2025-09-01'
  }
];

export const INITIAL_ENSEMBLES: Ensemble[] = [
  {
    id: 'ens-koro',
    name: 'Okul Çoksesli Çocuk ve Gençlik Korosu',
    type: 'koro',
    rehearsalDay: 'Çarşamba',
    rehearsalTime: '15:30 - 17:00',
    location: 'Ana Konser & Müzik Salonu',
    description: '23 Nisan, 19 Mayıs ve Yıl Sonu Bahar Konserleri için 2 ve 3 sesli çocuk şarkıları, marşlar ve dünya müzikleri icra eden ana koro topluluğu.',
    studentIds: ['std-1', 'std-3', 'std-4', 'std-5', 'std-7'],
    studentRoles: {
      'std-5': 'Koro Baş Solisti & Piyano Eşliği',
      'std-3': 'Soprano Solist',
      'std-1': 'Soprano 1',
      'std-7': 'Alto 1',
      'std-4': 'Tenor / Koro Eşlik'
    },
    studentSizes: {
      'std-1': 'S',
      'std-3': 'M',
      'std-4': 'M',
      'std-5': 'XS',
      'std-7': 'S'
    },
    studentGenders: {
      'std-1': 'Kız',
      'std-3': 'Kız',
      'std-4': 'Erkek',
      'std-5': 'Kız',
      'std-7': 'Erkek'
    },
    repertoire: [
      'Gençlik Marşı (Çoksesli)',
      'Sevgi Çiçekleri (2 Sesli Düzenleme)',
      'Dona Nobis Pacem (Kanon)',
      'İzmir Marşı (Koro & Orkestra)',
      'Memleketim (Vokal Düzenleme)'
    ],
    notes: 'Koro önlüğü ve sahne kıyafetleri belirlendi. Her prova öncesi 15 dk diyafram nefes ve ses açma egzersizi yapılıyor.',
    color: 'emerald'
  },
  {
    id: 'ens-keman',
    name: 'Genç Keman & Yaylı Çalgılar Topluluğu',
    type: 'keman',
    rehearsalDay: 'Perşembe',
    rehearsalTime: '16:00 - 17:15',
    location: 'Müzik Atölyesi - Oda Müziği Salonu',
    description: 'Keman eğitimi alan öğrencilerden oluşan, 1. ve 2. keman partisyonları, unison eserler ve klasik aranjmanlar icra eden yaylı çalgılar topluluğu.',
    studentIds: ['std-1', 'std-7'],
    studentRoles: {
      'std-1': '1. Keman Grup Şefi & Başkemancı',
      'std-7': '2. Keman Grup Şefi'
    },
    repertoire: [
      'Vivaldi - Dört Mevsim / İlkbahar (Kolaylaştırılmış Re Majör)',
      'Beethoven - Neşeye Övgü (Yaylı Düzenlemesi)',
      'P. I. Tchaikovsky - Kuğu Gölü Teması',
      'Brahms - Macar Dansı No: 5 (Yaylı Eşliği)'
    ],
    notes: 'Yay çekiş yönleri (alt yay / üst yay) partisyonlara kırmızı kalemle işlendi.',
    color: 'amber'
  },
  {
    id: 'ens-davul',
    name: 'Bateri & Perküsyon Ritm Atölyesi',
    type: 'davul_ritm',
    rehearsalDay: 'Salı',
    rehearsalTime: '15:30 - 16:45',
    location: 'Ritm & Perküsyon Stüdyosu',
    description: 'Bateri, trampet, kahon, djembe, bongo, tef, marakas ve orff çalgılarıyla poliritmik performanslar sergileyen dinamik ritm grubu.',
    studentIds: ['std-2', 'std-4', 'std-6'],
    studentRoles: {
      'std-2': 'Bateri Seti & Ritm Lideri',
      'std-6': 'Kahon & Bas Perküsyon',
      'std-4': 'Djembe & Shaker / Ziller'
    },
    repertoire: [
      'Okul Bando Trampet Ritmik Yürüyüşü',
      'Afro-Küba 4/4 ve 6/8 Ritm Şovu',
      'Body Percussion (Beden Perküsyonu Koreografisi)',
      'Funk Ritmik Açılış Gösterisi'
    ],
    notes: 'Törenlerde bando takımına liderlik yapacaklar. Baget ve susturuculu ped çalışmaları tam gaz sürüyor.',
    color: 'rose'
  },
  {
    id: 'ens-gitar',
    name: 'Akustik & Klasik Gitar Topluluğu',
    type: 'gitar',
    rehearsalDay: 'Pazartesi',
    rehearsalTime: '16:00 - 17:15',
    location: 'Gitar & Enstrüman Odası',
    description: 'Klasik ve akustik gitarlarla arpej, ritm eşliği ve çok sesli gitar orkestrasyonu icra eden öğrenci topluluğu.',
    studentIds: ['std-3', 'std-8'],
    studentRoles: {
      'std-3': '1. Gitar (Melodi & Arpej)',
      'std-8': 'Bas Gitar & Ritmik Eşlik'
    },
    repertoire: [
      'Romance de Amor (Klasik Gitar İkilisi)',
      'Fikrimin İnce Gülü (Gitar Düzenlemesi)',
      'Caddelerde Rüzgar (Akor Eşliği & Melodi)',
      'Yesterday (The Beatles - Gitar Orkestrası)'
    ],
    notes: 'Akor diyagramları ve tablatura çalışma yaprakları öğrencilere dağıtıldı.',
    color: 'indigo'
  },
  {
    id: 'ens-orkestra',
    name: 'Okul Müzik Kulübü & Büyük Orkestra',
    type: 'orkestra',
    rehearsalDay: 'Cuma',
    rehearsalTime: '15:30 - 17:00',
    location: 'Ana Sahne & Konferans Salonu',
    description: 'Keman, gitar, davul, piyano ve vokalistlerin bir araya geldiği, tüm okul tören ve festivallerinin ana orkestrası.',
    studentIds: ['std-1', 'std-2', 'std-5', 'std-8'],
    studentRoles: {
      'std-1': 'Başkemancı',
      'std-5': 'Klavye & Piyano',
      'std-2': 'Bateri & Davul',
      'std-8': 'Bas Gitar'
    },
    repertoire: [
      '100. Yıl Marşı (Büyük Orkestra)',
      'Gündoğdu Marşı Senfonik Pop Düzenlemesi',
      'Yıl Sonu Festivali Orkestra Şarkıları'
    ],
    notes: 'Ses sistemi ve mikrofon provası her cuma provadan 20 dk önce kurulur.',
    color: 'violet'
  }
];

export const INITIAL_SCHEDULE: SchedulePeriod[] = [
  // Pazartesi
  { id: 'sch-1', day: 'Pazartesi', periodNumber: 1, timeSlot: '08:45 - 09:25', grade: '5-A', room: 'Müzik Odası 1', topic: 'Ses ve Çalgı Bilgisi - Nefesli Çalgılar' },
  { id: 'sch-2', day: 'Pazartesi', periodNumber: 2, timeSlot: '09:35 - 10:15', grade: '5-B', room: 'Müzik Odası 1', topic: 'Solfej ve Bona Giriş' },
  { id: 'sch-3', day: 'Pazartesi', periodNumber: 5, timeSlot: '12:50 - 13:30', grade: '6-A', room: 'Müzik Odası 1', topic: 'İstiklal Marşı ve Marşlarımız' },
  { id: 'sch-4', day: 'Pazartesi', periodNumber: 8, timeSlot: '16:00 - 17:15', grade: 'Kulüp', room: 'Gitar Odası', topic: 'Gitar Topluluğu Provası', ensembleId: 'ens-gitar' },

  // Salı
  { id: 'sch-5', day: 'Salı', periodNumber: 3, timeSlot: '10:30 - 11:10', grade: '7-A', room: 'Müzik Odası 1', topic: 'Türk Halk Müziği Makamları ve Ezgiler' },
  { id: 'sch-6', day: 'Salı', periodNumber: 4, timeSlot: '11:20 - 12:00', grade: '7-B', room: 'Müzik Odası 1', topic: 'Beden Perküsyonu ve Ritmik Eşlik' },
  { id: 'sch-7', day: 'Salı', periodNumber: 8, timeSlot: '15:30 - 16:45', grade: 'Kulüp', room: 'Ritm Stüdyosu', topic: 'Bateri & Perküsyon Ritm Atölyesi', ensembleId: 'ens-davul' },

  // Çarşamba
  { id: 'sch-8', day: 'Çarşamba', periodNumber: 2, timeSlot: '09:35 - 10:15', grade: '8-A', room: 'Müzik Odası 1', topic: 'Dünya Müzik Kültürleri ve Tarihi' },
  { id: 'sch-9', day: 'Çarşamba', periodNumber: 3, timeSlot: '10:30 - 11:10', grade: '8-B', room: 'Müzik Odası 1', topic: 'Müzik Teknolojileri ve Dijital Ses Kaydı' },
  { id: 'sch-10', day: 'Çarşamba', periodNumber: 8, timeSlot: '15:30 - 17:00', grade: 'Koro', room: 'Ana Sahne', topic: 'Okul Çoksesli Korosu Provası', ensembleId: 'ens-koro' },

  // Perşembe
  { id: 'sch-11', day: 'Perşembe', periodNumber: 1, timeSlot: '08:45 - 09:25', grade: '6-B', room: 'Müzik Odası 1', topic: 'Ritmik Kalıplar ve Nota Değerleri' },
  { id: 'sch-12', day: 'Perşembe', periodNumber: 4, timeSlot: '11:20 - 12:00', grade: '5-A', room: 'Müzik Odası 1', topic: 'Flüt & Melodika Eşlik Çalışması' },
  { id: 'sch-13', day: 'Perşembe', periodNumber: 8, timeSlot: '16:00 - 17:15', grade: 'Yaylı', room: 'Oda Müziği Odası', topic: 'Genç Keman Topluluğu Provası', ensembleId: 'ens-keman' },

  // Cuma
  { id: 'sch-14', day: 'Cuma', periodNumber: 2, timeSlot: '09:35 - 10:15', grade: '7-A', room: 'Müzik Odası 1', topic: 'Müzikal Dinleme ve Analiz' },
  { id: 'sch-15', day: 'Cuma', periodNumber: 5, timeSlot: '12:50 - 13:30', grade: '8-A', room: 'Müzik Odası 1', topic: 'Tören ve Koro Çalışması' },
  { id: 'sch-16', day: 'Cuma', periodNumber: 8, timeSlot: '15:30 - 17:00', grade: 'Orkestra', room: 'Ana Sahne', topic: 'Büyük Okul Orkestrası Provası', ensembleId: 'ens-orkestra' }
];

export const INITIAL_LESSON_PLANS: LessonPlan[] = [
  {
    id: 'lp-w1',
    type: 'haftalik',
    title: '5-A Haftalık Müzik Dersi Planı (28. Hafta)',
    grade: '5-A',
    weekNumber: 28,
    date: '2026-03-23',
    endDate: '2026-03-27',
    unitName: 'Müziksel Algı, Porte ve Ritm Dünyası',
    learningOutcomes: [
      'M.5.1.1. Dizek üzerinde Sol anahtarı ve temel notaların (Do-Re-Mi-Fa-Sol-La-Si) yerlerini doğru gösterir.',
      'M.5.2.1. Senkoplu ve aksak ritm kalıplarını kahon ve beden perküsyonu ile hatasız icra eder.',
      'M.5.3.2. Sınıf korosu ile 2 sesli kanonik şarkılara uyum sağlar.'
    ],
    activities: [
      '1. Isınma & Giriş (10 dk): Akıllı tahtada interaktif PPT sunumu eşliğinde nota yer bulma oyunu.',
      '2. Gelişme (15 dk): Kahon ve marakaslarla 4/4 ve senkop ritm eşlikleri çalışması.',
      '3. Uygulama & Koro (10 dk): Arkadaşım Eşek ve Ritm Ormanı şarkılarının söylenmesi.',
      '4. Değerlendirme & Kapanış (5 dk): Excel değerlendirme rubriği üzerinden ders içi performans takibi.'
    ],
    songsAndPieces: ['Arkadaşım Eşek (Ritmik Düzenleme)', 'Ritm Ormanı Şarkısı', 'Dona Nobis Kanon'],
    instrumentsUsed: ['Piyano', 'Kahon', 'Marakas', 'Bongo', 'Ksilofon'],
    materialsAndTech: ['Akıllı Tahta', 'PPT Slayt Sunumu', 'Word Ders Planı Çıktısı', 'Metronom (96 BPM)'],
    assessmentMethod: 'Ders içi gözlem rubriği ve bireysel ritm icra kontrolü',
    notes: 'PPT ders sunumu tahtaya yansıtılarak interaktif ritm oyunu oynatılacak.',
    attachments: [
      {
        id: 'att-1',
        fileName: '5A_Muzik_Haftalik_Ders_Plani_28Hafta.docx',
        fileType: 'word',
        fileUrl: '#',
        fileSize: '1.8 MB',
        uploadedAt: '2026-03-22',
        description: '28. Hafta Resmi MEB & Müfredat Haftalık Ders Planı Formu'
      },
      {
        id: 'att-2',
        fileName: '5A_Muzik_Sinif_Degerlendirme_Olcegi.xlsx',
        fileType: 'excel',
        fileUrl: '#',
        fileSize: '840 KB',
        uploadedAt: '2026-03-22',
        description: 'Öğrenci ritm ve nota kazanım takip çizelgesi'
      },
      {
        id: 'att-3',
        fileName: '5A_Ritmik_Kaliplar_ve_Porte_Etkinlik_Kagidi.pdf',
        fileType: 'pdf',
        fileUrl: '#',
        fileSize: '2.4 MB',
        uploadedAt: '2026-03-22',
        description: 'Öğrenci çalışma ve porte çizim kağıdı (PDF)'
      },
      {
        id: 'att-4',
        fileName: 'Temel_Notalar_ve_Porte_5Sinif.pptx',
        fileType: 'pptx',
        fileUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80',
        fileSize: '9.8 MB',
        uploadedAt: '2026-03-22',
        description: 'Akıllı tahta interaktif PowerPoint ders sunumu'
      }
    ]
  },
  {
    id: 'lp-w2',
    type: 'haftalik',
    title: '6-A Haftalık Müzik & Enstrüman Planı (28. Hafta)',
    grade: '6-A',
    weekNumber: 28,
    date: '2026-03-23',
    endDate: '2026-03-27',
    unitName: 'Çok Sesli Müzik ve Keman Topluluğu',
    learningOutcomes: [
      'M.6.1.1. Çok sesli koro ve keman eşliğini kulakla ayırt eder.',
      'M.6.2.2. Dizek üzerinde Fa ve Sol anahtarlarının aralıklarını analiz eder.'
    ],
    activities: [
      'Diksiyon ve ses açma egzersizleri.',
      'Keman çalan öğrencilerle sınıf içi mini dinleti performansı.'
    ],
    songsAndPieces: ['Gençlik Marşı', 'Sevgi Çiçekleri'],
    instrumentsUsed: ['Keman', 'Piyano', 'Kahon'],
    materialsAndTech: ['Akıllı Tahta', 'PPT Slayt Sunumu', 'Nota Standı'],
    assessmentMethod: 'Performans rubriği',
    notes: 'Defne ve Kerem keman solosu hazırlayacak.',
    attachments: [
      {
        id: 'att-5',
        fileName: '6A_Haftalik_Muzik_Ders_Plani.docx',
        fileType: 'word',
        fileUrl: '#',
        fileSize: '1.6 MB',
        uploadedAt: '2026-03-22',
        description: '6-A Haftalık Müfredat Planı'
      },
      {
        id: 'att-6',
        fileName: '6A_Keman_ve_Koro_Partisyonlari.pdf',
        fileType: 'pdf',
        fileUrl: '#',
        fileSize: '3.1 MB',
        uploadedAt: '2026-03-22',
        description: 'Nota partisyonları ve koro metinleri'
      },
      {
        id: 'att-7',
        fileName: 'Cok_Sesli_Muzik_ve_Orkestrasyon_6Sinif.pptx',
        fileType: 'pptx',
        fileUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
        fileSize: '14.2 MB',
        uploadedAt: '2026-03-22',
        description: 'PowerPoint ders ve orkestra sunumu'
      }
    ]
  },
  {
    id: 'lp-w3',
    type: 'haftalik',
    title: 'Okul Öncesi - A Haftalık Orff ve Ritm Planı',
    grade: 'Okul Öncesi - A',
    weekNumber: 28,
    date: '2026-03-23',
    endDate: '2026-03-27',
    unitName: 'Sesleri Tanıyalım ve Ritm Tutalım',
    learningOutcomes: [
      'Doğa ve çevre seslerini ayırt eder.',
      'Marakas ve zillerle basit ritm temposunu takip eder.'
    ],
    activities: ['Hayvan sesleri taklit oyunu', 'Marakaslarla şarkı eşliği'],
    songsAndPieces: ['Küçük Kurbağa', 'Ali Baba\'nın Çiftliği'],
    instrumentsUsed: ['Marakas', 'Zil', 'Ksilofon', 'Tef'],
    materialsAndTech: ['Akıllı Tahta', 'PPT Sunum Slaytları', 'Ritm Kartları'],
    assessmentMethod: 'Gözlem kontrol listesi',
    attachments: [
      {
        id: 'att-8',
        fileName: 'Okul_Oncesi_Orff_Haftalik_Plan.docx',
        fileType: 'word',
        fileUrl: '#',
        fileSize: '1.2 MB',
        uploadedAt: '2026-03-22'
      },
      {
        id: 'att-9',
        fileName: 'Orff_Calgilari_Okul_Oncesi.pptx',
        fileType: 'pptx',
        fileUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
        fileSize: '14.2 MB',
        uploadedAt: '2026-03-22'
      }
    ]
  },
  {
    id: 'lp-1',
    type: 'yillik',
    title: '6. Sınıf Müzik Dersi Yıllık Planı (2025-2026)',
    grade: '6. Sınıf',
    unitName: '1. Dönem: Dinleme-Söyleme & Müziksel Algı ve Bilgilenme',
    learningOutcomes: [
      'M.6.1.1. İstiklâl Marşı’nı anlam ve önemine uygun doğru söyler.',
      'M.6.1.2. Atatürk’ün müziğe ve sanata verdiği önemi örneklerle açıklar.',
      'M.6.2.1. Notaları süre değerleriyle birlikte okur ve doğru seslendirir.',
      'M.6.2.2. Dizek üzerinde Fa ve Sol anahtarlarının işlevini ayırt eder.',
      'M.6.3.1. Çok sesli çocuk şarkılarına kulak yoluyla eşlik eder.'
    ],
    activities: [
      'İstiklal Marşı nefes yerleri ve doğru diksiyon çalışması.',
      'Orff çalgıları ile 4/4 ve 3/4 ritm kalıpları eşliği.',
      'Ses kaydı alarak bireysel ve toplu vokal analizi yapılması.'
    ],
    songsAndPieces: [
      'Gençlik Marşı',
      'Atam Marşı',
      'Kanonik Şarkılar (Frere Jacques, Dona Nobis)',
      'Sevgi Çiçekleri'
    ],
    instrumentsUsed: ['Piyano', 'Keman', 'Kahon', 'Orff Çalgıları', 'Melodika'],
    materialsAndTech: ['Akıllı Tahta', 'Nota Portesi', 'Metronom', 'Bluetooth Ses Sistemi'],
    assessmentMethod: 'Gözlem Formu, Ritm Eşlik Rubriği, Şarkı Söyleme Değerlendirme Ölçeği',
    notes: 'Özel okul MEB müfredatı ve ABRSM kulak eğitimi standartları entegre edilmiştir.',
    attachments: [
      {
        id: 'att-10',
        fileName: '6_Sinif_Yillik_Mufredat_Plani_Resmi.docx',
        fileType: 'word',
        fileUrl: '#',
        fileSize: '3.4 MB',
        uploadedAt: '2025-09-15'
      },
      {
        id: 'att-11',
        fileName: '6_Sinif_Yillik_Mufredat_Plani_Imzali.pdf',
        fileType: 'pdf',
        fileUrl: '#',
        fileSize: '4.1 MB',
        uploadedAt: '2025-09-15'
      }
    ]
  },
  {
    id: 'lp-2',
    type: 'gunluk',
    title: '5. Sınıf Günlük Ders Planı - Ritmik Kalıplar ve Senkop',
    grade: '5-A & 5-B',
    date: '2026-03-24',
    weekNumber: 28,
    unitName: 'Müziksel Algı ve Ritm Duygusu',
    learningOutcomes: [
      'Dörtlük ve sekizlik nota sürelerini el çırparak ve enstrümanla canlandırır.',
      'Senkoplu (aksak) ritm kalıplarını şarkı eşliğinde ayırt eder ve çalar.'
    ],
    activities: [
      'Giriş: 5 dk beden perküsyonu ile dikkat toplama ve ısınma.',
      'Gelişme: Tahtadaki ritm şablonlarının kahon ve marakaslarla icra edilmesi.',
      'Uygulama: Öğrencilerin ikişerli gruplarla birbirine ritmik cevap vermesi (Soru-Cevap ritm oyunu).',
      'Kapanış: Günün şarkısının ritmik eşlikle söylenmesi.'
    ],
    songsAndPieces: ['Arkadaşım Eşek (Ritmik Düzenleme)', 'Ritm Ormanı Şarkısı'],
    instrumentsUsed: ['Kahon', 'Marakas', 'Bongo', 'Piyano'],
    materialsAndTech: ['Ritm Kartları', 'Metronom (100 BPM)'],
    assessmentMethod: 'Ders içi gözlem ve bireysel ritm tekrar kontrolü',
    notes: 'Kaan ve Eren ritm lideri olarak görevlendirildi.'
  },
  {
    id: 'lp-3',
    type: 'yillik',
    title: '7. Sınıf Müziksel Yaratıcılık ve Çalgı Toplulukları Planı',
    grade: '7. Sınıf',
    unitName: '2. Dönem: Çalgı Bilgisi, Orkestrasyon ve Türk Müziği Makamları',
    learningOutcomes: [
      'M.7.1.3. Türk Halk ve Sanat Müziği çalgılarını ses rengine göre tanır.',
      'M.7.2.4. Basit akor dizilimleriyle (Am, Dm, E) eşlik yapısını kavrar.',
      'M.7.3.2. Çalgı topluluklarında grup içi uyum ve denge kurar.'
    ],
    activities: [
      'Gitar ve keman öğrencilerinin sınıfta mini canlı performans dinletisi yapması.',
      'Nihavend ve Rast makamı dizilerinin piyanoda dinletilip kulakla karşılaştırılması.'
    ],
    songsAndPieces: ['Kâtibim (Üsküdar’a Gider İken)', 'Fikrimin İnce Gülü', 'Vivaldi Bahar Teması'],
    instrumentsUsed: ['Keman', 'Gitar', 'Piyano', 'Ney/Bağlama Örnek Kayıtları'],
    materialsAndTech: ['Müzik Analiz Çalışma Kağıdı', 'Projektör'],
    assessmentMethod: 'Dinleme Analiz Raporu ve Performans Görevi',
    notes: 'Yıl sonu okul festivali için sınıf koroları oluşturulacak.'
  }
];

export const INITIAL_DEPARTMENT_MINUTES: DepartmentMinutes[] = [
  {
    id: 'min-maarif-sene-basi',
    title: '2025-2026 Eğitim-Öğretim Yılı Sene Başı Müzik Zümre Toplantı Tutanağı (Maarif Modeli)',
    term: 'Sene Başı',
    date: '2025-09-08',
    meetingTime: '14:30',
    meetingPlace: 'Müzik Atölyesi / Zümre Odası',
    meetingNo: '1',
    academicYear: '2025-2026',
    schoolName: 'Atatürk Ortaokulu',
    district: 'Çankaya',
    city: 'Ankara',
    chairPerson: 'Selin Aydın',
    chairPersonBranch: 'Müzik Öğretmeni',
    chairPersonPhone: '0532 100 20 30',
    attendees: [
      'Selin Aydın (Müzik Öğretmeni - Zümre Başkanı)',
      'Emre Yılmaz (Müzik Öğretmeni - Zümre Üyesi)',
      'Burcu Kaya (Piyano & Koro Eğitmeni - Yazman)'
    ],
    teachers: [
      { name: 'Selin Aydın', branch: 'Müzik Öğretmeni', phone: '0532 100 20 30', role: 'Zümre Başkanı' },
      { name: 'Emre Yılmaz', branch: 'Müzik Öğretmeni', phone: '0542 300 40 50', role: 'Zümre Üyesi' },
      { name: 'Burcu Kaya', branch: 'Piyano & Koro Eğitmeni', phone: '0555 400 50 60', role: 'Yazman' }
    ],
    vicePrincipal: 'Ahmet Demir',
    vicePrincipalTitle: 'Müdür Yardımcısı',
    vicePrincipalPhone: '0505 500 60 70',
    principal: 'Mehmet Özkan',
    principalTitle: 'Okul Müdürü',
    principalPhone: '0505 800 90 00',
    maarifModelAligned: true,
    agendaItems: [
      '1. Açılış, yoklama ve zümre yazmanının belirlenmesi.',
      '2. Bir önceki eğitim ve öğretim yılı zümre kararlarının incelenmesi ve değerlendirilmesi.',
      '3. Türk Millî Eğitiminin genel amaçları ve 1739 Sayılı Millî Eğitim Temel Kanunu\'nun incelenmesi.',
      '4. Millî Eğitim Bakanlığı 2024/54 Sayılı Genelgesi doğrultusunda "Türkiye Yüzyılı Maarif Modeli" Müzik Dersi Öğretim Programı\'nın temel yaklaşımı, öğrenci profili ve felsefesinin incelenmesi.',
      '5. Maarif Modeli kapsamında alan becerileri (Müziksel Söyleme, Müziksel Çalma, Dinleme/İzleme, Müziksel Algılama ve Yaratıcılık), kavramsal beceriler ve eğilimlerin ders işlenişine yansıtılması.',
      '6. Erdem-Değer-Eylem Çerçevesi ve Kök Değerlerimizin (Adalet, Dostluk, Dürüstlük, Öz Denetim, Sabır, Saygı, Sevgi, Sorumluluk, Vatanseverlik, Yardımseverlik) müzik dersi etkinlikleriyle bütünleştirilmesi.',
      '7. Atatürkçülükle ilgili konuların (Atatürk’ün müziğe ve güzel sanatlara verdiği önem, inkılap marşları, İstiklal Marşı\'nın doğru seslendirilmesi) yıllık ve haftalık planlara dengeli aktarımı.',
      '8. Türkiye Yüzyılı Maarif Modeline uygun ünitelendirilmiş yıllık planlar, haftalık ders planları ve okul temelli planlama haftalarının takvime bağlanması.',
      '9. Ders araç ve gereçleri, müzik atölyesi, çalgılar (piyano, bağlama, blokflüt, melodika, orff çalgıları), akıllı tahta ve EBA dijital müzik içeriklerinin etkin kullanımı.',
      '10. Yeni MEB Ölçme ve Değerlendirme Yönetmeliği gereğince süreç odaklı ölçme, dereceli puanlama anahtarı (rubrik), performans görevleri, öz-akran değerlendirme formları ve ortak sınav esaslarının belirlenmesi.',
      '11. Bireyselleştirilmiş Eğitim Programı (BEP) uygulanan özel eğitim ihtiyacı olan ve kaynaştırma öğrencilerine yönelik farklılaştırılmış öğretim tedbirlerinin kararlaştırılması.',
      '12. Okul korosu, okul bando/ritim takımı, enstrüman kulüpleri ve belirli gün ve haftalar (29 Ekim, 10 Kasım, 24 Kasım) kutlama hazırlıklarının planlanması.',
      '13. Dilek, temenniler ve toplantının kapanışı.'
    ],
    discussions: [
      {
        itemNumber: 1,
        title: 'Açılış, yoklama ve yazman seçimi',
        discussion: 'Zümre Başkanı Selin Aydın tarafından toplantı iyi dileklerle açıldı. Yapılan yoklamada tüm müzik öğretmenlerinin eksiksiz hazır bulunduğu tespit edildi. Yazmanlığa oy birliğiyle Burcu Kaya seçildi.',
        decision: 'Gündem maddelerinin sırasıyla görüşülmesine başlandı.'
      },
      {
        itemNumber: 4,
        title: 'Türkiye Yüzyılı Maarif Modeli Müzik Programının incelenmesi',
        discussion: 'MEB 2024/54 sayılı Genelgesi ve yeni Maarif Modeli Müzik Dersi Öğretim Programı tüm zümre üyelerince incelendi. Programın beceri temelli, erdemli ve yetkin bireyler yetiştirmeyi merkeze alan pedagojik mimarisi benimsendi.',
        decision: 'Derslerin Türkiye Yüzyılı Maarif Modeli öğrenme çıktıları doğrultusunda yürütülmesine oy birliğiyle karar verildi.'
      },
      {
        itemNumber: 6,
        title: 'Erdem-Değer-Eylem Çerçevesi ve Kök Değerlerin işlenişi',
        discussion: 'Vatanseverlik, adalet, saygı, estetik ve sorumluluk kök değerlerinin her ay belirlenen türkü, marş ve şarkılarla içselleştirilmesi kararlaştırıldı.',
        decision: 'Seçilen türkü ve eserlerin arka plan hikayeleriyle birlikte işlenmesine karar verildi.'
      },
      {
        itemNumber: 10,
        title: 'Süreç odaklı ölçme ve değerlendirme, rubrikler',
        discussion: 'Yeni yönetmelik gereği çoktan seçmeli ezber yerine şarkı söyleme, ritim tutma ve çalgı icrasının dereceli puanlama anahtarı (rubrik) ile süreç odaklı değerlendirilmesi kararlaştırıldı.',
        decision: 'Dönem boyunca 2 süreç odaklı performans görevi verilmesine ve standart rubrik kullanılmasına karar verildi.'
      }
    ],
    decisions: [
      '2025-2026 Eğitim-Öğretim Yılı Müzik dersinde Millî Eğitim Bakanlığı "Türkiye Yüzyılı Maarif Modeli" esaslarının eksiksiz uygulanmasına karar verildi.',
      'Derslerde ezbercilik yerine süreç odaklı alan becerileri (Müziksel Söyleme, Çalma, Dinleme/İzleme ve Yaratıcılık) pratik çalışmalarla hayata geçirilecektir.',
      'Erdem-Değer-Eylem Çerçevesinde kök değerler her ay seçilen türkü ve marşlarla işlenecektir.',
      'Süreç odaklı ölçme araçları (dereceli puanlama anahtarı - rubrik, gözlem formu ve performans görevleri) standart hale getirilerek kullanılacaktır.',
      'Okul Çocuk Korosu ve Bando/Ritim Grubu seçmelerinin Eylül ayının 3. haftasında tamamlanmasına karar verildi.',
      '29 Ekim Cumhuriyet Bayramı, 10 Kasım Atatürk’ü Anma ve 24 Kasım Öğretmenler Günü tören programları zümremizce yürütülecektir.'
    ],
    notes: 'İşbu tutanak Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programı ve 2024/54 Sayılı MEB Genelgesi doğrultusunda tanzim edilmiştir.'
  },
  {
    id: 'min-1',
    title: '2025-2026 Eğitim Öğretim Yılı 2. Dönem Başı Müzik Zümre Toplantı Tutanağı (Maarif Modeli)',
    term: '2. Dönem',
    date: '2026-02-09',
    meetingTime: '14:30',
    meetingPlace: 'Müzik Atölyesi',
    meetingNo: '2',
    academicYear: '2025-2026',
    schoolName: 'Atatürk Ortaokulu',
    district: 'Çankaya',
    city: 'Ankara',
    chairPerson: 'Selin Aydın',
    chairPersonBranch: 'Müzik Öğretmeni',
    chairPersonPhone: '0532 100 20 30',
    attendees: [
      'Selin Aydın (Zümre Başkanı)',
      'Emre Yılmaz (Koro & Orkestra)',
      'Burcu Kaya (Piyano & Yazman)'
    ],
    teachers: [
      { name: 'Selin Aydın', branch: 'Müzik Öğretmeni', phone: '0532 100 20 30', role: 'Zümre Başkanı' },
      { name: 'Emre Yılmaz', branch: 'Müzik Öğretmeni', phone: '0542 300 40 50', role: 'Zümre Üyesi' },
      { name: 'Burcu Kaya', branch: 'Piyano & Koro', phone: '0555 400 50 60', role: 'Yazman' }
    ],
    vicePrincipal: 'Ahmet Demir',
    vicePrincipalTitle: 'Müdür Yardımcısı',
    vicePrincipalPhone: '0505 500 60 70',
    principal: 'Mehmet Özkan',
    principalTitle: 'Okul Müdürü',
    principalPhone: '0505 800 90 00',
    maarifModelAligned: true,
    agendaItems: [
      '1. Açılış, yoklama ve zümre başkanı konuşması.',
      '2. Birinci dönem zümre kararlarının uygulama sonuçlarının ve akademik başarı durumunun analizi.',
      '3. Türkiye Yüzyılı Maarif Modeli 1. dönem alan becerileri ve kök değer kazanım düzeylerinin değerlendirilmesi.',
      '4. 1. Dönemde karşılaşılan güçlükler ve 2. dönemde alınacak telafi, pekiştirme ve zenginleştirme tedbirleri.',
      '5. 2. Dönem ünitelendirilmiş yıllık planlarının ve haftalık ders akışlarının gözden geçirilip güncellenmesi.',
      '6. MEB Ölçme ve Değerlendirme Yönetmeliği uyarınca 2. dönem süreç odaklı ölçme araçları, rubrikler ve ortak sınav takvimi.',
      '7. Özel eğitim ihtiyacı olan (BEP\'li) öğrencilerin 1. dönem gelişimlerinin incelenmesi ve 2. dönem bireysel tedbirleri.',
      '8. 2. Dönem milli bayramlar ve törenlerin planlanması (18 Mart Çanakkale, 23 Nisan Çocuk Bayramı, 19 Mayıs Gençlik ve Spor).',
      '9. Okul korosu ve orkestranın 2. dönem prova takvimi ile Yıl Sonu Konseri / Bahar Şenliği hazırlıkları.',
      '10. Müzik atölyesi enstrümanlarının (piyano, keman, gitar, bağlama, perküsyon) periyodik bakımı ve akort çalışmaları.',
      '11. Dilek, temenniler ve kapanış.'
    ],
    discussions: [
      {
        itemNumber: 2,
        title: '1. Dönem başarı durumu analizi',
        discussion: '1. Dönem genelinde müzik dersi başarı ortalamasının %97.4 seviyesinde gerçekleştiği, derse katılımın yüksek olduğu görüldü. 1. dönem alınan kararların eksiksiz uygulandığı belirtildi.',
        decision: '1. Dönem başarısının memnuniyet verici olduğu, uygulama odaklı etkinliklere 2. dönemde de devam edilmesine karar verildi.'
      },
      {
        itemNumber: 8,
        title: 'Tören ve Yıl Sonu Konseri hazırlıkları',
        discussion: '23 Nisan törenleri için Okul Çocuk Korosunun 2 sesli marşlar seslendirmesine, 19 Mayıs için bando ve ritim topluluğunun hazır bulunmasına ve Mayıs sonunda Yıl Sonu Bahar Konseri yapılmasına karar verildi.',
        decision: 'Koro prova takviminin haftada 2 ders saati olarak yürütülmesine karar verildi.'
      }
    ],
    decisions: [
      '1. Dönem genelinde elde edilen %97.4 başarı oranının 2. dönemde de korunması ve geliştirilmesine karar verildi.',
      'Türkiye Yüzyılı Maarif Modeli kapsamında 2. dönem kazanımlarının süreç odaklı ölçme araçları ve rubriklerle değerlendirilmesi kararlaştırıldı.',
      '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı ile 19 Mayıs Gençlik Bayramı koro ve orkestra repertuvarı belirlendi.',
      'Mayıs ayının son haftasında okul çapında geleneksel "Yıl Sonu Bahar Konseri & Sanat Şenliği" icra edilmesine karar verildi.',
      'BEP\'li öğrencilere yönelik destekleme ve ritim çalgısı çalışmaları rehberlik birimiyle koordineli şekilde devam edecektir.',
      'Müzik atölyesi enstrümanlarının dönemsel akort ve bakımlarının tamamlandığı teyit edildi.'
    ],
    notes: 'Toplantı oy birliğiyle alınan kararlar doğrultusunda imzalanarak okul müdürlüğüne sunulmuştur.',
    attachments: [
      {
        id: 'min-att-1',
        fileName: '2025_2026_2Donem_Basi_Muzik_Zumre_Tutanagi.docx',
        fileType: 'word',
        fileUrl: '#',
        fileSize: '2.1 MB',
        uploadedAt: '2026-02-09',
        description: 'Resmi Zümre Toplantı Tutanağı Metni (Word)'
      },
      {
        id: 'min-att-3',
        fileName: '2_Donem_Muzik_Zumre_Tutanagi_Imzali.pdf',
        fileType: 'pdf',
        fileUrl: '#',
        fileSize: '3.6 MB',
        uploadedAt: '2026-02-09',
        description: 'Mühürlü ve Islak İmzalı Zümre Tutanağı (PDF)'
      }
    ]
  },
  {
    id: 'min-maarif-sene-sonu',
    title: '2024-2025 Eğitim-Öğretim Yılı Sene Sonu Müzik Zümre Toplantı Tutanağı (Maarif Modeli)',
    term: 'Sene Sonu',
    date: '2025-06-18',
    meetingTime: '13:30',
    meetingPlace: 'Müzik Atölyesi',
    meetingNo: '3',
    academicYear: '2024-2025',
    schoolName: 'Atatürk Ortaokulu',
    district: 'Çankaya',
    city: 'Ankara',
    chairPerson: 'Selin Aydın',
    chairPersonBranch: 'Müzik Öğretmeni',
    chairPersonPhone: '0532 100 20 30',
    attendees: [
      'Selin Aydın (Zümre Başkanı)',
      'Emre Yılmaz (Müzik Öğretmeni)',
      'Burcu Kaya (Yazman)'
    ],
    teachers: [
      { name: 'Selin Aydın', branch: 'Müzik Öğretmeni', phone: '0532 100 20 30', role: 'Zümre Başkanı' },
      { name: 'Emre Yılmaz', branch: 'Müzik Öğretmeni', phone: '0542 300 40 50', role: 'Zümre Üyesi' },
      { name: 'Burcu Kaya', branch: 'Müzik Öğretmeni', phone: '0555 400 50 60', role: 'Yazman' }
    ],
    vicePrincipal: 'Ahmet Demir',
    vicePrincipalTitle: 'Müdür Yardımcısı',
    vicePrincipalPhone: '0505 500 60 70',
    principal: 'Mehmet Özkan',
    principalTitle: 'Okul Müdürü',
    principalPhone: '0505 800 90 00',
    maarifModelAligned: true,
    agendaItems: [
      '1. Açılış ve yoklama.',
      '2. Ders yılı boyunca alınan zümre kararlarının uygulanma düzeyinin değerlendirilmesi.',
      '3. Türkiye Yüzyılı Maarif Modeli hedeflerine ulaşma düzeyi ve alan becerileri analizinin yapılması.',
      '4. Yıl boyunca uygulanan süreç odaklı ölçme ve değerlendirme sonuçları, başarı oranları ve başarısızlık nedenlerinin tespiti.',
      '5. Düzenlenen törenler ve Yıl Sonu Konseri etkinliklerinin sanatsal değerlendirmesi.',
      '6. Ders araç-gereçleri, müzik odası ve çalgıların sayımı, bakımı ve yaz tatili koruma tedbirleri.',
      '7. Gelecek eğitim-öğretim yılı için ders kitabı, materyal ve planlama tekliflerinin hazırlanması.',
      '8. Dilek, temenniler ve toplantının kapanışı.'
    ],
    discussions: [
      {
        itemNumber: 3,
        title: 'Maarif Modeli hedeflerine ulaşma düzeyi',
        discussion: 'Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programının ilk yılında öğrencilerin müziksel algı, ritim ve koro disiplini becerilerinde kayda değer ilerleme sağlandığı tespit edildi.',
        decision: 'Maarif Modeli yaklaşımının başarıyı artırdığı sonucuna varıldı.'
      },
      {
        itemNumber: 6,
        title: 'Çalgıların sayımı ve yaz tatili koruma tedbirleri',
        discussion: 'Müzik atölyesindeki piyano, orff çalgıları ve ses sisteminin sayımı yapıldı, nem ve tozdan korunması için kılıflarına kaldırıldı.',
        decision: 'Atölye koruma tutanağının idareye teslim edilmesine karar verildi.'
      }
    ],
    decisions: [
      'Eğitim-öğretim yılı Müzik zümre kararlarının ve müfredat hedeflerinin %100 başarıyla tamamlandığı teyit edildi.',
      'Yıl sonu müzik dersi başarı ortalamasının %98.8 olduğu tespit edildi; süreç odaklı rubrik değerlendirmelerinin verimliliği onaylandı.',
      'Müzik atölyesi enstrümanlarının sayım ve bakımları tamamlanarak yaz tatili koruma tedbirleri alındı.',
      'Gelecek yıl için enstrüman ihtiyaç listesi okul idaresine sunulmak üzere kararlaştırıldı.'
    ],
    notes: 'İşbu sene sonu tutanağı Türkiye Yüzyılı Maarif Modeli esaslarına uygun olarak tamamlanmıştır.'
  }
];

export const INITIAL_PRESENTATIONS: LessonPresentation[] = [
  {
    id: 'ppt-1',
    title: 'Orff Çalgıları & Ses Dünyamızı Keşfediyoruz',
    grade: 'Okul Öncesi - A',
    unitName: 'Sesleri Tanıyalım ve Ritm Tutalım',
    topic: 'Marakas, Ksilofon, Ziller ve Vücut Perküsyonu Temel Ritm Eğitimi',
    fileType: 'pptx',
    fileUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
    fileName: 'Orff_Calgilari_Okul_Oncesi.pptx',
    fileSize: '14.2 MB',
    slideCount: 18,
    description: 'Okul öncesi ve 1. sınıf öğrencileri için görsel ses kartları, ritm oyunları ve interaktif hayvan sesleri slaytları.',
    slidesPreview: [
      { slideNumber: 1, title: 'Giriş: Doğa ve Müzik Sesleri', summary: 'Kuş sesleri, rüzgar ve yağmur ritimlerinin keşfi.' },
      { slideNumber: 2, title: 'Orff Çalgıları Ailesi', summary: 'Ksilofon, metalofon, marakas ve ritm çubukları tanıtımı.' },
      { slideNumber: 3, title: 'İnteraktif Ritm Oyunu', summary: 'El çırpma ve ayak vurma temposu eşlik çalışması.' }
    ],
    uploadedAt: '2026-03-02'
  },
  {
    id: 'ppt-2',
    title: 'Müzikte Temel Notalar, Dizek (Porte) ve Solfej Eğitimi',
    grade: '5-A',
    unitName: 'Müziksel Bilgilenme ve Solfej',
    topic: 'Sol Anahtarı, Do-Re-Mi-Fa-Sol-La-Si Notalarının Portedeki Yerleri',
    fileType: 'pptx',
    fileUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80',
    fileName: 'Temel_Notalar_ve_Porte_5Sinif.pptx',
    fileSize: '9.8 MB',
    slideCount: 24,
    description: 'Animasyonlu sol anahtarı çizimi, dizek çizgileri ve aralıklarındaki notaların sesli telaffuzu.',
    slidesPreview: [
      { slideNumber: 1, title: 'Dizek (Porte) Nedir?', summary: '5 paralel çizgi ve 4 aralığın tanıtımı.' },
      { slideNumber: 2, title: 'Sol Anahtarının Sırrı', summary: '2. çizgiden başlayan sol anahtarı ve nota dizilimi.' },
      { slideNumber: 3, title: 'Bona ve Solfej Egzersizleri', summary: 'Birlik, ikilik ve dörtlük nota süre hesaplamaları.' }
    ],
    uploadedAt: '2026-03-10'
  },
  {
    id: 'ppt-3',
    title: 'Enstrüman Aileleri ve Senfoni Orkestrası Oturma Düzeni',
    grade: '6-A',
    unitName: 'Çalgı Bilgisi & Orkestra',
    topic: 'Yaylı, Üflemeli, Vurmalı ve Tuşlu Çalgı Grupları & Şefin Rolü',
    fileType: 'ppt',
    fileUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80',
    fileName: 'Senfoni_Orkestrasi_Enstrumanlar_6Sinif.ppt',
    fileSize: '22.5 MB',
    slideCount: 32,
    description: 'Keman, viyola, çello, kontrbas, flüt, obua, trompet, timpaniler ve şef podyumu düzenini gösteren yüksek çözünürlüklü slayt seti.',
    slidesPreview: [
      { slideNumber: 1, title: 'Yaylı Çalgılar Ailesi', summary: 'Keman, viyola, çello, kontrbas tınıları ve yapıları.' },
      { slideNumber: 2, title: 'Nefesli & Vurmalı Çalgılar', summary: 'Tahta nefesliler, bakır nefesliler ve perküsyon.' },
      { slideNumber: 3, title: 'Orkestra Sahne Yerleşimi', summary: 'Yarım ay yerleşim planı ve akustik dengeler.' }
    ],
    uploadedAt: '2026-02-20'
  },
  {
    id: 'ppt-4',
    title: 'Geleneksel Türk Müziği Makamları ve Halk Çalgılarımız',
    grade: '7-B',
    unitName: 'Kültürel Müzik Mirasımız',
    topic: 'Nihavend, Rast, Hicaz Makam Tınıları, Bağlama, Ney ve Kanun',
    fileType: 'pptx',
    fileUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
    fileName: 'Turk_Muzigi_Calgilari_ve_Makamlar_7Sinif.pptx',
    fileSize: '18.1 MB',
    slideCount: 26,
    description: 'Aşık Veysel, Itri, Dede Efendi örnekleri ve Türk Halk Müziği ile Sanat Müziği çalgı ses kayıtları.',
    slidesPreview: [
      { slideNumber: 1, title: 'Makam Dünyasına Giriş', summary: 'Rast ve Nihavend makamının dinlendirici tınıları.' },
      { slideNumber: 2, title: 'Telli ve Yaylı Halk Çalgıları', summary: 'Bağlama ailesi, kabak kemane, kemençe tanıtımı.' }
    ],
    uploadedAt: '2026-02-14'
  }
];

export const INITIAL_ARCHIVE: ArchiveItem[] = [
  {
    id: 'arc-1',
    title: 'Suzuki Keman Okulu 1. Cilt - Nota ve Etüt Metodu',
    category: 'Enstrüman Notaları',
    isMethodOrCollection: true,
    instrument: 'Keman',
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-03-01',
    targetGrade: 'Kulüpler & Topluluklar',
    ensembleId: 'ens-1',
    ensembleName: 'Keman & Yaylı Çalgılar Kulübü',
    authorOrComposer: 'Shinichi Suzuki',
    tags: ['Keman', 'Yaylılar Kulübü', '1. Pozisyon', 'Twinkle', 'Arşe', 'Metod'],
    description: 'Keman kulübü öğrencilerinin 1. pozisyon yay çekişleri, parmak numaraları (1-2-3-4) ve arşe hızlandırma etütlerini içeren fasikül metod dosyası.',
    pieces: [
      {
        id: 'sz-1',
        pieceNumber: 1,
        pageNumber: 'Sayfa 4',
        title: 'Twinkle, Twinkle, Little Star (Varyasyon A & Tema)',
        difficulty: 'Başlangıç',
        keySignature: 'La Majör',
        tempo: '♩ = 72',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
        composer: 'Shinichi Suzuki',
        notes: '1. pozisyon arşe dağılımı ve staccato yay çekişleri.',
        assignedEnsembleId: 'ens-1',
        assignedEnsembleName: 'Keman & Yaylı Çalgılar Kulübü'
      },
      {
        id: 'sz-2',
        pieceNumber: 2,
        pageNumber: 'Sayfa 6',
        title: 'Lightly Row (Hafifçe Kürek Çek)',
        difficulty: 'Başlangıç',
        keySignature: 'La Majör',
        tempo: '♩ = 80',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
        composer: 'Alman Halk Şarkısı',
        notes: 'Legato arşe geçişleri ve 2. parmak aralığı.',
        assignedEnsembleId: 'ens-1',
        assignedEnsembleName: 'Keman & Yaylı Çalgılar Kulübü'
      },
      {
        id: 'sz-3',
        pieceNumber: 3,
        pageNumber: 'Sayfa 9',
        title: 'Song of the Wind (Rüzgarın Şarkısı)',
        difficulty: 'Orta',
        keySignature: 'La Majör',
        tempo: '♩ = 88',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
        composer: 'Halk Ezgisi',
        notes: 'Hızlı tel atlamaları ve arşe sıçratma tekniği.'
      },
      {
        id: 'sz-4',
        pieceNumber: 4,
        pageNumber: 'Sayfa 14',
        title: 'May Song (Mayıs Şarkısı)',
        difficulty: 'Başlangıç',
        keySignature: 'La Majör',
        tempo: '♩ = 84',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80',
        composer: 'W. A. Mozart Düzenleme',
        notes: 'Noktalı ritmler ve dinamik nüanslar.'
      },
      {
        id: 'sz-5',
        pieceNumber: 5,
        pageNumber: 'Sayfa 18',
        title: 'Allegro (Hızlı Yay ve Parmak Etüdü)',
        difficulty: 'İleri',
        keySignature: 'La Majör',
        tempo: '♩ = 104',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80',
        composer: 'Shinichi Suzuki',
        notes: 'Hızlı tempo yay kontrolü ve temiz tel geçişleri.'
      }
    ]
  },
  {
    id: 'arc-beyer',
    title: 'Ferdinand Beyer Op. 101 - Hazırlık Piyano Okulu Metodu',
    category: 'Enstrüman Notaları',
    isMethodOrCollection: true,
    instrument: 'Piyano',
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1520523839898-507121c43555?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-03-05',
    targetGrade: 'Tümü',
    authorOrComposer: 'Ferdinand Beyer',
    tags: ['Piyano', 'Metod', 'Op. 101', 'Etüt', 'Sol-Fa Anahtarı', 'Parmak Egzersizleri'],
    description: 'Başlangıç ve orta seviye piyano öğrencileri için temel duruş, parmak bağımsızlığı ve iki el koordinasyon etütleri fasikülü.',
    pieces: [
      {
        id: 'by-1',
        pieceNumber: 1,
        pageNumber: 'Sayfa 8',
        title: 'Tema ve İki El Temel Egzersizleri (No. 1 - 4)',
        difficulty: 'Başlangıç',
        keySignature: 'Do Majör',
        tempo: '♩ = 60',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1520523839898-507121c43555?w=800&auto=format&fit=crop&q=80',
        composer: 'Ferdinand Beyer',
        notes: 'Sağ ve sol el 1-2-3-4-5 parmak vuruşları ve dörtlük değerler.'
      },
      {
        id: 'by-2',
        pieceNumber: 2,
        pageNumber: 'Sayfa 12',
        title: 'No. 8 - Çift El Senkronizasyon ve Legato Etüdü',
        difficulty: 'Başlangıç',
        keySignature: 'Do Majör',
        tempo: '♩ = 72',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1513883049090-d0b7439799bf?w=800&auto=format&fit=crop&q=80',
        composer: 'Ferdinand Beyer',
        notes: 'İki elin paralel hareketi ve legato bağı.'
      },
      {
        id: 'by-3',
        pieceNumber: 3,
        pageNumber: 'Sayfa 20',
        title: 'No. 18 - Sol Anahtarı & Fa Anahtarı Birleşimi',
        difficulty: 'Orta',
        keySignature: 'Sol Majör',
        tempo: '♩ = 80',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1520523839898-507121c43555?w=800&auto=format&fit=crop&q=80',
        composer: 'Ferdinand Beyer',
        notes: 'Bas anahtarında eşlik akorları, tiz anahtarında melodi ayrımı.'
      },
      {
        id: 'by-4',
        pieceNumber: 4,
        pageNumber: 'Sayfa 27',
        title: 'No. 32 - Andante Cantabile Melodi Etüdü',
        difficulty: 'Orta',
        keySignature: 'Fa Majör',
        tempo: '♩ = 76',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1513883049090-d0b7439799bf?w=800&auto=format&fit=crop&q=80',
        composer: 'Ferdinand Beyer',
        notes: 'Nüanslar (p, f, cresc.) ve müzikal cümleleme.'
      },
      {
        id: 'by-5',
        pieceNumber: 5,
        pageNumber: 'Sayfa 36',
        title: 'No. 45 - Sekizlik Notalar ve Hızlanma Alıştırması',
        difficulty: 'İleri',
        keySignature: 'Do Majör',
        tempo: '♩ = 92',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1520523839898-507121c43555?w=800&auto=format&fit=crop&q=80',
        composer: 'Ferdinand Beyer',
        notes: 'Hızlı sekizlik nota akışı ve bilek esnekliği.'
      }
    ]
  },
  {
    id: 'arc-guitar',
    title: 'Matteo Carcassi Op. 59 - Klasik Gitar İlerletme Metodu',
    category: 'Enstrüman Notaları',
    isMethodOrCollection: true,
    instrument: 'Gitar',
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-03-08',
    targetGrade: '6. Sınıf',
    authorOrComposer: 'Matteo Carcassi',
    tags: ['Gitar', 'Metod', 'Carcassi', 'Arpej', 'Bare', 'PIMA'],
    description: 'Klasik gitar sağ el P-I-M-A arpejleri, sol el bare ve pozisyon geçişlerini içeren kapsamlı çalışma metodu.',
    pieces: [
      {
        id: 'cg-1',
        pieceNumber: 1,
        pageNumber: 'Sayfa 6',
        title: 'P-I-M-A Temel Arpej Kalıbı No. 1',
        difficulty: 'Başlangıç',
        keySignature: 'Do Majör',
        tempo: '♩ = 76',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&auto=format&fit=crop&q=80',
        composer: 'Matteo Carcassi',
        notes: 'Sağ el başparmak (P) ve parmak arpej serbest vuruş.'
      },
      {
        id: 'cg-2',
        pieceNumber: 2,
        pageNumber: 'Sayfa 14',
        title: 'Andantino Etüt Op. 59 No. 3',
        difficulty: 'Orta',
        keySignature: 'La Minör',
        tempo: '♩ = 84',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&auto=format&fit=crop&q=80',
        composer: 'Matteo Carcassi',
        notes: 'İki sesli polifonik duyum ve bas yürüyüşü.'
      },
      {
        id: 'cg-3',
        pieceNumber: 3,
        pageNumber: 'Sayfa 22',
        title: 'Vals in C - Sağ El Akor Geçişleri',
        difficulty: 'Orta',
        keySignature: 'Do Majör',
        tempo: '♩ = 96',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&auto=format&fit=crop&q=80',
        composer: 'Matteo Carcassi',
        notes: '3/4 Vals formu ve bare basışlar.'
      }
    ]
  },
  {
    id: 'arc-2',
    title: '23 Nisan & Gençlik Marşı Çoksesli Koro Partisyonu (Soprano / Alto)',
    category: 'Koro Notaları',
    isMethodOrCollection: true,
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-03-10',
    targetGrade: '5. Sınıf',
    ensembleId: 'ens-2',
    ensembleName: 'Okul Korosu (Koro Kulübü)',
    authorOrComposer: 'Geleneksel & Çoksesli Düzenleme',
    tags: ['Koro', 'Koro Kulübü', 'Partisyon', 'Marş', 'Soprano', 'Alto'],
    description: 'Okul korosu için 2 sesli koro partisyonu ve prova bölümleri fasikülü.',
    pieces: [
      {
        id: 'kr-1',
        pieceNumber: 1,
        pageNumber: 'Bölüm 1',
        title: 'Gençlik Marşı (Soprano & Alto Çoksesli Düzenleme)',
        difficulty: 'Orta',
        keySignature: 'Sol Majör',
        tempo: '♩ = 112',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80',
        notes: 'Nefes ve telaffuz yerleri, koro nüansları.',
        assignedEnsembleId: 'ens-2',
        assignedEnsembleName: 'Okul Korosu (Koro Kulübü)'
      },
      {
        id: 'kr-2',
        pieceNumber: 2,
        pageNumber: 'Bölüm 2',
        title: '23 Nisan Kutlama Şarkısı (2 Sesli Koro)',
        difficulty: 'Başlangıç',
        keySignature: 'Fa Majör',
        tempo: '♩ = 100',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=800&auto=format&fit=crop&q=80',
        notes: 'Koro kanon geçişi ve neşeli tempo.',
        assignedEnsembleId: 'ens-2',
        assignedEnsembleName: 'Okul Korosu (Koro Kulübü)'
      }
    ]
  },
  {
    id: 'arc-3',
    title: 'Gençlik Senfoni & Oda Müziği Orkestra Partisyonu - Mozart Tema',
    category: 'Orkestra & Topluluk Notaları',
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-03-12',
    targetGrade: 'Lise & Kulüpler',
    ensembleId: 'ens-3',
    ensembleName: 'Gençlik Orkestrası',
    authorOrComposer: 'W. A. Mozart (Topluluk Düzenlemesi)',
    tags: ['Orkestra', 'Yaylılar', 'Üflemeliler', 'Partisyon', 'Oda Müziği'],
    description: 'Okul orkestrası ve topluluklar için yaylı & nefesli karma grup orkestra partisyonu.'
  },
  {
    id: 'arc-4',
    title: '2025-2026 Müzik Zümresi Yıllık Ders Planı & Kazanım Tablosu',
    category: 'Ders Planları (PDF, Excel, Word)',
    fileType: 'excel',
    fileUrl: 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,UEsDBBQAAAAIAAAA',
    fileName: 'Muzik_Dersi_Yillik_Plan_2025_2026.xlsx',
    fileSize: '142 KB',
    uploadedAt: '2026-02-01',
    targetGrade: '5. Sınıf',
    authorOrComposer: 'Müzik Zümre Başkanlığı',
    tags: ['Ders Planı', 'Yıllık Plan', 'Excel', 'MEB', 'Kazanımlar'],
    description: '5, 6, 7 ve 8. sınıflar haftalık ders kazanımları, etkinlik takvimi ve değerlendirme kriterleri Excel tablosu.'
  },
  {
    id: 'arc-5',
    title: 'Koro ve Müzik Kulübü Yıllık Çalışma Planı & Veli Bilgilendirme Evrakı',
    category: 'Kulüp & Zümre Belgeleri',
    fileType: 'word',
    fileUrl: 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEsDBBQAAAAIAAAA',
    fileName: 'Koro_Kulubu_Calisma_Plani_ve_Tutanaklar.docx',
    fileSize: '88 KB',
    uploadedAt: '2026-02-15',
    targetGrade: 'Kulüpler & Topluluklar',
    ensembleName: 'Okul Korosu (Koro Kulübü)',
    authorOrComposer: 'Koro Kulübü Rehber Öğretmeni',
    tags: ['Kulüp Belgesi', 'Koro Kulübü', 'Word', 'Tutanak', 'Veli İzin'],
    description: 'Koro kulübü prova saatleri, konser repertuvarı ve veli muvafakatname şablonunu içeren resmi Word belgesi.'
  },
  {
    id: 'arc-6',
    title: 'Klasik & Akustik Gitar Temel Akor Çizelgesi ve Arpej Kalıpları',
    category: 'Enstrüman Notaları',
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-02-18',
    targetGrade: '6. Sınıf',
    authorOrComposer: 'Gitar Zümresi',
    tags: ['Gitar', 'Akorlar', 'Tablatura', 'PIMA Arpej', 'Bare'],
    description: 'PIMA (Pulgar, Indice, Medio, Anular) parmak arpejleri ve majör-minör açık pozisyon akor şemaları.'
  },
  {
    id: 'arc-7',
    title: 'Bateri & Trampet Temel Ritm Kalıpları ve Aksak Vuruş Tablosu',
    category: 'Enstrüman Notaları',
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-02-25',
    targetGrade: 'Kulüpler & Topluluklar',
    ensembleId: 'ens-4',
    ensembleName: 'Bateri & Ritm Kulübü',
    authorOrComposer: 'Ritm Atölyesi',
    tags: ['Bateri', 'Davul', 'Ritm Kulübü', 'Trampet', 'Senkop', '4/4 Rock'],
    description: 'Sağ el hi-hat, sol el trampet ve sağ ayak kick koordinasyon alıştırmaları.'
  },
  {
    id: 'arc-8',
    title: 'MEB 5. ve 6. Sınıf Müzik Ders Kitabı (Dijital Fasikül & Şarkılar)',
    category: 'Ders Kitapları & Fasiküller',
    isMethodOrCollection: true,
    fileType: 'image',
    fileUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80',
    uploadedAt: '2026-01-20',
    targetGrade: '5. Sınıf',
    authorOrComposer: 'MEB Yayınları',
    tags: ['Ders Kitabı', 'MEB', '5. Sınıf', '6. Sınıf', 'Şarkılar'],
    description: 'Müfredat şarkıları, solfej sayfaları ve etkinlik çalışma kağıtları fasikülü.',
    pieces: [
      {
        id: 'meb-1',
        pieceNumber: 1,
        pageNumber: 'Sayfa 16',
        title: 'İstiklal Marşı (Resmi Nota & Solfej)',
        difficulty: 'Orta',
        tempo: 'Maestoso',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80',
        notes: 'Nefes yerleri ve prosodi vurguları.'
      },
      {
        id: 'meb-2',
        pieceNumber: 2,
        pageNumber: 'Sayfa 24',
        title: 'Arkadaşım Eşek (Barış Manço Düzenleme)',
        difficulty: 'Başlangıç',
        tempo: '♩ = 110',
        fileType: 'image',
        fileUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80',
        notes: 'Sınıf içi koro ve blok flüt eşlik partisi.'
      }
    ]
  }
];

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-1',
    title: 'Okul Korosu 23 Nisan Özel Provası',
    date: '2026-04-08',
    time: '15:30',
    type: 'prova',
    description: 'Ana sahnede mikrofonlu ses dengesi ve solist geçişleri provası.',
    relatedEnsembleId: 'ens-koro',
    isCompleted: false,
    priority: 'yuksek'
  },
  {
    id: 'evt-2',
    title: 'Defne Yılmaz - Keman Solo & Pozisyon Etüdü',
    date: '2026-04-09',
    time: '16:15',
    type: 'ek_calisma',
    description: 'Konser solosundaki Vivaldi teması hızlandırma çalışması.',
    relatedStudentId: 'std-1',
    isCompleted: false,
    priority: 'orta'
  },
  {
    id: 'evt-3',
    title: 'Bateri & Perküsyon Ritm Grubu Sahne Provası',
    date: '2026-04-14',
    time: '15:30',
    type: 'prova',
    description: 'Beden perküsyonu ve kahon senkronizasyon çalışması.',
    relatedEnsembleId: 'ens-davul',
    isCompleted: false,
    priority: 'orta'
  },
  {
    id: 'evt-4',
    title: 'Kaan Demir Veli Görüşmesi (Selin Hanım)',
    date: '2026-04-10',
    time: '14:30',
    type: 'veli_gorusme',
    description: 'Öğrencinin orkestra bateristliği gelişimi ve ev çalışma düzeni.',
    relatedStudentId: 'std-2',
    isCompleted: false,
    priority: 'orta'
  },
  {
    id: 'evt-5',
    title: '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı Konseri',
    date: '2026-04-23',
    time: '10:00',
    type: 'konser',
    description: 'Okul bahçesi ve ana amfitiyatroda tüm toplulukların ortak bayram konseri.',
    isCompleted: false,
    priority: 'yuksek'
  },
  {
    id: 'evt-6',
    title: 'Müzik Zümresi Ara Değerlendirme Toplantısı',
    date: '2026-04-17',
    time: '16:30',
    type: 'zumre',
    description: 'Yıl sonu bahar festivali repertuvar onayları.',
    isCompleted: false,
    priority: 'dusuk'
  }
];
