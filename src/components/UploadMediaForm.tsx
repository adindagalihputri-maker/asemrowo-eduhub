import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckSquare, Square } from 'lucide-react';
import {
  CLASS_OPTIONS,
  DEFAULT_SUBJECTS,
  GENERATED_IMAGE_ASSETS,
  MEDIA_CATEGORIES,
  derivePhasesFromClasses,
  formatClassLabel,
  slugifyId,
  sortClasses,
} from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';
import { submitOrUpdateMedia } from '../lib/eduhubService.ts';
import type { ClassLevel, MediaCategory } from '../types/eduhub.ts';

const THUMBNAIL_PRESETS = [
  { label: 'Tanpa Thumbnail (Kartu Standar)', value: '' },
  { label: 'Ilustrasi Media Interaktif SD/MI', value: GENERATED_IMAGE_ASSETS.interactiveKit },
  { label: 'Ilustrasi Literasi & E-Book', value: GENERATED_IMAGE_ASSETS.literacyLibrary },
  { label: 'Ilustrasi Perangkat Ajar Digital', value: GENERATED_IMAGE_ASSETS.innovationDesk },
  { label: 'Suasana Belajar Kelas SD/MI', value: GENERATED_IMAGE_ASSETS.heroClassroom },
];

export function UploadMediaForm() {
  const {
    firebaseUser,
    profile,
    schools,
    subjects,
    editingMedia,
    setEditingMedia,
    setCurrentView,
    refreshCatalog,
  } = useEduhub();

  const subjectOptions = useMemo(() => {
    if (subjects.length > 0) {
      return subjects.filter((s) => s.isActive);
    }
    return DEFAULT_SUBJECTS.map((name, idx) => ({
      id: slugifyId(name),
      name,
      order: idx + 1,
      isActive: true,
    }));
  }, [subjects]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaCategory, setMediaCategory] = useState<MediaCategory>(MEDIA_CATEGORIES[0]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedClasses, setSelectedClasses] = useState<ClassLevel[]>(['I']);
  const [creationYear, setCreationYear] = useState<number>(2026);
  const [mediaUrl, setMediaUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (editingMedia) {
      setTitle(editingMedia.title);
      setDescription(editingMedia.description);
      setMediaCategory(editingMedia.mediaCategory);
      setSelectedSubjectId(editingMedia.subjectId);
      setSelectedClasses(editingMedia.classes);
      setCreationYear(editingMedia.creationYear);
      setMediaUrl(editingMedia.mediaUrl);
      setThumbnailUrl(editingMedia.thumbnailUrl);
    } else if (subjectOptions.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(subjectOptions[0].id);
    }
  }, [editingMedia, subjectOptions, selectedSubjectId]);

  const derivedPhases = useMemo(
    () => derivePhasesFromClasses(selectedClasses),
    [selectedClasses]
  );

  const teacherSchool = useMemo(
    () => schools.find((s) => s.id === profile?.schoolId) || null,
    [schools, profile]
  );

  if (!firebaseUser || !profile) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Registrasi Guru SD/MI Diperlukan
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Sebelum mengunggah media pembelajaran, silakan masuk dan pilih sekolah asal SD atau MI
            Anda di Kecamatan Asemrowo.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView(firebaseUser ? 'register' : 'login')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            {firebaseUser ? 'Lengkapi Profil Sekolah' : 'Masuk / Registrasi Guru'}
          </button>
        </div>
      </div>
    );
  }

  const toggleClass = (cls: ClassLevel) => {
    setSelectedClasses((prev) => {
      if (prev.includes(cls)) {
        return prev.length > 1 ? sortClasses(prev.filter((c) => c !== cls)) : prev;
      }
      return sortClasses([...prev, cls]);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!teacherSchool) {
      setErrorMsg('Data sekolah asal Anda tidak ditemukan di katalog SD/MI.');
      return;
    }

    const chosenSubject = subjectOptions.find((s) => s.id === selectedSubjectId);
    if (!chosenSubject) {
      setErrorMsg('Pilih mata pelajaran SD/MI yang sesuai.');
      return;
    }

    if (selectedClasses.length === 0) {
      setErrorMsg('Pilih minimal satu kelas sasaran (Kelas I–VI).');
      return;
    }

    setSubmitting(true);
    try {
      await submitOrUpdateMedia({
        id: editingMedia?.id,
        title,
        description,
        mediaCategory,
        subjectId: chosenSubject.id,
        subjectName: chosenSubject.name,
        classes: selectedClasses,
        creationYear,
        mediaUrl,
        thumbnailUrl,
        creatorUid: firebaseUser.uid,
        creatorName: profile.name,
        school: teacherSchool,
        isEdit: Boolean(editingMedia),
      });

      await refreshCatalog();
      setEditingMedia(null);
      setCurrentView('teacher-dashboard');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal menyimpan media pembelajaran.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <button
        type="button"
        onClick={() => {
          setEditingMedia(null);
          setCurrentView('teacher-dashboard');
        }}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Dashboard Guru</span>
      </button>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-200 pb-5">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {editingMedia ? 'Perbarui Media Pembelajaran SD/MI' : 'Unggah Media Pembelajaran Baru'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Lengkapi metadata kurikulum SD/MI. Pilihan fase akan disesuaikan otomatis berdasarkan
            kelas yang Anda pilih.
          </p>
        </div>

        {/* Verified Creator Identity */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Pembuat Media</p>
            <p className="font-semibold text-slate-900">{profile.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sekolah Asal &amp; Jenjang</p>
            <p className="font-semibold text-slate-900">
              {profile.schoolName} ({profile.schoolType})
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="media-title"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Judul Media Pembelajaran <span className="text-rose-600">*</span>
            </label>
            <input
              id="media-title"
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Simulasi Pecahan Senilai Kelas IV SD"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="media-category"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Kategori Media <span className="text-rose-600">*</span>
              </label>
              <select
                id="media-category"
                value={mediaCategory}
                onChange={(e) => setMediaCategory(e.target.value as MediaCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {MEDIA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="media-subject"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mata Pelajaran SD/MI <span className="text-rose-600">*</span>
              </label>
              <select
                id="media-subject"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {subjectOptions.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multi-Class Selection + Auto Phase */}
          <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Pilih Kelas Sasaran (Bisa Pilih Lebih dari Satu) <span className="text-rose-600">*</span>
              </span>
              <span className="text-xs font-medium text-blue-700">
                Fase Otomatis: {derivedPhases.join(', ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {CLASS_OPTIONS.map((cls) => {
                const checked = selectedClasses.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    aria-pressed={checked}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      checked
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{formatClassLabel(cls)}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500">
              Ketentuan Fase Kurikulum SD/MI: Kelas I &amp; II = Fase A · Kelas III &amp; IV = Fase B · Kelas V &amp; VI = Fase C.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="media-url"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Tautan Media Pembelajaran (URL) <span className="text-rose-600">*</span>
              </label>
              <input
                id="media-url"
                type="url"
                required
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://drive.google.com/... atau https://wordwall.net/..."
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="media-year"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Tahun Pembuatan <span className="text-rose-600">*</span>
              </label>
              <input
                id="media-year"
                type="number"
                required
                min={2015}
                max={2030}
                value={creationYear}
                onChange={(e) => setCreationYear(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="media-thumbnail"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Sampul / Thumbnail (Opsional)
            </label>
            <select
              id="media-thumbnail"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {THUMBNAIL_PRESETS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="media-description"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Deskripsi &amp; Tujuan Pembelajaran <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="media-description"
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan capaian pembelajaran, cara penggunaan media di kelas SD/MI, serta perangkat yang dibutuhkan..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingMedia(null);
                setCurrentView('teacher-dashboard');
              }}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Memvalidasi & Mengirim...'
                : editingMedia
                  ? 'Simpan & Ajukan Verifikasi Ulang'
                  : 'Kirim Media untuk Verifikasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
