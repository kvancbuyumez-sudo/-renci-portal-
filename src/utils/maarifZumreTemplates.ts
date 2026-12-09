import { DepartmentMinutes, MinutesTeacher, MinutesDiscussion } from '../types';

export interface GenerateZumreParams {
  term: 'Sene Başı' | '2. Dönem' | 'Sene Sonu' | string;
  academicYear?: string;
  schoolName?: string;
  district?: string;
  city?: string;
  chairPerson: {
    name: string;
    branch?: string;
    phone?: string;
  };
  teachers: Array<{
    name: string;
    branch?: string;
    phone?: string;
    role?: string;
  }>;
  vicePrincipal?: {
    name: string;
    title?: string;
    phone?: string;
  };
  principal?: {
    name: string;
    title?: string;
    phone?: string;
  };
  meetingPlace?: string;
  meetingTime?: string;
  meetingDate?: string;
  meetingNo?: string | number;
  customFocus?: string;
}

/**
 * Türkiye Yüzyılı Maarif Modeline (%100 Uyumlu) Resmi Zümre Toplantı Tutanağı Şablon Üreticisi
 * 2024/54 Sayılı MEB Genelgesi ve yeni Maarif Modeli Müzik/Sanat Dersi Öğretim Programı esas alınmıştır.
 */
export function generateMaarifZumreData(params: GenerateZumreParams): DepartmentMinutes {
  const {
    term,
    academicYear = '2025-2026',
    schoolName = 'Atatürk Ortaokulu',
    district = 'Çankaya',
    city = 'Ankara',
    chairPerson,
    teachers = [],
    vicePrincipal = { name: 'Ahmet Yılmaz', title: 'Müdür Yardımcısı' },
    principal = { name: 'Mehmet Demir', title: 'Okul Müdürü' },
    meetingPlace = 'Müzik Atölyesi / Zümre Odası',
    meetingTime = '14:30',
    meetingDate = new Date().toISOString().split('T')[0],
    meetingNo = term.includes('Sene Başı') ? '1' : term.includes('2. Dönem') ? '2' : '3',
    customFocus = ''
  } = params;

  const chairName = chairPerson?.name || 'Zümre Başkanı';
  const chairBranch = chairPerson?.branch || 'Müzik Öğretmeni';
  const allTeacherNames = teachers.map((t) => t.name).filter(Boolean);
  const attendeesList = [
    `${chairName} (${chairBranch} - Zümre Bşk.)`,
    ...teachers.map((t) => `${t.name} (${t.branch || 'Müzik Öğretmeni'}${t.role ? ` - ${t.role}` : ''})`)
  ];

  const normalizedTerm =
    term === 'Sene Başı' || term === '1. Dönem Başı'
      ? 'Sene Başı'
      : term === '2. Dönem' || term === '2. Dönem Başı'
      ? '2. Dönem'
      : 'Sene Sonu';

  const minutesId = `min-maarif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  // ==========================================
  // 1. SENE BAŞI (1. DÖNEM BAŞI) ZÜMRESİ
  // ==========================================
  if (normalizedTerm === 'Sene Başı') {
    const agendaItems: string[] = [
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
      '11. Bireyselleştirilmiş Eğitim Programı (BEP) uygulanan özel eğitim ihtiyacı olan ve kaynaştırma öğrencilerine yönelik farklılaştırılmış öğretim (zenginleştirme ve destekleme) tedbirlerinin kararlaştırılması.',
      '12. Diğer zümre öğretmenleriyle (Görsel Sanatlar, Türkçe/Edebiyat, Beden Eğitimi, Tarih) disiplinler arası iş birliği esaslarının tespiti.',
      '13. Okul korosu, okul bando/ritim takımı, enstrüman kulüpleri ve belirli gün ve haftalar (29 Ekim, 10 Kasım, 24 Kasım) kutlama hazırlıklarının planlanması.',
      '14. Müzik atölyesi ve dersliklerde iş sağlığı ve güvenliği tedbirleri ile okul-aile iş birliğinin yürütülmesi.',
      '15. Dilek, temenniler ve toplantının kapanışı.'
    ];

    const discussions: MinutesDiscussion[] = [
      {
        itemNumber: 1,
        title: 'Açılış, yoklama ve yazman seçimi',
        discussion: `Zümre Başkanı ${chairName} tarafından toplantı iyi dileklerle açıldı. Yapılan yoklamada tüm müzik öğretmenlerinin (${attendeesList.join(', ')}) eksiksiz hazır bulunduğu görüldü. Toplantı yazmanlığına oy birliğiyle ${teachers[0]?.name || chairName} seçildi.`,
        decision: 'Toplantı gündem maddelerinin görüşülmesine oy birliğiyle başlandı.'
      },
      {
        itemNumber: 2,
        title: 'Geçen yılın zümre kararlarının değerlendirilmesi',
        discussion: 'Geçtiğimiz ders yılına ait zümre kararları incelendi. Törenlerde okul korosunun gösterdiği başarılı performans takdir edildi; ancak enstrüman bakımının ve süreç değerlendirme ölçeklerinin dijital ortama aktarılmasının bu yıl daha sistemli yürütülmesi gerektiği ifade edildi.',
        decision: 'Önceki yıl hedeflenen sanatsal faaliyetlerin başarıyla icra edildiği, bu yıl Maarif Modeli çerçevesinde süreç odaklı değerlendirmeye ağırlık verilmesine karar verildi.'
      },
      {
        itemNumber: 3,
        title: 'Türk Millî Eğitiminin genel amaçları',
        discussion: '1739 Sayılı Kanun ve Atatürk ilke ve inkılapları doğrultusunda millî, ahlaki, insani ve kültürel değerlerini benimseyen, estetik duyarlılığı gelişmiş bireyler yetiştirmenin müzik dersinin asli görevi olduğu vurgulandı.',
        decision: 'Derslerin işlenişinde Türk milli menfaatleri, Atatürk ilkeleri ve estetik müzik kültürü temel rehber olarak kabul edildi.'
      },
      {
        itemNumber: 4,
        title: 'Türkiye Yüzyılı Maarif Modeli Müzik Programının incelenmesi',
        discussion: `MEB 2024/54 sayılı Genelgesi ve yeni Maarif Modeli Müzik Dersi Öğretim Programı tüm zümre üyelerince detaylıca tahlil edildi. Programın ezberci anlayıştan uzak, beceri temelli, erdemli ve yetkin insan yetiştirmeyi merkeze alan pedagojik mimarisi benimsendi.`,
        decision: 'Tüm sınıf seviyelerinde ders işlenişinin Türkiye Yüzyılı Maarif Modeli öğrenme çıktıları ve felsefesi doğrultusunda yürütülmesine oy birliğiyle karar verildi.'
      },
      {
        itemNumber: 5,
        title: 'Alan becerileri, kavramsal beceriler ve eğilimlerin uygulanması',
        discussion: 'Müziksel Söyleme (doğru nefes, entonasyon, koro disiplini), Müziksel Çalma (ritim ve ezgi çalgıları), Dinleme/İzleme ve Müziksel Yaratıcılık alan becerilerinin her derste dengeli biçimde harmanlanması kararlaştırıldı.',
        decision: 'Öğrencilerin salt teorik bilgi yerine çalgı çalma, ritim tutma, doğru şarkı söyleme ve müzik dinleme becerilerinin her derste pratik olarak geliştirilmesine karar verildi.'
      },
      {
        itemNumber: 6,
        title: 'Erdem-Değer-Eylem Çerçevesi ve Kök Değerlerin işlenişi',
        discussion: 'Vatanseverlik, saygı, sevgi, adalet, dürüstlük, sorumluluk ve estetik duyarlılık gibi kök değerlerin seçilen türkü, marş ve şarkılarla örtüştürülerek içselleştirilmesi gerektiği belirtildi.',
        decision: 'Her ay belirlenen kök değere uygun türkü ve şarkıların seçilerek ders başlangıcında anlam ve hikayesiyle birlikte işlenmesine karar verildi.'
      },
      {
        itemNumber: 7,
        title: 'Atatürkçülük konularının planlara aktarımı',
        discussion: 'Atatürk\'ün Türk müziğinin çağdaşlaşması hakkındaki sözleri, İstiklal Marşımızın doğru usul ve manayla seslendirilmesi hususları yıllık plana titizlikle yerleştirildi.',
        decision: '29 Ekim, 10 Kasım ve milli günlerde Atatürkçülük kazanımlarının sınıf içi dinleti ve koro sunumlarıyla pekiştirilmesine karar verildi.'
      },
      {
        itemNumber: 8,
        title: 'Yıllık ve haftalık planların hazırlanması',
        discussion: 'Maarif Modeli kazanım kodları, okul temelli planlama haftaları ve yerel sanatsal imkanlar dikkate alınarak ünitelendirilmiş yıllık planların taslağı incelendi.',
        decision: 'Yıllık ve haftalık planların Maarif Modeline uygun olarak tamamlanıp okul müdürlüğünün onayına sunulmasına karar verildi.'
      },
      {
        itemNumber: 9,
        title: 'Ders araç-gereçleri ve müzik atölyesi kullanımı',
        discussion: 'Akıllı tahtalarda interaktif nota/solfej yazılımları, EBA Müzik dijital arşivi ve atölyedeki enstrümanların (piyano, ritim aletleri vb.) derslerde aktif kullanılması kararlaştırıldı.',
        decision: 'Her ders saatinde akıllı tahta ve enstrümanlardan somut faydalanılması, enstrüman eksiği olan öğrencilere okul imkanlarının sunulması kararlaştırıldı.'
      },
      {
        itemNumber: 10,
        title: 'Süreç odaklı ölçme ve değerlendirme, rubrikler ve sınavlar',
        discussion: 'MEB yeni Ölçme ve Değerlendirme Yönetmeliği gereğince notun tek bir sınavdan değil; süreç odaklı gözlem formları, dereceli puanlama anahtarı (rubrik), ritim-ses performansı ve hazırlanan ürün dosyalarıyla verilmesi kararlaştırıldı.',
        decision: 'Dönem içinde en az 2 süreç odaklı performans görevi verilmesine, şarkı söyleme ve ritim becerilerinin standart rubrik ile puanlanmasına karar verildi.'
      },
      {
        itemNumber: 11,
        title: 'Özel eğitim ve BEP\'li öğrenciler için farklılaştırılmış öğretim',
        discussion: 'Özel yetenekli veya öğrenme güçlüğü çeken öğrencilere seviyelerine uygun basitleştirilmiş ritim kartları veya zenginleştirilmiş solo icra imkanları sunulması konuşuldu.',
        decision: 'BEP planlarının Rehberlik Servisi ile koordineli olarak güncellenmesi ve her öğrencinin bireysel ilgi ve yeteneğine göre değerlendirilmesine karar verildi.'
      },
      {
        itemNumber: 12,
        title: 'Disiplinler arası iş birliği',
        discussion: 'Görsel Sanatlar ile ortak sahne dekoru, Türkçe zümresi ile şarkı sözü tahlili ve Tarih zümresi ile marşların dönemsel bağlamının incelenmesi planlandı.',
        decision: 'Tören ve anma programlarında zümreler arası ortak çalışma grubu oluşturulmasına karar verildi.'
      },
      {
        itemNumber: 13,
        title: 'Okul korosu ve enstrüman kulüpleri',
        discussion: `${customFocus ? `Özel Odak: ${customFocus}. ` : ''}Okul Çocuk Korosu ve Keman/Orkestra topluluğunun haftada 2 ders saati düzenli prova yapması, 29 Ekim Cumhuriyet Bayramı için marş repertuvarının belirlenmesi kararlaştırıldı.`,
        decision: 'Koro ve enstrüman seçmelerinin Eylül ayının 3. haftasında tamamlanarak çalışmalara başlanmasına karar verildi.'
      },
      {
        itemNumber: 14,
        title: 'İş sağlığı ve güvenliği ile veli iş birliği',
        discussion: 'Müzik atölyesindeki elektrik kabloları, ses sistemi ve çalgı raflarının güvenliği denetlendi. Velilerle düzenli iletişim kurularak enstrüman motivasyonunun korunması vurgulandı.',
        decision: 'Atölye güvenlik kurallarına riayet edilmesine ve veli bilgilendirme mektuplarının gönderilmesine karar verildi.'
      },
      {
        itemNumber: 15,
        title: 'Dilek, temenniler ve kapanış',
        discussion: 'Başarılı, sağlıklı, sanat dolu ve huzurlu bir eğitim-öğretim yılı temennisiyle toplantı sonlandırıldı.',
        decision: 'Toplantı tutanağının imzalanarak gereği için Okul Müdürlüğüne arz edilmesine karar verildi.'
      }
    ];

    const decisions: string[] = [
      '2025-2026 Eğitim-Öğretim Yılı Müzik dersi öğretiminde Millî Eğitim Bakanlığı "Türkiye Yüzyılı Maarif Modeli" esaslarının eksiksiz uygulanmasına karar verildi.',
      'Derslerde ezbercilik yerine süreç odaklı alan becerileri (Müziksel Söyleme, Çalma, Dinleme/İzleme ve Yaratıcılık) pratik çalışmalarla hayata geçirilecektir.',
      'Erdem-Değer-Eylem Çerçevesinde vatanseverlik, adalet, saygı, estetik ve sorumluluk kök değerleri her ay seçilen türkü ve marşlarla işlenecektir.',
      'Süreç odaklı ölçme araçları (dereceli puanlama anahtarı - rubrik, gözlem formu ve performans görevleri) standart hale getirilerek kullanılacaktır.',
      'BEP\'li öğrenciler için farklılaştırılmış öğretim ve destekleme çalışmaları rehberlik servisiyle iş birliği halinde yürütülecektir.',
      'Okul Çocuk Korosu ve Çalgı Topluluğu seçmelerinin Eylül ayının 3. haftasında tamamlanmasına ve haftalık prova takviminin işletilmesine karar verildi.',
      '29 Ekim Cumhuriyet Bayramı, 10 Kasım Atatürk’ü Anma ve 24 Kasım Öğretmenler Günü tören programlarının müzik koordinasyonu zümremizce yürütülecektir.'
    ];

    return {
      id: minutesId,
      title: `${academicYear} Eğitim-Öğretim Yılı Sene Başı Müzik Zümre Toplantı Tutanağı (Maarif Modeli)`,
      term: 'Sene Başı',
      date: meetingDate,
      meetingTime,
      meetingPlace,
      meetingNo,
      academicYear,
      chairPerson: chairName,
      chairPersonBranch: chairBranch,
      chairPersonPhone: chairPerson?.phone,
      attendees: attendeesList,
      teachers: [
        { name: chairName, branch: chairBranch, phone: chairPerson?.phone, role: 'Zümre Başkanı' },
        ...teachers
      ],
      vicePrincipal: vicePrincipal.name,
      vicePrincipalTitle: vicePrincipal.title || 'Müdür Yardımcısı',
      vicePrincipalPhone: vicePrincipal.phone,
      principal: principal.name,
      principalTitle: principal.title || 'Okul Müdürü',
      principalPhone: principal.phone,
      schoolName,
      district,
      city,
      agendaItems,
      discussions,
      decisions,
      maarifModelAligned: true,
      notes: 'İşbu tutanak Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programı ve 2024/54 Sayılı MEB Genelgesi doğrultusunda tanzim edilmiştir.'
    };
  }

  // ==========================================
  // 2. İKİNCİ DÖNEM (2. DÖNEM BAŞI) ZÜMRESİ
  // ==========================================
  if (normalizedTerm === '2. Dönem') {
    const agendaItems: string[] = [
      '1. Açılış, yoklama ve zümre başkanı konuşması.',
      '2. Birinci dönem zümre kararlarının uygulama sonuçlarının ve akademik başarı durumunun analizi.',
      '3. Türkiye Yüzyılı Maarif Modeli 1. dönem alan becerileri ve kök değer kazanım düzeylerinin değerlendirilmesi.',
      '4. 1. Dönemde karşılaşılan güçlükler ve 2. dönemde alınacak telafi, pekiştirme ve zenginleştirme tedbirleri.',
      '5. 2. Dönem ünitelendirilmiş yıllık planlarının ve haftalık ders akışlarının gözden geçirilip güncellenmesi.',
      '6. MEB Ölçme ve Değerlendirme Yönetmeliği uyarınca 2. dönem süreç odaklı ölçme araçları, rubrikler ve ortak sınav takvimi.',
      '7. Özel eğitim ihtiyacı olan (BEP\'li) öğrencilerin 1. dönem gelişimlerinin incelenmesi ve 2. dönem bireysel tedbirleri.',
      '8. 2. Dönem milli bayramlar ve törenlerin planlanması (18 Mart Çanakkale Zaferi, 23 Nisan Ulusal Egemenlik ve Çocuk Bayramı, 19 Mayıs Atatürk\'ü Anma Gençlik ve Spor Bayramı).',
      '9. Okul korosu, orkestra ve enstrüman kulüplerinin 2. dönem prova takvimi ile Yıl Sonu Konseri / Bahar Şenliği hazırlıkları.',
      '10. Müzik atölyesi, enstrümanların (piyano, keman, gitar, bağlama, perküsyon) periyodik bakımı ve akort çalışmaları.',
      '11. Diğer zümre öğretmenleriyle disiplinler arası ortak projelerin sürdürülmesi.',
      '12. İş sağlığı ve güvenliği ile veli iletişim süreçleri.',
      '13. Dilek, temenniler ve kapanış.'
    ];

    const discussions: MinutesDiscussion[] = [
      {
        itemNumber: 1,
        title: 'Açılış ve yoklama',
        discussion: `Zümre Başkanı ${chairName} tarafından toplantı yeni dönemin başarı getirmesi temennisiyle açıldı. Yapılan yoklamada tüm öğretmenlerin hazır bulunduğu tespit edildi.`,
        decision: 'Toplantı gündemi oy birliğiyle kabul edilerek görüşmelere geçildi.'
      },
      {
        itemNumber: 2,
        title: '1. Dönem başarı durumu ve zümre kararlarının analizi',
        discussion: '1. Dönem genelinde müzik dersi başarı ortalamasının %97.4 seviyesinde gerçekleştiği, öğrencilerin derse katılımının ve istek düzeyinin yüksek olduğu görüldü. 1. dönem alınan kararların eksiksiz uygulandığı belirtildi.',
        decision: '1. Dönem başarısının memnuniyet verici olduğu, başarının sürdürülebilirliği için uygulama odaklı etkinliklere devam edilmesine karar verildi.'
      },
      {
        itemNumber: 3,
        title: 'Maarif Modeli alan becerileri ve kök değerlerin kazanım düzeyi',
        discussion: 'Türkiye Yüzyılı Maarif Modeli Müzik Programında yer alan ses açma, solfej, ritim eşliği ve müzik kültürü kazanımlarının %95 oranında başarıyla gerçekleştiği, öğrencilerin empati, saygı ve sorumluluk değerlerinde gözle görülür olumlu tutum sergiledikleri saptandı.',
        decision: '2. Dönemde müziksel yaratıcılık ve doğaçlama çalışmalarına ağırlık verilmesine karar verildi.'
      },
      {
        itemNumber: 4,
        title: 'Öğrenme eksiklikleri ve telafi tedbirleri',
        discussion: 'Ritim kulağında veya nota okumada geride kalan öğrenciler için ders içi akran rehberliği ve ders çıkışı 20 dakikalık destekleyici etütler yapılması kararlaştırıldı.',
        decision: 'İhtiyaç duyan öğrencilere telafi çalışmaları ve bireysel destek sunulmasına karar verildi.'
      },
      {
        itemNumber: 5,
        title: '2. Dönem yıllık ve haftalık planlarının güncellenmesi',
        discussion: 'İkinci dönemin 18 haftalık takvimi, 23 Nisan ve 19 Mayıs haftaları dikkate alınarak planların güncel takvime uyarlandığı kontrol edildi.',
        decision: '2. Dönem ders planlarının onaylanarak yürürlüğe konulmasına karar verildi.'
      },
      {
        itemNumber: 6,
        title: '2. Dönem süreç odaklı ölçme ve rubrikler',
        discussion: 'Yeni yönetmelik gereği öğrencilerin şarkı söyleme ve çalgı icra becerilerinin dereceli puanlama anahtarı (rubrik) ile objektif olarak değerlendirilmesi, sonuçların zamanında e-Okul sistemine girilmesi kararlaştırıldı.',
        decision: '2. Dönemde uygulanacak rubrik ölçekleri zümrece onaylandı.'
      },
      {
        itemNumber: 7,
        title: 'BEP\'li öğrenciler için 2. dönem tedbirleri',
        discussion: 'Kaynaştırma öğrencilerinin 1. dönem müzik dersinde yüksek motivasyon sergilediği görüldü. 2. dönemde ritim çalgıları ve vokal koro eşliğiyle katılımlarının artırılması kararlaştırıldı.',
        decision: 'BEP planlarının gelişim doğrultusunda güncellenmesine karar verildi.'
      },
      {
        itemNumber: 8,
        title: '18 Mart, 23 Nisan ve 19 Mayıs tören hazırlıkları',
        discussion: '18 Mart Çanakkale Şehitlerini Anma töreni için "Çanakkale Türküsü", 23 Nisan için iki sesli çocuk şarkıları, 19 Mayıs için Gençlik Marşı ve bando eşliğinin prova takvimi belirlendi.',
        decision: 'Tören korolarının haftada 2 gün prova yapmasına ve koro repertuvarının kesinleştirilmesine karar verildi.'
      },
      {
        itemNumber: 9,
        title: 'Okul korosu, orkestra ve Yıl Sonu Konseri',
        discussion: `${customFocus ? `Özel Odak: ${customFocus}. ` : ''}Mayıs ayı sonunda okul bahçesinde veya konferans salonunda tüm okul velilerine açık bir "Yıl Sonu Müzik Dinletisi & Korolar Şenliği" düzenlenmesi teklif edildi.`,
        decision: 'Yıl Sonu Konseri düzenlenmesine ve repertuvar çalışmalarının Şubat ayından itibaren başlatılmasına karar verildi.'
      },
      {
        itemNumber: 10,
        title: 'Müzik aletlerinin bakımı ve akort çalışmaları',
        discussion: 'Yarıyıl tatili sonrası atölyedeki piyano, keman ve gitarların telleri kontrol edildi. Bakım ve akortların tamamlandığı bildirildi.',
        decision: 'Çalgıların özenli kullanımına ve sınıf içi temizlik kurallarına titizlikle uyulmasına karar verildi.'
      },
      {
        itemNumber: 11,
        title: 'Disiplinler arası çalışmalar',
        discussion: 'Beden eğitimi zümresiyle ritmik jimnastik eşlikleri, Görsel Sanatlar ile konser afişleri tasarımı yapılması kararlaştırıldı.',
        decision: 'Görsel Sanatlar ve Bilişim zümresi ile ortak afiş ve dijital davetiye hazırlanmasına karar verildi.'
      },
      {
        itemNumber: 12,
        title: 'İş sağlığı ve güvenliği ile veli iletişimi',
        discussion: 'Kulüp çalışmalarında öğrenci giriş-çıkış güvenliği ve veli izin belgelerinin eksiksiz toplanması kararlaştırıldı.',
        decision: 'Veli izin belgelerinin dosyalanmasına ve velilere düzenli WhatsApp/SMS bilgilendirmesi yapılmasına karar verildi.'
      },
      {
        itemNumber: 13,
        title: 'Dilek, temenniler ve kapanış',
        discussion: 'Tüm zümre üyeleri 2. dönemin verimli, coşkulu ve sanatsal başarılarla dolu geçmesi temennisinde bulundu.',
        decision: 'Toplantı kararları tutanağa bağlanarak okul idaresine teslim edilmek üzere imzalandı.'
      }
    ];

    const decisions: string[] = [
      '1. Dönem genelinde elde edilen %97.4 başarı oranının 2. dönemde de korunması ve geliştirilmesine karar verildi.',
      'Türkiye Yüzyılı Maarif Modeli kapsamında 2. dönem kazanımlarının süreç odaklı ölçme araçları ve rubriklerle değerlendirilmesi kararlaştırıldı.',
      '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı ile 19 Mayıs Atatürk’ü Anma Gençlik ve Spor Bayramı koro ve orkestra repertuvarı belirlendi.',
      'Mayıs ayının son haftasında okul çapında geleneksel "Yıl Sonu Bahar Konseri & Sanat Şenliği" icra edilmesine karar verildi.',
      'BEP\'li öğrencilere yönelik destekleme ve ritim çalgısı çalışmaları rehberlik birimiyle koordineli şekilde devam edecektir.',
      'Müzik atölyesi enstrümanlarının dönemsel akort ve bakımlarının tamamlandığı teyit edildi.'
    ];

    return {
      id: minutesId,
      title: `${academicYear} Eğitim-Öğretim Yılı 2. Dönem Başı Müzik Zümre Toplantı Tutanağı (Maarif Modeli)`,
      term: '2. Dönem',
      date: meetingDate,
      meetingTime,
      meetingPlace,
      meetingNo,
      academicYear,
      chairPerson: chairName,
      chairPersonBranch: chairBranch,
      chairPersonPhone: chairPerson?.phone,
      attendees: attendeesList,
      teachers: [
        { name: chairName, branch: chairBranch, phone: chairPerson?.phone, role: 'Zümre Başkanı' },
        ...teachers
      ],
      vicePrincipal: vicePrincipal.name,
      vicePrincipalTitle: vicePrincipal.title || 'Müdür Yardımcısı',
      vicePrincipalPhone: vicePrincipal.phone,
      principal: principal.name,
      principalTitle: principal.title || 'Okul Müdürü',
      principalPhone: principal.phone,
      schoolName,
      district,
      city,
      agendaItems,
      discussions,
      decisions,
      maarifModelAligned: true,
      notes: 'İşbu 2. Dönem zümre tutanağı Türkiye Yüzyılı Maarif Modeli esasları ve MEB yönetmeliklerine uygun olarak tanzim edilmiştir.'
    };
  }

  // ==========================================
  // 3. SENE SONU (DERS YILI SONU) ZÜMRESİ
  // ==========================================
  const agendaItems: string[] = [
    '1. Açılış ve yoklama.',
    '2. 2024-2025/2025-2026 ders yılı boyunca alınan zümre kararlarının uygulanma düzeyinin değerlendirilmesi.',
    '3. Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programının yıllık hedeflerine ulaşma düzeyi ve alan becerileri (söyleme, çalma, dinleme, yaratıcılık) analizinin yapılması.',
    '4. Yıl boyunca uygulanan süreç odaklı ölçme ve değerlendirme sonuçları, başarı oranları ve başarısızlık nedenlerinin tespiti.',
    '5. Erdem-Değer-Eylem Çerçevesinde kök değerlerin öğrencilerin tutum ve davranışlarına yansıma düzeyinin değerlendirilmesi.',
    '6. Düzenlenen törenler (29 Ekim, 10 Kasım, 18 Mart, 23 Nisan, 19 Mayıs) ve Yıl Sonu Konseri etkinliklerinin sanatsal ve örgütsel değerlendirmesi.',
    '7. Özel eğitim ihtiyacı olan (BEP\'li) kaynaştırma öğrencilerinin yıllık gelişim raporlarının tetkiki.',
    '8. Ders araç-gereçleri, akıllı tahta uygulamaları, müzik odası ve çalgıların sayımı, bakımı ve yaz tatili koruma tedbirleri.',
    '9. Gelecek eğitim-öğretim yılı için ders kitabı, materyal, fiziksel mekan ve zümre planlama tekliflerinin hazırlanması.',
    '10. Öğrencilerin yaz tatili sürecinde sanatsal ve müziksel gelişimlerini sürdürebilmeleri için velilere ve öğrencilere öneriler.',
    '11. Dilek, temenniler ve toplantının kapanışı.'
  ];

  const discussions: MinutesDiscussion[] = [
    {
      itemNumber: 1,
      title: 'Açılış ve yoklama',
      discussion: `Zümre Başkanı ${chairName} tarafından toplantı ders yılının hayırlı şekilde tamamlanması tebriğiyle açıldı. Yoklamada tüm zümre üyelerinin hazır olduğu görüldü.`,
      decision: 'Toplantı gündem maddelerinin görüşülmesine geçildi.'
    },
    {
      itemNumber: 2,
      title: 'Ders yılı zümre kararlarının uygulanma düzeyi',
      discussion: 'Ders yılı başında ve 2. dönem başında alınan tüm zümre kararlarının %100 oranında hayata geçirildiği, planlanan müfredat konularının zamanında tamamlandığı belirlendi.',
      decision: 'Yıllık çalışma planı hedeflerinin eksiksiz yerine getirildiği onaylandı.'
    },
    {
      itemNumber: 3,
      title: 'Maarif Modeli alan becerileri ve hedeflerine ulaşma düzeyi',
      discussion: 'Türkiye Yüzyılı Maarif Modeli Müzik Dersi Öğretim Programı ilk kez uygulandığı bu yılda öğrencilerin müzikal algılama, ritim eşliği, koro disiplini ve ses kontrolü becerilerinde kayda değer bir olgunlaşma sağlandığı tespit edildi.',
      decision: 'Maarif Modeli pedagojisinin müzik dersi hedeflerine tam uyum sağladığı ve başarıyı artırdığı sonucuna varıldı.'
    },
    {
      itemNumber: 4,
      title: 'Yıllık başarı analizi ve ölçme değerlendirme sonuçları',
      discussion: 'Tüm kademelerde yıl sonu genel müzik dersi başarı oranının %98.8 olduğu, hiçbir öğrencinin devamsızlık veya başarısızlık sebebiyle kalmadığı saptandı. Süreç odaklı rubrik uygulamasının adil ve şeffaf bir değerlendirme ortamı sunduğu belirtildi.',
      decision: 'Süreç değerlendirme ölçeklerinin gelecek yıl da zenginleştirilerek uygulanmasına karar verildi.'
    },
    {
      itemNumber: 5,
      title: 'Kök değerler ve değerler eğitimi çıktısı',
      discussion: 'Öğrencilerin okul korosu ve orkestradaki ortak icraları sayesinde sorumluluk, iş birliği, sabır ve estetik beğeni değerlerini yüksek seviyede kazandıkları gözlendi.',
      decision: 'Müziğin değerler eğitiminde en etkili araçlardan biri olduğu kaydedildi.'
    },
    {
      itemNumber: 6,
      title: 'Törenler ve Yıl Sonu Konserinin değerlendirilmesi',
      discussion: 'Cumhuriyetin 101./102. yılı töreni, 23 Nisan Çocuk Korosu ve Mayıs ayı Yıl Sonu Konseri velilerden ve okul yönetiminden büyük beğeni topladı.',
      decision: 'Okul korosu ve enstrüman grubunun gelecek ders yılında da genişletilerek devam etmesine karar verildi.'
    },
    {
      itemNumber: 7,
      title: 'BEP\'li öğrencilerin yıllık gelişimi',
      discussion: 'Kaynaştırma öğrencilerinin ritim çalgıları ve şarkı söyleme etkinlikleriyle sınıfa entegrasyonunun tam olduğu, sosyal-duygusal becerilerinin güçlendiği raporlandı.',
      decision: 'Gelişim raporlarının rehberlik birimine teslim edilmesine karar verildi.'
    },
    {
      itemNumber: 8,
      title: 'Müzik atölyesi ve çalgıların sayımı, yaz tatili koruması',
      discussion: 'Atölyedeki piyano, orff çalgıları, ses sistemi ve mikrofonlar sayıldı. Çalgıların nem ve tozdan etkilenmemesi için kılıflarına kaldırılması, piyano kapağının kilitlenmesi kararlaştırıldı.',
      decision: 'Müzik odasının yaz tatili koruma tutanağının hazırlanıp okul idaresine teslim edilmesine karar verildi.'
    },
    {
      itemNumber: 9,
      title: 'Gelecek yıl için öneri ve ihtiyaçlar',
      discussion: `${customFocus ? `Özel Odak: ${customFocus}. ` : ''}Gelecek ders yılı için müzik odasına 2 adet dijital piyano, 1 takım ritim çubuğu takviyesi yapılması ve ses yalıtımının iyileştirilmesi önerildi.`,
      decision: 'İhtiyaç listesinin resmi yazı ile Okul Müdürlüğüne arz edilmesine karar verildi.'
    },
    {
      itemNumber: 10,
      title: 'Yaz tatili için öğrenci ve veli tavsiyeleri',
      discussion: 'Öğrencilerin yaz tatilinde nitelikli müzik dinlemeleri, enstrüman çalanların günde en az 15 dakika pratik yapmaları ve belediye/kültür merkezlerinin ücretsiz müzik atölyelerine katılmaları tavsiye edildi.',
      decision: 'Yaz tatili sanat bülteninin veli gruplarında paylaşılmasına karar verildi.'
    },
    {
      itemNumber: 11,
      title: 'Dilek, temenniler ve kapanış',
      discussion: 'Tüm öğretmenlere özverili çalışmalarından ötürü teşekkür edilerek mutlu ve dinlendirici bir yaz tatili temenni edildi.',
      decision: 'İşbu sene sonu zümre toplantı tutanağı imzalanarak okul müdürlüğüne onay için sunuldu.'
    }
  ];

  const decisions: string[] = [
    '2024-2025 / 2025-2026 eğitim-öğretim yılı Müzik zümre kararlarının ve Türkiye Yüzyılı Maarif Modeli müfredat hedeflerinin %100 başarıyla tamamlandığı teyit edildi.',
    'Yıl sonu müzik dersi başarı ortalamasının %98.8 olduğu tespit edildi; süreç odaklı rubrik ve performans değerlendirmelerinin verimliliği onaylandı.',
    'Okul korosu ve çalgı topluluğunun sergilediği başarılı sahne performansları için öğrenci ve öğretmenler takdir edildi.',
    'Müzik atölyesi enstrümanlarının sayım ve bakımları tamamlanarak yaz tatili koruma tedbirleri alındı.',
    'Gelecek yıl için enstrüman ve atölye ihtiyaç listesi okul idaresine sunulmak üzere kararlaştırıldı.',
    'Öğrencilere yaz tatili sürecinde sanatsal pratiklerini sürdürmeleri yönünde tavsiyelerde bulunuldu.'
  ];

  return {
    id: minutesId,
    title: `${academicYear} Eğitim-Öğretim Yılı Sene Sonu (Ders Yılı Sonu) Müzik Zümre Toplantı Tutanağı (Maarif Modeli)`,
    term: 'Sene Sonu',
    date: meetingDate,
    meetingTime,
    meetingPlace,
    meetingNo,
    academicYear,
    chairPerson: chairName,
    chairPersonBranch: chairBranch,
    chairPersonPhone: chairPerson?.phone,
    attendees: attendeesList,
    teachers: [
      { name: chairName, branch: chairBranch, phone: chairPerson?.phone, role: 'Zümre Başkanı' },
      ...teachers
    ],
    vicePrincipal: vicePrincipal.name,
    vicePrincipalTitle: vicePrincipal.title || 'Müdür Yardımcısı',
    vicePrincipalPhone: vicePrincipal.phone,
    principal: principal.name,
    principalTitle: principal.title || 'Okul Müdürü',
    principalPhone: principal.phone,
    schoolName,
    district,
    city,
    agendaItems,
    discussions,
    decisions,
    maarifModelAligned: true,
    notes: 'İşbu sene sonu tutanağı Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programı ve MEB mevzuatına uygun olarak tanzim edilmiştir.'
  };
}
