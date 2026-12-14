import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  APP_IDENTITY,
  CLASS_OPTIONS,
  CLASS_TO_PHASE,
  JENJANG_OPTIONS,
  formatClassLabel,
} from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';
import {
  deleteMediaRecord,
  downloadCsvReport,
  fetchAllMediaAdmin,
  fetchAllUsersAdmin,
  initializeSdMiCatalog,
  removeSchool,
  removeSubject,
  saveSchool,
  saveSubject,
  verifyMediaStatus,
} from '../lib/eduhubService.ts';
import type {
  MediaRecord,
  MediaStatus,
  SchoolJenjang,
  SchoolRecord,
  SubjectRecord,
  UserProfile,
} from '../types/eduhub.ts';
import { MediaDetailModal } from './MediaDetailModal.tsx';

type AdminTab = 'statistik' | 'verifikasi' | 'sekolah' | 'mapel' | 'laporan';

export function AdminDashboard() {
  const {
    firebaseUser,
    isAdmin,
    schools,
    subjects,
    refreshCatalog,
    setCurrentView,
  } = useEduhub();

  const [tab, setTab] = useState<AdminTab>('statistik');
  const [allMedia, setAllMedia] = useState<MediaRecord[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Verification filters & notes
  const [verifyFilter, setVerifyFilter] = useState<'all' | MediaStatus>('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [selectedMedia, setSelectedMedia] = useState<MediaRecord | null>(null);

  // School form state
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState('');
  const [schoolNpsn, setSchoolNpsn] = useState('');
  const [schoolJenjang, setSchoolJenjang] = useState<SchoolJenjang>('SD Negeri');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolActive, setSchoolActive] = useState(true);

  // Subject form state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [subjectOrder, setSubjectOrder] = useState<number>(1);
  const [subjectActive, setSubjectActive] = useState(true);

  // Report filters
  const [reportStatusFilter, setReportStatusFilter] = useState<'all' | MediaStatus>('approved');
  const [reportJenjangFilter, setReportJenjangFilter] = useState<'all' | 'SD' | 'MI'>('all');

  const loadAdminData = useCallback(async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    try {
      const [mediaList, usersList] = await Promise.all([
        fetchAllMediaAdmin(),
        fetchAllUsersAdmin(),
      ]);
      setAllMedia(mediaList);
      setAllUsers(usersList);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat data administrator.'
      );
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  // Statistics computations
  const stats = useMemo(() => {
    const guruSd = allUsers.filter((u) => u.jenjangGroup === 'SD').length;
    const guruMi = allUsers.filter((u) => u.jenjangGroup === 'MI').length;
    const sekolahSd = schools.filter((s) => s.jenjangGroup === 'SD').length;
    const sekolahMi = schools.filter((s) => s.jenjangGroup === 'MI').length;
    const totalMedia = allMedia.length;
    const approvedMedia = allMedia.filter((m) => m.status === 'approved').length;
    const pendingMedia = allMedia.filter((m) => m.status === 'pending').length;
    const rejectedMedia = allMedia.filter((m) => m.status === 'rejected').length;

    const bySchool = schools.map((school) => {
      const schoolMedia = allMedia.filter((m) => m.schoolId === school.id);
      const schoolTeachers = allUsers.filter((u) => u.schoolId === school.id).length;
      return {
        school,
        teacherCount: schoolTeachers,
        totalCount: schoolMedia.length,
        approvedCount: schoolMedia.filter((m) => m.status === 'approved').length,
      };
    });
    bySchool.sort((a, b) => b.totalCount - a.totalCount || a.school.name.localeCompare(b.school.name));

    const byClass = CLASS_OPTIONS.map((cls) => ({
      cls,
      label: formatClassLabel(cls),
      phase: CLASS_TO_PHASE[cls],
      count: allMedia.filter((m) => m.classes.includes(cls)).length,
    }));

    const subjectCountMap = new Map<string, number>();
    for (const s of subjects) {
      subjectCountMap.set(s.name, 0);
    }
    for (const m of allMedia) {
      subjectCountMap.set(m.subjectName, (subjectCountMap.get(m.subjectName) || 0) + 1);
    }
    const bySubject = Array.from(subjectCountMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    return {
      guruSd,
      guruMi,
      sekolahSd,
      sekolahMi,
      totalMedia,
      approvedMedia,
      pendingMedia,
      rejectedMedia,
      bySchool,
      byClass,
      bySubject,
    };
  }, [allUsers, schools, allMedia, subjects]);

  const filteredVerificationMedia = useMemo(() => {
    if (verifyFilter === 'all') return allMedia;
    return allMedia.filter((m) => m.status === verifyFilter);
  }, [allMedia, verifyFilter]);

  const reportMedia = useMemo(() => {
    return allMedia.filter((m) => {
      if (reportStatusFilter !== 'all' && m.status !== reportStatusFilter) return false;
      if (reportJenjangFilter !== 'all' && m.jenjangGroup !== reportJenjangFilter) return false;
      return true;
    });
  }, [allMedia, reportStatusFilter, reportJenjangFilter]);

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Akses Khusus Administrator
          </h1>
          <p className="text-sm text-slate-600">
            Panel ini hanya dapat diakses oleh akun administrator Kecamatan Asemrowo yang
            terverifikasi.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('landing')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  const handleInitializeCatalog = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await initializeSdMiCatalog(firebaseUser.uid);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      setStatusMessage(
        `Inisialisasi selesai: ${res.schoolsAdded} sekolah SD/MI, ${res.subjectsAdded} mata pelajaran, dan ${res.sampleMediaAdded} contoh media ditambahkan.`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal menginisialisasi data awal.'
      );
    }
  };

  const handleVerifyAction = async (mediaId: string, status: MediaStatus) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await verifyMediaStatus({
        mediaId,
        status,
        verificationNote: notesById[mediaId] || '',
        adminUid: firebaseUser.uid,
      });
      await Promise.all([loadAdminData(), refreshCatalog()]);
      setStatusMessage(
        status === 'approved'
          ? 'Media berhasil diverifikasi dan ditayangkan di Galeri Publik.'
          : 'Status media diperbarui menjadi Perlu Revisi.'
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memperbarui status verifikasi.'
      );
    }
  };

  const handleDeleteMedia = async (mediaId: string) => {
    setErrorMessage(null);
    try {
      await deleteMediaRecord(mediaId);
      await Promise.all([loadAdminData(), refreshCatalog()]);
      setStatusMessage('Media berhasil dihapus.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal menghapus media.');
    }
  };

  const resetSchoolForm = () => {
    setEditingSchoolId(null);
    setSchoolName('');
    setSchoolNpsn('');
    setSchoolJenjang('SD Negeri');
    setSchoolAddress('');
    setSchoolActive(true);
  };

  const startEditSchool = (school: SchoolRecord) => {
    setEditingSchoolId(school.id);
    setSchoolName(school.name);
    setSchoolNpsn(school.npsn);
    setSchoolJenjang(school.jenjang);
    setSchoolAddress(school.address);
    setSchoolActive(school.isActive);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await saveSchool({
        id: editingSchoolId || undefined,
        name: schoolName,
        npsn: schoolNpsn,
        jenjang: schoolJenjang,
        address: schoolAddress,
        isActive: schoolActive,
        isNew: !editingSchoolId,
      });
      resetSchoolForm();
      await Promise.all([refreshCatalog(), loadAdminData()]);
      setStatusMessage('Data sekolah SD/MI berhasil disimpan.');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal menyimpan data sekolah.'
      );
    }
  };

  const handleDeleteSchool = async (schoolId: string) => {
    setErrorMessage(null);
    try {
      await removeSchool(schoolId);
      await Promise.all([refreshCatalog(), loadAdminData()]);
      setStatusMessage('Sekolah berhasil dihapus.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal menghapus sekolah.');
    }
  };

  const resetSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjectName('');
    setSubjectOrder(subjects.length + 1);
    setSubjectActive(true);
  };

  const startEditSubject = (subj: SubjectRecord) => {
    setEditingSubjectId(subj.id);
    setSubjectName(subj.name);
    setSubjectOrder(subj.order);
    setSubjectActive(subj.isActive);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await saveSubject({
        id: editingSubjectId || undefined,
        name: subjectName,
        order: Number(subjectOrder) || 1,
        isActive: subjectActive,
        isNew: !editingSubjectId,
      });
      resetSubjectForm();
      await refreshCatalog();
      setStatusMessage('Mata pelajaran SD/MI berhasil disimpan.');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal menyimpan mata pelajaran.'
      );
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    setErrorMessage(null);
    try {
      await removeSubject(subjectId);
      await refreshCatalog();
      setStatusMessage('Mata pelajaran berhasil dihapus.');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal menghapus mata pelajaran.'
      );
    }
  };

  const handleDownloadCsv = async () => {
    setErrorMessage(null);
    try {
      await downloadCsvReport(reportMedia);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal mengunduh laporan CSV.'
      );
    }
  };

  const maxSchoolMedia = Math.max(1, ...stats.bySchool.map((s) => s.totalCount));
  const maxClassMedia = Math.max(1, ...stats.byClass.map((c) => c.count));
  const maxSubjectMedia = Math.max(1, ...stats.bySubject.map((s) => s.count));

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Dashboard Administrator Kecamatan Asemrowo
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            Manajemen Portal &amp; Statistik SD/MI
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola data sekolah SD/MI, mata pelajaran, verifikasi media pembelajaran, dan laporan
            kontribusi guru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {(schools.length === 0 || subjects.length === 0) && (
            <button
              type="button"
              onClick={() => void handleInitializeCatalog()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Inisialisasi Data Awal SD/MI</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void Promise.all([loadAdminData(), refreshCatalog()])}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang Data</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit no-print">
        {(
          [
            { id: 'statistik', label: 'Statistik SD/MI' },
            {
              id: 'verifikasi',
              label: `Verifikasi Media (${stats.pendingMedia})`,
            },
            { id: 'sekolah', label: `Sekolah SD/MI (${schools.length})` },
            { id: 'mapel', label: `Mata Pelajaran (${subjects.length})` },
            { id: 'laporan', label: 'Laporan & Ekspor' },
          ] as Array<{ id: AdminTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 no-print">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800 no-print">
          {errorMessage}
        </div>
      )}

      {/* TAB 1: STATISTIK SD/MI */}
      {tab === 'statistik' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 mb-1">Jumlah Guru SD</p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {stats.guruSd}
              </p>
              <p className="text-xs text-slate-500 mt-1">SD Negeri &amp; SD Swasta</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 mb-1">Jumlah Guru MI</p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {stats.guruMi}
              </p>
              <p className="text-xs text-slate-500 mt-1">MI Negeri &amp; MI Swasta</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 mb-1">Jumlah Sekolah SD</p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {stats.sekolahSd}
              </p>
              <p className="text-xs text-slate-500 mt-1">Kecamatan Asemrowo</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 mb-1">Jumlah Sekolah MI</p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {stats.sekolahMi}
              </p>
              <p className="text-xs text-slate-500 mt-1">Kecamatan Asemrowo</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 md:col-span-1">
              <p className="text-xs text-slate-500 mb-1">Jumlah Media Terkumpul</p>
              <p className="font-display text-3xl font-bold text-blue-700 tabular-nums">
                {stats.totalMedia}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {stats.approvedMedia} tayang · {stats.pendingMedia} antre
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Kontribusi per Kelas */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Kontribusi per Kelas (I–VI)
                </h2>
                <p className="text-xs text-slate-500">
                  Satu media dapat mencakup beberapa kelas sesuai pemetaan Fase A, B, dan C.
                </p>
              </div>
              <div className="space-y-3">
                {stats.byClass.map((row) => {
                  const pct = Math.round((row.count / maxClassMedia) * 100);
                  return (
                    <div key={row.cls} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {row.label} ({row.phase})
                        </span>
                        <span className="font-mono-tabular font-semibold text-slate-900">
                          {row.count} media
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full"
                          style={{ width: `${row.count === 0 ? 0 : Math.max(6, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Kontribusi per Mata Pelajaran */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Kontribusi per Mata Pelajaran
                </h2>
                <p className="text-xs text-slate-500">
                  Distribusi seluruh media pembelajaran berdasarkan mata pelajaran SD/MI.
                </p>
              </div>
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {stats.bySubject.map((row) => {
                  const pct = Math.round((row.count / maxSubjectMedia) * 100);
                  return (
                    <div key={row.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-4">
                        <span className="font-medium text-slate-800 truncate">{row.name}</span>
                        <span className="font-mono-tabular font-semibold text-slate-900 shrink-0">
                          {row.count}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-700 rounded-full"
                          style={{ width: `${row.count === 0 ? 0 : Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Kontribusi per Sekolah */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Kontribusi per Sekolah SD/MI Kecamatan Asemrowo
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Nama Sekolah</th>
                    <th className="py-3 px-4">Jenjang</th>
                    <th className="py-3 px-4 text-right">Guru Terdaftar</th>
                    <th className="py-3 px-4 text-right">Total Media</th>
                    <th className="py-3 px-4 text-right">Terverifikasi</th>
                    <th className="py-3 px-4 w-44">Porsi Kontribusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {stats.bySchool.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Belum ada data sekolah SD/MI. Klik &quot;Inisialisasi Data Awal SD/MI&quot;
                        atau tambahkan sekolah melalui tab Sekolah SD/MI.
                      </td>
                    </tr>
                  ) : (
                    stats.bySchool.map((row) => {
                      const pct = Math.round((row.totalCount / maxSchoolMedia) * 100);
                      return (
                        <tr key={row.school.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {row.school.name}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{row.school.jenjang}</td>
                          <td className="py-3 px-4 text-right font-mono-tabular text-slate-700">
                            {row.teacherCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                            {row.totalCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">
                            {row.approvedCount}
                          </td>
                          <td className="py-3 px-4">
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-700 rounded-full"
                                style={{
                                  width: `${row.totalCount === 0 ? 0 : Math.max(6, pct)}%`,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: VERIFIKASI MEDIA */}
      {tab === 'verifikasi' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: `Semua (${allMedia.length})` },
                  { id: 'pending', label: `Menunggu (${stats.pendingMedia})` },
                  { id: 'approved', label: `Terverifikasi (${stats.approvedMedia})` },
                  { id: 'rejected', label: `Perlu Revisi (${stats.rejectedMedia})` },
                ] as Array<{ id: 'all' | MediaStatus; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVerifyFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    verifyFilter === f.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Memuat antrean verifikasi...
            </div>
          ) : filteredVerificationMedia.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Tidak ada media pada kategori status ini.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredVerificationMedia.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500">
                        {item.mediaCategory} · {item.subjectName} ·{' '}
                        {item.classes.map(formatClassLabel).join(', ')} ({item.phases.join(', ')}) ·{' '}
                        <span className="tabular-nums">{item.creationYear}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedMedia(item)}
                        className="font-display text-lg font-bold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <p className="text-sm text-slate-600 line-clamp-2">{item.description}</p>
                      <p className="text-xs text-slate-700 font-medium">
                        Oleh: {item.creatorName} · {item.schoolName} ({item.schoolType})
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          item.status === 'approved'
                            ? 'text-emerald-700'
                            : item.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {item.status === 'approved'
                          ? 'Terverifikasi'
                          : item.status === 'pending'
                            ? 'Menunggu Verifikasi'
                            : 'Perlu Revisi'}
                      </span>
                      <a
                        href={item.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        <span>Buka Tautan</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <input
                      type="text"
                      value={notesById[item.id] ?? item.verificationNote}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Catatan verifikasi admin (opsional, wajib jika meminta revisi)..."
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleVerifyAction(item.id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Setujui &amp; Tayangkan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyAction(item.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Minta Revisi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMedia(item.id)}
                        className="p-2 text-slate-500 hover:text-rose-700 border border-slate-200 rounded-lg cursor-pointer"
                        title="Hapus media"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KELOLA SEKOLAH SD/MI */}
      {tab === 'sekolah' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSchool}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingSchoolId ? 'Edit Sekolah SD/MI' : 'Tambah Sekolah SD/MI'}
            </h2>
            <p className="text-xs text-slate-500">
              Hanya jenjang SD Negeri, SD Swasta, MI Negeri, dan MI Swasta di Kecamatan Asemrowo.
            </p>

            <div>
              <label htmlFor="sch-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Sekolah <span className="text-rose-600">*</span>
              </label>
              <input
                id="sch-name"
                type="text"
                required
                minLength={3}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Contoh: SDN Asemrowo III"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="sch-jenjang" className="block text-xs font-semibold text-slate-700 mb-1">
                Jenjang Pendidikan <span className="text-rose-600">*</span>
              </label>
              <select
                id="sch-jenjang"
                value={schoolJenjang}
                onChange={(e) => setSchoolJenjang(e.target.value as SchoolJenjang)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {JENJANG_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sch-npsn" className="block text-xs font-semibold text-slate-700 mb-1">
                NPSN
              </label>
              <input
                id="sch-npsn"
                type="text"
                value={schoolNpsn}
                onChange={(e) => setSchoolNpsn(e.target.value)}
                placeholder="8 digit NPSN"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="sch-addr" className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat (Kecamatan Asemrowo, Surabaya)
              </label>
              <textarea
                id="sch-addr"
                rows={2}
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                placeholder="Jl. ... Kec. Asemrowo, Kota Surabaya"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={schoolActive}
                onChange={(e) => setSchoolActive(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <span>Sekolah Aktif (Tampil di Registrasi Guru)</span>
            </label>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                {editingSchoolId ? 'Simpan Perubahan' : 'Tambah Sekolah'}
              </button>
              {editingSchoolId && (
                <button
                  type="button"
                  onClick={resetSchoolForm}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Daftar Sekolah SD/MI Terdaftar
              </h2>
              <button
                type="button"
                onClick={() => void handleInitializeCatalog()}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Muat Sekolah Default Asemrowo
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Sekolah</th>
                    <th className="py-3 px-4">Jenjang</th>
                    <th className="py-3 px-4">NPSN</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {schools.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.address || 'Kec. Asemrowo'}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{s.jenjang}</td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-600">
                        {s.npsn || '-'}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span className={s.isActive ? 'text-emerald-700' : 'text-slate-500'}>
                          {s.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditSchool(s)}
                            className="p-1.5 text-slate-600 hover:text-blue-700 cursor-pointer"
                            title="Edit sekolah"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSchool(s.id)}
                            className="p-1.5 text-slate-600 hover:text-rose-700 cursor-pointer"
                            title="Hapus sekolah"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: KELOLA MATA PELAJARAN */}
      {tab === 'mapel' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSubject}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingSubjectId ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
            </h2>
            <p className="text-xs text-slate-500">
              Sesuaikan daftar mata pelajaran SD/MI sesuai kebutuhan sekolah di Kecamatan Asemrowo.
            </p>

            <div>
              <label htmlFor="subj-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Mata Pelajaran <span className="text-rose-600">*</span>
              </label>
              <input
                id="subj-name"
                type="text"
                required
                minLength={2}
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Contoh: Koding dan Kecerdasan Artifisial Dasar"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="subj-order" className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Urut Tampil
              </label>
              <input
                id="subj-order"
                type="number"
                min={1}
                max={200}
                value={subjectOrder}
                onChange={(e) => setSubjectOrder(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={subjectActive}
                onChange={(e) => setSubjectActive(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <span>Mata Pelajaran Aktif</span>
            </label>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                {editingSubjectId ? 'Simpan Perubahan' : 'Tambah Mata Pelajaran'}
              </button>
              {editingSubjectId && (
                <button
                  type="button"
                  onClick={resetSubjectForm}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Daftar Mata Pelajaran SD/MI
              </h2>
              <button
                type="button"
                onClick={() => void handleInitializeCatalog()}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Sinkronkan 15 Mapel Default
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-16">Urut</th>
                    <th className="py-3 px-4">Nama Mata Pelajaran</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {subjects.map((subj) => (
                    <tr key={subj.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono-tabular text-slate-500">
                        {subj.order}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{subj.name}</td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span className={subj.isActive ? 'text-emerald-700' : 'text-slate-500'}>
                          {subj.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditSubject(subj)}
                            className="p-1.5 text-slate-600 hover:text-blue-700 cursor-pointer"
                            title="Edit mata pelajaran"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSubject(subj.id)}
                            className="p-1.5 text-slate-600 hover:text-rose-700 cursor-pointer"
                            title="Hapus mata pelajaran"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LAPORAN & EKSPOR */}
      {tab === 'laporan' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label htmlFor="rep-status" className="block text-xs font-medium text-slate-600 mb-1">
                  Status Media
                </label>
                <select
                  id="rep-status"
                  value={reportStatusFilter}
                  onChange={(e) =>
                    setReportStatusFilter(e.target.value as 'all' | MediaStatus)
                  }
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="all">Semua Status</option>
                  <option value="approved">Terverifikasi</option>
                  <option value="pending">Menunggu Verifikasi</option>
                  <option value="rejected">Perlu Revisi</option>
                </select>
              </div>
              <div>
                <label htmlFor="rep-jenjang" className="block text-xs font-medium text-slate-600 mb-1">
                  Kelompok Jenjang
                </label>
                <select
                  id="rep-jenjang"
                  value={reportJenjangFilter}
                  onChange={(e) =>
                    setReportJenjangFilter(e.target.value as 'all' | 'SD' | 'MI')
                  }
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="all">SD &amp; MI</option>
                  <option value="SD">Khusus SD</option>
                  <option value="MI">Khusus MI</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleDownloadCsv()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Unduh CSV Laporan</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Simpan PDF</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Laporan Rekapitulasi Media Pembelajaran Digital Guru SD/MI
                </h2>
                <p className="text-xs text-slate-600">
                  {APP_IDENTITY.name} · {APP_IDENTITY.location} · Dicetak pada{' '}
                  {new Date().toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <p className="text-xs font-mono-tabular font-semibold text-slate-700">
                Total Baris: {reportMedia.length} media
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Guru SD</p>
                <p className="font-mono-tabular text-lg font-bold text-slate-900">
                  {stats.guruSd}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Guru MI</p>
                <p className="font-mono-tabular text-lg font-bold text-slate-900">
                  {stats.guruMi}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Sekolah SD</p>
                <p className="font-mono-tabular text-lg font-bold text-slate-900">
                  {stats.sekolahSd}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Sekolah MI</p>
                <p className="font-mono-tabular text-lg font-bold text-slate-900">
                  {stats.sekolahMi}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-slate-500">Media Terfilter</p>
                <p className="font-mono-tabular text-lg font-bold text-blue-700">
                  {reportMedia.length}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                    <th className="py-2.5 px-3">Judul Media</th>
                    <th className="py-2.5 px-3">Kategori &amp; Mapel</th>
                    <th className="py-2.5 px-3">Kelas &amp; Fase</th>
                    <th className="py-2.5 px-3">Pembuat &amp; Sekolah</th>
                    <th className="py-2.5 px-3 text-right">Tahun</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportMedia.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{m.title}</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        <div>{m.mediaCategory}</div>
                        <div className="text-slate-500">{m.subjectName}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        <div>{m.classes.map(formatClassLabel).join(', ')}</div>
                        <div className="text-slate-500">{m.phases.join(', ')}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        <div>{m.creatorName}</div>
                        <div className="text-slate-500">
                          {m.schoolName} ({m.schoolType})
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular">
                        {m.creationYear}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        {m.status === 'approved'
                          ? 'Terverifikasi'
                          : m.status === 'pending'
                            ? 'Menunggu'
                            : 'Revisi'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <MediaDetailModal media={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </div>
  );
}
