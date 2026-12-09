import React, { useState } from 'react';
import { DepartmentMinutes, MinutesTeacher } from '../types';
import { generateMaarifZumreData } from '../utils/maarifZumreTemplates';
import { getActiveSchoolName } from '../utils/storage';
import {
  Sparkles,
  X,
  FileText,
  Users,
  Building,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Phone,
  Clock,
  MapPin,
  Award,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  Send,
  Printer
} from 'lucide-react';

interface AiZumreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveMinutes: (minutes: DepartmentMinutes) => void;
  onOpenPrint?: (minutes: DepartmentMinutes) => void;
  onShowNotification?: (msg: string) => void;
}

export const AiZumreModal: React.FC<AiZumreModalProps> = ({
  isOpen,
  onClose,
  onSaveMinutes,
  onOpenPrint,
  onShowNotification
}) => {
  // Term selection
  const [selectedTerm, setSelectedTerm] = useState<'Sene Başı' | '2. Dönem' | 'Sene Sonu'>('Sene Başı');
  const [academicYear, setAcademicYear] = useState('2025-2026');
  const [schoolName, setSchoolName] = useState(() => getActiveSchoolName() || 'Atatürk Ortaokulu');
  const [district, setDistrict] = useState('Çankaya');
  const [city, setCity] = useState('Ankara');
  const [meetingNo, setMeetingNo] = useState('1');
  const [meetingDate, setMeetingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [meetingTime, setMeetingTime] = useState('14:30');
  const [meetingPlace, setMeetingPlace] = useState('Müzik Atölyesi / Zümre Odası');

  // Leadership & Teachers
  const [chairPerson, setChairPerson] = useState({
    name: 'Selin Aydın',
    branch: 'Müzik Öğretmeni',
    phone: '0532 100 20 30'
  });

  const [teachers, setTeachers] = useState<MinutesTeacher[]>([
    {
      name: 'Emre Yılmaz',
      branch: 'Müzik Öğretmeni (Koro & Orkestra)',
      phone: '0542 300 40 50',
      role: 'Zümre Üyesi'
    },
    {
      name: 'Burcu Kaya',
      branch: 'Müzik / Piyano Eğitmeni',
      phone: '0555 400 50 60',
      role: 'Yazman'
    }
  ]);

  const [vicePrincipal, setVicePrincipal] = useState({
    name: 'Ahmet Demir',
    title: 'Müdür Yardımcısı',
    phone: '0505 500 60 70'
  });

  const [principal, setPrincipal] = useState({
    name: 'Mehmet Özkan',
    title: 'Okul Müdürü',
    phone: '0505 800 90 00'
  });

  // Focus topics
  const [selectedFocusTags, setSelectedFocusTags] = useState<string[]>([
    'Okul Korosu & Bando',
    'Süreç Odaklı Rubrikler',
    'Türkiye Yüzyılı Kök Değerleri'
  ]);
  const [customFocusText, setCustomFocusText] = useState('');

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedMinutes, setGeneratedMinutes] = useState<DepartmentMinutes | null>(null);

  if (!isOpen) return null;

  const quickTags = [
    'Okul Korosu & Bando',
    'Süreç Odaklı Rubrikler',
    'Ortak Yazılı Sınavlar',
    'Türkiye Yüzyılı Kök Değerleri',
    'BEP & Kaynaştırma Tedbirleri',
    'Akıllı Tahta & EBA Müzik',
    '23 Nisan & 19 Mayıs Törenleri',
    'Yıl Sonu Bahar Konseri',
    'Çalgı Bakımı ve Atölye Düzeni'
  ];

  const handleToggleTag = (tag: string) => {
    if (selectedFocusTags.includes(tag)) {
      setSelectedFocusTags(selectedFocusTags.filter((t) => t !== tag));
    } else {
      setSelectedFocusTags([...selectedFocusTags, tag]);
    }
  };

  const handleAddTeacher = () => {
    setTeachers([
      ...teachers,
      {
        name: '',
        branch: 'Müzik Öğretmeni',
        phone: '',
        role: 'Zümre Üyesi'
      }
    ]);
  };

  const handleRemoveTeacher = (index: number) => {
    setTeachers(teachers.filter((_, i) => i !== index));
  };

  const handleTeacherChange = (index: number, field: keyof MinutesTeacher, val: string) => {
    const updated = [...teachers];
    updated[index] = { ...updated[index], [field]: val };
    setTeachers(updated);
  };

  // Generation handler
  const handleGenerateMinutes = async () => {
    setIsGenerating(true);
    setGeneratedMinutes(null);

    const fullCustomFocus = [
      ...selectedFocusTags,
      customFocusText.trim()
    ]
      .filter(Boolean)
      .join(', ');

    const payload = {
      term: selectedTerm,
      academicYear,
      schoolName,
      district,
      city,
      chairPerson,
      teachers: teachers.filter((t) => t.name.trim().length > 0),
      vicePrincipal,
      principal,
      meetingPlace,
      meetingTime,
      meetingDate,
      meetingNo,
      customFocus: fullCustomFocus
    };

    try {
      // Call server Gemini endpoint
      const res = await fetch('/api/gemini/zumre-tutanak/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`HTTP Error: ${res.status}`);
      }

      const resData = await res.json();
      if (resData.success && resData.data) {
        const result: DepartmentMinutes = {
          id: `min-ai-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          title: resData.data.title || `${academicYear} ${selectedTerm} Müzik Zümre Toplantı Tutanağı (Maarif Modeli)`,
          term: selectedTerm,
          date: meetingDate,
          meetingTime,
          meetingPlace,
          meetingNo,
          academicYear,
          chairPerson: chairPerson.name,
          chairPersonBranch: chairPerson.branch,
          chairPersonPhone: chairPerson.phone,
          attendees: [
            `${chairPerson.name} (${chairPerson.branch})`,
            ...teachers.filter((t) => t.name.trim()).map((t) => `${t.name} (${t.branch})`)
          ],
          teachers: [
            { name: chairPerson.name, branch: chairPerson.branch, phone: chairPerson.phone, role: 'Zümre Başkanı' },
            ...teachers.filter((t) => t.name.trim())
          ],
          vicePrincipal: vicePrincipal.name,
          vicePrincipalTitle: vicePrincipal.title || 'Müdür Yardımcısı',
          vicePrincipalPhone: vicePrincipal.phone,
          principal: principal.name,
          principalTitle: principal.title || 'Okul Müdürü',
          principalPhone: principal.phone,
          agendaItems: resData.data.agendaItems || [],
          discussions: resData.data.discussions || [],
          decisions: resData.data.decisions || [],
          schoolName,
          district,
          city,
          maarifModelAligned: true,
          notes: resData.data.notes || 'Türkiye Yüzyılı Maarif Modeli kapsamında hazırlanmıştır.'
        };

        setGeneratedMinutes(result);
        onShowNotification?.('Yapay zeka zümre tutanağını başarıyla oluşturdu!');
      } else {
        throw new Error(resData.error || 'Yapay zeka yanıt veremedi');
      }
    } catch (err: any) {
      console.warn('Backend Gemini API fallback triggering:', err.message);
      // Fallback directly to authentic Maarif Modeli template generator
      const fallbackMinutes = generateMaarifZumreData(payload);
      setGeneratedMinutes(fallbackMinutes);
      onShowNotification?.('Maarif Modeli Zümre Tutanağı başarıyla oluşturuldu.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAndClose = () => {
    if (generatedMinutes) {
      onSaveMinutes(generatedMinutes);
      onShowNotification?.('Zümre tutanağı portala kaydedildi.');
      onClose();
    }
  };

  const handlePrintGenerated = () => {
    if (generatedMinutes) {
      onSaveMinutes(generatedMinutes);
      onClose();
      if (onOpenPrint) {
        onOpenPrint(generatedMinutes);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        {/* HEADER */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black tracking-tight">
                  Yapay Zeka Maarif Modeli Zümre Oluşturucu
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 uppercase tracking-wider">
                  2024/54 MEB Genelgesi
                </span>
              </div>
              <p className="text-xs text-blue-200/80 mt-0.5">
                Sene başı, 2. dönem ve sene sonu resmi MEB formatında zümre tutanağı oluşturun
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
          {/* STEP 1: TOPLANTI DÖNEMİ SEÇİMİ */}
          <div className="space-y-2.5">
            <label className="block text-xs font-black text-slate-900 uppercase tracking-wider">
              1. Toplantı Dönemini Seçin *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Sene Başı */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTerm('Sene Başı');
                  setMeetingNo('1');
                }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  selectedTerm === 'Sene Başı'
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-2 ring-blue-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-blue-600 text-white">
                    1. DÖNEM BAŞI
                  </span>
                  {selectedTerm === 'Sene Başı' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  )}
                </div>
                <h4 className="font-black text-slate-900 text-sm">Sene Başı Zümresi</h4>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                  Yıllık planlar, Maarif Modeli beceri örgüsü, kök değerler, rubrikler, BEP ve tören hazırlıkları.
                </p>
              </button>

              {/* 2. Dönem */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTerm('2. Dönem');
                  setMeetingNo('2');
                }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  selectedTerm === '2. Dönem'
                    ? 'border-indigo-600 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-indigo-600 text-white">
                    2. DÖNEM BAŞI
                  </span>
                  {selectedTerm === '2. Dönem' && (
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  )}
                </div>
                <h4 className="font-black text-slate-900 text-sm">İkinci Dönem Zümresi</h4>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                  1. Dönem başarı analizi, telafi tedbirleri, 23 Nisan, 19 Mayıs ve Yıl Sonu Konseri planlaması.
                </p>
              </button>

              {/* Sene Sonu */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTerm('Sene Sonu');
                  setMeetingNo('3');
                }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  selectedTerm === 'Sene Sonu'
                    ? 'border-emerald-600 bg-emerald-50/70 shadow-sm ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-emerald-600 text-white">
                    DERS YILI SONU
                  </span>
                  {selectedTerm === 'Sene Sonu' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  )}
                </div>
                <h4 className="font-black text-slate-900 text-sm">Sene Sonu Zümresi</h4>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                  Yıllık Maarif Modeli başarı yüzdeleri, çalgıların sayımı/bakımı ve gelecek yıl önerileri.
                </p>
              </button>
            </div>
          </div>

          {/* STEP 2: OKUL VE TOPLANTI DETAYLARI */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <span className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Building className="w-4 h-4 text-blue-600" />
              <span>Okul ve Toplantı Bilgileri</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Okul Adı *</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Örn: Atatürk Ortaokulu"
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Öğretim Yılı</label>
                <input
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2025-2026"
                  className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">İlçe / İl</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="İlçe"
                    className="w-1/2 px-3 py-2 bg-white rounded-xl border border-slate-200"
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="İl"
                    className="w-1/2 px-3 py-2 bg-white rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Tarih & Saat</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-2/3 px-3 py-2 bg-white rounded-xl border border-slate-200"
                  />
                  <input
                    type="text"
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    placeholder="14:30"
                    className="w-1/3 px-2 py-2 bg-white rounded-xl border border-slate-200 text-center font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Toplantı Yeri & No</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={meetingPlace}
                    onChange={(e) => setMeetingPlace(e.target.value)}
                    placeholder="Müzik Atölyesi"
                    className="flex-1 px-3 py-2 bg-white rounded-xl border border-slate-200"
                  />
                  <input
                    type="text"
                    value={meetingNo}
                    onChange={(e) => setMeetingNo(e.target.value)}
                    placeholder="No: 1"
                    className="w-16 px-2 py-2 bg-white rounded-xl border border-slate-200 text-center font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3: ZÜMRE ÖĞRETMENLERİ, MÜDÜR YARDIMCISI VE OKUL MÜDÜRÜ GİRİŞİ */}
          <div className="space-y-4">
            <span className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Zümre Kadrosu ve İdareci Bilgileri</span>
            </span>

            {/* Zümre Başkanı */}
            <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-blue-950 text-xs flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-blue-600" /> Zümre Başkanı
                </span>
                <span className="text-[10px] text-blue-700 font-bold bg-blue-100 px-2 py-0.5 rounded-md">
                  Toplantı Başkanı
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Adı Soyadı *</label>
                  <input
                    type="text"
                    value={chairPerson.name}
                    onChange={(e) => setChairPerson({ ...chairPerson, name: e.target.value })}
                    placeholder="Adı Soyadı"
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Branşı</label>
                  <input
                    type="text"
                    value={chairPerson.branch}
                    onChange={(e) => setChairPerson({ ...chairPerson, branch: e.target.value })}
                    placeholder="Müzik Öğretmeni"
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Telefon (WhatsApp)</label>
                  <input
                    type="tel"
                    value={chairPerson.phone}
                    onChange={(e) => setChairPerson({ ...chairPerson, phone: e.target.value })}
                    placeholder="0532 000 00 00"
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200"
                  />
                </div>
              </div>
            </div>

            {/* Katılan Zümre Öğretmenleri */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs">
                  Zümre Öğretmenleri / Üyeler ({teachers.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddTeacher}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Öğretmen Ekle
                </button>
              </div>

              {teachers.map((teacher, index) => (
                <div
                  key={index}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                      {index + 1}. Öğretmen Adı Soyadı
                    </label>
                    <input
                      type="text"
                      value={teacher.name}
                      onChange={(e) => handleTeacherChange(index, 'name', e.target.value)}
                      placeholder="Örn: Ayşe Demir"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200 font-bold text-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Branşı</label>
                    <input
                      type="text"
                      value={teacher.branch}
                      onChange={(e) => handleTeacherChange(index, 'branch', e.target.value)}
                      placeholder="Müzik Öğretmeni"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Telefon (WhatsApp)</label>
                    <input
                      type="tel"
                      value={teacher.phone || ''}
                      onChange={(e) => handleTeacherChange(index, 'phone', e.target.value)}
                      placeholder="05XX XXX XX XX"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-1.5">
                    <select
                      value={teacher.role || 'Zümre Üyesi'}
                      onChange={(e) => handleTeacherChange(index, 'role', e.target.value)}
                      className="flex-1 px-2 py-1.5 bg-white rounded-xl border border-slate-200 font-semibold text-[11px] cursor-pointer"
                    >
                      <option value="Zümre Üyesi">Üye</option>
                      <option value="Yazman">Yazman</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleRemoveTeacher(index)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* İDARECİLER: MÜDÜR YARDIMCISI VE OKUL MÜDÜRÜ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Müdür Yardımcısı */}
              <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                <span className="font-black text-amber-950 text-xs flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> İlgili Müdür Yardımcısı
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Adı Soyadı *</label>
                    <input
                      type="text"
                      value={vicePrincipal.name}
                      onChange={(e) => setVicePrincipal({ ...vicePrincipal, name: e.target.value })}
                      placeholder="Müdür Yardımcısı Adı"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Telefon</label>
                    <input
                      type="tel"
                      value={vicePrincipal.phone}
                      onChange={(e) => setVicePrincipal({ ...vicePrincipal, phone: e.target.value })}
                      placeholder="05XX XXX XX XX"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Okul Müdürü */}
              <div className="p-3.5 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-2">
                <span className="font-black text-purple-950 text-xs flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-purple-600" /> Okul Müdürü (Onay Makamı)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Adı Soyadı *</label>
                    <input
                      type="text"
                      value={principal.name}
                      onChange={(e) => setPrincipal({ ...principal, name: e.target.value })}
                      placeholder="Okul Müdürü Adı"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Telefon</label>
                    <input
                      type="tel"
                      value={principal.phone}
                      onChange={(e) => setPrincipal({ ...principal, phone: e.target.value })}
                      placeholder="05XX XXX XX XX"
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 4: ÖZEL VURGULAR VE TALEPLER */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <span className="font-black text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Yapay Zekaya Özel Vurgular ve Odak Konuları</span>
            </span>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {quickTags.map((tag) => {
                const active = selectedFocusTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {tag}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={customFocusText}
              onChange={(e) => setCustomFocusText(e.target.value)}
              placeholder="Varsa okulunuza özel diğer talepler (Örn: Bu yıl 23 Nisan'da 60 kişilik çoksesli koro ve keman grubu sahne alacaktır...)"
              className="w-full px-3 py-2 bg-white rounded-xl border border-slate-200 placeholder:text-slate-400 mt-2"
            />
          </div>

          {/* GENERATED PREVIEW SECTION */}
          {generatedMinutes && (
            <div className="p-5 rounded-3xl bg-emerald-50/70 border-2 border-emerald-400 space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-black text-emerald-950 text-sm">
                    {generatedMinutes.title}
                  </h4>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">
                  HAZIR
                </span>
              </div>

              <div className="text-xs text-slate-700 space-y-2 bg-white p-4 rounded-2xl border border-emerald-200 max-h-60 overflow-y-auto">
                <p className="font-bold text-slate-900 border-b pb-1">Gündem Maddeleri ({generatedMinutes.agendaItems.length}):</p>
                <ol className="list-decimal list-inside space-y-1 text-slate-600">
                  {generatedMinutes.agendaItems.slice(0, 7).map((item, i) => (
                    <li key={i} className="line-clamp-1">{item}</li>
                  ))}
                  {generatedMinutes.agendaItems.length > 7 && (
                    <li className="text-slate-400 italic">...ve {generatedMinutes.agendaItems.length - 7} gündem maddesi daha</li>
                  )}
                </ol>

                <p className="font-bold text-emerald-950 pt-2 border-b pb-1">Alınan Kararlar ({generatedMinutes.decisions.length}):</p>
                <ul className="list-disc list-inside space-y-1 text-emerald-900">
                  {generatedMinutes.decisions.slice(0, 4).map((dec, i) => (
                    <li key={i} className="line-clamp-1">{dec}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveAndClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Portala Kaydet
                </button>
                <button
                  type="button"
                  onClick={handlePrintGenerated}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Resmi Yazdır / PDF & WhatsApp Gönder
                </button>
              </div>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-slate-500 text-[11px]">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>Türkiye Yüzyılı Maarif Modeli Müzik Dersi Programı Esas Alınır</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold transition-colors cursor-pointer"
            >
              İptal
            </button>

            <button
              type="button"
              onClick={handleGenerateMinutes}
              disabled={isGenerating || !chairPerson.name.trim()}
              className={`px-5 py-2.5 rounded-2xl font-black flex items-center gap-2 shadow-md transition-all cursor-pointer ${
                isGenerating || !chairPerson.name.trim()
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white hover:opacity-95 shadow-blue-500/20 active:scale-98'
              }`}
            >
              <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>
                {isGenerating
                  ? 'Maarif Modeli Tutanağı Oluşturuluyor...'
                  : 'Yapay Zeka ile Maarif Modeli Tutanağını Oluştur'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
