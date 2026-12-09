import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  FileSpreadsheet,
  FileText,
  Calendar,
  Search,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Filter
} from 'lucide-react';
import { Ensemble, Student } from '../types';
import {
  AttendanceReportFilter,
  AttendanceReportScope,
  buildOverallAttendanceRows,
  buildSingleRecordAttendanceRows,
  exportAttendanceReportExcel,
  exportAttendanceReportPdf,
  getActiveEnsembleParticipants
} from '../utils/ensembleAttendanceReport';

interface EnsembleAttendanceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  ensemble: Ensemble;
  students: Student[];
  schoolName?: string;
  initialScope?: AttendanceReportScope;
  initialFilter?: AttendanceReportFilter;
}

export const EnsembleAttendanceReportModal: React.FC<EnsembleAttendanceReportModalProps> = ({
  isOpen,
  onClose,
  ensemble,
  students,
  schoolName = 'Özel Bilim & Sanat Koleji',
  initialScope = 'overall',
  initialFilter = 'all'
}) => {
  const [scope, setScope] = useState<AttendanceReportScope>(initialScope);
  const [filter, setFilter] = useState<AttendanceReportFilter>(initialFilter);
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setScope(initialScope);
      setFilter(initialFilter);
      setGradeFilter('all');
      setSearchQuery('');
    }
  }, [isOpen, initialScope, initialFilter]);

  const sortedHistory = useMemo(() => {
    return [...(ensemble.attendanceHistory || [])].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [ensemble.attendanceHistory]);

  const selectedRecord = useMemo(() => {
    if (scope === 'overall') return undefined;
    return sortedHistory.find((r) => r.id === scope);
  }, [scope, sortedHistory]);

  const availableGrades = useMemo(() => {
    const members = getActiveEnsembleParticipants(ensemble, students);
    const set = new Set<string>();
    members.forEach((m) => {
      if (m.grade && m.grade.trim()) set.add(m.grade.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [ensemble, students]);

  // All unfiltered rows for summary metrics
  const singleAllRows = useMemo(() => {
    if (!selectedRecord) return [];
    return buildSingleRecordAttendanceRows(
      ensemble,
      students,
      selectedRecord,
      'all',
      gradeFilter,
      searchQuery
    );
  }, [selectedRecord, ensemble, students, gradeFilter, searchQuery]);

  const singleFilteredRows = useMemo(() => {
    if (!selectedRecord) return [];
    return buildSingleRecordAttendanceRows(
      ensemble,
      students,
      selectedRecord,
      filter,
      gradeFilter,
      searchQuery
    );
  }, [selectedRecord, ensemble, students, filter, gradeFilter, searchQuery]);

  const overallAllRows = useMemo(() => {
    if (selectedRecord) return [];
    return buildOverallAttendanceRows(ensemble, students, 'all', gradeFilter, searchQuery);
  }, [selectedRecord, ensemble, students, gradeFilter, searchQuery]);

  const overallFilteredRows = useMemo(() => {
    if (selectedRecord) return [];
    return buildOverallAttendanceRows(ensemble, students, filter, gradeFilter, searchQuery);
  }, [selectedRecord, ensemble, students, filter, gradeFilter, searchQuery]);

  const summary = useMemo(() => {
    if (selectedRecord) {
      const total = singleAllRows.length;
      const present = singleAllRows.filter((r) => r.isPresent).length;
      const absent = singleAllRows.filter((r) => r.isAbsent).length;
      const excused = singleAllRows.filter((r) => r.isExcused).length;
      const rate = total > 0 ? Math.round((present / total) * 100) : 0;
      return { total, present, absent, excused, rate, visibleCount: singleFilteredRows.length };
    }

    const total = overallAllRows.length;
    const withPresent = overallAllRows.filter((r) => r.presentCount > 0).length;
    const withAbsent = overallAllRows.filter((r) => r.absentCount > 0).length;
    const withExcused = overallAllRows.filter((r) => r.excusedCount > 0).length;
    const avgRate =
      total > 0
        ? Math.round(overallAllRows.reduce((acc, r) => acc + r.attendanceRate, 0) / total)
        : 100;

    return {
      total,
      present: withPresent,
      absent: withAbsent,
      excused: withExcused,
      rate: avgRate,
      visibleCount: overallFilteredRows.length
    };
  }, [selectedRecord, singleAllRows, singleFilteredRows, overallAllRows, overallFilteredRows]);

  if (!isOpen) return null;

  const handleDownloadExcel = () => {
    exportAttendanceReportExcel({
      ensemble,
      students,
      schoolName,
      scope,
      filter,
      gradeFilter,
      searchQuery
    });
  };

  const handleDownloadPdf = () => {
    exportAttendanceReportPdf({
      ensemble,
      students,
      schoolName,
      scope,
      filter,
      gradeFilter,
      searchQuery
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-5xl h-[90vh] max-h-[92vh] rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Yoklama Raporlama Merkezi
              </span>
              <span className="text-[11px] text-slate-300 truncate">
                {ensemble.rehearsalDay} {ensemble.rehearsalTime}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white mt-0.5 truncate flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{ensemble.name} — Gelen & Gelmeyen Öğrenci Raporu</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            title="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Scope Controls */}
        <div className="p-4 sm:px-6 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Scope Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Rapor Kapsamı / Yoklama Tarihi</span>
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="overall">
                  📊 Tüm Yoklamalar (Genel Özet — {sortedHistory.length} Prova)
                </option>
                {sortedHistory.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    📅 {rec.date} — {rec.topic || 'Genel Prova'}
                  </option>
                ))}
              </select>
            </div>

            {/* Grade Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-indigo-600" />
                <span>Sınıf Filtresi</span>
              </label>
              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="all">Tüm Sınıflar</option>
                {availableGrades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {/* Search */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                <Search className="w-3.5 h-3.5 text-slate-500" />
                <span>Öğrenci / Okul No Ara</span>
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="İsim, soyisim veya okul no..."
                  className="w-full pl-8 pr-7 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Attendance Status Tabs (Gelenler / Gelmeyenler / Tümü) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Gelenler ve Gelmeyenler ({summary.total})</span>
              </button>

              <button
                type="button"
                onClick={() => setFilter('present')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filter === 'present'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {selectedRecord ? `Gelenler (${summary.present})` : `Katılanlar (${summary.present})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilter('absent')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filter === 'absent'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>
                  {selectedRecord
                    ? `Gelmeyenler (${summary.absent})`
                    : `Devamsızlığı Olanlar (${summary.absent})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilter('excused')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filter === 'excused'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>İzinli / Raporlu ({summary.excused})</span>
              </button>
            </div>

            <span className="text-[11px] font-semibold text-slate-500">
              {selectedRecord
                ? `Seçili Tarih: ${selectedRecord.date} • Katılım: %${summary.rate}`
                : `Ortalama Devam: %${summary.rate}`}
            </span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500">Toplam Öğrenci</span>
            <span className="text-sm font-black text-slate-800">{summary.total}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-700">
              {selectedRecord ? 'Derse Gelen' : 'Katılım Kaydı'}
            </span>
            <span className="text-sm font-black text-emerald-800">{summary.present}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-700">
              {selectedRecord ? 'Derse Gelmeyen' : 'Devamsızlığı Olan'}
            </span>
            <span className="text-sm font-black text-rose-800">{summary.absent}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-blue-700">Katılım Oranı</span>
            <span className="text-sm font-black text-blue-900">%{summary.rate}</span>
          </div>
        </div>

        {/* Preview Table */}
        <div className="flex-1 overflow-auto p-4 sm:px-6 bg-white">
          {selectedRecord ? (
            singleFilteredRows.length === 0 ? (
              <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
                <Users className="w-10 h-10 text-slate-300" />
                <p className="text-sm font-bold text-slate-600">
                  Seçilen filtreye uygun öğrenci bulunamadı.
                </p>
                <p className="text-xs text-slate-400">
                  Yukarıdan durum veya sınıf filtresini değiştirerek tüm öğrencileri görebilirsiniz.
                </p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                      <th className="py-2.5 px-3 w-20">Okul No</th>
                      <th className="py-2.5 px-3">Öğrenci Adı Soyadı</th>
                      <th className="py-2.5 px-3 w-20">Sınıf</th>
                      <th className="py-2.5 px-3">Rol / Enstrüman</th>
                      <th className="py-2.5 px-3 w-32 text-center">Durum</th>
                      <th className="py-2.5 px-3">Veli / Not</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {singleFilteredRows.map((row) => (
                      <tr key={row.studentId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 text-center font-semibold text-slate-500">
                          {row.index}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                          #{row.studentNumber}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{row.fullName}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-600">{row.grade}</td>
                        <td className="py-2.5 px-3 text-slate-600">{row.role}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                              row.isPresent
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : row.isAbsent
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : row.isExcused
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {row.statusLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                          {row.note ? row.note : `${row.parentName} (${row.parentPhone})`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : overallFilteredRows.length === 0 ? (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
              <Users className="w-10 h-10 text-slate-300" />
              <p className="text-sm font-bold text-slate-600">
                Seçilen filtreye uygun yoklama kaydı bulunamadı.
              </p>
              <p className="text-xs text-slate-400">
                Henüz yoklama alınmamış olabilir veya filtre kriterlerini değiştirebilirsiniz.
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3 w-20">Okul No</th>
                    <th className="py-2.5 px-3">Öğrenci Adı Soyadı</th>
                    <th className="py-2.5 px-3 w-18">Sınıf</th>
                    <th className="py-2.5 px-3 text-center">Geldi</th>
                    <th className="py-2.5 px-3 text-center">Gelmedi</th>
                    <th className="py-2.5 px-3 text-center">İzinli</th>
                    <th className="py-2.5 px-3 text-center">Oran</th>
                    <th className="py-2.5 px-3">Geldiği Tarihler</th>
                    <th className="py-2.5 px-3">Gelmediği Tarihler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overallFilteredRows.map((row) => (
                    <tr key={row.studentId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-500">
                        {row.index}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                        #{row.studentNumber}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-800">{row.fullName}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-600">{row.grade}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-extrabold border border-emerald-200">
                          {row.presentCount}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md font-extrabold border ${
                            row.absentCount > 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-50 text-slate-400 border-slate-200'
                          }`}
                        >
                          {row.absentCount}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center text-amber-700 font-bold">
                        {row.excusedCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-black text-slate-800">
                        %{row.attendanceRate}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-emerald-700 max-w-[180px] truncate" title={row.presentDates}>
                        {row.presentDates}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-rose-600 max-w-[180px] truncate" title={row.absentDates}>
                        {row.absentDates}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Export Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 font-medium">
            Listelenen <strong>{summary.visibleCount}</strong> öğrenci için{' '}
            <strong>Excel (.xlsx)</strong> veya <strong>PDF (.pdf)</strong> raporu indirebilirsiniz.
            {filter === 'all' && ' (Excel dosyasında Gelenler ve Gelmeyenler ayrı sekmelerde de oluşturulur.)'}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel İndir (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>PDF İndir (.pdf)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
