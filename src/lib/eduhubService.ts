import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SUBJECTS,
  GENERATED_IMAGE_ASSETS,
  INITIAL_ASEMROWO_SCHOOLS,
  deriveJenjangGroup,
  derivePhasesFromClasses,
  slugifyId,
  sortClasses,
} from '../constants/sdmi.ts';
import type {
  ClassLevel,
  MediaCategory,
  MediaRecord,
  MediaStatus,
  SchoolJenjang,
  SchoolRecord,
  SubjectRecord,
  TeacherSummary,
  UserProfile,
} from '../types/eduhub.ts';
import { auth, db } from './firebase.ts';
import { OperationType, handleFirestoreError } from './firestoreError.ts';

async function getBearerHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function callBackendValidation<T>(
  endpoint: string,
  payload: unknown
): Promise<T> {
  const headers = await getBearerHeaders();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const body = (await res.json()) as { error?: string; data?: T };
  if (!res.ok) {
    throw new Error(body.error || 'Validasi backend gagal.');
  }
  return (body.data ?? payload) as T;
}

export async function fetchSchools(): Promise<SchoolRecord[]> {
  try {
    const q = query(collection(db, 'schools'), orderBy('name', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SchoolRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'schools');
  }
}

export async function fetchSubjects(): Promise<SubjectRecord[]> {
  try {
    const q = query(collection(db, 'subjects'), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SubjectRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subjects');
  }
}

export async function fetchTeacherDirectory(): Promise<TeacherSummary[]> {
  try {
    const q = query(
      collection(db, 'teacher_directory'),
      orderBy('name', 'asc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TeacherSummary);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teacher_directory');
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('name', 'asc'), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(ts);
  }
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

export async function fetchApprovedMedia(): Promise<MediaRecord[]> {
  try {
    const q = query(
      collection(db, 'media'),
      where('status', '==', 'approved'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as MediaRecord)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'media');
  }
}

export async function fetchTeacherMedia(creatorUid: string): Promise<MediaRecord[]> {
  try {
    const q = query(
      collection(db, 'media'),
      where('creatorUid', '==', creatorUid),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as MediaRecord)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'media');
  }
}

export async function fetchAllMediaAdmin(): Promise<MediaRecord[]> {
  try {
    const q = query(collection(db, 'media'), orderBy('createdAt', 'desc'), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MediaRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'media');
  }
}

export async function registerOrUpdateTeacherProfile(input: {
  uid: string;
  name: string;
  email: string;
  nip: string;
  school: SchoolRecord;
  photoUrl: string;
  existingProfile: UserProfile | null;
  isAdminAccount: boolean;
}): Promise<UserProfile> {
  const payload = {
    uid: input.uid,
    name: input.name.trim(),
    email: input.email.trim(),
    nip: input.nip.trim(),
    schoolId: input.school.id,
    schoolName: input.school.name,
    schoolType: input.school.jenjang,
    jenjangGroup: deriveJenjangGroup(input.school.jenjang),
    photoUrl: input.photoUrl.trim(),
  };

  await callBackendValidation('/api/validate/user', payload);

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', input.uid);
  const directoryRef = doc(db, 'teacher_directory', input.uid);

  const role =
    input.existingProfile?.role || (input.isAdminAccount ? 'admin' : 'guru');

  if (!input.existingProfile) {
    batch.set(userRef, {
      ...payload,
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(directoryRef, {
      uid: payload.uid,
      name: payload.name,
      schoolId: payload.schoolId,
      schoolName: payload.schoolName,
      schoolType: payload.schoolType,
      jenjangGroup: payload.jenjangGroup,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(userRef, {
      name: payload.name,
      nip: payload.nip,
      schoolId: payload.schoolId,
      schoolName: payload.schoolName,
      schoolType: payload.schoolType,
      jenjangGroup: payload.jenjangGroup,
      photoUrl: payload.photoUrl,
      updatedAt: serverTimestamp(),
    });
    batch.update(directoryRef, {
      name: payload.name,
      schoolId: payload.schoolId,
      schoolName: payload.schoolName,
      schoolType: payload.schoolType,
      jenjangGroup: payload.jenjangGroup,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${input.uid}`);
  }

  return {
    ...payload,
    role,
  };
}

export async function saveSchool(input: {
  id?: string;
  name: string;
  npsn: string;
  jenjang: SchoolJenjang;
  address: string;
  isActive: boolean;
  isNew: boolean;
}): Promise<void> {
  const id = input.id || slugifyId(input.name);
  const validated = await callBackendValidation<SchoolRecord>(
    '/api/validate/school',
    {
      id,
      name: input.name,
      npsn: input.npsn,
      jenjang: input.jenjang,
      jenjangGroup: deriveJenjangGroup(input.jenjang),
      address: input.address,
      isActive: input.isActive,
    }
  );

  const ref = doc(db, 'schools', validated.id);
  try {
    if (input.isNew) {
      await setDoc(ref, {
        ...validated,
        kecamatan: 'Asemrowo',
        kota: 'Surabaya',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: validated.name,
        npsn: validated.npsn,
        jenjang: validated.jenjang,
        jenjangGroup: validated.jenjangGroup,
        address: validated.address,
        isActive: validated.isActive,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      input.isNew ? OperationType.CREATE : OperationType.UPDATE,
      `schools/${validated.id}`
    );
  }
}

export async function removeSchool(schoolId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'schools', schoolId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `schools/${schoolId}`);
  }
}

export async function saveSubject(input: {
  id?: string;
  name: string;
  order: number;
  isActive: boolean;
  isNew: boolean;
}): Promise<void> {
  const id = input.id || slugifyId(input.name);
  const validated = await callBackendValidation<SubjectRecord>(
    '/api/validate/subject',
    {
      id,
      name: input.name,
      order: input.order,
      isActive: input.isActive,
    }
  );

  const ref = doc(db, 'subjects', validated.id);
  try {
    if (input.isNew) {
      await setDoc(ref, {
        ...validated,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: validated.name,
        order: validated.order,
        isActive: validated.isActive,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      input.isNew ? OperationType.CREATE : OperationType.UPDATE,
      `subjects/${validated.id}`
    );
  }
}

export async function removeSubject(subjectId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subjects', subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subjects/${subjectId}`);
  }
}

export async function submitOrUpdateMedia(input: {
  id?: string;
  title: string;
  description: string;
  mediaCategory: MediaCategory;
  subjectId: string;
  subjectName: string;
  classes: ClassLevel[];
  creationYear: number;
  mediaUrl: string;
  thumbnailUrl: string;
  creatorUid: string;
  creatorName: string;
  school: SchoolRecord;
  isEdit: boolean;
}): Promise<void> {
  const id = input.id || `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const normalizedClasses = sortClasses(input.classes);
  const derivedPhases = derivePhasesFromClasses(normalizedClasses);

  const rawPayload = {
    id,
    title: input.title,
    description: input.description,
    mediaCategory: input.mediaCategory,
    subjectId: input.subjectId,
    subjectName: input.subjectName,
    classes: normalizedClasses,
    phases: derivedPhases,
    creationYear: Number(input.creationYear),
    mediaUrl: input.mediaUrl,
    thumbnailUrl: input.thumbnailUrl,
    creatorUid: input.creatorUid,
    creatorName: input.creatorName,
    schoolId: input.school.id,
    schoolName: input.school.name,
    schoolType: input.school.jenjang,
    jenjangGroup: deriveJenjangGroup(input.school.jenjang),
  };

  const validated = await callBackendValidation<typeof rawPayload>(
    '/api/validate/media',
    rawPayload
  );

  const ref = doc(db, 'media', validated.id);
  try {
    if (!input.isEdit) {
      await setDoc(ref, {
        ...validated,
        status: 'pending',
        verificationNote: '',
        verifiedByUid: '',
        viewsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: validated.title,
        description: validated.description,
        mediaCategory: validated.mediaCategory,
        subjectId: validated.subjectId,
        subjectName: validated.subjectName,
        classes: validated.classes,
        phases: validated.phases,
        creationYear: validated.creationYear,
        mediaUrl: validated.mediaUrl,
        thumbnailUrl: validated.thumbnailUrl,
        status: 'pending',
        verificationNote: '',
        verifiedByUid: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      input.isEdit ? OperationType.UPDATE : OperationType.CREATE,
      `media/${validated.id}`
    );
  }
}

export async function verifyMediaStatus(input: {
  mediaId: string;
  status: MediaStatus;
  verificationNote: string;
  adminUid: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'media', input.mediaId), {
      status: input.status,
      verificationNote: input.verificationNote.trim(),
      verifiedByUid: input.adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media/${input.mediaId}`);
  }
}

export async function deleteMediaRecord(mediaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', mediaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${mediaId}`);
  }
}

export async function initializeSdMiCatalog(adminUid: string): Promise<{
  schoolsAdded: number;
  subjectsAdded: number;
  sampleMediaAdded: number;
}> {
  const existingSchools = await fetchSchools();
  const existingSubjects = await fetchSubjects();
  const existingMedia = await fetchAllMediaAdmin();

  const schoolIds = new Set(existingSchools.map((s) => s.id));
  const subjectIds = new Set(existingSubjects.map((s) => s.id));
  const mediaIds = new Set(existingMedia.map((m) => m.id));

  let schoolsAdded = 0;
  let subjectsAdded = 0;
  let sampleMediaAdded = 0;

  const batch = writeBatch(db);

  for (const s of INITIAL_ASEMROWO_SCHOOLS) {
    if (!schoolIds.has(s.id)) {
      batch.set(doc(db, 'schools', s.id), {
        id: s.id,
        name: s.name,
        npsn: s.npsn,
        jenjang: s.jenjang,
        jenjangGroup: deriveJenjangGroup(s.jenjang),
        kecamatan: 'Asemrowo',
        kota: 'Surabaya',
        address: s.address,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      schoolsAdded += 1;
    }
  }

  DEFAULT_SUBJECTS.forEach((subjectName, idx) => {
    const id = slugifyId(subjectName);
    if (!subjectIds.has(id)) {
      batch.set(doc(db, 'subjects', id), {
        id,
        name: subjectName,
        order: idx + 1,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      subjectsAdded += 1;
    }
  });

  if (existingMedia.length === 0) {
    const samples: Array<{
      id: string;
      title: string;
      description: string;
      mediaCategory: MediaCategory;
      subjectName: string;
      classes: ClassLevel[];
      creationYear: number;
      mediaUrl: string;
      thumbnailUrl: string;
      creatorName: string;
      schoolId: string;
      schoolName: string;
      schoolType: SchoolJenjang;
    }> = [
      {
        id: 'sample-pecahan-kelas-4',
        title: 'Eksplorasi Pecahan Senilai Berbasis Balok Visual',
        description:
          'Media pembelajaran interaktif untuk membantu peserta didik memahami konsep pecahan senilai melalui simulasi visual potongan kue dan garis bilangan.',
        mediaCategory: 'Media Pembelajaran Interaktif',
        subjectName: 'Matematika',
        classes: ['IV'],
        creationYear: 2026,
        mediaUrl: 'https://www.geogebra.org/m/fractions-sd',
        thumbnailUrl: GENERATED_IMAGE_ASSETS.interactiveKit,
        creatorName: 'Siti Aminah, S.Pd.',
        schoolId: 'sdn-asemrowo-i',
        schoolName: 'SDN Asemrowo',
        schoolType: 'SD Negeri',
      },
      {
        id: 'sample-literasi-dongeng-fase-a',
        title: 'Buku Cerita Digital: Petualangan di Pesisir Surabaya',
        description:
          'E-Book literasi awal bergambar dengan audio narasi Bahasa Indonesia untuk melatih pemahaman bacaan siswa Kelas I dan II.',
        mediaCategory: 'E-Book dan Literasi',
        subjectName: 'Bahasa Indonesia',
        classes: ['I', 'II'],
        creationYear: 2026,
        mediaUrl: 'https://buku.kemdikbud.go.id/',
        thumbnailUrl: GENERATED_IMAGE_ASSETS.literacyLibrary,
        creatorName: 'Nur Hayati, S.Pd.I.',
        schoolId: 'mi-darussalam-asemrowo',
        schoolName: 'MI Darussalam Asemrowo',
        schoolType: 'MI Swasta',
      },
      {
        id: 'sample-ipas-siklus-air',
        title: 'Simulasi Siklus Air dan Pelestarian Lingkungan Sekitar',
        description:
          'Presentasi digital dan lembar kerja interaktif IPAS mengenai proses evaporasi, kondensasi, presipitasi, serta pengelolaan air bersih di Surabaya.',
        mediaCategory: 'Presentasi Digital',
        subjectName: 'IPAS',
        classes: ['V', 'VI'],
        creationYear: 2025,
        mediaUrl: 'https://www.canva.com/',
        thumbnailUrl: GENERATED_IMAGE_ASSETS.innovationDesk,
        creatorName: 'Ahmad Fauzi, M.Pd.',
        schoolId: 'min-asemrowo-surabaya',
        schoolName: 'MIN 3 Kota Surabaya (Asemrowo)',
        schoolType: 'MI Negeri',
      },
      {
        id: 'sample-pai-akhlak-mulia',
        title: 'Kuis Interaktif Teladan Akhlak Terpuji Sehari-hari',
        description:
          'Game edukasi dan asesmen formatif digital Pendidikan Agama Islam dan Budi Pekerti untuk penguatan karakter jujur, amanah, dan hormat kepada orang tua.',
        mediaCategory: 'Game Edukasi',
        subjectName: 'Pendidikan Agama Islam dan Budi Pekerti',
        classes: ['III', 'IV'],
        creationYear: 2026,
        mediaUrl: 'https://wordwall.net/',
        thumbnailUrl: GENERATED_IMAGE_ASSETS.heroClassroom,
        creatorName: 'Ustadzah Dewi Rahmawati, S.Pd.I.',
        schoolId: 'sd-muhammadiyah-asemrowo',
        schoolName: 'SD Muhammadiyah 24 Asemrowo',
        schoolType: 'SD Swasta',
      },
      {
        id: 'sample-bahasa-jawa-unggah-ungguh',
        title: 'Modul Ajar dan LKPD Unggah-Ungguh Basa Jawi',
        description:
          'Paket modul ajar Kurikulum Merdeka dan LKPD siap cetak serta versi digital untuk praktik dialog basa krama di lingkungan sekolah dan keluarga.',
        mediaCategory: 'Modul Ajar',
        subjectName: 'Bahasa Jawa',
        classes: ['III', 'IV', 'V'],
        creationYear: 2025,
        mediaUrl: 'https://drive.google.com/',
        thumbnailUrl: '',
        creatorName: 'Budi Santoso, S.Pd.',
        schoolId: 'sdn-asemrowo-ii',
        schoolName: 'SDN Asemrowo II',
        schoolType: 'SD Negeri',
      },
    ];

    for (const item of samples) {
      if (!mediaIds.has(item.id)) {
        const phases = derivePhasesFromClasses(item.classes);
        batch.set(doc(db, 'media', item.id), {
          id: item.id,
          title: item.title,
          description: item.description,
          mediaCategory: item.mediaCategory,
          subjectId: slugifyId(item.subjectName),
          subjectName: item.subjectName,
          classes: item.classes,
          phases,
          creationYear: item.creationYear,
          mediaUrl: item.mediaUrl,
          thumbnailUrl: item.thumbnailUrl,
          creatorUid: adminUid,
          creatorName: item.creatorName,
          schoolId: item.schoolId,
          schoolName: item.schoolName,
          schoolType: item.schoolType,
          jenjangGroup: deriveJenjangGroup(item.schoolType),
          status: 'approved',
          verificationNote: 'Terverifikasi sebagai contoh kurasi SD/MI Kecamatan Asemrowo.',
          verifiedByUid: adminUid,
          viewsCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        sampleMediaAdded += 1;
      }
    }
  }

  if (schoolsAdded > 0 || subjectsAdded > 0 || sampleMediaAdded > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'catalog_seed');
    }
  }

  return { schoolsAdded, subjectsAdded, sampleMediaAdded };
}

export async function downloadCsvReport(media: MediaRecord[]): Promise<void> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/reports/csv', {
    method: 'POST',
    headers,
    body: JSON.stringify({ media }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Gagal membuat laporan CSV.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-asemrowo-eduhub-sd-mi-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
