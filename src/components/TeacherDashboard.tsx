import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, LogOut, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatClassLabel } from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';
import { deleteMediaRecord, fetchTeacherMedia } from '../lib/eduhubService.ts';
import type { MediaRecord } from '../types/eduhub.ts';
import { MediaDetailModal } from './MediaDetailModal.tsx';

const STATUS_DISPLAY: Record<MediaRecord['status'], { label: string; className: string }> = {
  approved: { label: 'Terverifikasi', className: 'text-emerald-700 font-semibold' },
  pending: { label: 'Menunggu Verifikasi', className: 'text-amber-700 font-semibold' },
  rejected: { label: 'Perlu Revisi', className: 'text-rose-700 font-semibold' },
};

export function TeacherDashboard() {
  const {
    firebaseUser,
    profile,
    isAdmin,
    setCurrentView,
    setEditingMedia,
    logout,
    refreshCatalog,
  } = useEduhub();

  const [myMedia, setMyMedia] = useState<MediaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState<MediaRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadMyMedia = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const items = await fetchTeacherMedia(firebaseUser.uid);
      setMyMedia(items);
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadMyMedia();
  }, [loadMyMedia]);

  if (!firebaseUser || !profile) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Dashboard Guru SD/MI
          </h1>
          <p className="text-sm text-slate-600">
            Silakan masuk dan lengkapi profil sekolah asal SD/MI untuk mengelola karya Anda.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView(firebaseUser ? 'register' : 'login')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            {firebaseUser ? 'Lengkapi Registrasi Guru' : 'Masuk Akun Guru'}
          </button>
        </div>
      </div>
    );
  }

  const approvedCount = myMedia.filter((m) => m.status === 'approved').length;
  const pendingCount = myMedia.filter((m) => m.status === 'pending').length;
  const rejectedCount = myMedia.filter((m) => m.status === 'rejected').length;

  const handleDelete = async (mediaId: string) => {
    await deleteMediaRecord(mediaId);
    setConfirmDeleteId(null);
    await Promise.all([loadMyMedia(), refreshCatalog()]);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-700">
            Dashboard Guru SD/MI Kecamatan Asemrowo
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">{profile.name}</h1>
          <p className="text-sm text-slate-600">
            {profile.schoolName} ({profile.schoolType}) · {profile.email}
            {profile.nip ? ` · NIP/NUPTK: ${profile.nip}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentView('register')}
            className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Ubah Profil Sekolah
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setCurrentView('admin-dashboard')}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Panel Admin
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingMedia(null);
              setCurrentView('upload-media');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Unggah Media Baru</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-rose-700 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Total Media Saya</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
            {myMedia.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Terverifikasi (Tayang)</p>
          <p className="font-display text-3xl font-bold text-emerald-700 tabular-nums">
            {approvedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Menunggu Verifikasi</p>
          <p className="font-display text-3xl font-bold text-amber-700 tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 mb-1">Perlu Revisi</p>
          <p className="font-display text-3xl font-bold text-rose-700 tabular-nums">
            {rejectedCount}
          </p>
        </div>
      </div>

      {/* Teacher Media Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Daftar Karya Media Pembelajaran Anda
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">{myMedia.length} item</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar media...</div>
        ) : myMedia.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <p className="font-display text-base font-semibold text-slate-900">
              Belum Ada Media yang Diunggah
            </p>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Mulai bagikan perangkat ajar, game edukasi, modul ajar, atau LKPD karya Anda untuk
              rekan guru SD/MI se-Kecamatan Asemrowo.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingMedia(null);
                setCurrentView('upload-media');
              }}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              Unggah Media Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Judul &amp; Kategori</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Kelas &amp; Fase</th>
                  <th className="py-3 px-4 text-right">Tahun</th>
                  <th className="py-3 px-4">Status Verifikasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {myMedia.map((item) => {
                  const st = STATUS_DISPLAY[item.status];
                  const canEdit = item.status === 'pending' || item.status === 'rejected';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 max-w-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedMedia(item)}
                          className="font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                        >
                          {item.title}
                        </button>
                        <p className="text-xs text-slate-500 mt-0.5">{item.mediaCategory}</p>
                        {item.verificationNote && (
                          <p className="text-xs text-slate-600 mt-1">
                            Catatan: {item.verificationNote}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{item.subjectName}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <div>{item.classes.map(formatClassLabel).join(', ')}</div>
                        <div className="text-xs text-slate-500">{item.phases.join(', ')}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-700">
                        {item.creationYear}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-xs ${st.className}`}>{st.label}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <a
                            href={item.mediaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-600 hover:text-blue-700"
                            title="Buka tautan media"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMedia(item);
                                  setCurrentView('upload-media');
                                }}
                                className="p-1.5 text-slate-600 hover:text-blue-700 cursor-pointer"
                                title="Edit media"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {confirmDeleteId === item.id ? (
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(item.id)}
                                  className="px-2 py-1 text-xs font-semibold text-white bg-rose-700 rounded cursor-pointer"
                                >
                                  Hapus?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="p-1.5 text-slate-600 hover:text-rose-700 cursor-pointer"
                                  title="Hapus media"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <MediaDetailModal media={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </div>
  );
}
