export type SchoolJenjang = 'SD Negeri' | 'SD Swasta' | 'MI Negeri' | 'MI Swasta';
export type JenjangGroup = 'SD' | 'MI';
export type ClassLevel = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
export type PhaseLevel = 'Fase A' | 'Fase B' | 'Fase C';
export type UserRole = 'guru' | 'admin';
export type MediaStatus = 'pending' | 'approved' | 'rejected';

export type MediaCategory =
  | 'Media Pembelajaran Interaktif'
  | 'Game Edukasi'
  | 'Presentasi Digital'
  | 'Modul Ajar'
  | 'LKPD'
  | 'Video Pembelajaran'
  | 'Asesmen Digital'
  | 'Media 3D dan Augmented Reality'
  | 'Poster dan Infografis'
  | 'E-Book dan Literasi'
  | 'Inovasi Pembelajaran Lainnya';

export interface SchoolRecord {
  id: string;
  name: string;
  npsn: string;
  jenjang: SchoolJenjang;
  jenjangGroup: JenjangGroup;
  kecamatan: 'Asemrowo';
  kota: 'Surabaya';
  address: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubjectRecord {
  id: string;
  name: string;
  order: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  nip: string;
  role: UserRole;
  schoolId: string;
  schoolName: string;
  schoolType: SchoolJenjang;
  jenjangGroup: JenjangGroup;
  photoUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherSummary {
  uid: string;
  name: string;
  schoolId: string;
  schoolName: string;
  schoolType: SchoolJenjang;
  jenjangGroup: JenjangGroup;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaRecord {
  id: string;
  title: string;
  description: string;
  mediaCategory: MediaCategory;
  subjectId: string;
  subjectName: string;
  classes: ClassLevel[];
  phases: PhaseLevel[];
  creationYear: number;
  mediaUrl: string;
  thumbnailUrl: string;
  creatorUid: string;
  creatorName: string;
  schoolId: string;
  schoolName: string;
  schoolType: SchoolJenjang;
  jenjangGroup: JenjangGroup;
  status: MediaStatus;
  verificationNote: string;
  verifiedByUid: string;
  viewsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppView =
  | 'landing'
  | 'gallery'
  | 'login'
  | 'register'
  | 'teacher-dashboard'
  | 'upload-media'
  | 'admin-dashboard';
