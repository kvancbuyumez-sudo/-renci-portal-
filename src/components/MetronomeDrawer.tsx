import React, { useState, useEffect } from 'react';
import { Play, Square, Volume2, VolumeX, Music, Sparkles, X, Plus, Minus, Mic } from 'lucide-react';
import { musicAudio, NOTE_FREQUENCIES } from '../utils/audioTools';
import { DigitalTuner } from './DigitalTuner';

interface MetronomeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MetronomeDrawer: React.FC<MetronomeDrawerProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'metronome' | 'tuner' | 'diapason'>('tuner');
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState<number>(100);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState<number>(4);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [activeToneKey, setActiveToneKey] = useState<string | null>(null);

  useEffect(() => {
    if (isPlaying) {
      musicAudio.startMetronome(bpm, beatsPerMeasure, (beat) => {
        setCurrentBeat(beat);
      });
    } else {
      musicAudio.stopMetronome();
      setCurrentBeat(0);
    }
    return () => {
      musicAudio.stopMetronome();
      musicAudio.stopTone();
    };
  }, [isPlaying, bpm, beatsPerMeasure]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleBpmChange = (newBpm: number) => {
    const clamped = Math.max(30, Math.min(260, newBpm));
    setBpm(clamped);
  };

  // Tap tempo calculator
  const handleTapTempo = () => {
    const now = performance.now();
    const newTapTimes = [...tapTimes, now].filter((t) => now - t < 3000);
    setTapTimes(newTapTimes);

    if (newTapTimes.length > 1) {
      const intervals: number[] = [];
      for (let i = 1; i < newTapTimes.length; i++) {
        intervals.push(newTapTimes[i] - newTapTimes[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const calculatedBpm = Math.round(60000 / avgInterval);
      if (calculatedBpm >= 30 && calculatedBpm <= 260) {
        setBpm(calculatedBpm);
      }
    }
  };

  const handleTonePlay = (key: string, freq: number) => {
    if (activeToneKey === key) {
      musicAudio.stopTone();
      setActiveToneKey(null);
    } else {
      musicAudio.playTone(freq);
      setActiveToneKey(key);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex justify-end transition-opacity">
      <div className="w-full max-w-md bg-white shadow-2xl h-full flex flex-col overflow-y-auto animate-in slide-in-from-right duration-200 border-l border-slate-200">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Music className="w-6 h-6 text-amber-100" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Müzik Araçları & Akort</h2>
              <p className="text-xs text-amber-100">Dijital Metronom & Diyapazon Ses Referansı</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-3 bg-slate-100 border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('tuner')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'tuner'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Dijital Tuner</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('metronome')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'metronome'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Metronom</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('diapason')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'diapason'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>Diyapazon</span>
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* TAB 1: DIGITAL TUNER */}
          {activeTab === 'tuner' && <DigitalTuner />}

          {/* TAB 2: METRONOME */}
          {activeTab === 'metronome' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Metronom (BPM)</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  {bpm < 60 ? 'Largo' : bpm < 76 ? 'Adagio' : bpm < 108 ? 'Andante' : bpm < 120 ? 'Moderato' : bpm < 168 ? 'Allegro' : 'Presto'}
                </span>
              </div>

            {/* Big BPM Display */}
            <div className="text-center py-2">
              <div className="text-5xl font-extrabold text-slate-800 font-mono tracking-tight">{bpm}</div>
              <p className="text-xs text-slate-400 mt-1">Dakikadaki Vuruş Sayısı</p>
            </div>

            {/* Beat Visualizer Dots */}
            <div className="flex justify-center items-center gap-2 py-2">
              {Array.from({ length: beatsPerMeasure }).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-5 h-5 rounded-full transition-all duration-75 flex items-center justify-center text-[10px] font-bold ${
                    isPlaying && currentBeat === idx
                      ? idx === 0
                        ? 'bg-amber-600 text-white scale-125 shadow-md shadow-amber-400'
                        : 'bg-amber-400 text-white scale-110'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {idx + 1}
                </div>
              ))}
            </div>

            {/* BPM Slider & Stepper */}
            <div className="space-y-3">
              <input
                type="range"
                min="40"
                max="220"
                value={bpm}
                onChange={(e) => handleBpmChange(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => handleBpmChange(bpm - 5)}
                  className="flex-1 py-2 px-3 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center gap-1 text-sm shadow-xs"
                >
                  <Minus className="w-4 h-4" /> 5
                </button>
                <button
                  onClick={() => handleBpmChange(bpm - 1)}
                  className="flex-1 py-2 px-3 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center gap-1 text-sm shadow-xs"
                >
                  -1
                </button>
                <button
                  onClick={() => handleBpmChange(bpm + 1)}
                  className="flex-1 py-2 px-3 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center gap-1 text-sm shadow-xs"
                >
                  +1
                </button>
                <button
                  onClick={() => handleBpmChange(bpm + 5)}
                  className="flex-1 py-2 px-3 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold hover:bg-slate-100 flex items-center justify-center gap-1 text-sm shadow-xs"
                >
                  <Plus className="w-4 h-4" /> 5
                </button>
              </div>
            </div>

            {/* Time Signatures */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-600">Ölçü Zamanı:</span>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4, 6].map((num) => (
                  <button
                    key={num}
                    onClick={() => setBeatsPerMeasure(num)}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${
                      beatsPerMeasure === num
                        ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {num}/4
                  </button>
                ))}
              </div>
            </div>

            {/* Controls: Play & Tap Tempo */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={togglePlay}
                className={`flex-1 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 text-white shadow-md transition-transform active:scale-95 ${
                  isPlaying ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200' : 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Square className="w-5 h-5 fill-current" /> Durdur
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current" /> Başlat
                  </>
                )}
              </button>
              <button
                onClick={handleTapTempo}
                className="py-3 px-4 rounded-xl font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-xs active:scale-95 text-xs flex flex-col items-center justify-center"
              >
                <span>Tap Tempo</span>
                <span className="text-[10px] text-slate-400">Tempolu Dokun</span>
              </button>
            </div>
          </div>
          )}

          {/* Diapason / Tone Generator Section */}
          {activeTab === 'diapason' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-800">Diyapazon & Akort Referans Sesleri</h3>
              </div>
              {activeToneKey && (
                <button
                  onClick={() => {
                    musicAudio.stopTone();
                    setActiveToneKey(null);
                  }}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                >
                  <VolumeX className="w-3.5 h-3.5" /> Sesi Kapat
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500">
              Keman, gitar, koro ve solfej derslerinde intonasyon ve tel akordu için referans tonları dinleyebilirsiniz.
            </p>

            <div className="grid grid-cols-2 gap-2">
              {Object.entries(NOTE_FREQUENCIES).map(([key, item]) => {
                const isTonePlaying = activeToneKey === key;
                return (
                  <button
                    key={key}
                    onClick={() => handleTonePlay(key, item.freq)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      isTonePlaying
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300 hover:bg-amber-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{item.label}</span>
                      {isTonePlaying ? (
                        <Volume2 className="w-4 h-4 animate-pulse" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-slate-300" />
                      )}
                    </div>
                    {item.instrument && (
                      <p className={`text-[10px] truncate mt-0.5 ${isTonePlaying ? 'text-amber-100' : 'text-slate-400'}`}>
                        {item.instrument}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 text-center text-xs text-slate-500">
          Özel Okul Müzik Dersi & Orkestra Provaları İçin Tasarlandı
        </div>
      </div>
    </div>
  );
};
