import { z } from 'zod';
import {
  CLASS_OPTIONS,
  JENJANG_OPTIONS,
  MEDIA_CATEGORIES,
  PHASE_OPTIONS,
  deriveJenjangGroup,
  derivePhasesFromClasses,
  sortClasses,
} from '../constants/sdmi.ts';
import type { ClassLevel, PhaseLevel, SchoolJenjang } from '../types/eduhub.ts';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SAFE_HTTP_URL = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export const schoolJenjangSchema = z.enum([
  'SD Negeri',
  'SD Swasta',
  'MI Negeri',
  'MI Swasta',
]);

export const jenjangGroupSchema = z.enum(['SD', 'MI']);

export const classLevelSchema = z.enum(['I', 'II', 'III', 'IV', 'V', 'VI']);

export const phaseLevelSchema = z.enum(['Fase A', 'Fase B', 'Fase C']);

export const mediaCategorySchema = z.enum([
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
]);

export const schoolInputSchema = z
  .object({
    id: z.string().min(2).max(128).regex(ID_PATTERN, 'ID sekolah tidak valid.'),
    name: z
      .string()
      .trim()
      .min(3, 'Nama sekolah minimal 3 karakter.')
      .max(140, 'Nama sekolah maksimal 140 karakter.'),
    npsn: z.string().trim().max(20, 'NPSN maksimal 20 karakter.'),
    jenjang: schoolJenjangSchema,
    jenjangGroup: jenjangGroupSchema.optional(),
    address: z.string().trim().max(240, 'Alamat maksimal 240 karakter.'),
    isActive: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    const expectedGroup = deriveJenjangGroup(val.jenjang);
    if (val.jenjangGroup && val.jenjangGroup !== expectedGroup) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['jenjangGroup'],
        message: `Jenjang ${val.jenjang} harus berada pada kelompok ${expectedGroup}.`,
      });
    }
    const lowerName = val.name.toLowerCase();
    if (
      /\b(paud|tk|taman kanak|smp|mts|sma|smk|ma\b|madrasah aliyah|madrasah tsanawiyah)\b/i.test(
        lowerName
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['name'],
        message: 'ASEMROWO EDUHUB hanya mendukung jenjang SD dan MI.',
      });
    }
  });

export const subjectInputSchema = z.object({
  id: z.string().min(2).max(128).regex(ID_PATTERN, 'ID mata pelajaran tidak valid.'),
  name: z
    .string()
    .trim()
    .min(2, 'Nama mata pelajaran minimal 2 karakter.')
    .max(120, 'Nama mata pelajaran maksimal 120 karakter.'),
  order: z.number().int().min(1).max(200),
  isActive: z.boolean().default(true),
});

export const userRegistrationSchema = z
  .object({
    uid: z.string().min(2).max(128).regex(ID_PATTERN, 'UID pengguna tidak valid.'),
    name: z
      .string()
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(120, 'Nama lengkap maksimal 120 karakter.'),
    email: z.string().trim().email('Format email tidak valid.').max(160),
    nip: z.string().trim().max(40, 'NIP/NUPTK maksimal 40 karakter.').default(''),
    schoolId: z.string().min(2, 'Sekolah asal wajib dipilih.').max(128).regex(ID_PATTERN),
    schoolName: z.string().trim().min(3).max(140),
    schoolType: schoolJenjangSchema,
    jenjangGroup: jenjangGroupSchema.optional(),
    photoUrl: z.string().trim().max(500).default(''),
  })
  .superRefine((val, ctx) => {
    const expectedGroup = deriveJenjangGroup(val.schoolType);
    if (val.jenjangGroup && val.jenjangGroup !== expectedGroup) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['jenjangGroup'],
        message: 'Kelompok jenjang sekolah tidak sesuai dengan jenis sekolah SD/MI.',
      });
    }
  });

export const mediaInputSchema = z
  .object({
    id: z.string().min(2).max(128).regex(ID_PATTERN, 'ID media tidak valid.'),
    title: z
      .string()
      .trim()
      .min(5, 'Judul media minimal 5 karakter.')
      .max(160, 'Judul media maksimal 160 karakter.'),
    description: z
      .string()
      .trim()
      .min(10, 'Deskripsi media minimal 10 karakter.')
      .max(2000, 'Deskripsi media maksimal 2000 karakter.'),
    mediaCategory: mediaCategorySchema,
    subjectId: z.string().min(2).max(128).regex(ID_PATTERN, 'Mata pelajaran wajib dipilih.'),
    subjectName: z.string().trim().min(2).max(120),
    classes: z
      .array(classLevelSchema)
      .min(1, 'Pilih minimal satu kelas (Kelas I–VI).')
      .max(6, 'Maksimal enam kelas (Kelas I–VI).'),
    phases: z.array(phaseLevelSchema).min(1).max(3).optional(),
    creationYear: z
      .number()
      .int()
      .min(2015, 'Tahun pembuatan minimal 2015.')
      .max(2030, 'Tahun pembuatan maksimal 2030.'),
    mediaUrl: z
      .string()
      .trim()
      .min(8, 'Tautan media wajib diisi.')
      .max(500, 'Tautan media maksimal 500 karakter.')
      .regex(SAFE_HTTP_URL, 'Tautan media harus diawali http:// atau https://'),
    thumbnailUrl: z.string().trim().max(500).default(''),
    creatorUid: z.string().min(2).max(128).regex(ID_PATTERN, 'Pembuat media tidak valid.'),
    creatorName: z.string().trim().min(2).max(120),
    schoolId: z.string().min(2, 'Sekolah asal wajib diisi.').max(128).regex(ID_PATTERN),
    schoolName: z.string().trim().min(3).max(140),
    schoolType: schoolJenjangSchema,
    jenjangGroup: jenjangGroupSchema.optional(),
  })
  .superRefine((val, ctx) => {
    const normalizedClasses = sortClasses(val.classes as ClassLevel[]);
    const expectedPhases = derivePhasesFromClasses(normalizedClasses);
    if (val.phases && val.phases.length > 0) {
      const sortedGiven = PHASE_OPTIONS.filter((p) =>
        (val.phases as PhaseLevel[]).includes(p)
      );
      if (
        sortedGiven.length !== expectedPhases.length ||
        sortedGiven.some((p, i) => p !== expectedPhases[i])
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['phases'],
          message: `Fase otomatis untuk kelas [${normalizedClasses.join(', ')}] harus [${expectedPhases.join(', ')}].`,
        });
      }
    }
    const expectedGroup = deriveJenjangGroup(val.schoolType as SchoolJenjang);
    if (val.jenjangGroup && val.jenjangGroup !== expectedGroup) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['jenjangGroup'],
        message: 'Kelompok jenjang SD/MI pada media tidak valid.',
      });
    }
    if (
      val.thumbnailUrl &&
      !val.thumbnailUrl.startsWith('/src/assets/') &&
      !SAFE_HTTP_URL.test(val.thumbnailUrl)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['thumbnailUrl'],
        message: 'Thumbnail harus berupa tautan https:// atau aset internal.',
      });
    }
  });

export function normalizeSchoolPayload(raw: z.infer<typeof schoolInputSchema>) {
  return {
    id: raw.id,
    name: raw.name.trim(),
    npsn: raw.npsn.trim(),
    jenjang: raw.jenjang,
    jenjangGroup: deriveJenjangGroup(raw.jenjang),
    kecamatan: 'Asemrowo' as const,
    kota: 'Surabaya' as const,
    address: raw.address.trim(),
    isActive: raw.isActive,
  };
}

export function normalizeMediaPayload(raw: z.infer<typeof mediaInputSchema>) {
  const classes = sortClasses(raw.classes as ClassLevel[]);
  const phases = derivePhasesFromClasses(classes);
  return {
    id: raw.id,
    title: raw.title.trim(),
    description: raw.description.trim(),
    mediaCategory: raw.mediaCategory,
    subjectId: raw.subjectId,
    subjectName: raw.subjectName.trim(),
    classes,
    phases,
    creationYear: raw.creationYear,
    mediaUrl: raw.mediaUrl.trim(),
    thumbnailUrl: raw.thumbnailUrl.trim(),
    creatorUid: raw.creatorUid,
    creatorName: raw.creatorName.trim(),
    schoolId: raw.schoolId,
    schoolName: raw.schoolName.trim(),
    schoolType: raw.schoolType,
    jenjangGroup: deriveJenjangGroup(raw.schoolType),
  };
}

export function isValidDomainLists(): boolean {
  return (
    JENJANG_OPTIONS.length === 4 &&
    CLASS_OPTIONS.length === 6 &&
    PHASE_OPTIONS.length === 3 &&
    MEDIA_CATEGORIES.length === 11
  );
}
