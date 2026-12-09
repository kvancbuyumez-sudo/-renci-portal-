import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, Check, Music } from 'lucide-react';

interface NoteInfo {
  name: string;
  octave: number;
  frequency: number;
  cents: number;
}

// 12-TET Chromatic frequencies
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_TR: Record<string, string> = {
  'C': 'Do (C)',
  'C#': 'Do# (C#)',
  'D': 'Re (D)',
  'D#': 'Re# (D#)',
  'E': 'Mi (E)',
  'F': 'Fa (F)',
  'F#': 'Fa# (F#)',
  'G': 'Sol (G)',
  'G#': 'Sol# (G#)',
  'A': 'La (A)',
  'A#': 'La# (A#)',
  'B': 'Si (B)'
};

// Common instrument string tunings
interface InstrumentPreset {
  name: string;
  strings: { label: string; note: string; octave: number; freq: number }[];
}

const INSTRUMENT_PRESETS: Record<string, InstrumentPreset> = {
  chromatic: {
    name: 'Kromatik (Tüm Enstrümanlar & Ses)',
    strings: []
  },
  violin: {
    name: 'Keman (Violin)',
    strings: [
      { label: '1. Tel (Mi / E5)', note: 'E', octave: 5, freq: 659.25 },
      { label: '2. Tel (La / A4)', note: 'A', octave: 4, freq: 440.00 },
      { label: '3. Tel (Re / D4)', note: 'D', octave: 4, freq: 293.66 },
      { label: '4. Tel (Sol / G3)', note: 'G', octave: 3, freq: 196.00 }
    ]
  },
  guitar: {
    name: 'Gitar (Klasik / Akustik)',
    strings: [
      { label: '1. Tel (İnce Mi / E4)', note: 'E', octave: 4, freq: 329.63 },
      { label: '2. Tel (Si / B3)', note: 'B', octave: 3, freq: 246.94 },
      { label: '3. Tel (Sol / G3)', note: 'G', octave: 3, freq: 196.00 },
      { label: '4. Tel (Re / D3)', note: 'D', octave: 3, freq: 146.83 },
      { label: '5. Tel (La / A2)', note: 'A', octave: 2, freq: 110.00 },
      { label: '6. Tel (Kalın Mi / E2)', note: 'E', octave: 2, freq: 82.41 }
    ]
  },
  cello: {
    name: 'Viyolonsel / Çello',
    strings: [
      { label: '1. Tel (La / A3)', note: 'A', octave: 3, freq: 220.00 },
      { label: '2. Tel (Re / D3)', note: 'D', octave: 3, freq: 146.83 },
      { label: '3. Tel (Sol / G2)', note: 'G', octave: 2, freq: 98.00 },
      { label: '4. Tel (Do / C2)', note: 'C', octave: 2, freq: 65.41 }
    ]
  },
  ukulele: {
    name: 'Ukulele (Standart G-C-E-A)',
    strings: [
      { label: '1. Tel (La / A4)', note: 'A', octave: 4, freq: 440.00 },
      { label: '2. Tel (Mi / E4)', note: 'E', octave: 4, freq: 329.63 },
      { label: '3. Tel (Do / C4)', note: 'C', octave: 4, freq: 261.63 },
      { label: '4. Tel (Sol / G4)', note: 'G', octave: 4, freq: 392.00 }
    ]
  },
  baglama: {
    name: 'Bağlama (Bozuk Düzen)',
    strings: [
      { label: 'Alt Tel (La / A)', note: 'A', octave: 3, freq: 220.00 },
      { label: 'Orta Tel (Re / D)', note: 'D', octave: 3, freq: 146.83 },
      { label: 'Üst Tel (Sol / G)', note: 'G', octave: 3, freq: 196.00 }
    ]
  }
};

/**
 * Autocorrelation algorithm to detect pitch from time-domain PCM audio buffer.
 */
function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
  let size = buffer.length;
  let rms = 0;

  for (let i = 0; i < size; i++) {
    const val = buffer[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / size);

  // Silence threshold
  if (rms < 0.015) {
    return -1;
  }

  // Clip buffer
  let r1 = 0;
  let r2 = size - 1;
  const thres = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < thres) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buffer.subarray(r1, r2);
  size = trimmed.length;

  const c = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size - i; j++) {
      c[i] = c[i] + trimmed[j] * trimmed[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < size; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  let T0 = maxpos;

  // Parabolic interpolation for fine tuning
  const x1 = c[T0 - 1];
  const x2 = c[T0];
  const x3 = c[T0 + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  return sampleRate / T0;
}

/**
 * Convert frequency in Hz to closest musical note, octave and cents.
 */
function frequencyToNote(freq: number): NoteInfo {
  // A4 = 440Hz, note index 69
  const noteNum = 12 * (Math.log(freq / 440) / Math.log(2));
  const roundedNoteNum = Math.round(noteNum) + 69;
  const noteIndex = (roundedNoteNum % 12 + 12) % 12;
  const octave = Math.floor(roundedNoteNum / 12) - 1;
  const noteName = NOTE_NAMES[noteIndex];

  // Exact target frequency of closest note
  const targetFreq = 440 * Math.pow(2, (roundedNoteNum - 69) / 12);
  const cents = Math.round(1200 * Math.log2(freq / targetFreq));

  return {
    name: noteName,
    octave,
    frequency: targetFreq,
    cents: Math.max(-50, Math.min(50, cents))
  };
}

export const DigitalTuner: React.FC = () => {
  const [isListening, setIsListening] = useState(false);
  const [currentFreq, setCurrentFreq] = useState<number | null>(null);
  const [noteInfo, setNoteInfo] = useState<NoteInfo | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [showPermissionGuide, setShowPermissionGuide] = useState(false);
  const [selectedPresetKey, setSelectedPresetKey] = useState<string>('chromatic');
  const [activeReferenceTone, setActiveReferenceTone] = useState<number | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const refOscillatorRef = useRef<OscillatorNode | null>(null);

  // Pitch update loop
  const updatePitch = useCallback(() => {
    if (!analyserRef.current || !audioContextRef.current) return;

    const buffer = new Float32Array(analyserRef.current.fftSize);
    analyserRef.current.getFloatTimeDomainData(buffer);

    const freq = autoCorrelate(buffer, audioContextRef.current.sampleRate);

    // Human audible musical range ~50Hz (B1) to ~1200Hz (D6)
    if (freq !== -1 && freq >= 50 && freq <= 1300) {
      setCurrentFreq(Math.round(freq * 10) / 10);
      const info = frequencyToNote(freq);
      setNoteInfo(info);
    }

    rafIdRef.current = requestAnimationFrame(updatePitch);
  }, []);

  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [isIframe, setIsIframe] = useState<boolean>(false);

  useEffect(() => {
    try {
      setIsIframe(window.self !== window.top);
    } catch {
      setIsIframe(true);
    }
  }, []);

  // Refresh available audio input devices
  const updateAudioDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter((d) => d.kind === 'audioinput');
      setAvailableDevices(audioInputs);
      if (audioInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(audioInputs[0].deviceId || '');
      }
    } catch {
      // Ignore device list error
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    updateAudioDevices();
  }, [updateAudioDevices]);

  // Start Microphone Listening with robust constraint fallbacks
  const startTuner = async () => {
    setMicError(null);
    setShowPermissionGuide(false);

    // 1. Check browser mediaDevices support
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setMicError(
        'Tarayıcınız veya mevcut ortam doğrudan mikrofon erişimini desteklemiyor. Lütfen aşağıdaki standart referans seslerini veya harici tarayıcı sekmesini kullanınız.'
      );
      setShowPermissionGuide(true);
      return;
    }

    try {
      // 2. Request user media with robust fallback sequence
      let stream: MediaStream | null = null;
      let lastError: any = null;

      // Strategy A: If specific device is selected, try that
      if (selectedDeviceId) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { deviceId: { exact: selectedDeviceId } }
          });
        } catch (e) {
          lastError = e;
        }
      }

      // Strategy B: Standard { audio: true } (most reliable across all browsers & iframes)
      if (!stream) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (e) {
          lastError = e;
        }
      }

      // Strategy C: High-accuracy constraints if basic worked or as alternate try
      if (!stream) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: false,
              autoGainControl: false,
              noiseSuppression: false
            }
          });
        } catch (e) {
          lastError = e;
        }
      }

      if (!stream) {
        throw lastError || new Error('Mikrofon akışı alınamadı.');
      }

      mediaStreamRef.current = stream;

      // Update device list now that permission is granted
      updateAudioDevices();

      // 3. Setup AudioContext
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      setIsListening(true);
      rafIdRef.current = requestAnimationFrame(updatePitch);
    } catch (err: any) {
      console.warn('Mikrofon erişim hatası:', err);
      setIsListening(false);

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicError(
          'Mikrofon İzni Engellendi: Tarayıcınız veya sayfa ortamı mikrofon erişimine izin vermedi. Lütfen adres çubuğundaki kilit (🔒) simgesinden "Mikrofon: İzin Ver" seçiniz veya uygulamayı bağımsız sekmede açınız.'
        );
        setShowPermissionGuide(true);
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMicError(
          'Mikrofon Bulunamadı: Cihazınıza bağlı aktif bir mikrofon tespit edilemedi. Lütfen mikrofonunuzu takıp tekrar deneyiniz.'
        );
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setMicError(
          'Mikrofon Meşgul: Mikrofon şu anda başka bir program (Zoom, Meet, vb.) veya sekme tarafından kullanılıyor. Diğer uygulamaları kapatıp tekrar deneyiniz.'
        );
      } else {
        setMicError(
          `Mikrofon başlatılamadı (${err.name || 'Hata'}): ${err.message || 'Lütfen tarayıcı izinlerini kontrol ediniz.'}`
        );
        setShowPermissionGuide(true);
      }
    }
  };

  // Stop Microphone Listening
  const stopTuner = () => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsListening(false);
    setCurrentFreq(null);
    setNoteInfo(null);
  };

  // Play Reference Tone (also updates the gauge for visual calibration)
  const playReferenceTone = (freq: number) => {
    if (activeReferenceTone === freq) {
      stopReferenceTone();
      return;
    }

    stopReferenceTone();

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = audioContextRef.current || new AudioCtx();
      audioContextRef.current = ctx;

      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      refOscillatorRef.current = osc;
      setActiveReferenceTone(freq);

      // Calibrate gauge needle directly to the reference note
      setCurrentFreq(Math.round(freq * 10) / 10);
      const info = frequencyToNote(freq);
      setNoteInfo(info);
    } catch (e) {
      console.error(e);
    }
  };

  const stopReferenceTone = () => {
    if (refOscillatorRef.current) {
      try {
        refOscillatorRef.current.stop();
        refOscillatorRef.current.disconnect();
      } catch {}
      refOscillatorRef.current = null;
    }
    setActiveReferenceTone(null);
  };

  useEffect(() => {
    return () => {
      stopTuner();
      stopReferenceTone();
    };
  }, []);

  const preset = INSTRUMENT_PRESETS[selectedPresetKey] || INSTRUMENT_PRESETS.chromatic;

  // Cents needle rotation angle (-50 cents = -45 deg, +50 cents = +45 deg)
  const cents = noteInfo?.cents ?? 0;
  const needleAngle = (cents / 50) * 45;

  const isTuned = noteInfo && Math.abs(cents) <= 4;
  const isFlat = noteInfo && cents < -4;
  const isSharp = noteInfo && cents > 4;

  return (
    <div className="space-y-5">
      {/* Instrument Preset Selector */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
          Enstrüman Akort Modu
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {Object.entries(INSTRUMENT_PRESETS).map(([key, p]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedPresetKey(key)}
              className={`p-2 rounded-xl text-xs font-bold text-left transition-all border ${
                selectedPresetKey === key
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <div className="truncate">{p.name.split('(')[0].trim()}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Tuner Display & Gauge */}
      <div className="bg-slate-900 rounded-3xl p-6 text-white border border-slate-800 shadow-xl relative overflow-hidden flex flex-col items-center">
        {/* Glow backlight on tuned */}
        {isTuned && (
          <div className="absolute inset-0 bg-emerald-500/10 blur-2xl pointer-events-none animate-pulse" />
        )}

        {/* Gauge Arc Graphic */}
        <div className="w-full max-w-xs relative flex flex-col items-center pt-2">
          {/* Semicircle scale markers */}
          <div className="w-56 h-28 relative overflow-hidden flex items-end justify-center">
            {/* Background Arc */}
            <div className="absolute top-0 w-56 h-56 rounded-full border-[10px] border-slate-800 border-b-transparent border-l-transparent -rotate-45" />

            {/* Target Green Zone Center */}
            <div className="absolute top-0 w-56 h-56 rounded-full border-[10px] border-emerald-500/30 border-b-transparent border-l-transparent border-r-transparent -rotate-[135deg]" />

            {/* Scale Markings */}
            <div className="absolute inset-0 flex items-center justify-between px-3 text-[10px] font-bold font-mono text-slate-500 pb-2">
              <span className="text-rose-400">-50</span>
              <span className="text-amber-400">-25</span>
              <span className="text-emerald-400 font-extrabold text-xs">0</span>
              <span className="text-amber-400">+25</span>
              <span className="text-rose-400">+50</span>
            </div>

            {/* Gauge Needle */}
            <div
              className="absolute bottom-0 w-1.5 h-24 origin-bottom transition-transform duration-100 ease-out z-10"
              style={{
                transform: `rotate(${needleAngle}deg)`,
                backgroundColor: isTuned ? '#10b981' : isFlat ? '#f59e0b' : '#ef4444'
              }}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full -top-1 -left-1 absolute shadow-sm ${
                  isTuned ? 'bg-emerald-400' : 'bg-white'
                }`}
              />
            </div>

            {/* Center Pivot */}
            <div className="w-5 h-5 rounded-full bg-slate-700 border-2 border-slate-900 z-20" />
          </div>

          {/* Note Display Card */}
          <div className="mt-4 text-center">
            {noteInfo ? (
              <div className="space-y-1">
                <div className="flex items-baseline justify-center gap-1">
                  <span
                    className={`text-5xl font-black tracking-tight font-mono ${
                      isTuned ? 'text-emerald-400' : 'text-white'
                    }`}
                  >
                    {noteInfo.name}
                  </span>
                  <span className="text-2xl font-bold text-slate-400 font-mono">
                    {noteInfo.octave}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-300">
                  {NOTE_NAMES_TR[noteInfo.name] || noteInfo.name}
                </div>

                {/* Status Badge */}
                <div className="pt-2 flex items-center justify-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-xs ${
                      isTuned
                        ? 'bg-emerald-500 text-white animate-pulse'
                        : isFlat
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'bg-rose-500 text-white font-black'
                    }`}
                  >
                    {isTuned && <Check className="w-3.5 h-3.5" />}
                    {isTuned
                      ? 'TAM AKORT (MÜKEMMEL)'
                      : isFlat
                      ? `PES (${cents} Cent) • TELİ SIKIN ⬆️`
                      : `TİZ (+${cents} Cent) • TELİ GEVŞETİN ⬇️`}
                  </span>
                </div>

                {/* Real Frequency info */}
                <div className="pt-2 text-[11px] font-mono text-slate-400 flex items-center justify-center gap-3">
                  <span>
                    Canlı: <strong className="text-white">{currentFreq} Hz</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Hedef: <strong className="text-slate-300">{Math.round(noteInfo.frequency * 10) / 10} Hz</strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-4 text-center text-slate-400 space-y-1">
                <p className="text-sm font-bold text-slate-300">
                  {isListening ? 'Ses Bekleniyor...' : 'Akort Aleti Kapalı'}
                </p>
                <p className="text-[11px] text-slate-500 max-w-xs">
                  {isListening
                    ? 'Enstrümanınızın teline vurun veya ses çıkarın.'
                    : 'Mikrofonu başlatarak gerçek zamanlı akort yapın.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Microphone Device Selector (if multiple inputs detected) */}
        {availableDevices.length > 1 && !isListening && (
          <div className="mt-3 w-full max-w-xs text-left">
            <label className="text-[10px] font-bold text-slate-400 block mb-1">
              Giriş Mikrofonu Seçimi:
            </label>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full text-xs bg-slate-800 text-slate-200 border border-slate-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
            >
              {availableDevices.map((dev, idx) => (
                <option key={dev.deviceId || idx} value={dev.deviceId}>
                  {dev.label || `Mikrofon Girişi ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Start / Stop Listening Button */}
        <div className="mt-6 w-full flex items-center justify-center">
          {isListening ? (
            <button
              type="button"
              onClick={stopTuner}
              className="w-full max-w-xs py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-900/40 transition-all cursor-pointer"
            >
              <MicOff className="w-4 h-4" />
              <span>Mikrofonu Durdur</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startTuner}
              className="w-full max-w-xs py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-900/40 transition-all cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Dijital Akort Aletini Başlat</span>
            </button>
          )}
        </div>

        {micError && (
          <div className="mt-4 w-full max-w-sm space-y-2 text-center">
            <div className="text-[11px] text-rose-200 bg-rose-950/80 p-3 rounded-2xl border border-rose-800/80 shadow-inner leading-relaxed">
              <div className="font-bold text-rose-300 mb-1 flex items-center justify-center gap-1.5">
                <MicOff className="w-3.5 h-3.5 text-rose-400" />
                <span>Mikrofon Uyarısı</span>
              </div>
              {micError}
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={startTuner}
                className="py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>İzinleri Verip Tekrar Dene</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPermissionGuide(!showPermissionGuide)}
                className="py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 cursor-pointer transition-all"
              >
                {showPermissionGuide ? 'Kılavuzu Gizle' : 'Nasıl Açılır?'}
              </button>
            </div>

            {showPermissionGuide && (
              <div className="mt-3 p-3.5 rounded-2xl bg-slate-800/90 border border-slate-700 text-left text-[11px] text-slate-300 space-y-1.5 animate-in fade-in duration-200">
                <p className="font-bold text-amber-400">Tarayıcıda Mikrofon İzni Nasıl Verilir?</p>
                <ol className="list-decimal list-inside space-y-1 text-slate-300">
                  <li>Tarayıcınızın adres çubuğunun en solundaki <strong>kilit (🔒)</strong> veya <strong>site ayarları</strong> simgesine tıklayın.</li>
                  <li><strong>Mikrofon</strong> iznini <strong>"İzin Ver" (Allow)</strong> olarak değiştirin.</li>
                  <li>Ardından yukarıdaki <strong>"İzinleri Verip Tekrar Dene"</strong> butonuna basın.</li>
                  <li>Dilerseniz aşağıdaki <strong>Referans Tel Sesleri</strong> ile de kulaktan akort yapabilirsiniz.</li>
                </ol>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preset Strings / Manual Reference Tones */}
      {preset.strings.length > 0 && (
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-blue-600" />
              <span>{preset.name} Standart Tel Sesleri</span>
            </span>
            {activeReferenceTone && (
              <button
                type="button"
                onClick={stopReferenceTone}
                className="text-[11px] text-rose-600 font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <VolumeX className="w-3 h-3" /> Durdur
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Dilerseniz tele tıklayarak doğru akort frekansını kulakla dinleyebilirsiniz:
          </p>

          <div className="grid grid-cols-2 gap-2">
            {preset.strings.map((str, idx) => {
              const isPlayingThis = activeReferenceTone === str.freq;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => playReferenceTone(str.freq)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isPlayingThis
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white hover:bg-blue-50 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{str.label}</span>
                    {isPlayingThis ? (
                      <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                    ) : (
                      <Volume2 className="w-3 h-3 text-slate-300" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-mono ${
                      isPlayingThis ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {str.freq} Hz
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
