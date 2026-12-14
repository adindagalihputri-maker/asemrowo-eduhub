import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  APP_IDENTITY,
  DEFAULT_SUBJECTS,
  GENERATED_IMAGE_ASSETS,
  MEDIA_CATEGORIES,
} from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';
import type { MediaRecord } from '../types/eduhub.ts';
import { MediaCard } from './MediaCard.tsx';
import { MediaDetailModal } from './MediaDetailModal.tsx';

export function LandingPage() {
  const {
    schools,
    subjects,
    approvedMedia,
    teacherDirectory,
    firebaseUser,
    profile,
    setCurrentView,
  } = useEduhub();
  const [selectedMedia, setSelectedMedia] = useState<MediaRecord | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const sdSchoolsCount = schools.filter((s) => s.jenjangGroup === 'SD').length;
  const miSchoolsCount = schools.filter((s) => s.jenjangGroup === 'MI').length;
  const totalSchoolsCount = schools.length;
  const activeSubjectsCount =
    subjects.length > 0
      ? subjects.filter((s) => s.isActive).length
      : DEFAULT_SUBJECTS.length;

  const featuredMedia = approvedMedia.slice(0, 3);

  return (
    <div>
      {/* Hero Section: Two-column editorial split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-blue-700">
                {APP_IDENTITY.location} · Jenjang SD Negeri, SD Swasta, MI Negeri &amp; MI Swasta
              </p>

              <div className="space-y-3">
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  {APP_IDENTITY.name}
                </h1>
                <p className="font-display text-xl sm:text-2xl font-semibold text-slate-800 [text-wrap:balance]">
                  {APP_IDENTITY.tagline}
                </p>
              </div>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {APP_IDENTITY.subtitle} Pusat pengumpulan, dokumentasi kurasi kurikulum, dan
                berbagi media pembelajaran digital khusus guru kelas dan guru mata pelajaran
                SD/MI (Kelas I–VI, Fase A, B, dan C).
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentView('gallery')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Jelajahi Galeri Media</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentView(
                      firebaseUser
                        ? profile
                          ? 'upload-media'
                          : 'register'
                        : 'register'
                    )
                  }
                  className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {firebaseUser
                    ? profile
                      ? 'Unggah Media Baru'
                      : 'Lengkapi Registrasi Guru'
                    : 'Registrasi Guru SD/MI'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src={GENERATED_IMAGE_ASSETS.heroClassroom}
                    alt="Guru SD/MI Kecamatan Asemrowo mendampingi siswa belajar dengan media digital"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100">
                    <BookOpen className="w-10 h-10 text-blue-700 mb-3" />
                    <p className="font-display font-semibold text-slate-900">
                      {APP_IDENTITY.name}
                    </p>
                    <p className="text-sm text-slate-600 mt-1">{APP_IDENTITY.subtitle}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width KPI Strip */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">
                Sekolah SD/MI Kecamatan Asemrowo
              </p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {totalSchoolsCount}
              </p>
              <p className="text-xs text-slate-600 mt-1 tabular-nums">
                {sdSchoolsCount} SD · {miSchoolsCount} MI
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">
                Guru SD/MI Terdaftar
              </p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {teacherDirectory.length}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Terverifikasi per satuan pendidikan
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">
                Media Pembelajaran Terverifikasi
              </p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {approvedMedia.length}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {MEDIA_CATEGORIES.length} kategori inovasi digital
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">
                Mata Pelajaran Kurikulum SD/MI
              </p>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {activeSubjectsCount}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Kelas I–VI · Fase A, Fase B &amp; Fase C
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Workflow & Curriculum Mapping */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3 [text-wrap:balance]">
            Alur Dokumentasi &amp; Berbagi Media SD/MI Kecamatan Asemrowo
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Seluruh media terstruktur berdasarkan satuan pendidikan SD/MI, pemetaan kelas
            I–VI beserta fase otomatis, dan 15 mata pelajaran sesuai kebutuhan pembelajaran dasar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              01. Identitas Sekolah SD/MI
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Registrasi khusus guru dari SD Negeri, SD Swasta, MI Negeri, dan MI Swasta di
              Kecamatan Asemrowo dengan pilihan sekolah asal tervalidasi.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              02. Kelas I–VI &amp; Fase Otomatis
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Satu media mendukung pemilihan beberapa kelas sekaligus. Fase A (Kelas I–II),
              Fase B (Kelas III–IV), dan Fase C (Kelas V–VI) diturunkan otomatis dan divalidasi sistem.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              03. Kurasi &amp; Galeri Terbuka
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Setiap unggahan diverifikasi oleh admin kecamatan sebelum tayang di galeri publik,
              lengkap dengan filter sekolah, jenjang, kelas, fase, mapel, kategori, dan tahun.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Approved Media */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Karya Media Terverifikasi Terbaru
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Inovasi perangkat ajar digital dari guru SD dan MI Kecamatan Asemrowo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('gallery')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Lihat Semua Media</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {featuredMedia.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredMedia.map((media) => (
              <MediaCard
                key={media.id}
                media={media}
                onSelect={(item) => setSelectedMedia(item)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="font-display text-base font-semibold text-slate-900 mb-2">
              Galeri Media Siap Diisi Karya Guru SD/MI
            </p>
            <p className="text-sm text-slate-600 max-w-lg mx-auto mb-6">
              Belum ada media terverifikasi yang ditayangkan. Guru SD/MI Kecamatan Asemrowo dapat
              mendaftar dan mengunggah karya pertama, atau admin dapat menginisialisasi data sekolah
              dan contoh media melalui Panel Admin.
            </p>
            <button
              type="button"
              onClick={() => setCurrentView('gallery')}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Buka Halaman Galeri
            </button>
          </div>
        )}
      </section>

      {/* Editorial Innovation Banner */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 min-h-[240px] bg-slate-100">
            {!bannerImgFailed ? (
              <img
                src={GENERATED_IMAGE_ASSETS.innovationDesk}
                alt="Perangkat ajar digital SD dan MI di meja kerja guru"
                referrerPolicy="no-referrer"
                onError={() => setBannerImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-slate-500 text-sm">
                Portal Media Pembelajaran Digital SD/MI
              </div>
            )}
          </div>
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-slate-900 [text-wrap:balance]">
              Kolaborasi Guru SD dan MI se-Kecamatan Asemrowo
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mulai dari Media Pembelajaran Interaktif, Game Edukasi, Modul Ajar, LKPD, hingga
              Poster dan E-Book Literasi. Semua karya terdokumentasi per sekolah dan per mata
              pelajaran untuk mendukung peningkatan mutu pembelajaran dasar di Surabaya.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setCurrentView(firebaseUser ? 'upload-media' : 'login')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                {firebaseUser ? 'Kontribusi Media Sekarang' : 'Masuk Sebagai Guru SD/MI'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <MediaDetailModal media={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </div>
  );
}
