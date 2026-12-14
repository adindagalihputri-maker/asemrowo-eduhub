import type {
  ClassLevel,
  JenjangGroup,
  MediaCategory,
  PhaseLevel,
  SchoolJenjang,
} from '../types/eduhub.ts';

export const APP_IDENTITY = {
  name: 'ASEMROWO EDUHUB',
  tagline: 'Satu Platform, Ribuan Inovasi Pembelajaran.',
  subtitle: 'Portal Media Pembelajaran Digital Guru SD/MI Kecamatan Asemrowo.',
  location: 'Kecamatan Asemrowo, Kota Surabaya',
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'adindagalih@gmail.com';

export const JENJANG_OPTIONS: readonly SchoolJenjang[] = [
  'SD Negeri',
  'SD Swasta',
  'MI Negeri',
  'MI Swasta',
] as const;

export const JENJANG_GROUP_OPTIONS: readonly JenjangGroup[] = ['SD', 'MI'] as const;

export const CLASS_OPTIONS: readonly ClassLevel[] = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
] as const;

export const PHASE_OPTIONS: readonly PhaseLevel[] = [
  'Fase A',
  'Fase B',
  'Fase C',
] as const;

export const CLASS_TO_PHASE: Record<ClassLevel, PhaseLevel> = {
  I: 'Fase A',
  II: 'Fase A',
  III: 'Fase B',
  IV: 'Fase B',
  V: 'Fase C',
  VI: 'Fase C',
};

export const MEDIA_CATEGORIES: readonly MediaCategory[] = [
  'Media Pembelajaran Interaktif',
  'Game Edukasi',
  'Presentasi Digital',
  'Modul Ajar',
  'LKPD',
  'Video Pembelajaran',
  'Asesmen Digital',
  'Media 3D dan Augmented Reality',
  'Poster dan Infografis',
  'E-Book dan Literasi',
  'Inovasi Pembelajaran Lainnya',
] as const;

export const DEFAULT_SUBJECTS: readonly string[] = [
  'Pendidikan Agama Islam dan Budi Pekerti',
  'Pendidikan Pancasila',
  'Bahasa Indonesia',
  'Matematika',
  'IPAS',
  'PJOK',
  'Seni Rupa',
  'Seni Musik',
  'Seni Tari',
  'Seni Teater',
  'Bahasa Inggris',
  'Bahasa Jawa',
  'Muatan Lokal',
  'Pembelajaran Tematik / Integratif',
  'Mata Pelajaran Lainnya',
] as const;

export function deriveJenjangGroup(jenjang: SchoolJenjang): JenjangGroup {
  return jenjang === 'SD Negeri' || jenjang === 'SD Swasta' ? 'SD' : 'MI';
}

export function derivePhasesFromClasses(classes: readonly ClassLevel[]): PhaseLevel[] {
  const phaseSet = new Set<PhaseLevel>();
  for (const cls of classes) {
    const phase = CLASS_TO_PHASE[cls];
    if (phase) phaseSet.add(phase);
  }
  return PHASE_OPTIONS.filter((phase) => phaseSet.has(phase));
}

export function sortClasses(classes: readonly ClassLevel[]): ClassLevel[] {
  const unique = new Set(classes);
  return CLASS_OPTIONS.filter((cls) => unique.has(cls));
}

export function formatClassLabel(cls: ClassLevel): string {
  return `Kelas ${cls}`;
}

export function slugifyId(input: string): string {
  const clean = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean.length >= 2 ? clean : `item-${Date.now()}`;
}

export const INITIAL_ASEMROWO_SCHOOLS: Array<{
  id: string;
  name: string;
  npsn: string;
  jenjang: SchoolJenjang;
  address: string;
}> = [
  {
    id: 'sdn-asemrowo-i',
    name: 'SDN Asemrowo',
    npsn: '20533601',
    jenjang: 'SD Negeri',
    address: 'Jl. Asemrowo Kali No. 12, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'sdn-asemrowo-ii',
    name: 'SDN Asemrowo II',
    npsn: '20533602',
    jenjang: 'SD Negeri',
    address: 'Jl. Asem Mulya No. 45, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'sdn-genting-kalianak-i',
    name: 'SDN Genting Kalianak I',
    npsn: '20533603',
    jenjang: 'SD Negeri',
    address: 'Jl. Genting Tambak Dalam No. 8, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'sdn-tambak-sarioso-i',
    name: 'SDN Tambak Sarioso I',
    npsn: '20533604',
    jenjang: 'SD Negeri',
    address: 'Jl. Tambak Sarioso No. 17, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'sd-muhammadiyah-asemrowo',
    name: 'SD Muhammadiyah 24 Asemrowo',
    npsn: '20533611',
    jenjang: 'SD Swasta',
    address: 'Jl. Asemrowo Baru No. 23, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'sd-khadijah-asemrowo',
    name: 'SD Islam Al-Fatah Asemrowo',
    npsn: '20533612',
    jenjang: 'SD Swasta',
    address: 'Jl. Dupak Rukun No. 31, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'min-asemrowo-surabaya',
    name: 'MIN 3 Kota Surabaya (Asemrowo)',
    npsn: '60714001',
    jenjang: 'MI Negeri',
    address: 'Jl. Tambak Pring Utama No. 5, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'mi-darussalam-asemrowo',
    name: 'MI Darussalam Asemrowo',
    npsn: '60714002',
    jenjang: 'MI Swasta',
    address: 'Jl. Asemrowo IV No. 19, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'mi-al-huda-asemrowo',
    name: 'MI Al-Huda Asemrowo',
    npsn: '60714003',
    jenjang: 'MI Swasta',
    address: 'Jl. Genting Kalianak No. 28, Kec. Asemrowo, Kota Surabaya',
  },
  {
    id: 'mi-nurul-islam-asemrowo',
    name: 'MI Nurul Islam Asemrowo',
    npsn: '60714004',
    jenjang: 'MI Swasta',
    address: 'Jl. Greges Jaya No. 14, Kec. Asemrowo, Kota Surabaya',
  },
];

export const GENERATED_IMAGE_ASSETS = {
  heroClassroom: '/src/assets/images/hero_asemrowo_eduhub_1797256882021.jpg',
  innovationDesk: '/src/assets/images/banner_sd_mi_innovation_1797256882245.jpg',
  interactiveKit: '/src/assets/images/thumb_media_interaktif_1797256882103.jpg',
  literacyLibrary: '/src/assets/images/thumb_literasi_ebook_1797256881970.jpg',
} as const;
