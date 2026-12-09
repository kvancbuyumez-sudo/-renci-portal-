import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
});

/**
 * Turkish Academic Year Weekly Calendar Helper
 * Calculates approximate dates, term, and notable weeks/events
 */
function getWeekMeta(academicYear: string, weekNumber: number) {
  // Typical school year starts 2nd Monday of September
  const [startYear] = academicYear.split('-').map(Number);
  const baseYear = startYear || new Date().getFullYear();

  // Semester 1: Weeks 1 to 18 (Sep to Jan)
  // Semester 2: Weeks 19 to 36/38 (Feb to June)
  const term = weekNumber <= 18 ? '1. Dönem' : '2. Dönem';

  let notableEvent = '';
  if (weekNumber === 1) notableEvent = 'İlköğretim Haftası & Okula Uyum';
  else if (weekNumber === 7 || weekNumber === 8) notableEvent = '29 Ekim Cumhuriyet Bayramı';
  else if (weekNumber === 9 || weekNumber === 10) notableEvent = '10 Kasım Atatürk’ü Anma Günü & Atatürk Haftası';
  else if (weekNumber === 11 || weekNumber === 12) notableEvent = '24 Kasım Öğretmenler Günü';
  else if (weekNumber === 18) notableEvent = '1. Dönem Sonu & Karne Haftası';
  else if (weekNumber === 19) notableEvent = '2. Dönem Başlangıcı';
  else if (weekNumber === 23 || weekNumber === 24) notableEvent = '18 Mart Çanakkale Zaferi ve Şehitleri Anma';
  else if (weekNumber === 27 || weekNumber === 28) notableEvent = '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı';
  else if (weekNumber === 32 || weekNumber === 33) notableEvent = '19 Mayıs Atatürk’ü Anma, Gençlik ve Spor Bayramı';
  else if (weekNumber >= 36) notableEvent = 'Yıl Sonu Konser & Değerlendirme Haftası';

  return { term, notableEvent, baseYear };
}

// API endpoint to generate weekly, daily, and annual lesson plans with MEB curriculum knowledge
app.post('/api/gemini/lesson-plans/generate', async (req, res) => {
  try {
    const {
      academicYear = '2025-2026',
      weekNumber = 1,
      grade = '5. Sınıf',
      term = '1. Dönem',
      focus = '',
      includeSearch = false
    } = req.body;

    const parsedWeek = Math.max(1, Math.min(38, Number(weekNumber) || 1));
    const meta = getWeekMeta(academicYear, parsedWeek);

    const prompt = `
Sen Türkiye Cumhuriyeti Millî Eğitim Bakanlığı (MEB) Müzik Dersi Öğretim Programı konusunda uzman, tecrübeli bir müzik öğretmenisin.
Öğretmen için ${academicYear} Eğitim-Öğretim Yılı, ${grade} seviyesi ve ${parsedWeek}. Hafta (${meta.term}${meta.notableEvent ? ` - ${meta.notableEvent}` : ''}) için eksiksiz, pedagojik ve MEB müfredatına tam uyumlu bir ders planı paketi hazırla.

${focus ? `Öğretmenin Özel Talebi / Vurgusu: "${focus}"` : ''}

ÖNEMLİ KURALLAR:
1. MEB Müzik Dersi Öğretim Programındaki resmi 4 öğrenme alanından uygun olanı seç:
   - "Dinleme ve Söyleme"
   - "Müziksel Algı ve Bilgilenme"
   - "Müziksel Yaratıcılık"
   - "Müzik Kültürü"
2. Hafta ${parsedWeek} için MEB müfredatındaki gerçek kazanım kodlarını ve ifadelerini kullan (örneğin: "MÜ.5.A.1", "MÜ.6.B.2" vb.).
3. Seviyeye (${grade}) uygun, okulda öğretilen gerçek şarkı, marş, türkü ve tekerlemeleri belirt (Örn: İstiklal Marşı, Atatürk şarkıları, Gençlik Marşı, Çanakkale Türküsü, Ilgaz, Kırmızı Balık, Samanyolu, vb.).
4. Kullanılacak çalgıları belirt (Orff çalgıları, blokflüt, melodika, piyano, ritm çubukları, tef, üçgen zil vb.).
5. Tek seferde tam 3 tür plan çıktısı üret:
   a) HAFTALIK PLAN (type: "haftalik"): Haftanın genel ünite, konu, kazanım, araç-gereç ve değerlendirmesini içerir.
   b) GÜNLÜK DERS AKIŞI (type: "gunluk"): 40 dakikalık tek ders saatinin dakika dakika aşamalı akışı:
      - 0-5 dk: Giriş, Isınma & Selamlama Şarkısı
      - 5-10 dk: Dikkat Çekme, Ses & Nefes Egzersizi
      - 10-20 dk: Yeni Konu Anlatımı, Porte/Ritm veya Şarkı/Eser Tanıtımı
      - 20-35 dk: Sınıf İçi Müziksel Uygulama, Çalgı & Beden Perküsyonu Çalışması
      - 35-40 dk: Ölçme-Değerlendirme, Özet & Kapanış
   c) YILLIK PLAN MADDESİ (type: "yillik"): MEB yıllık ünitelendirilmiş ders planı çizelgesindeki resmi satır formatı.

Yanıtı AŞAĞIDAKİ GEÇERLİ JSON formatında döndür (başka hiçbir metin veya markdown bloğu yazma, sadece saf JSON):
{
  "academicYear": "${academicYear}",
  "weekNumber": ${parsedWeek},
  "grade": "${grade}",
  "term": "${meta.term}",
  "unitName": "MEB Ünite Adı ve Öğrenme Alanı",
  "themeOrTopic": "Haftanın Konusu",
  "notableDayOrWeek": "${meta.notableEvent || 'Standart Müfredat Haftası'}",
  "learningOutcomes": ["Kazanım 1", "Kazanım 2", "Kazanım 3"],
  "songsAndPieces": ["Şarkı 1", "Şarkı 2"],
  "instrumentsUsed": ["Çalgı 1", "Çalgı 2", "Çalgı 3"],
  "materialsAndTech": ["Akıllı Tahta", "PowerPoint Sunumu", "Dinleme Kayıtları", "Ritm Kartları"],
  "assessmentMethod": "Ders içi gözlem, ritm tekrarı ve performans değerlendirme ölçeği",
  "weeklyPlan": {
    "title": "${grade} - ${parsedWeek}. Hafta Müzik Dersi Haftalık Planı",
    "grade": "${grade}",
    "weekNumber": ${parsedWeek},
    "unitName": "Ünite Adı",
    "learningOutcomes": ["Kazanım detayları"],
    "activities": [
      "1. Etkinlik: Giriş ve ses açma",
      "2. Etkinlik: Şarkı öğretimi ve solfej",
      "3. Etkinlik: Ritm eşlik çalışması"
    ],
    "songsAndPieces": ["Şarkılar"],
    "instrumentsUsed": ["Kullanılan çalgılar"],
    "materialsAndTech": ["Araç gereçler"],
    "assessmentMethod": "Ölçme değerlendirme yöntemi",
    "notes": "Öğretmen haftalık uygulama notu"
  },
  "dailyFlow": {
    "title": "${grade} - ${parsedWeek}. Hafta 40 Dk Günlük Ders Akışı",
    "grade": "${grade}",
    "weekNumber": ${parsedWeek},
    "unitName": "Ders Akışı ve Uygulama",
    "learningOutcomes": ["Dersin hedefleri"],
    "activities": [
      "00-05 Dk: Giriş, yoklama ve ses ısınma alıştırmaları",
      "05-10 Dk: Nefes tekniği ve dikkat çekme melodisi",
      "10-20 Dk: Konu işlenişi ve şarkının söz/melodi tahlili",
      "20-35 Dk: Birlikte söyleme, çalgı eşliği ve ritm kalıbı tekrarı",
      "35-40 Dk: Bireysel/grup sunumu, geri bildirim ve kapanış"
    ],
    "songsAndPieces": ["Ders akışında kullanılan eserler"],
    "instrumentsUsed": ["Ders esnasındaki çalgılar"],
    "materialsAndTech": ["Materyaller"],
    "assessmentMethod": "Ders sonu hızlı soru-cevap ve ritm eşlik kontrolü",
    "notes": "Zaman yönetimi ve öğrenci katılımı notları"
  },
  "annualPlanEntry": {
    "title": "${grade} - Yıllık Müfredat Planı ${parsedWeek}. Hafta Satırı",
    "grade": "${grade}",
    "weekNumber": ${parsedWeek},
    "unitName": "Yıllık Plan Ünitesi",
    "learningOutcomes": ["Yıllık plandaki kazanım maddeleri"],
    "activities": ["Yıllık plan etkinlikleri"],
    "songsAndPieces": ["Müfredat şarkı ve ezgileri"],
    "instrumentsUsed": ["Çalgı takımı"],
    "materialsAndTech": ["Müfredat araç-gereçleri"],
    "assessmentMethod": "Yıllık değerlendirme ölçeği",
    "notes": "MEB Müfredatı ile tam uyumludur."
  }
}
`;

    let generatedText = '';

    // First attempt: gemini-3.1-flash-lite (fast, within quota)
    try {
      const result = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7
        }
      });
      generatedText = result.text || '';
    } catch (modelErr: any) {
      console.warn('gemini-3.1-flash-lite failed, trying gemini-flash-latest:', modelErr.message);
      // Fallback model
      const fallbackResult = await ai.models.generateContent({
        model: 'gemini-flash-latest',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7
        }
      });
      generatedText = fallbackResult.text || '';
    }

    // Clean JSON if needed
    let cleanJson = generatedText.trim();
    if (cleanJson.startsWith('```json')) {
      cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    const planPackage = JSON.parse(cleanJson);
    return res.json({
      success: true,
      data: planPackage
    });
  } catch (error: any) {
    console.error('Plan generation error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Ders planı oluşturulurken bir hata oluştu.'
    });
  }
});

// API endpoint to generate Türkiye Yüzyılı Maarif Modeli Zümre Toplantı Tutanağı with Gemini AI
app.post('/api/gemini/zumre-tutanak/generate', async (req, res) => {
  try {
    const {
      term = 'Sene Başı',
      academicYear = '2025-2026',
      schoolName = 'Atatürk Ortaokulu',
      district = 'Çankaya',
      city = 'Ankara',
      chairPerson = { name: 'Müzik Zümre Başkanı', branch: 'Müzik Öğretmeni' },
      teachers = [],
      vicePrincipal = { name: 'Müdür Yardımcısı', title: 'Müdür Yardımcısı' },
      principal = { name: 'Okul Müdürü', title: 'Okul Müdürü' },
      meetingPlace = 'Müzik Atölyesi',
      meetingTime = '14:30',
      meetingDate = new Date().toISOString().split('T')[0],
      meetingNo = '1',
      customFocus = ''
    } = req.body;

    const teacherNames = Array.isArray(teachers)
      ? teachers.map((t: any) => `${t.name} (${t.branch || 'Müzik'}${t.role ? ` - ${t.role}` : ''})`).join(', ')
      : '';

    const prompt = `
Sen T.C. Millî Eğitim Bakanlığı (MEB) Maarif Müfettişi ve Müzik Dersi Zümre Başkanlığı alanında en üst düzey uzman bir eğitimcisin.
Aşağıda bilgileri verilen okul için resmi, mevzuata %100 uygun, eksiksiz bir "TÜRKİYE YÜZYILI MAARİF MODELİ MÜZİK DERSİ ZÜMRE TOPLANTI TUTANAĞI" oluşturacaksın.

BİLGİLER:
- Toplantı Dönemi: ${term} (Örn: Sene Başı / 1. Dönem Başı, 2. Dönem / 2. Dönem Başı, veya Sene Sonu)
- Eğitim-Öğretim Yılı: ${academicYear}
- Okul Adı: ${schoolName} (${district} / ${city})
- Toplantı No: ${meetingNo}
- Toplantı Tarihi ve Saati: ${meetingDate} - ${meetingTime}
- Toplantı Yeri: ${meetingPlace}
- Zümre Başkanı: ${chairPerson.name} (${chairPerson.branch || 'Müzik Öğretmeni'})
- Zümre Öğretmenleri: ${teacherNames || 'Müzik Dersi Öğretmenleri'}
- İlgili Müdür Yardımcısı: ${vicePrincipal.name} (${vicePrincipal.title || 'Müdür Yardımcısı'})
- Okul Müdürü: ${principal.name} (${principal.title || 'Okul Müdürü'})
${customFocus ? `- Öğretmenlerin Özel Talebi / Odak Konuları: "${customFocus}"` : ''}

ZORUNLU MEVZUAT VE TÜRKİYE YÜZYILI MAARİF MODELİ ŞARTLARI:
1. Millî Eğitim Bakanlığı'nın 2024/54 Sayılı Genelgesi'ni ve yenilenen Türkiye Yüzyılı Maarif Modeli Müzik Dersi Öğretim Programı'nı temel al.
2. Türkiye Yüzyılı Maarif Modeli'nin 4 temel bileşenini açıkça işle:
   a) ALAN BECERİLERİ: Müziksel Söyleme, Müziksel Çalma, Dinleme/İzleme, Müziksel Algılama ve Yaratıcılık/Doğaçlama.
   b) KAVRAMSAL BECERİLER VE EĞİLİMLER: Müziksel analiz, estetik algı, eleştirel dinleme, sosyal-duygusal beceriler.
   c) ERDEM-DEĞER-EYLEM ÇERÇEVESİ VE KÖK DEĞERLER: Adalet, Dostluk, Dürüstlük, Öz Denetim, Sabır, Saygı, Sevgi, Sorumluluk, Vatanseverlik, Yardımseverlik.
   d) SÜREÇ ODAKLI ÖLÇME VE DEĞERLENDİRME: Yeni MEB Ölçme ve Değerlendirme Yönetmeliği gereği geleneksel çoktan seçmeli ezber yerine dereceli puanlama anahtarı (rubrik), performans görevleri, gözlem formları, ürün dosyası ve ortak yazılı sınavlar.
3. Seçilen döneme (${term}) uygun resmi gündem maddeleri üret (10-14 madde):
   - Sene Başı ise: Program felsefesi, yıllık/haftalık planlar, kök değerlerin aktarımı, ölçme rubrikleri, BEP'li öğrenciler, koro ve müzik kulüpleri, 29 Ekim, 10 Kasım, 24 Kasım planlaması.
   - 2. Dönem ise: 1. Dönem başarı durumunun ve kazanımlarının analizi, telafi ve zenginleştirme tedbirleri, 2. dönem rubrikleri, 18 Mart, 23 Nisan, 19 Mayıs kutlamaları, Yıl Sonu Konseri planlaması.
   - Sene Sonu ise: 1 yıllık Maarif Modeli hedeflerinin gerçekleşme oranı, sınıf bazında başarı yüzdeleri (%97+), yapılan konser ve törenlerin analizi, çalgıların sayımı ve yaz tatili koruma tedbirleri, gelecek yıl için ihtiyaç ve teklifler.
4. Her bir gündem maddesi için:
   - "title": Maddenin adı
   - "discussion": Zümre öğretmenlerinin konuşmalarını, tartışmalarını ve açıklamalarını içeren zengin, resmi bürokrasi Türkçesiyle paragraf.
   - "decision": Alınan resmi, net ve bağlayıcı karar.
5. "decisions": Zümrenin aldığı ana kararların numaralı listesi (en az 6-8 madde).

Yanıtı AŞAĞIDAKİ GEÇERLİ JSON formatında döndür (başka hiçbir metin veya markdown bloğu yazma, sadece saf JSON):
{
  "title": "${academicYear} Eğitim-Öğretim Yılı ${term} Müzik Zümre Toplantı Tutanağı (Maarif Modeli)",
  "term": "${term}",
  "academicYear": "${academicYear}",
  "schoolName": "${schoolName}",
  "district": "${district}",
  "city": "${city}",
  "meetingNo": "${meetingNo}",
  "meetingDate": "${meetingDate}",
  "meetingTime": "${meetingTime}",
  "meetingPlace": "${meetingPlace}",
  "chairPerson": "${chairPerson.name}",
  "chairPersonBranch": "${chairPerson.branch || 'Müzik Öğretmeni'}",
  "vicePrincipal": "${vicePrincipal.name}",
  "vicePrincipalTitle": "${vicePrincipal.title || 'Müdür Yardımcısı'}",
  "principal": "${principal.name}",
  "principalTitle": "${principal.title || 'Okul Müdürü'}",
  "agendaItems": [
    "1. Açılış ve yoklama...",
    "2. ..."
  ],
  "discussions": [
    {
      "itemNumber": 1,
      "title": "Açılış ve yoklama",
      "discussion": "...",
      "decision": "..."
    }
  ],
  "decisions": [
    "1. Karar...",
    "2. Karar..."
  ],
  "maarifModelAligned": true,
  "notes": "İşbu tutanak Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programı ve 2024/54 Sayılı MEB Genelgesi doğrultusunda tanzim edilmiştir."
}
`;

    let generatedText = '';

    // First attempt: gemini-3.8-flash (standard text task model)
    try {
      const result = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7
        }
      });
      generatedText = result.text || '';
    } catch (modelErr: any) {
      console.warn('gemini-3.8-flash failed, trying gemini-flash-latest:', modelErr.message);
      try {
        const fallbackResult = await ai.models.generateContent({
          model: 'gemini-flash-latest',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.7
          }
        });
        generatedText = fallbackResult.text || '';
      } catch (fErr: any) {
        console.warn('gemini-flash-latest failed, trying gemini-3.1-flash-lite:', fErr.message);
        const liteResult = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.7
          }
        });
        generatedText = liteResult.text || '';
      }
    }

    // Clean JSON if needed
    let cleanJson = generatedText.trim();
    if (cleanJson.startsWith('```json')) {
      cleanJson = cleanJson.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    const minutesData = JSON.parse(cleanJson);
    return res.json({
      success: true,
      data: minutesData
    });
  } catch (error: any) {
    console.error('Zümre generation error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Zümre tutanağı oluşturulurken bir hata oluştu.'
    });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  // Direct APK file download routes
  const handleApkDownload = (_req: express.Request, res: express.Response) => {
    const possiblePaths = [
      path.resolve(process.cwd(), 'public', 'Armoni_Muzik_Portali.apk'),
      path.resolve(process.cwd(), 'dist', 'Armoni_Muzik_Portali.apk'),
      path.resolve(process.cwd(), 'Armoni_Muzik_Portali.apk')
    ];
    const foundPath = possiblePaths.find((p) => fs.existsSync(p));
    if (foundPath) {
      const stats = fs.statSync(foundPath);
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="Armoni_Muzik_Portali.apk"');
      res.setHeader('Content-Length', stats.size);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Accept-Ranges', 'bytes');
      return res.sendFile(foundPath);
    }
    return res.status(404).send('APK dosyası bulunamadı.');
  };

  app.get('/Armoni_Muzik_Portali.apk', handleApkDownload);
  app.get('/download-apk', handleApkDownload);
  app.get('/app-release.apk', handleApkDownload);

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve('dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
