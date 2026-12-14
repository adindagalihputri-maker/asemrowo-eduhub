import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import {
  CLASS_OPTIONS,
  DEFAULT_SUBJECTS,
  JENJANG_GROUP_OPTIONS,
  JENJANG_OPTIONS,
  MEDIA_CATEGORIES,
  PHASE_OPTIONS,
  formatClassLabel,
} from '../constants/sdmi.ts';
import { useEduhub } from '../context/EduhubContext.tsx';
import type {
  ClassLevel,
  JenjangGroup,
  MediaCategory,
  MediaRecord,
  PhaseLevel,
  SchoolJenjang,
} from '../types/eduhub.ts';
import { MediaCard } from './MediaCard.tsx';
import { MediaDetailModal } from './MediaDetailModal.tsx';

export function PublicGallery() {
  const { approvedMedia, schools, subjects, loadingCatalog } = useEduhub();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchoolId, setSelectedSchoolId] = useState('all');
  const [selectedJenjangGroup, setSelectedJenjangGroup] = useState<'all' | JenjangGroup>('all');
  const [selectedSchoolType, setSelectedSchoolType] = useState<'all' | SchoolJenjang>('all');
  const [selectedClass, setSelectedClass] = useState<'all' | ClassLevel>('all');
  const [selectedPhase, setSelectedPhase] = useState<'all' | PhaseLevel>('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | MediaCategory>('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [activeMedia, setActiveMedia] = useState<MediaRecord | null>(null);

  const subjectOptions = useMemo(() => {
    if (subjects.length > 0) {
      return subjects.filter((s) => s.isActive).map((s) => s.name);
    }
    return [...DEFAULT_SUBJECTS];
  }, [subjects]);

  const yearOptions = useMemo(() => {
    const years = new Set<number>([2026, 2025, 2024]);
    for (const m of approvedMedia) {
      years.add(m.creationYear);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [approvedMedia]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvedMedia.filter((item) => {
      if (q) {
        const hay =
          `${item.title} ${item.description} ${item.creatorName} ${item.schoolName} ${item.subjectName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedSchoolId !== 'all' && item.schoolId !== selectedSchoolId) return false;
      if (selectedJenjangGroup !== 'all' && item.jenjangGroup !== selectedJenjangGroup) {
        return false;
      }
      if (selectedSchoolType !== 'all' && item.schoolType !== selectedSchoolType) {
        return false;
      }
      if (selectedClass !== 'all' && !item.classes.includes(selectedClass)) return false;
      if (selectedPhase !== 'all' && !item.phases.includes(selectedPhase)) return false;
      if (selectedSubject !== 'all' && item.subjectName !== selectedSubject) return false;
      if (selectedCategory !== 'all' && item.mediaCategory !== selectedCategory) return false;
      if (selectedYear !== 'all' && String(item.creationYear) !== selectedYear) return false;
      return true;
    });
  }, [
    approvedMedia,
    searchQuery,
    selectedSchoolId,
    selectedJenjangGroup,
    selectedSchoolType,
    selectedClass,
    selectedPhase,
    selectedSubject,
    selectedCategory,
    selectedYear,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSchoolId('all');
    setSelectedJenjangGroup('all');
    setSelectedSchoolType('all');
    setSelectedClass('all');
    setSelectedPhase('all');
    setSelectedSubject('all');
    setSelectedCategory('all');
    setSelectedYear('all');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            Galeri Publik Media Pembelajaran SD/MI
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Telusuri inovasi pembelajaran digital terverifikasi dari guru SD Negeri, SD Swasta,
            MI Negeri, dan MI Swasta se-Kecamatan Asemrowo.
          </p>
        </div>
        <p className="text-sm font-medium text-slate-700 tabular-nums shrink-0">
          Menampilkan {filteredMedia.length} dari {approvedMedia.length} media
        </p>
      </div>

      {/* Filter Panel */}
      <section
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        aria-label="Filter galeri media"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 relative">
            <label htmlFor="gallery-search" className="block text-xs font-medium text-slate-600 mb-1">
              Cari Judul, Guru, atau Materi
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="gallery-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Contoh: Pecahan, IPAS, SDN Asemrowo..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="filter-school" className="block text-xs font-medium text-slate-600 mb-1">
              Sekolah Asal
            </label>
            <select
              id="filter-school"
              value={selectedSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Sekolah SD/MI</option>
              {schools.map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name} ({school.jenjang})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-jenjang-group" className="block text-xs font-medium text-slate-600 mb-1">
              Jenjang SD/MI
            </label>
            <select
              id="filter-jenjang-group"
              value={selectedJenjangGroup}
              onChange={(e) =>
                setSelectedJenjangGroup(e.target.value as 'all' | JenjangGroup)
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Jenjang (SD &amp; MI)</option>
              {JENJANG_GROUP_OPTIONS.map((grp) => (
                <option key={grp} value={grp}>
                  Jenjang {grp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="filter-school-type" className="block text-xs font-medium text-slate-600 mb-1">
              Status Satuan Pendidikan
            </label>
            <select
              id="filter-school-type"
              value={selectedSchoolType}
              onChange={(e) =>
                setSelectedSchoolType(e.target.value as 'all' | SchoolJenjang)
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Status (Negeri/Swasta)</option>
              {JENJANG_OPTIONS.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-class" className="block text-xs font-medium text-slate-600 mb-1">
              Kelas (I–VI)
            </label>
            <select
              id="filter-class"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value as 'all' | ClassLevel)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Kelas I–VI</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {formatClassLabel(cls)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-phase" className="block text-xs font-medium text-slate-600 mb-1">
              Fase (A/B/C)
            </label>
            <select
              id="filter-phase"
              value={selectedPhase}
              onChange={(e) => setSelectedPhase(e.target.value as 'all' | PhaseLevel)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Fase (A, B, C)</option>
              {PHASE_OPTIONS.map((phase) => (
                <option key={phase} value={phase}>
                  {phase}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-subject" className="block text-xs font-medium text-slate-600 mb-1">
              Mata Pelajaran
            </label>
            <select
              id="filter-subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Mata Pelajaran</option>
              {subjectOptions.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600 mb-1">
              Kategori Media
            </label>
            <select
              id="filter-category"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as 'all' | MediaCategory)
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Kategori Media</option>
              {MEDIA_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label htmlFor="filter-year" className="text-xs font-medium text-slate-600">
              Tahun Pembuatan:
            </label>
            <select
              id="filter-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">Semua Tahun</option>
              {yearOptions.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filter</span>
          </button>
        </div>
      </section>

      {/* Gallery Results */}
      {loadingCatalog ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse"
            />
          ))}
        </div>
      ) : filteredMedia.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMedia.map((media) => (
            <MediaCard
              key={media.id}
              media={media}
              onSelect={(item) => setActiveMedia(item)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 mb-2">
            Tidak Ada Media yang Sesuai Filter
          </p>
          <p className="text-sm text-slate-600 mb-6">
            Coba ubah kombinasi filter sekolah, jenjang SD/MI, kelas, fase, mata pelajaran, atau
            tahun pembuatan.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            Tampilkan Semua Media
          </button>
        </div>
      )}

      <MediaDetailModal media={activeMedia} onClose={() => setActiveMedia(null)} />
    </div>
  );
}
